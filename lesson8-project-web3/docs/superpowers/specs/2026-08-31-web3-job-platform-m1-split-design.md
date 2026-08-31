# M1 设计 spec：Web3 职位平台（frontend/backend 分离 + crypto 视觉）

- 日期：2026-08-31
- 状态：设计已获用户认可（2026-08-31 会话，技术方案/范围/视觉方向均经用户选择确认）
- 上游：`docs/PRD.md`、`docs/PRD-frontend.md`、`docs/PRD-backend.md`
- 取代：`docs/superpowers/plans/2026-08-31-web3-job-platform-m1.md`（旧 M1 计划基于 Next.js 单体，本 spec 生效后作废）

## 1. 变更来源（用户指令）

1. 前端代码放 `frontend/` 目录，后端代码放 `backend/` 目录——拆分原 Next.js 单体架构
2. 先实现最核心功能 = 原 M1 范围：数据层 + 职位列表页 / 远程职位页 / 职位详情页
3. 页面效果要酷炫，crypto 风格——选定方向：**霓虹绿终端风**

## 2. 范围

**M1 交付：**

- backend：Express 5 + TypeScript + Prisma；9 表全量 schema；seed（100 公司 / 800 职位 / 40 标签 / 20 行业）；REST API 三端点
- frontend：Next.js 15 App Router 三页（首页列表 / 远程职位 / 职位详情）+ 全局布局 + 霓虹绿终端视觉系统
- 测试：backend 查询构造单测 + 路由冒烟；frontend 工具与组件单测

**不在 M1**（里程碑划分与原 PRD §9 一致）：公司页 / 薪资页（M2）、用户体系 / 认证 / 收藏 / 申请（M3）、管理后台（M4）。

## 3. 架构

```
浏览器
  │ 页面请求
  ▼
frontend/  Next.js 15 App Router (:3000)
  │ SSR 渲染时服务端 fetch（BACKEND_URL 绝对地址）
  ▼
backend/  Express 5 REST API (:4000)
  │ Prisma
  ▼
PostgreSQL 16（本机 web3jobs 库）
```

| 层 | 选择 | 说明 |
|----|------|------|
| frontend | Next.js 15 App Router + TS strict + Tailwind CSS | SSR 保 SEO；筛选状态全在 URL |
| backend | Express 5 + TS + zod + Prisma | REST API；zod 校验入参 |
| 数据库 | PostgreSQL 16 本机（连接串不变） | 用户已自行建库建角色 |
| 测试 | vitest（两包各自）+ supertest（backend 路由冒烟）+ RTL（frontend 组件） | |
| 启动 | 根 package.json + concurrently | `npm run dev` 一键起两进程 |

- 后端挂 `cors` 中间件：M1 全部走服务端 fetch 用不到，为 M3 客户端调用（申请/收藏/表单）预留。
- 无 npm workspaces：两包独立安装依赖，契约类型由 PRD-backend §3 定义、frontend 手写镜像类型（`lib/types.ts`），不引入共享包。

## 4. 目录结构

```
lesson8-project-web3/
├── package.json            # 根：concurrently；scripts: dev / dev:backend / dev:frontend / seed / test
├── backend/
│   ├── package.json        # deps: express cors zod @prisma/client；dev: tsx typescript vitest supertest
│   ├── tsconfig.json · vitest.config.ts
│   ├── .env（DATABASE_URL、PORT=4000）· .env.example
│   ├── prisma/
│   │   ├── schema.prisma   # 9 表 + 6 枚举（旧计划 Task 2 内容原样搬迁）
│   │   └── seed.ts         # 100 公司/800 职位 + 一致性断言（旧计划 Task 4 内容搬迁）
│   └── src/
│       ├── server.ts       # 监听启动
│       ├── app.ts          # cors + express.json + 路由 + 错误中间件
│       ├── routes/jobs.ts  # GET /api/jobs、GET /api/jobs/:id
│       ├── routes/meta.ts  # GET /api/meta
│       ├── middleware/error.ts
│       └── lib/            # db.ts · constants.ts · slugify.ts · search.ts
└── frontend/
    ├── package.json        # deps: next react react-dom lucide-react；dev: vitest RTL jsdom
    ├── next.config.ts · tsconfig.json · vitest.config.ts
    ├── .env.local（BACKEND_URL=http://127.0.0.1:4000）· .env.example
    └── src/
        ├── app/            # layout.tsx · globals.css · loading.tsx · page.tsx
        │                   # remote-jobs/page.tsx · jobs/[id]/page.tsx
        ├── components/     # Header · Footer · JobTable · TagFilter · Pagination · SearchBox
        │                   # EmptyState · PageSkeleton · GridBackground · MarkdownPreview
        └── lib/            # api.ts（fetch 封装）· types.ts（API 响应类型）· relative-time.ts · markdown.ts
```

## 5. API 契约

**通用约定**（沿用 PRD-backend §3 公共约定）：成功 `{ data }`（列表附 `total/page/pageSize`）；失败 `{ error: { code, message } }`；所有 query/params 经 zod 校验。

### 5.1 GET /api/jobs — 职位列表

Query：`q?`、`tags[]`（重复参数，AND 交集）、`location[]`（重复参数，OR；`remote` → isRemote=true）、`remote=1?`、`category=tech|nontech?`、`page?`（默认 1）、`pageSize?`（默认 20，上限 100）。

- tags 不在标签库 → 400 `INVALID_TAG`；page 越界 → 空 data + total 不变。
- 恒有过滤：`isActive: true` 且未过期。
- 响应 `data: JobListItem[]`：

```ts
type JobListItem = {
  id: number; title: string; slug: string;
  salaryMin: number | null; salaryMax: number | null;
  location: string; isRemote: boolean;
  category: "tech" | "nontech"; jobType: string;
  tags: string[]; postedAt: string;
  company: { id: number; name: string; slug: string; logoUrl: string | null };
};
```

### 5.2 GET /api/jobs/:id — 职位详情

公开（仅 isActive 且未过期）。响应 `{ data: JobDetail }` = JobListItem + `description`、`benefits`、`applyMethod`、`applyUrl` + company 全字段 + `similar: JobListItem[]`（同标签 ≥1 重叠，最新 5 条，排除自身）。不存在/下线/过期 → 404 `JOB_NOT_FOUND`（三态不区分）。

### 5.3 GET /api/meta — 常量与统计（新增端点）

响应：

```ts
{
  tags: string[];        // 40 个技能标签（TagFilter 数据源）
  locations: string[];   // 地点标签（含 "Remote"）
  industries: string[];  // 20 个行业（M2 消费，先给）
  benefits: string[];    // 福利库（详情页展示对照用，seed 同源）
  totalJobs: number;     // 可见职位总数
  totalCompanies: number;
}
```

目的：前端筛选标签库单一数据源，不复制 constants。

## 6. 前端页面规格

内容与 PRD-frontend §5.1–5.3 一致（表格 5 列、标签多选、分页 20/页、无结果空态、详情 Markdown 渲染 + 相似职位 + 404），差异仅在数据获取：

- **数据流**：页面为 Server Component，渲染时 `apiFetch()` 调 backend；筛选/分页是 `<Link>` 跳新 URL（URL 即状态），新请求 SSR 重渲染。
- **加载体验**：App Router `loading.tsx` —— 路由切换期间显示霓虹骨架屏（shimmer）。
- **首屏统计**：首页顶部「共 N 个 Web3 职位，来自 M 家公司」来自 `/api/meta`。
- **apiFetch**：`lib/api.ts`，读 `BACKEND_URL`，拼 `/api` 前缀；非 2xx 抛 `{ code, message }`；列表页后端不可用 → 错误空态；详情页 404 → `notFound()`。
- M1 详情页不渲染收藏/申请按钮（沿用旧计划偏差 #2，M3 启用）。

## 7. Crypto 视觉系统（霓虹绿终端风）

信息架构不变，仅升级视觉层。色板在原 token 上兼容扩展（PRD-frontend §2.1 值全部保留）：

| Token | 值 | 用途 |
|-------|-----|------|
| `bg` | `#0B0F17` | 页面背景（不变） |
| `primary` | `#22C55E` | 主色（不变） |
| `neon` | `#22C55E → #4ADE80` 渐变 | 按钮/高亮渐变 |
| `cyan` | `#22D3EE` | 辅助渐变色（标题渐变、光晕） |
| 其余 token | 原值不变 | surface/card/border/text/muted/link/danger/warning |

| 层 | 方案 |
|----|------|
| 背景 | `GridBackground` 组件：CSS 网格线（低透明度）+ 2–3 团绿/青 radial 光晕，固定不随滚动 |
| Logo/Header | 等宽字体 + 光标闪烁 `▌` 动效；Logo 绿色辉光（text-shadow） |
| 标题 | 渐变文字（绿→青）+ 辉光；数字（薪资/统计）用 `ui-monospace` 等宽字体栈 |
| 卡片/表格行 | hover：绿色霓虹描边 + 外发光（box-shadow rgba(34,197,94,.25)）+ 轻微上浮 |
| 标签 chips | 圆角胶囊；选中态绿色实底 + 深色字 + 辉光；hover 描边提亮 |
| 骨架屏 | shimmer 渐变扫过 + 绿色微光 |
| 按钮 | 主按钮绿→亮绿渐变 + hover 辉光 |
| 约束 | 不引外部字体/CDN（PRD 原则 #6）；动效纯 CSS（keyframes），无动画库 |

## 8. 错误处理

- backend：zod 失败 → 400 `VALIDATION_ERROR`；资源不可见 → 404 `JOB_NOT_FOUND`；未知异常 → 500 `INTERNAL` + console.error。错误中间件统一输出 `{ error: { code, message } }`。
- frontend：`apiFetch` 非 2xx 抛 `{ code, message }`；列表页 → 错误空态（含重试提示）；详情页 404 → `notFound()`。

## 9. 测试策略（TDD，用例沿用旧计划）

- backend：`search.test.ts`（buildJobWhere 全组合 + parseJobListParams 非法值忽略）；supertest 冒烟（GET /api/jobs 200 + 筛选、GET /api/jobs/:id 404、GET /api/meta 200）。
- frontend：`relative-time.test.ts`、`TagFilter.test.tsx`（URL 构造/移除/展开）、`Pagination.test.tsx`（省略号/禁用态/保留 query）、`MarkdownPreview.test.tsx`（XSS 转义/渲染）。
- 页面验收：dev 双进程 curl 冒烟（统计行、筛选行、详情 404）+ `npm run build` 通过。

## 10. 偏差清单（相对三份 PRD + 旧 M1 计划）

1. **架构拆分**（用户指令，最高优先）：PRD §5.1/§5.2 的"Next.js 全栈单体"改为 frontend/backend 双目录；PRD-frontend §8 的"Server Component 直查 Prisma"改为"SSR fetch backend API"。
2. **新增 `GET /api/meta`**：PRD-backend §3 无此端点；前端标签库单一数据源，替代前端复制 constants。
3. **模块归属**：`search/slugify/constants/seed` → backend；`relative-time/markdown` → frontend（展示逻辑）。
4. **视觉升级**：PRD-frontend §2 设计语言 → 霓虹绿终端风（token 兼容扩展，无破坏）。
5. **继承旧计划既有偏差**：本机 PostgreSQL（非 Docker）；Auth.js 整体移至 M3；q 对 tags 匹配简化为 `hasSome` 精确；相对时间 ≥365d 显示「X 年前」；M1 详情页不渲染收藏/申请按钮。

## 11. 验收标准（M1）

- 根目录 `npm run dev` 一键起两进程；backend `npm run seed` 幂等重建 100 公司 / 800 职位
- 三页可用：搜索 / 标签筛选 / 地点筛选 / 分页 / 统计 / 详情 / 相似职位 / 404
- 霓虹绿终端风落地：网格背景、辉光 hover、骨架屏、等宽数字、光标 Logo
- backend + frontend `npm test` 全绿；`npm run build` 通过
- README 说明双目录结构与运行方式
