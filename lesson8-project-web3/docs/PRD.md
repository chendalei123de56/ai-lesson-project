# Web3 职位聚合平台 PRD（复刻 web3.career 标准版）

- 日期：2026-08-31
- 项目：lesson8-project-web3
- 状态：已获用户确认；详细规格见 `docs/PRD-frontend.md`（前端）与 `docs/PRD-backend.md`（后端）
- 定位：课程项目 / 全栈练手项目（前端 + 后端完整功能）

## 1. 项目概述

### 1.1 背景与目标

复刻 [web3.career](https://web3.career/) —— 全球最大的 Web3 职位聚合平台 —— 的**标准版**：包含职位浏览/搜索、职位详情、发布职位、公司页、薪资页、用户体系（求职者档案 + 公司账号）、收藏与申请功能。目标是产出一个前后端完整、可本地运行、数据逼真的全栈 Web 应用。

### 1.2 复刻对象调研结论（摘要）

原站核心特征（2026-08 实测抓取）：

- **商业模式**：求职者免费（免登录可申请）；招聘方付费（发职位 / 套餐 / 广告 / API）。2025 年被 Bondex Network 收购，整合人才库。
- **内容规模**：宣称 4 万 + 职位、7000 + 公司（持续变化）。
- **职位列表页**：搜索框 + 地点筛选（默认 Remote）+ 约 55 个技能/职能标签（ai、solidity、rust、defi、nft、marketing…）；职位卡片含 Logo、职位名、公司、相对发布时间、地点、薪资区间、标签；分页 + 内嵌精选职位详情。
- **职位详情页**：标题/公司/薪资（标注 estimated）/地点/时间；长文描述（公司介绍、职责、要求、福利）；Apply Now（外链跳转）；Join talent pool（引流 Bondex）；相似职位 10 条；推荐候选人；防诈骗提示。
- **公司列表**：Top 100 表格（排名、Logo、公司、行业、职位数、平均年薪、最近发布），按职位数降序；行业标签筛选；另有 top-growing 排行。
- **公司详情**：简介、官网、技术栈 + 该公司职位表格。
- **薪资页**：按职位类型 / 资历 / 地点 / 国家的薪资表（Avg/Min/Max），月度趋势数据、每月新增职位数、每职位平均申请人数、带薪资的职位列表。
- **候选人档案**（@username）：头像、头衔、简介、经验年限、期望年薪/时薪、国籍/所在地、工作经历、技能标签、外部链接（Twitter/GitHub/Telegram/LinkedIn/网站）。
- **SEO 页面群**：页脚数百个按技术栈/城市/地区/角色细分的内链页面。
- **界面语言**：英文。

### 1.3 本复刻的范围决策（已与用户确认）

| 决策项 | 结论 |
|--------|------|
| 功能范围 | **标准版**（见 §1.4） |
| 技术栈 | Next.js 全栈（App Router + PostgreSQL + Prisma） |
| 数据策略 | seed 脚本生成模拟数据（约 100 公司 / 800 职位 / 薪资统计） |
| 界面语言 | **中文界面**；技能标签保留英文原文（领域术语） |

### 1.4 范围

**标准版包含（v1 必做）：**

1. 职位列表页（首页 / 远程）：搜索、技能标签筛选、地点筛选、分页、职位卡片、职位统计
2. 职位详情页：完整描述、相似职位、收藏 / 申请
3. 发布职位（公司账号）：表单、编辑、下线、删除
4. 公司列表页（Top N 表格）+ 公司详情页（简介 + 该公司职位）
5. 薪资页：按职位类型 / 资历 / 地点的薪资表 + 月度趋势 + 带薪资的职位列表
6. 用户体系：注册 / 登录（邮箱 + 密码）、求职者档案页（@username）、公司账号
7. 收藏职位、申请职位（站内申请 + 申请记录 + 公司端查看申请）
8. 轻量管理后台：用户 / 职位 / 公司管理（收尾里程碑）

**明确不做（防范围蔓延）：**

- 付费发布职位、套餐、广告位、API 服务
- 学习资源库（Learn）、实习 / 入门专属板块
- SEO 页面群（按城市 / 地区 / 角色生成的数百落地页）
- 中英双语（i18n）
- **Web3 钱包功能**（用户已明确排除）：连接钱包、签名、链上身份/验证、加密支付——本复刻是常规 Web 应用，"Web3"仅作为行业领域名称，不含任何链上能力
- Bondex 人才库对接
- 邮件通知、站内信、简历上传与解析
- 移动端 App

### 1.5 验收标准（总体）

- 完整跑通两条核心链路：
  - **求职者**：注册 → 浏览/搜索职位 → 查看详情 → 收藏 → 申请 → 在我的申请中看到记录
  - **招聘方**：注册公司账号 → 完善公司资料 → 发布职位 → 在职位管理页编辑/下线 → 查看收到的申请
- 游客无需登录可浏览全部职位与公司内容（SEO 友好）
- seed 数据量级：≥100 公司、≥800 职位、薪资统计 ≥50 行，数据互相一致（公司职位数 = 该公司 active 职位数，薪资表与职位数据同源）
- 全部页面响应式可用；核心逻辑有单元测试（vitest）

## 2. 用户角色与核心场景

### 2.1 角色

| 角色 | 说明 | 权限 |
|------|------|------|
| 游客（未登录） | 浏览职位 / 公司 / 薪资 | 只读 |
| 求职者（candidate） | 浏览 + 收藏 + 申请 + 维护个人档案 | 本人数据读写 |
| 招聘方（company） | 发布 / 管理职位、查看申请 | 本公司职位读写 |
| 管理员（admin） | 管理后台 | 用户 / 职位 / 公司管理 |

### 2.2 核心用户故事

1. 作为求职者，我可以按技能标签（solidity、rust、defi…）和地点筛选职位，快速找到感兴趣的岗位。
2. 作为求职者，我可以查看职位详情（职责、要求、薪资、福利），并**收藏**以便之后再看。
3. 作为求职者，我可以**申请**职位（填写求职备注），并在"我的申请"里跟踪状态。
4. 作为求职者，我可以创建公开档案（@username），展示经历与技能，并附上外部链接。
5. 作为招聘方，我可以发布职位（职位名、薪资、地点、描述、标签），随时编辑或下线。
6. 作为招聘方，我可以查看收到的申请列表及求职者档案。
7. 作为管理员，我可以下架违规职位、停用用户。
8. 作为游客，我可以不登录浏览全部内容并阅读职位详情。

## 3. 功能需求

### 3.1 职位列表页（首页 + /remote-jobs）

**页面要素**（对齐原站）：

- 顶部标语 + 职位统计：`共 {N} 个 Web3 职位，来自 {M} 家公司`
- 搜索框：按职位名 / 技能 / 公司名搜索（即时可提交）
- 地点筛选：标签组；Remote（默认选中）+ 主要城市/地区（San Francisco、New York、London、Berlin、Dubai、Singapore、Asia、Europe、US…），多选
- 类别筛选：全部职位 / 技术职位 / 非技术职位（对齐原站 non tech 标签）
- 技能标签组：约 40 个标签（ai、analyst、backend、bitcoin、blockchain、cto、dao、data science、defi、design、devops、front end、full stack、gaming、golang、java、javascript、marketing、mobile、nft、node、product manager、react、remote、research、rust、sales、smart contract、solana、solidity、web3js…），多选，点击即筛选；提供"显示更多"展开
- 列表视图：**表格 5 列** —— 职位与公司（职位名 + 公司名链接，含 Logo）、发布时间（相对时间 8h/1d/2d…）、地点、薪资区间、标签（可点击继续筛选）
- 统计行：`共找到 {n} 个职位`
- 分页：每页 20 条，底部 `‹ Prev 1 … Next ›`
- 无结果态：显示"未找到匹配职位"与清除筛选按钮
- 空筛选态：默认展示最新职位（按发布时间倒序）

**筛选逻辑**：标签多选取**交集**（同一标签域内 AND），跨域（地点 × 标签 × 搜索词）AND；标签与地点可通过 URL 反映（`/remote-jobs/solidity/` 风格或 query 参数，见 §6 API 设计）。

### 3.2 职位详情页

**信息区**：职位名、公司名（链接公司页）、薪资区间（标注"估算"）、地点、发布时间、职位类型（全职/兼职/实习/合同）、技能标签。

**描述区**（富文本或结构化区块，seed 数据用模板生成）：公司介绍 → 职位职责（列表）→ 任职要求（列表）→ 加分项 → 福利（Perks）。

**操作区**：

- **申请**：未登录 → 弹窗提示登录；求职者已登录 → 申请弹窗/页（求职备注 textarea，可选填）+ 提交；已申请 → 按钮置灰显示"已申请"
- **收藏**：图标按钮切换；未登录提示登录
- 申请方式为外部链接的职位（seed 部分数据）→ 按钮直接外链跳转（新窗口）

**其他区块**：相似职位（同技能标签 ≥1 的重叠，取 5 条，排除自身）；本公司其他职位（如有）；底部返回列表。

### 3.3 发布 / 管理职位（公司端）

**表单字段**：

| 字段 | 必填 | 说明 |
|------|------|------|
| 职位名称 | ✅ | 如"Senior Solidity Engineer" |
| 地点 | ✅ | 文本；可选"远程" |
| 是否远程 | ✅ | 开关 |
| 职位类型 | ✅ | 全职 / 兼职 / 实习 / 合同 |
| 薪资下限 / 上限（USD/年） | ✅ | 数字，k 为单位存储；上限 ≥ 下限 |
| 类别 | ✅ | tech / non-tech |
| 技能标签 | ✅ | 从标签库多选 2-8 个 |
| 职位描述 | ✅ | Markdown 编辑器（简单 textarea + 预览） |
| 福利 | 否 | 多选：401(k)、带薪休假、加密货币支付、无限假期… |
| 申请方式 | ✅ | 站内申请（默认）/ 外部链接 |
| 申请链接 | 条件必填 | 选择外部链接时必填 |

**流程**：公司账号登录 → 发布表单 → 提交即上线（标准版无审核、无支付）→ 职位管理页（列表：状态、申请数、发布/下线切换、编辑、删除确认）。

**约束**：一个公司账号可关联多个公司实体？—— **标准版简化：1 公司账号 = 1 家公司**（注册公司账号时创建公司档案）。同一账号只能管理本公司职位。

### 3.4 公司列表页 + 公司详情页

**列表页**（对齐原站 Top Web3 Companies）：

- 表格 6 列：排名、公司（名 + Logo）、行业标签、职位数、平均年薪、最近发布职位时间（相对）
- 排序：按职位数降序（Top 100）
- 行业标签筛选：约 20 个行业标签（exchange、defi、gaming、nft、wallet、infrastructure、data…），点击筛选
- 展示"共 {N} 家公司"

**详情页**：公司头部（Logo、名称、行业、规模、所在地、官网链接、简介）→ 该公司职位表格（复用列表组件）→ 公司平均薪资摘要（如有数据）。

### 3.5 薪资页（/salaries）

- **按职位类型表**：Position / Avg / Min / Max（约 40 行：Solidity Developer、Rust Developer、Backend Developer、Frontend Developer、Smart Contract Engineer、Product Manager、Community Manager、Designer…）
- **按资历表**：Junior / Mid / Senior / Lead / CTO
- **按地点表**：主要城市 / 地区（约 20 行）
- **月度趋势**：近 12 个月平均薪资折线（简单 SVG 或表格；数据来自 SalaryTrend 表）
- **最新职位（带薪资）**：复用职位列表组件，仅显示有薪资的职位
- 数据来源：seed 聚合（保证与职位数据一致）

### 3.6 用户体系

**注册 / 登录**：邮箱 + 密码（bcrypt 哈希），Auth.js（Auth.js v5）session；注册时选择身份：**求职者** 或 **招聘方**。

- 求职者注册 → 引导创建档案（可跳过，之后补全）
- 招聘方注册 → 引导创建公司档案（公司名必填，之后可编辑）

**求职者档案页（@username）**：

- 公开可见：头像、头衔、一句话简介、经验年限、期望年薪、期望时薪、国籍/所在地、工作经历（公司/职位/起止年份/描述，多条）、技能标签、外部链接（网站/Twitter/GitHub/Telegram/LinkedIn）
- 编辑：仅本人
- 注册后获得 `@用户名` 标识（用户名唯一，规则：小写字母数字下划线，3-20 字符）

**我的收藏**：收藏列表（职位卡片 + 取消收藏）；**我的申请**：申请记录（职位、公司、时间、状态 + 撤消申请）。

### 3.7 管理后台（轻量）

- 入口：仅 admin 角色；路径 `/admin`
- 功能：用户列表（停用/启用）、职位列表（下架/恢复/删除）、公司列表（编辑/删除）、职位申请概览统计
- 不实现：报表图表、权限细分、操作审计

### 3.8 全局导航与页脚

- 导航：Logo（首页）｜ 职位（下拉：全部职位 / 远程职位 / 职位类型）｜ 公司 ｜ 薪资 ｜ 登录 ｜ 发布职位（高亮按钮）｜ 注册
- 登录后导航：我的收藏 / 我的申请（求职者）、我的职位（公司）、我的档案、退出
- 页脚：简化版链接组（关于、FAQ、隐私、条款、联系）+ 版权（课程项目声明）

## 4. 数据模型

```
User ──1:1── Company
  │
  │1:1
CandidateProfile ──1:N── WorkHistory
  │
  │1:N
SavedJob ──N:1── Job ──N:1── Company
Application ──N:1── Job
  │
  └─N:1─ CandidateProfile/User
SalaryStat（职位类型/资历/地点 三类）
SalaryTrend（月度）
Tag（技能标签库，Job 多对多）
```

**User**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int PK | |
| email | String 唯一 | |
| passwordHash | String | bcrypt |
| role | Enum | candidate / company / admin |
| username | String 唯一 | 求职者 @ 标识；公司账号无 |
| status | Enum | active / disabled |
| createdAt / updatedAt | DateTime | |

**Company**（1 公司账号 = 1 公司）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int PK | |
| userId | Int FK 唯一 | 关联的招聘方账号 |
| name / slug | String 唯一 | slug 用于 URL |
| logoUrl | String? | |
| description | Text | 公司简介 |
| website | String? | |
| industry | String? | 行业标签 |
| size | String? | 公司规模（1-10 / 10-50 / 50-200 / 200+） |
| location | String? | 总部所在地 |
| techStack | String[] | 技术栈标签 |

**Job**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int PK | |
| companyId | Int FK | |
| title | String | |
| slug | String | URL 用 |
| description | Text（Markdown） | |
| salaryMin / salaryMax | Int? | USD 年薪（k 为单位存储） |
| location | String | 如 "Remote" / "New York, US" |
| isRemote | Boolean | |
| jobType | Enum | fulltime / parttime / internship / contract |
| category | Enum | tech / non-tech |
| tags | String[] | 技能标签 |
| benefits | String[] | 福利 |
| applyMethod | Enum | internal / external |
| applyUrl | String? | 外链申请 |
| isActive | Boolean | 上线 / 下线 |
| postedAt | DateTime | 发布（展示）时间 |
| expiredAt | DateTime? | 过期时间 |

**CandidateProfile**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int PK | |
| userId | Int FK 唯一 | |
| title | String? | 头衔，如 "Senior Solidity Engineer" |
| avatarUrl | String? | |
| bio | Text? | 简介 |
| experienceYears | Int? | |
| expectedSalary / expectedHourlyRate | Int? | USD |
| nationality / location | String? | |
| skills | String[] | |
| links | Json? | {website, twitter, github, telegram, linkedin} |

**WorkHistory**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int PK | |
| profileId | Int FK | |
| company | String | |
| role | String | |
| startYear / endYear | Int | |
| description | Text? | |

**Application**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int PK | |
| jobId | Int FK | |
| userId | Int FK | 求职者 |
| note | Text? | 求职备注 |
| status | Enum | applied / withdrawn（申请后公司可查看，不实现多状态流转） |
| createdAt | DateTime | |

**SavedJob**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int PK | |
| userId | Int FK | |
| jobId | Int FK | |
| createdAt | DateTime | |
| （userId, jobId） | 唯一索引 | 防重复收藏 |

**SalaryStat**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int PK | |
| category | Enum | position / seniority / location |
| name | String | 如 "Solidity Developer" / "Senior" / "North America" |
| avg / min / max | Int | USD 年薪（k） |
| updatedAt | DateTime | |

**SalaryTrend**

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int PK | |
| name | String | 如 "Web3 Developer" |
| month | DateTime | 月度 |
| avgSalary | Int | |

## 5. 技术架构

### 5.1 技术选型

| 层 | 选择 | 理由 |
|----|------|------|
| 框架 | Next.js 15 App Router + TypeScript | 前后端一体，SSR 利于 SEO（原站即 SEO 重站） |
| 样式 | Tailwind CSS | 快速还原表格/卡片布局 |
| 数据库 | PostgreSQL（本地 docker 或直接安装） | |
| ORM | Prisma | schema 即文档，seed 方便 |
| 认证 | Auth.js v5（Credentials + 数据库 session） | 邮箱密码登录；三角色 |
| 校验 | zod | 表单/API 入参校验 |
| 测试 | vitest + React Testing Library | 核心逻辑 + 组件 |
| 部署 | 本地开发运行（npm run dev）；提供 docker-compose（PG） | 课程项目 |

### 5.2 目录结构

```
lesson8-project-web3/
  prisma/
    schema.prisma
    seed.ts                # 数据生成脚本
  src/
    app/                   # App Router 页面
      page.tsx             # 首页（职位列表）
      remote-jobs/page.tsx
      jobs/[id]/page.tsx   # 职位详情
      companies/page.tsx
      companies/[slug]/page.tsx
      salaries/page.tsx
      profile/[username]/page.tsx   # 求职者公开档案
      post-a-job/page.tsx           # 发布职位（公司）
      my-jobs/page.tsx              # 职位管理（公司）
      saved-jobs/page.tsx           # 收藏（求职者）
      my-applications/page.tsx      # 申请记录（求职者）
      admin/page.tsx                # 管理后台
      login/page.tsx
      register/page.tsx
      api/                   # Route Handlers（REST）
        jobs/route.ts
        jobs/[id]/route.ts
        companies/route.ts
        companies/[slug]/route.ts
        salaries/route.ts
        profile/route.ts
        applications/route.ts
        saved-jobs/route.ts
    components/
      JobTable.tsx           # 职位表格（多处复用）
      JobCard.tsx
      TagFilter.tsx
      LocationFilter.tsx
      Pagination.tsx
      SalaryTables.tsx
      ApplyDialog.tsx
      AuthButtons.tsx
    lib/
      db.ts
      auth.ts                # Auth.js 配置
      validators.ts          # zod schemas
      salary.ts              # 薪资聚合查询
      search.ts              # 筛选查询构造
    types/
  tests/                     # 单元测试
  package.json
  README.md
```

### 5.3 关键设计决策

1. **筛选查询集中化**：`lib/search.ts` 统一构造 Prisma where（搜索词、标签交集、地点、远程、分页），服务端组件与 API 共用，保证列表页 SSR 与接口行为一致。
2. **列表页 SSR**：职位/公司列表用 Server Component 直查数据库渲染；筛选交互走 `<Link>` + URL 状态（利于分享与 SEO），不做客户端状态。
3. **全文搜索**：数据量（约 800 条）用 `contains` + 小写匹配即可，不引入 PG tsvector / 外部搜索服务（标注：数据量级上来后可换）。
4. **薪资一致性**：薪资页表格由 `lib/salary.ts` 从 Job 表聚合生成（同一查询逻辑被页面与 seed 复用），避免两处数据漂移；SalaryTrend 由 seed 生成历史曲线。
5. **权限守卫**：API 层统一 `requireRole(role)` 助手；公司只能操作 `companyId` 为本公司的职位（查询强制携带，不信任客户端传参）。
6. **相对时间**：`8h / 1d / 2d` 由 postedAt 计算，客户端组件或服务端统一工具函数。
7. **URL 设计**：列表页即首页 `/`，筛选走 query 参数（`/?tag=solidity&tag=rust&location=remote&category=tech&q=...`）；`/remote-jobs` 是 `/` 的语义化别名（内部强制 location=remote，复用同一查询逻辑）。

### 5.4 认证流程

- 注册：邮箱 + 密码 + 身份（求职者/招聘方）→ 创建 User（bcrypt）→ 求职者可选创建档案；招聘方必须创建 Company（公司名等）
- 登录：Credentials provider，session 存 userId/role
- 游客可访问全部 GET 页面；POST/PATCH/DELETE API 与"我的"页面需登录

## 6. API 设计（REST）

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | /api/jobs | 公开 | 列表：q、tag[]、location、remote、page、pageSize、sort |
| GET | /api/jobs/[id] | 公开 | 详情（含 company、tags） |
| POST | /api/jobs | 公司 | 发布职位（zod 校验） |
| PATCH | /api/jobs/[id] | 本公司 | 更新（含 isActive 切换） |
| DELETE | /api/jobs/[id] | 本公司 | 删除 |
| GET | /api/companies | 公开 | 列表：industry、sort（jobsCount 降序） |
| GET | /api/companies/[slug] | 公开 | 详情 + 职位列表 |
| GET | /api/salaries | 公开 | 三类表格 + 趋势 + 最新职位 |
| POST | /api/jobs/[id]/apply | 求职者 | 申请（note 可空） |
| GET | /api/my/applications | 求职者 | 我的申请 |
| DELETE | /api/applications/[id] | 本人 | 撤消申请 |
| GET | /api/my/saved-jobs | 求职者 | 我的收藏 |
| POST | /api/jobs/[id]/save | 求职者 | 收藏 / 取消收藏（toggle） |
| GET / PATCH | /api/profile | 求职者 | 我的档案读写 |
| GET / PATCH | /api/company-profile | 公司 | 公司档案读写 |
| GET | /api/admin/users·jobs·companies | admin | 管理列表 |
| PATCH | /api/admin/users/[id]、/api/admin/jobs/[id] | admin | 停用/下架等 |

统一响应：`{ data }` 或 `{ error: { code, message } }`；列表返回 `{ data, total, page, pageSize }`。

## 7. 非功能需求

- **性能**：列表页首屏 SSR < 500ms（本地环境）；分页 20 条/页；API 均 < 200ms
- **安全**：密码 bcrypt（cost 12）；Auth.js CSRF 保护；API 角色校验；公司资源隔离；用户输入 zod 校验 + Markdown 渲染转义（防 XSS）
- **SEO**：语义化 HTML；每个职位/公司详情页设置 title/description meta；sitemap 静态生成（可选收尾项）
- **可访问性**：表单 label、键盘可操作筛选、按钮语义化
- **代码质量**：TypeScript strict；核心逻辑（筛选构造、薪资聚合、相对时间）单元测试覆盖
- **数据真实性**：seed 数据逼真（真实公司名 + 模板生成描述，标注非商用演示用途）

## 8. 数据策略（seed 脚本）

`prisma/seed.ts`，幂等（先清空再写入），生成：

1. **技能标签库**：约 40 个（§3.1 清单）
2. **公司 100 家**：真实知名 Web3 公司名（Binance、Coinbase、Consensys、Uniswap、OpenSea、Solana Foundation、Chainlink…）+ 少数虚构公司；字段：行业（约 20 类）、规模、所在地、简介（模板拼接）、官网、技术栈 2-6 个。Logo：暂用占位（首字母/emoji），不引外部图片。
3. **职位 800 条**：
   - 标题模板：`{资历前缀 0-20%} {角色} {领域}`——角色池（Solidity/Rust/Backend/Frontend/Full-Stack Engineer、Smart Contract Developer、Product Manager、Community Manager、Marketing Manager、UX Designer、Data Analyst、DevOps…），资历池（Junior/Mid/Senior/Lead/CTO/Head of）
   - 薪资分布：按资历 × 角色区间（Junior 40-80k、Mid 70-120k、Senior 100-180k、Lead 140-220k、CTO/Head 180-350k，非技术岗整体降 20-30%），上下限 = 均值 ± 15-25%
   - 地点：70% Remote；其余分布在 15 个主要城市/地区（San Francisco、New York、London、Berlin、Dubai、Singapore、Hong Kong、Asia、Europe、US…）
   - 标签 3-8 个（与标题技术栈强相关）；福利 1-4 项
   - 描述：区块模板（公司介绍/职责/要求/加分项/福利），每块从素材池随机组合，Markdown 格式
   - 发布时间：近 90 天随机（幂等需固定随机种子）；约 5% 过期（isActive=true 但 expiredAt 已过，列表过滤）
   - 申请方式：90% 站内、10% 外链
4. **薪资统计**：从职位聚合（`lib/salary.ts` 同逻辑）写入 SalaryStat（position ~40 行 / seniority 5 行 / location ~20 行）；SalaryTrend 生成 2025-09 ~ 2026-08 12 个月曲线（均值平稳 + 小幅波动，固定种子）
5. **演示账号**（PRD 附录注明，README 列出）：
   - `candidate@demo.com` / demo1234 —— 求职者，带完整档案与若干申请/收藏
   - `company@demo.com` / demo1234 —— 招聘方，带 5 个已发布职位
   - `admin@demo.com` / demo1234 —— 管理员

**固定随机种子**：seed 使用确定性随机（如 mulberry32 自实现，避免依赖），保证每次重建数据一致、可回归测试。

## 9. 里程碑

### M1 数据层 + 职位列表（核心骨架）
- 脚手架：Next.js + TS + Tailwind + Prisma + PG + Auth.js 基础配置
- schema.prisma 全部表 + 首版 seed（公司/职位/标签）
- `lib/search.ts` 筛选查询 + 单元测试
- 首页职位列表（搜索、标签、地点、分页、统计）+ `/remote-jobs`
- 职位详情页（静态区块渲染 + 相似职位）
- 验收：列表/筛选/分页/详情可用；seed 数据 800 职位可查

### M2 公司页 + 薪资页
- 公司列表（Top 100 表格 + 行业筛选）+ 公司详情
- 薪资页（三类表格 + 趋势 + 最新职位）
- `lib/salary.ts` 聚合逻辑 + 单元测试
- 验收：两页数据与职位数据一致

### M3 用户体系 + 核心交互
- 注册/登录（三角色）、会话守卫
- 求职者档案（@username 公开页 + 编辑）
- 收藏 + 申请（弹窗/页 + 我的收藏/我的申请）
- 公司：发布职位表单 + 我的职位管理（编辑/下线/删除）
- 验收：§1.5 两条核心链路完整跑通

### M4 管理后台 + 打磨
- 轻量管理后台（用户/职位/公司管理）
- 测试补齐（筛选、薪资聚合、认证守卫）、组件测试抽测
- 响应式检查、SEO meta、README（运行/测试/演示账号说明）
- 验收：§1.5 全部通过

## 10. 风险与开放问题

| 风险/问题 | 应对 |
|-----------|------|
| 真实公司名 + 生成职位描述可能造成误导 | README 明确"非商用演示数据"；seed 支持 `FICTIONAL_COMPANIES=1` 环境变量切换全虚构公司名（可选实现，默认关） |
| 原站筛选是"标签间 OR 还是 AND"存在不确定性 | PRD 定死：跨域 AND、同域内多选 AND（§3.1），以本实现为准 |
| 描述富文本转义 | 渲染端用简单 Markdown 解析（自实现或轻库），先转义后渲染 |
| 数据量小导致搜索体验弱 | 种子数据加入多种大小写/别名（"solidity"、"smart contract" 等关键词混排） |
| 时间预算 | M1-M4 各自可独立验收；时间紧时 M2 薪资页可先降级为纯表格 |

## 11. 附录 A：原站调研记录

（2026-08-31 抓取，供还原时参考）

- **首页**：标语 "Browse 41,003 blockchain jobs in web3 at 7,314 projects."；搜索框 "Search web3 jobs by role, skill, or company"；地点默认 Remote；约 55 个技能标签；职位卡片 5 要素（Logo、职位名、公司、时间、地点、薪资、标签）；分页 15-20 条/页；内嵌 2 条赞助广告（WxRK "Stop applying — get discovered by hiring agents"、Metana "Get hired in web3 - JOB GUARANTEED"）；评价轮播；FAQ 折叠（6 问）；页脚 7 大链接组。
- **职位详情**：薪资标注 "estimated"；描述区块（公司介绍/Why/职责/要求/Perks）；"apply for this job" + "Apply Now"（均外链 /i/xxx）；"Join talent pool"（Bondex 登录引流）；Benefits 标签；相似职位 10 条；"Recommended Web3 Operations Experts" 推荐候选人 5 人（含期望薪资）；防诈骗提示文案。
- **公司列表**：Top 100 按职位数降序；7 列（Rank/Logo/Company/Industry/Jobs Count/Average Yearly Salary/Last Job Posted）；约 44 个行业标签；存在少量重复条目（数据质量问题，复刻中不复制该问题）。
- **薪资页**：3 张表（按职位类型 ~40 行 / 资历 5 行 / 国家 ~45 行），列 = Position/Avg/Min/Max；趋势文本列表（2021-12 起）；每月新增职位数；每职位平均申请人数；带薪资职位列表。
- **候选人档案**：头像/头衔/简介/经验年限/期望年薪/时薪/国籍/所在地/工作经历（多段）/技能标签/5 个外部链接；无站内私信。
- **商业位**：Post a Job、Buy a Bundle、Advertise、API、Hire（Bondex 人才池）。

## 12. 附录 B：演示账号与运行说明（README 内容预告）

见 §8 第 5 条。运行：`docker compose up -d`（PG）→ `npx prisma db push` → `npm run seed` → `npm run dev`。
