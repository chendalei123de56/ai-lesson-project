# Web3 职位聚合平台 · 后端 PRD

- 日期：2026-08-31
- 上游文档：`docs/PRD.md`（产品级总 PRD，§4/§5/§6 是本文件依据）
- 前端契约：`docs/PRD-frontend.md`（页面消费本文件 API）
- 定位：后端服务层详细规格——数据模型、API 契约、认证授权、业务逻辑规则、错误码、后端测试

## 1. 技术架构与分层

```
route handlers (src/app/api/**/route.ts)   ← HTTP 层：解析、校验、鉴权、响应
        │
        ▼
lib/ 业务逻辑层（纯函数，可单测）
  search.ts    筛选查询构造
  salary.ts    薪资聚合
  validators.ts  zod schemas（前后端同源）
  auth-guards.ts 权限守卫
  relative-time.ts
  seed.ts      数据生成（prisma/seed.ts 入口）
        │
        ▼
Prisma Client → PostgreSQL
```

**原则**：

1. 所有 API 入参经 `validators.ts` zod 校验，失败返回 400。
2. 路由 handler 只做 HTTP 编排；查询/聚合逻辑全部在 lib（SSR 页面与 API 共用同一函数，杜绝行为分叉）。
3. 权限守卫统一走 `auth-guards.ts`，任何资源写操作必须显式校验归属。
4. 错误统一响应 `{ error: { code, message } }`（code 见 §7）。

## 2. 数据模型（schema.prisma 规格）

枚举：

```
enum Role { candidate company admin }
enum UserStatus { active disabled }
enum JobType { fulltime parttime internship contract }
enum JobCategory { tech nontech }
enum ApplyMethod { internal external }
enum ApplicationStatus { applied withdrawn }
enum SalaryCategory { position seniority location }
```

### 2.1 User

| 字段 | 类型 | 约束 |
|------|------|------|
| id | Int | PK 自增 |
| email | String | 唯一，lowercase 存储 |
| passwordHash | String | bcrypt，长度 60 |
| role | Role | 默认 candidate |
| username | String? | 唯一；求职者注册必填；公司/管理员为 null |
| status | UserStatus | 默认 active；disabled 用户无法登录、其职位列表不展示 |
| createdAt / updatedAt | DateTime | |

索引：`(role, status)`、`username` 唯一、`email` 唯一。

### 2.2 Company

| 字段 | 类型 | 约束 |
|------|------|------|
| id | Int | PK |
| userId | Int | FK→User，**唯一**（1 公司账号 = 1 公司） |
| name | String | 唯一，2-60 字符 |
| slug | String | 唯一，由 name 生成（小写连字符） |
| logoUrl | String? | URL 校验 |
| description | Text? | ≤2000 字符 |
| website | String? | URL 校验 |
| industry | String? | 行业标签（约 20 类枚举表驱动，DB 存字符串） |
| size | String? | 1-10 / 10-50 / 50-200 / 200-1000 / 1000+ |
| location | String? | 总部 |
| techStack | String[] | 2-6 个 |
| createdAt / updatedAt | DateTime | |

索引：`industry`。

### 2.3 Job

| 字段 | 类型 | 约束 |
|------|------|------|
| id | Int | PK |
| companyId | Int | FK→Company |
| title | String | 3-60 字符 |
| slug | String | 由 title+company 生成，唯一（含 id 后缀防冲突） |
| description | Text | Markdown，≥100 字符 |
| salaryMin / salaryMax | Int? | 单位 k USD/年，10-500 |
| location | String | 1-60 字符 |
| isRemote | Boolean | 默认 true |
| jobType | JobType | 默认 fulltime |
| category | JobCategory | 默认 tech |
| tags | String[] | 2-8 个，来自标签库 |
| benefits | String[] | 0-4 个 |
| applyMethod | ApplyMethod | 默认 internal |
| applyUrl | String? | applyMethod=external 时必填 |
| isActive | Boolean | 默认 true（下架 = false） |
| postedAt | DateTime | 默认创建时间（seed 可回填） |
| expiredAt | DateTime? | 过期后列表不展示 |

索引：`(isActive, postedAt DESC)`、`companyId`、`category`、`isRemote`；tags 为数组（Prisma String[] → PG text[]，IN 查询走数组包含，数据量小不建 GIN）。

**查询过滤规则（isActive 语义）**：列表查询 `where: { isActive: true, AND: [{ OR: [{ expiredAt: null }, { expiredAt: { gt: now } }] }] }`；`isActive=false` 的职位仅公司端与管理后台可见。

### 2.4 CandidateProfile

| 字段 | 类型 | 约束 |
|------|------|------|
| id | Int | PK |
| userId | Int | FK→User，唯一 |
| title / avatarUrl / bio | String? / String? / Text? | bio ≤1000；avatarUrl URL 校验 |
| experienceYears | Int? | 0-50 |
| expectedSalary / expectedHourlyRate | Int? | k USD |
| nationality / location | String? | |
| skills | String[] | 最多 15 个 |
| links | Json? | `{ website?, twitter?, github?, telegram?, linkedin? }` 各字段 URL 校验 |
| createdAt / updatedAt | DateTime | |

### 2.5 WorkHistory

| 字段 | 类型 | 约束 |
|------|------|------|
| id | Int | PK |
| profileId | Int | FK→CandidateProfile |
| company | String | ≤60 |
| role | String | ≤60 |
| startYear / endYear | Int | 1980-2026；endYear ≥ startYear |
| description | Text? | ≤500 |

索引：`profileId`。删除 profile 时级联删除（onDelete: Cascade）。

### 2.6 Application

| 字段 | 类型 | 约束 |
|------|------|------|
| id | Int | PK |
| jobId | Int | FK→Job |
| userId | Int | FK→User（求职者） |
| note | String? | ≤500 |
| status | ApplicationStatus | 默认 applied |
| createdAt | DateTime | |

索引/约束：`(jobId, userId)` **唯一**（防重复申请）；`userId`；`jobId`。

### 2.7 SavedJob

| 字段 | 类型 | 约束 |
|------|------|------|
| id | Int | PK |
| userId | Int | FK→User |
| jobId | Int | FK→Job |
| createdAt | DateTime | |

索引/约束：`(userId, jobId)` 唯一。

### 2.8 SalaryStat

| 字段 | 类型 | 约束 |
|------|------|------|
| id | Int | PK |
| category | SalaryCategory | |
| name | String | 如 "Solidity Developer" / "Senior" / "North America" |
| avg / min / max | Int | k USD |
| updatedAt | DateTime | |

索引：`(category, name)` 唯一。

### 2.9 SalaryTrend

| 字段 | 类型 | 约束 |
|------|------|------|
| id | Int | PK |
| name | String | 默认 "Web3 Developer" |
| month | DateTime | 月度（每月 1 日 0 点） |
| avgSalary | Int | k USD |

索引：`(name, month)` 唯一。

## 3. API 契约

公共约定：GET 列表均支持 `page`（默认 1）、`pageSize`（默认 20，最大 100）；响应 `{ data, total, page, pageSize }`；错误 `{ error: { code, message } }`。所有 POST/PATCH body 过 zod。

### 3.1 GET /api/jobs — 职位列表

**权限**：公开。**Query**：

| 参数 | 类型 | 说明 |
|------|------|------|
| q | string? | 职位名/标签/公司名模糊匹配（不区分大小写） |
| tags | string[]（重复参数） | 技能标签多选，**AND** 交集 |
| location | string[] | 地点多选，OR；`remote` 视为 isRemote=true |
| category | `tech`\|`nontech`? | |
| remote | `1`? | 强制远程 |
| sort | `newest`（默认） | 仅此一档，占位保留 |

**响应** `data: JobListItem[]`：

```ts
type JobListItem = {
  id: number; title: string; slug: string;
  salaryMin: number | null; salaryMax: number | null;
  location: string; isRemote: boolean;
  category: "tech" | "nontech"; jobType: string;
  tags: string[]; postedAt: string;
  company: { id: number; name: string; slug: string; logoUrl: string | null };
}
```

**边界**：tags 任一无效（不在标签库）→ 400 `INVALID_TAG`；page 越界 → 空 data + total 不变；职位数 0 → `{data: [], total: 0}`。

### 3.2 GET /api/jobs/[id] — 职位详情

**权限**：公开（仅 isActive 且未过期）。**响应**：`{ data: JobDetail }`（= JobListItem + description、benefits、applyMethod、applyUrl、company 全字段 + 当前用户 saved/已申请 标记，未登录为 null）。

**错误**：404 `JOB_NOT_FOUND`（含已下线/过期/不存在三态，不区分响应）。

### 3.3 POST /api/jobs — 发布职位

**权限**：company。**Body**（zod `createJobSchema`）：

```ts
{
  title: string;            // 3-60
  location: string;         // 1-60
  isRemote: boolean;
  jobType: JobType;
  salaryMin: number;        // 10-500
  salaryMax: number;        // ≥ salaryMin
  category: "tech" | "nontech";
  tags: string[];           // 2-8，须在标签库
  description: string;      // ≥100
  benefits?: string[];
  applyMethod: "internal" | "external";
  applyUrl?: string;        // external 时必填，URL 校验
}
```

**行为**：companyId 取自身份（session 关联的 Company），不信任 body；slug 生成（重名加后缀）。**响应** 201 `{ data: Job }`。

**错误**：401 未登录 / 403 `ROLE_REQUIRED`（非公司）/ 422 `COMPANY_PROFILE_MISSING`（公司账号异常无 Company 记录）/ 400 `VALIDATION_ERROR`。

### 3.4 PATCH /api/jobs/[id] — 更新职位

**权限**：本公司。**Body**：createJobSchema 全字段可改（含 isActive 切换需单独字段 `isActive?: boolean`，允许只传部分字段：`createJobSchema.partial().extend({ isActive: z.boolean().optional() })`）。

**错误**：401 / 403 `FORBIDDEN`（非本公司）/ 404。

### 3.5 DELETE /api/jobs/[id] — 删除职位

**权限**：本公司或 admin。级联删除关联 Application/SavedJob（Prisma onDelete: Cascade）。**响应** 204。

### 3.6 GET /api/companies — 公司列表

**Query**：`industry?`、`page/pageSize`。**排序**：active 职位数降序 → 公司名升序。**响应**：

```ts
type CompanyListItem = {
  id: number; name: string; slug: string; logoUrl: string | null;
  industry: string | null; location: string | null;
  jobsCount: number;        // active 职位数（同一查询聚合）
  avgSalary: number | null; // active 职位薪资均值（k），无薪资职位忽略
  lastJobPostedAt: string | null;
}
```

聚合用一条 `groupBy` + `_count`/`_avg`（`orderBy: { jobs: { _count: "desc" } }`），禁止 N+1。

### 3.7 GET /api/companies/[slug] — 公司详情

**响应**：`{ data: { ...company, jobs: JobListItem[], stats: { total, avgSalary } } }`。**错误**：404 `COMPANY_NOT_FOUND`。

### 3.8 GET /api/salaries — 薪资数据

**权限**：公开。**响应**：

```ts
{
  position:    SalaryRow[];   // ~40 行
  seniority:   SalaryRow[];   // 5 行
  location:    SalaryRow[];   // ~20 行
  trend:       { month: string; avgSalary: number }[];  // 近 12 个月
  latestJobs:  JobListItem[]; // 带薪资最新 5 条
}
type SalaryRow = { name: string; avg: number; min: number; max: number };
```

**聚合规则**见 §5.2（同一 `lib/salary.ts`，seed 与运行时共用）。

### 3.9 POST /api/jobs/[id]/apply — 申请职位

**权限**：candidate（登录）。**Body**：`{ note?: string }`（≤500）。

**行为**：职位须 isActive 未过期（否则 404）；重复申请 → 409 `ALREADY_APPLIED`；成功 → 201 `{ data: Application }`。

### 3.10 GET /api/my/applications — 我的申请

**权限**：candidate。**响应**：Application + job 摘要 + company 名（含已下线职位，标注 isActive）。

### 3.11 DELETE /api/applications/[id] — 撤消申请

**权限**：本人（userId 匹配）。仅 `applied` 可撤（否则 409 `INVALID_STATUS`）。**响应** 204。

### 3.12 GET /api/my/saved-jobs — 我的收藏

**权限**：candidate。**响应**：SavedJob + JobListItem 列表（职位已下线则过滤掉并保留记录）。

### 3.13 POST /api/jobs/[id]/save — 收藏/取消

**权限**：candidate。**行为**：toggle——已收藏则删除（响应 `{ saved: false }`），未收藏则创建（响应 `{ saved: true }`）。职位不存在 → 404。

### 3.14 GET/PATCH /api/profile — 我的档案

**权限**：candidate。GET 返回本人 CandidateProfile（含 WorkHistory、links）；PATCH 整体替换（workHistory 数组全量更新，事务内 delete+create）。

### 3.15 GET/PATCH /api/company-profile — 公司档案

**权限**：company。GET 返回本人 Company；PATCH 更新资料字段（name 不可改，slug 同步不变）。

### 3.16 GET /api/company-applications?jobId= — 收到的申请

**权限**：company。Query `jobId?` 过滤（必须为本公司职位，否则 403）。**响应**：Application + 求职者用户名 + 公开档案摘要（title、期望薪资、头像）。

### 3.17 管理端

| 方法 | 路径 | 行为 |
|------|------|------|
| GET | /api/admin/users | 列表（邮箱/角色/状态/注册时间），Query: role?, status?, page |
| PATCH | /api/admin/users/[id] | 停用/启用（status 切换）；不可操作自身 |
| GET | /api/admin/jobs | 全职位（含下线） |
| PATCH | /api/admin/jobs/[id] | 下架/恢复/删除（isActive 或 DELETE） |
| GET | /api/admin/companies | 全公司 + jobsCount |
| DELETE | /api/admin/companies/[id] | 删除（级联职位） |

**权限**：全部 `ROLE_ADMIN`，否则 403 `ROLE_REQUIRED`。

### 3.18 Auth（Auth.js）

- `POST /api/auth/register`：body `{ email, password, role, username?/companyName? }` → 创建 User（事务内视 role 建 Company/CandidateProfile 空壳）→ 返回 201。
- 登录/登出/session 由 Auth.js 内置端点处理（`/api/auth/[...nextauth]`），Credentials provider + 数据库 session；`disabled` 用户拒绝登录（`NO_ACTIVE_USER`）。
- `/api/auth/check-username?username=`：唯一性预检（返回 `{ available: boolean }`）。

## 4. 认证与授权

### 4.1 会话

Auth.js v5 + Prisma adapter，session 策略 `database`；session 内持久化 `userId` + `role`；每次请求经 `auth-guards.ts`：

```ts
requireAuth()            // 401 UNAUTHENTICATED
requireRole("company")   // 403 ROLE_REQUIRED
requireCompany()         // 403 COMPANY_PROFILE_MISSING（无 Company 记录）
requireOwner(resource.companyId) // 403 FORBIDDEN（非本人资源）
```

### 4.2 权限矩阵

| 操作 | 游客 | candidate | company | admin |
|------|:---:|:---:|:---:|:---:|
| GET 职位/公司/薪资/档案 | ✅ | ✅ | ✅ | ✅ |
| 申请/收藏/档案编辑 | — | ✅（本人） | — | — |
| 发布/编辑/删除职位 | — | — | ✅（本公司） | ✅ |
| 查看申请（公司侧） | — | — | ✅（本公司） | ✅ |
| 管理后台 | — | — | — | ✅ |

**资源隔离强制规则**：公司相关查询一律 `where: { companyId: sessionCompanyId }`，**永不自客户端接收 companyId 作为授权依据**（接收仅用于展示校验）。

## 5. 核心业务逻辑

### 5.1 筛选查询构造（lib/search.ts）

`buildJobWhere(input): Prisma.JobWhereInput` 规则（多条件全 AND）：

```
q         → OR: title contains(q, insensitive)
            | tags has 任一含 q 的标签
            | company.name contains(q, insensitive)
tags[]    → AND 每个 tag：tags has tag
location[]→ OR 每项：location contains(item) 或（item="remote" → isRemote=true）
remote=1  → isRemote=true
category  → category == 值
isActive=true 恒有；过期过滤恒有
```

返回 `{ where, orderBy: { postedAt: "desc" } }`。单元测试覆盖全组合（§8）。

### 5.2 薪资聚合（lib/salary.ts）

**角色池映射（position）**：职位 title 规范化匹配角色池，池外职位归 "Other"：

```
{ "Solidity Developer": /solidity/i, "Rust Developer": /rust/i,
  "Backend Developer": /(backend|back end)/i, "Frontend Developer": /(front.?end)/i,
  "Full-Stack Developer": /(full.?stack|fullstack)/i, "Smart Contract Engineer": /smart contract/i,
  "Product Manager": /product manager/i, "Community Manager": /community manager/i,
  "Marketing Manager": /marketing/i, "UX Designer": /ux|ui/i, "DevOps Engineer": /devops/i,
  "Data Analyst": /data analyst/i, "QA Engineer": /qa|quality/i, "Blockchain Engineer": /blockchain/i }
```

匹配顺序按数组序（第一命中为准）；行 = 组内 active 职位 `_avg(salaryMin/Max)` → avg=两者均值再平均，min/max = 各组最值。

**资历映射（seniority）**：title 前缀正则：`^(junior)` / `^(mid|mid-level)` / `^(senior)` / `^(lead)` / `^(cto|head of)` → Junior/Mid/Senior/Lead/CTO；无前缀归 Mid。

**地点映射（location）**：城市 → 地区表（San Francisco→North America、London→Europe、Dubai→Middle East、Singapore/Hong Kong→Asia…），Remote 不入地区统计。

**口径**：所有均值取整（k）；SalaryStat 为 seed 快照 + 页面运行时聚合双实现（seed 用同函数生成快照，页面实时聚合，保证一致；SalaryTrend 仅 seed 生成历史曲线）。

### 5.3 seed 数据生成（prisma/seed.ts）

- **确定性**：mulberry32 固定种子（默认 42，`SEED=number` 可换），保证可回归。
- **幂等**：按 FK 依赖逆序 `deleteMany`（Application→SavedJob→WorkHistory→CandidateProfile→Job→Company→User→SalaryStat/Trend）再写入。
- **数量常量**：`COMPANIES=100`、`JOBS=800`、`TAG_COUNT=40`、`INDUSTRY_COUNT=20`、`TREND_MONTHS=12`。
- **一致性自检**（seed 末尾断言，失败抛错）：
  - 公司 active 职位数 = groupBy 结果（公司列表页数据同源）
  - SalaryStat position 行数 ≥ 30；avg 均在 [min, max] 内
  - email / username / slug 无重复
  - 全部职位 description ≥100 字符、tags 2-8 个
- **演示账号**：candidate/company/admin 各一（§总 PRD §8）。

### 5.4 相对时间（lib/relative-time.ts）

```
<1 分钟 → "刚刚"；<60 分钟 → "Xm 前"；<24h → "Xh 前"；
<30d → "Xd 前"；<365d → "Xw 前"；否则 → "Y-M 前"
```

单元测试覆盖 59m/23h/29d/51w 边界。

## 6. 事务与一致性

- 注册（User + Company/CandidateProfile 创建）、档案编辑（profile + workHistory 全量替换）、删除职位（级联）均用 `prisma.$transaction`。
- 发布职位无需事务（单表写 + slug 唯一冲突重试一次，仍冲突加随机后缀）。

## 7. 错误码体系

| code | HTTP | 场景 |
|------|------|------|
| `VALIDATION_ERROR` | 400 | zod 校验失败（message 含首个字段错误文案） |
| `INVALID_TAG` | 400 | 标签不在标签库 |
| `UNAUTHENTICATED` | 401 | 未登录访问受保护资源 |
| `ROLE_REQUIRED` | 403 | 角色不符 |
| `FORBIDDEN` | 403 | 非本人资源 |
| `COMPANY_PROFILE_MISSING` | 422 | 公司账号无 Company 记录 |
| `NOT_FOUND`（细分 `JOB_NOT_FOUND`/`COMPANY_NOT_FOUND`/`PROFILE_NOT_FOUND`） | 404 | 资源不存在/不可见 |
| `ALREADY_APPLIED` | 409 | 重复申请 |
| `INVALID_STATUS` | 409 | 状态不允许该操作（如撤消已撤消的申请） |
| `DUPLICATE_EMAIL` / `DUPLICATE_USERNAME` | 409 | 注册唯一冲突 |
| `NO_ACTIVE_USER` | 401 | 账号被停用 |
| `INTERNAL` | 500 | 兜底（服务端日志记录） |

## 8. 非功能需求

- **性能**：列表/详情页 DB 查询 ≤2 条（含 include/聚合）；`pageSize` 上限 100；所有列表页有索引支撑；禁止 N+1（Prisma `include` 预载）。
- **安全**：bcrypt cost 12；Auth.js CSRF 默认开启；Markdown 服务端转义渲染（白名单标签：h1-h4/ul/ol/li/strong/em/a/code/p）；所有输出经 React 默认转义；管理操作防 `disabled` 用户。
- **数据完整性**：外键 + 唯一约束兜底；seed 一致性断言；申请/收藏唯一索引防重。
- **日志**：API 错误 console.error 记录 `{ path, code, userId?, error }`；开发模式打印 query 耗时（Prisma logging）。

## 9. 后端测试清单（vitest）

| 文件 | 覆盖点 | 边界用例 |
|------|--------|----------|
| `search.test.ts` | buildJobWhere 全组合 | q 命中 title/tag/company；tags 多选 AND；location OR + remote 特例；空输入（不产生多余条件）；过期过滤恒在 |
| `salary.test.ts` | 角色/资历/地点映射、avg/min/max 口径 | 池外 title→Other；无薪资职位忽略；空数据返回空表；资历前缀大小写 |
| `auth-guards.test.ts` | 三守卫、资源归属 | 未登录/角色不符/非本人资源各返回正确 code |
| `validators.test.ts` | createJobSchema / 注册 / 档案 schemas | 薪资 max<min；标签数超限；applyUrl 条件必填；username 正则 |
| `seed.test.ts` | 幂等、一致性断言、唯一性 | 二次运行不报错；断言全过；SEED 换种子数据不同 |
| `relative-time.test.ts` | 分档换算 | 59m/23h/29d/51w 边界 |
| `applications.test.ts`（集成，可选） | 申请/撤消/权限 | 重复申请 409；撤消非本人 403；撤消已撤消 409 |
