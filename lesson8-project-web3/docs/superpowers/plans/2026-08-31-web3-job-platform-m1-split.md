# M1 实施计划：Web3 职位平台（frontend/backend 分离 + 霓虹绿终端视觉）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 完成 M1——backend（Express 5 + Prisma：9 表 schema、seed 100 公司/800 职位、REST API 三端点）+ frontend（Next.js 15：列表/远程/详情三页，SSR 服务端 fetch 调 backend），霓虹绿终端风视觉。

**Architecture:** 双目录双进程——`frontend/`（Next.js 15 App Router，:3000）SSR 渲染时经 `apiFetch`（读 `BACKEND_URL`）调 `backend/`（Express 5 REST，:4000）→ Prisma → 本机 PostgreSQL 16。筛选状态全在 URL（`<Link>` 跳转），加载态用 App Router `loading.tsx` 骨架屏。TDD 驱动。

**Tech Stack:** frontend: Next.js 15+ (App Router, TS strict) · Tailwind CSS v4 · vitest + RTL；backend: Express 5 · zod · Prisma + PostgreSQL 16 · vitest + supertest；根目录 concurrently 一键起两进程。

**Spec:** `docs/superpowers/specs/2026-08-31-web3-job-platform-m1-split-design.md`（§3 架构/§4 目录/§5 API 契约/§6 页面/§7 视觉/§8 错误/§9 测试/§10 偏差）· 上游 `docs/PRD.md`、`docs/PRD-frontend.md`、`docs/PRD-backend.md`。旧计划 `docs/superpowers/plans/2026-08-31-web3-job-platform-m1.md` 已被本计划取代（保留 git 历史）。

## Global Constraints

- 仓库根 `/home/administrator/projects/ai-test`（git 在此层）；应用目录 `lesson8-project-web3/`。**git 命令在仓库根执行**（add 路径带 `lesson8-project-web3/` 前缀），**npm 命令在对应子目录执行**（backend 或 frontend，根目录 npm 仅用于 concurrently/一键脚本）。
- 端口：backend `4000`（`PORT` 可覆盖）；frontend `3000`；frontend `.env.local` 中 `BACKEND_URL=http://127.0.0.1:4000`。
- PostgreSQL 16 本机：连接串 `postgresql://web3jobs:web3jobs@127.0.0.1:5432/web3jobs`。**前置条件（用户已建）**：`CREATE ROLE web3jobs LOGIN PASSWORD 'web3jobs' CREATEDB; CREATE DATABASE web3jobs OWNER web3jobs;`。Task 2 Step 1 探测，失败则等待用户执行后继续。
- 界面中文；技能标签/职位名/公司名保留英文（领域术语）。
- 色板 token（spec §7）：bg `#0B0F17`、surface `#111827`、card `#1A2231`、border `#2A3447`、text `#E8EDF5`、muted `#93A1B5`、primary `#22C55E`、neon `#4ADE80`、cyan `#22D3EE`、link `#60A5FA`。
- 列表查询恒有 `isActive: true` 且未过期（`visibleWhere()`）；分页默认 20、上限 100（zod 校验，超限 400）。
- 相对时间：`<1min 刚刚 / <60min Xm 前 / <24h Xh 前 / <30d Xd 前 / <365d Xw 前 / 否则 X 年前`。
- seed：确定性随机（mulberry32，种子 42，`SEED` 环境变量可覆盖）、幂等（FK 逆序 deleteMany）、100 公司 / 800 职位 / 40 标签 / 20 行业、末尾一致性断言。
- API 错误统一 `{ error: { code, message } }`；所有入参经 zod 校验；Express 5 异步 handler 的 rejection 自动转发错误中间件，无需手写 try/catch。
- 无 Web3 钱包/链上功能；Auth.js 整体移至 M3——M1 Header 只渲染游客版菜单，详情页**不渲染**收藏/申请按钮。
- 不引外部字体/CDN；动效纯 CSS（keyframes）。
- TDD：每个实现步骤先写失败测试、运行确认失败、再实现、运行确认通过；每个 Task 以一次 git commit 收尾。
- 数据口径：薪资单位 k USD/年，范围 10-500；职位描述 ≥100 字符；tags 2-8 个。

---

### Task 1: 根目录 + backend 脚手架（Express 5 + TS + vitest + healthz）

**Files:**
- Create: `lesson8-project-web3/package.json`（根：concurrently 一键脚本）
- Create: `lesson8-project-web3/backend/package.json`、`backend/tsconfig.json`、`backend/vitest.config.ts`、`backend/.gitignore`、`backend/.env`、`backend/.env.example`
- Create: `lesson8-project-web3/backend/src/app.ts`、`backend/src/server.ts`

**Interfaces:**
- Produces: `backend` 可 `npm run dev` 启动，`GET /healthz` 返回 `{ ok: true }`；根目录 `npm run dev:backend` 可用；`app` 从 `src/app.ts` 导出（Task 6 挂路由复用）。

- [ ] **Step 1: 创建根 package.json（一键启动脚本）**

`lesson8-project-web3/package.json`：

```json
{
  "name": "web3-jobs",
  "private": true,
  "scripts": {
    "dev": "concurrently -n backend,frontend -c green,cyan \"npm run dev:backend\" \"npm run dev:frontend\"",
    "dev:backend": "npm --prefix backend run dev",
    "dev:frontend": "npm --prefix frontend run dev",
    "seed": "npm --prefix backend run seed",
    "test": "npm --prefix backend test && npm --prefix frontend test"
  },
  "devDependencies": {
    "concurrently": "^9"
  }
}
```

（`dev:frontend` 在 Task 7 建好 frontend 前不可用，属预期；本 Task 只验证 backend 侧。）

- [ ] **Step 2: 安装根依赖与 backend 依赖**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3 && npm install
mkdir -p backend/src
cd backend && npm init -y
npm pkg set scripts.dev="tsx watch src/server.ts" scripts.start="tsx src/server.ts" scripts.build="tsc --noEmit" scripts.test="vitest run" scripts.test:watch="vitest" main="dist/server.js"
npm install express cors zod @prisma/client dotenv
npm install -D typescript tsx vitest supertest @types/express @types/cors @types/supertest @types/node prisma
```

（`@prisma/client` 在 Task 2 生成 client 前 import 会报错，本 Task 不 import。）

- [ ] **Step 3: backend 配置文件**

`backend/tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "moduleResolution": "node",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "types": ["node"]
  },
  "include": ["src", "prisma"]
}
```

`backend/vitest.config.ts`：

```ts
import "dotenv/config";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
```

（`import "dotenv/config"` 保证测试进程加载 `.env` 中的 DATABASE_URL——Task 6 的 supertest 测试直连真实库。）

`backend/.gitignore`：

```
node_modules/
.env
dist/
```

`backend/.env`（**不进 git**）与 `backend/.env.example`（进 git）内容相同：

```
DATABASE_URL="postgresql://web3jobs:web3jobs@127.0.0.1:5432/web3jobs?schema=public"
PORT=4000
```

- [ ] **Step 4: 写 app.ts 与 server.ts**

`backend/src/app.ts`：

```ts
import cors from "cors";
import express from "express";

export const app = express();

app.use(cors());
app.use(express.json());

app.get("/healthz", (_req, res) => {
  res.json({ ok: true });
});
```

`backend/src/server.ts`：

```ts
import "dotenv/config";
import { app } from "./app";

const PORT = Number(process.env.PORT ?? 4000);

app.listen(PORT, () => {
  console.log(`[backend] Web3 Jobs API listening on http://127.0.0.1:${PORT}`);
});
```

- [ ] **Step 5: 冒烟验证**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/backend
npm run dev &   # 后台
sleep 2 && curl -s http://127.0.0.1:4000/healthz
```

Expected: 输出 `{"ok":true}`。验证后停掉后台进程。

- [ ] **Step 6: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/package.json lesson8-project-web3/package-lock.json lesson8-project-web3/backend/ && git -C /home/administrator/projects/ai-test commit -m "chore: 根目录一键脚本 + backend 脚手架（Express 5 + TS + vitest）"
```

### Task 2: Prisma schema（9 表 + 6 枚举）+ 建库

**Files:**
- Create: `lesson8-project-web3/backend/prisma/schema.prisma`

**Interfaces:**
- Produces: 9 张表（User/Company/Job/CandidateProfile/WorkHistory/Application/SavedJob/SalaryStat/SalaryTrend）+ 6 个枚举，与 PRD-backend §2 逐字段一致；`@prisma/client` 可用（seed 与路由消费）。

- [ ] **Step 1: 前置——确认数据库可连**

```bash
PGPASSWORD=web3jobs psql -h 127.0.0.1 -U web3jobs -d web3jobs -c "SELECT 1"
```

Expected: 返回 1。若失败：等待用户执行 `sudo -u postgres psql -c "CREATE ROLE web3jobs LOGIN PASSWORD 'web3jobs' CREATEDB;"` 与 `CREATE DATABASE web3jobs OWNER web3jobs;`，确认后继续。

- [ ] **Step 2: 写 schema.prisma（完整内容）**

`backend/prisma/schema.prisma`：

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  candidate
  company
  admin
}

enum UserStatus {
  active
  disabled
}

enum JobType {
  fulltime
  parttime
  internship
  contract
}

enum JobCategory {
  tech
  nontech
}

enum ApplyMethod {
  internal
  external
}

enum ApplicationStatus {
  applied
  withdrawn
}

enum SalaryCategory {
  position
  seniority
  location
}

model User {
  id           Int        @id @default(autoincrement())
  email        String     @unique
  passwordHash String
  role         Role       @default(candidate)
  username     String?    @unique
  status       UserStatus @default(active)
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  company          Company?
  candidateProfile CandidateProfile?
  applications     Application[]
  savedJobs        SavedJob[]

  @@index([role, status])
}

model Company {
  id          Int       @id @default(autoincrement())
  userId      Int       @unique
  user        User      @relation(fields: [userId], references: [id])
  name        String    @unique
  slug        String    @unique
  logoUrl     String?
  description String?   @db.Text
  website     String?
  industry    String?
  size        String?
  location    String?
  techStack   String[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  jobs Job[]

  @@index([industry])
}

model Job {
  id          Int         @id @default(autoincrement())
  companyId   Int
  company     Company     @relation(fields: [companyId], references: [id], onDelete: Cascade)
  title       String
  slug        String      @unique
  description String      @db.Text
  salaryMin   Int?
  salaryMax   Int?
  location    String
  isRemote    Boolean     @default(true)
  jobType     JobType     @default(fulltime)
  category    JobCategory @default(tech)
  tags        String[]
  benefits    String[]
  applyMethod ApplyMethod @default(internal)
  applyUrl    String?
  isActive    Boolean     @default(true)
  postedAt    DateTime
  expiredAt   DateTime?
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  applications Application[]
  savedJobs    SavedJob[]

  @@index([isActive, postedAt])
  @@index([companyId])
  @@index([category])
  @@index([isRemote])
}

model CandidateProfile {
  id                 Int       @id @default(autoincrement())
  userId             Int       @unique
  user               User      @relation(fields: [userId], references: [id])
  title              String?
  avatarUrl          String?
  bio                String?   @db.Text
  experienceYears    Int?
  expectedSalary     Int?
  expectedHourlyRate Int?
  nationality        String?
  location           String?
  skills             String[]
  links              Json?
  createdAt          DateTime  @default(now())
  updatedAt          DateTime  @updatedAt

  workHistory WorkHistory[]
}

model WorkHistory {
  id          Int     @id @default(autoincrement())
  profileId   Int
  profile     CandidateProfile @relation(fields: [profileId], references: [id], onDelete: Cascade)
  company     String
  role        String
  startYear   Int
  endYear     Int
  description String? @db.Text

  @@index([profileId])
}

model Application {
  id        Int               @id @default(autoincrement())
  jobId     Int
  job       Job               @relation(fields: [jobId], references: [id], onDelete: Cascade)
  userId    Int
  user      User              @relation(fields: [userId], references: [id])
  note      String?           @db.Text
  status    ApplicationStatus @default(applied)
  createdAt DateTime          @default(now())

  @@unique([jobId, userId])
  @@index([userId])
}

model SavedJob {
  id        Int      @id @default(autoincrement())
  userId    Int
  user      User     @relation(fields: [userId], references: [id])
  jobId     Int
  job       Job      @relation(fields: [jobId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())

  @@unique([userId, jobId])
}

model SalaryStat {
  id        Int            @id @default(autoincrement())
  category  SalaryCategory
  name      String
  avg       Int
  min       Int
  max       Int
  updatedAt DateTime       @default(now())

  @@unique([category, name])
}

model SalaryTrend {
  id        Int      @id @default(autoincrement())
  name      String
  month     DateTime
  avgSalary Int

  @@unique([name, month])
}
```

- [ ] **Step 3: 建表并验证**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/backend
npx prisma db push
npx prisma generate
PGPASSWORD=web3jobs psql -h 127.0.0.1 -U web3jobs -d web3jobs -c "\dt"
```

Expected: `db push` 无错；`\dt` 列出 9 张表。

- [ ] **Step 4: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/backend/prisma/schema.prisma && git -C /home/administrator/projects/ai-test commit -m "feat(backend): prisma schema 全表（9 表 + 6 枚举）"
```

### Task 3: backend lib 基础（constants / slugify）+ 测试

**Files:**
- Create: `lesson8-project-web3/backend/src/lib/constants.ts`
- Create: `lesson8-project-web3/backend/src/lib/slugify.ts`、`src/lib/slugify.test.ts`

**Interfaces:**
- Produces:
  - `TAGS: string[]`（40 个）、`INDUSTRIES: string[]`（20 个）、`BENEFITS: string[]`、`LOCATIONS: string[]`、`CITY_LOCATIONS: { name: string; region: string }[]`（M2 薪资地区用，先建）、`JOB_TYPES`
  - `slugify(input: string): string`
- Consumed by: Task 4（seed）、Task 6（routes/meta、INVALID_TAG 校验）

- [ ] **Step 1: 写失败测试（slugify）**

`backend/src/lib/slugify.test.ts`：

```ts
import { describe, expect, it } from "vitest";
import { slugify } from "./slugify";

describe("slugify", () => {
  it("小写并转连字符", () => {
    expect(slugify("Binance Labs")).toBe("binance-labs");
  });
  it("去掉首尾连字符", () => {
    expect(slugify("  Uniswap!  ")).toBe("uniswap");
  });
  it("连续非字母数字合并为一个连字符", () => {
    expect(slugify("A&B  C")).toBe("a-b-c");
  });
  it("空输入兜底", () => {
    expect(slugify("!!!")).toBe("untitled");
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/backend && npm test -- src/lib/slugify.test.ts
```

Expected: FAIL（模块不存在）。

- [ ] **Step 3: 实现 slugify**

`backend/src/lib/slugify.ts`：

```ts
export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "untitled"
  );
}
```

- [ ] **Step 4: 运行确认通过**

```bash
npm test -- src/lib/slugify.test.ts
```

Expected: 4 个用例全部 PASS。

- [ ] **Step 5: 写 constants**

`backend/src/lib/constants.ts`：

```ts
export const TAGS = [
  "ai", "analyst", "backend", "bitcoin", "blockchain", "crypto", "cryptography",
  "community", "dao", "data science", "defi", "design", "developer relations",
  "devops", "erc 20", "evm", "front end", "full stack", "gaming", "golang",
  "java", "javascript", "layer 2", "marketing", "mobile", "nft", "node",
  "pay in crypto", "product manager", "project manager", "react", "research",
  "ruby", "rust", "sales", "smart contract", "solana", "solidity", "web3js",
  "zero knowledge",
] as const;

export const INDUSTRIES = [
  "cryptocurrency exchange", "defi", "blockchain technology", "gaming", "nft",
  "digital wallet", "payment processing", "data analytics", "infrastructure",
  "security", "marketplace", "virtual worlds", "bank", "digital asset custody",
  "investment management", "prediction market", "messaging platform",
  "browser extension", "crypto venture studio", "media",
] as const;

export const BENEFITS = [
  "401(k)", "医疗/牙科/视力保险", "带薪休假", "无限假期", "加密货币支付",
  "远程优先", "弹性工作时间", "健康津贴", "家庭办公设备计划", "专业发展报销",
] as const;

export const LOCATIONS = [
  "Remote", "San Francisco", "New York", "London", "Berlin", "Paris", "Dubai",
  "Singapore", "Hong Kong", "Tokyo", "Seoul", "Toronto", "Austin", "Miami",
  "Zurich", "Amsterdam", "Lisbon", "Bangkok", "Asia", "Europe", "North America",
] as const;

export const CITY_LOCATIONS = [
  { name: "San Francisco", region: "North America" },
  { name: "New York", region: "North America" },
  { name: "Austin", region: "North America" },
  { name: "Miami", region: "North America" },
  { name: "Toronto", region: "North America" },
  { name: "London", region: "Europe" },
  { name: "Berlin", region: "Europe" },
  { name: "Paris", region: "Europe" },
  { name: "Zurich", region: "Europe" },
  { name: "Amsterdam", region: "Europe" },
  { name: "Lisbon", region: "Europe" },
  { name: "Dubai", region: "Middle East" },
  { name: "Singapore", region: "Asia" },
  { name: "Hong Kong", region: "Asia" },
  { name: "Tokyo", region: "Asia" },
  { name: "Seoul", region: "Asia" },
  { name: "Bangkok", region: "Asia" },
] as const;

export const JOB_TYPES = ["fulltime", "parttime", "internship", "contract"] as const;
```

（与旧计划 constants 一致；`TAGS` 恰为 40 个——Task 6 的 /api/meta 测试断言此数量。）

- [ ] **Step 6: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/backend/src/lib && git -C /home/administrator/projects/ai-test commit -m "feat(backend): lib 基础（constants/slugify）+ 单测"
```

### Task 4: seed 脚本（100 公司 / 800 职位 + 一致性断言）

**Files:**
- Create: `lesson8-project-web3/backend/prisma/seed.ts`
- Modify: `lesson8-project-web3/backend/package.json`（`"prisma": { "seed": "tsx prisma/seed.ts" }` + scripts `"seed": "prisma db seed"`）

**Interfaces:**
- Consumes: `src/lib/constants.ts`（TAGS/INDUSTRIES/LOCATIONS/CITY_LOCATIONS/BENEFITS）、`src/lib/slugify.ts`
- Produces: `npm run seed` 幂等重建数据；种子 42 可回归；`SEED` 可换种子；末尾一致性断言（失败即抛错退出非 0）

- [ ] **Step 1: 配置 seed 入口**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/backend
npm pkg set prisma.seed="tsx prisma/seed.ts" scripts.seed="prisma db seed"
```

（`npm pkg set` 会向 backend/package.json 写入 `prisma.seed` 与 `scripts.seed`。）

- [ ] **Step 2: 写 seed.ts（完整内容）**

`backend/prisma/seed.ts`：

```ts
import { PrismaClient, JobCategory, JobType, ApplyMethod, Role } from "@prisma/client";
import { TAGS, INDUSTRIES, LOCATIONS, CITY_LOCATIONS, BENEFITS } from "../src/lib/constants";
import { slugify } from "../src/lib/slugify";

const prisma = new PrismaClient();

const SEED = Number(process.env.SEED ?? 42);

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(SEED);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const pickN = <T,>(arr: readonly T[], n: number): T[] => {
  const copy = [...arr];
  const out: T[] = [];
  while (out.length < n && copy.length) {
    out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
  }
  return out;
};
const randInt = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;

const REAL_COMPANIES = [
  "Binance", "Coinbase", "Consensys", "Uniswap Labs", "OpenSea", "Chainlink Labs",
  "Solana Foundation", "Ethereum Foundation", "Polygon Labs", "Avalanche", "Alchemy",
  "Circle", "Tether", "OKX", "Kraken", "Crypto.com", "Ledger", "Metamask",
  "Arbitrum Foundation", "Optimism", "Base", "zkSync", "StarkWare", "Aave",
  "Compound", "MakerDAO", "The Graph", "Pyth Network", "Wormhole", "Axie Infinity",
  "Immutable", "Dapper Labs", "Animoca Brands", "Sky Mavis", "Galxe", "Moralis",
  "Thirdweb", "Infura", "Hardhat", "Safe", "Gnosis", "Lido", "EigenLayer",
  "Jupiter", "Phantom", "Magic Eden", "CoinMarketCap", "Messari", "Dune", "Nansen",
] as const;

const FICTIONAL_SUFFIX = ["Labs", "Protocol", "Systems", "Ventures", "Studios", "Capital", "Network", "Foundation", "Group", "Digital"];

const ROLE_POOL: { title: string; tags: string[]; baseMin: number; baseMax: number; nonTech?: boolean }[] = [
  { title: "Solidity Engineer", tags: ["solidity", "smart contract"], baseMin: 90, baseMax: 150 },
  { title: "Rust Engineer", tags: ["rust", "blockchain"], baseMin: 95, baseMax: 160 },
  { title: "Backend Engineer", tags: ["backend", "node"], baseMin: 80, baseMax: 140 },
  { title: "Frontend Engineer", tags: ["front end", "react"], baseMin: 75, baseMax: 130 },
  { title: "Full-Stack Engineer", tags: ["full stack", "react", "node"], baseMin: 85, baseMax: 150 },
  { title: "Smart Contract Engineer", tags: ["smart contract", "solidity"], baseMin: 95, baseMax: 170 },
  { title: "DevOps Engineer", tags: ["devops", "blockchain"], baseMin: 85, baseMax: 140 },
  { title: "Data Analyst", tags: ["data science", "analyst"], baseMin: 60, baseMax: 100 },
  { title: "Blockchain Engineer", tags: ["blockchain", "evm"], baseMin: 90, baseMax: 150 },
  { title: "Product Manager", tags: ["product manager"], baseMin: 70, baseMax: 120, nonTech: true },
  { title: "Community Manager", tags: ["marketing", "community"], baseMin: 40, baseMax: 75, nonTech: true },
  { title: "Marketing Manager", tags: ["marketing"], baseMin: 55, baseMax: 100, nonTech: true },
  { title: "UX Designer", tags: ["design"], baseMin: 60, baseMax: 105, nonTech: true },
  { title: "Business Development", tags: ["sales"], baseMin: 55, baseMax: 110, nonTech: true },
  { title: "Legal Counsel", tags: ["research"], baseMin: 90, baseMax: 160, nonTech: true },
] as const;

const SENIORITY = [
  { prefix: "Junior", mult: 0.7 },
  { prefix: "Mid", mult: 0.9 },
  { prefix: "", mult: 1.0 },
  { prefix: "Senior", mult: 1.15 },
  { prefix: "Lead", mult: 1.4 },
  { prefix: "Head of", mult: 1.6 },
] as const;

function buildDescription(companyName: string, title: string, tags: string[]): string {
  const intro = [
    `${companyName} 正在寻找一位 ${title} 加入我们的核心团队。我们是一家快速成长的 Web3 项目，致力于推动去中心化技术的落地。`,
    `${companyName} 是 Web3 领域的创新者，我们正在扩招 ${title} 岗位，参与下一代区块链基础设施的建设。`,
  ];
  const duties = [
    "设计和实现核心功能模块，保证代码质量与可维护性；",
    "与产品、设计和跨职能团队紧密协作，推动项目按期交付；",
    "参与技术方案评审与代码审查，持续优化系统性能与安全性；",
    "跟踪行业最新进展，将最佳实践引入团队。",
  ];
  const reqs = [
    `3 年以上相关经验，熟悉 ${tags.slice(0, 2).join("、")} 等主流技术栈；`,
    "具备良好的工程习惯：测试、文档与代码评审；",
    "自我驱动，能够在分布式团队中高效协作；",
    "对 Web3 / 区块链技术有真实热情，认可去中心化的价值观。",
    `有 ${tags[0]} 相关项目的实际交付经验（加分项）。`,
  ];
  const perks = [
    "有竞争力的薪酬 + 代币激励",
    "完全远程，弹性工作时间",
    "年度团队线下聚会",
    "学习与发展预算",
  ];
  return `## 关于公司\n\n${pick(intro)}\n\n## 职位职责\n\n${duties.map((d) => `- ${d}`).join("\n")}\n\n## 任职要求\n\n${reqs.map((r) => `- ${r}`).join("\n")}\n\n## 福利\n\n${perks.map((p) => `- ${p}`).join("\n")}`;
}

async function main() {
  // 幂等：按 FK 依赖逆序清空
  await prisma.application.deleteMany();
  await prisma.savedJob.deleteMany();
  await prisma.workHistory.deleteMany();
  await prisma.candidateProfile.deleteMany();
  await prisma.job.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();
  await prisma.salaryStat.deleteMany();
  await prisma.salaryTrend.deleteMany();

  // 演示用户（M3 消费，先建好；密码为占位，M3 用 bcrypt 重设）
  const placeholderHash = "x";
  await prisma.user.create({ data: { email: "candidate@demo.com", passwordHash: placeholderHash, role: Role.candidate, username: "demo" } });
  const companyUser = await prisma.user.create({ data: { email: "company@demo.com", passwordHash: placeholderHash, role: Role.company } });
  await prisma.user.create({ data: { email: "admin@demo.com", passwordHash: placeholderHash, role: Role.admin } });

  // 100 家公司：50 真实 + 50 虚构
  const createdCompanies = [];
  for (let i = 0; i < 100; i++) {
    const name = i < REAL_COMPANIES.length ? REAL_COMPANIES[i] : `Fictive ${pick(FICTIONAL_SUFFIX)} ${i}`;
    const data = {
      name,
      slug: `${slugify(name)}-${i}`,
      description: `${name} 是 Web3 生态的重要参与者，团队分布在全球多个时区，使命是让去中心化技术服务更多人。`,
      website: `https://${slugify(name)}.example.com`,
      industry: pick(INDUSTRIES),
      size: pick(["1-10", "10-50", "50-200", "200-1000", "1000+"]),
      location: pick([...LOCATIONS.slice(1, 11), "Remote"]),
      techStack: pickN(TAGS, randInt(2, 6)),
    };
    createdCompanies.push(
      await prisma.company.create({
        data: i === 0 ? { ...data, user: { connect: { id: companyUser.id } } } : data,
      })
    );
  }

  // 800 个职位
  const now = Date.now();
  const DAY = 86_400_000;
  for (let i = 0; i < 800; i++) {
    const role = pick(ROLE_POOL);
    const sen = pick(SENIORITY);
    const title = `${sen.prefix ? sen.prefix + " " : ""}${role.title}`;
    const company = createdCompanies[Math.floor(rand() * createdCompanies.length)];
    const baseMin = role.baseMin * sen.mult;
    const baseMax = role.baseMax * sen.mult;
    const salaryMin = Math.round((baseMin * (0.9 + rand() * 0.2)) / 5) * 5;
    const salaryMax = Math.max(salaryMin + 10, Math.round((baseMax * (1 + rand() * 0.2)) / 5) * 5);
    const isRemote = rand() < 0.7;
    const location = isRemote ? "Remote" : pick(CITY_LOCATIONS).name;
    const tags = Array.from(new Set([...role.tags, ...pickN(TAGS.filter((t) => !role.tags.includes(t)), randInt(0, 4))])).slice(0, 8);
    const postedAgoDays = Math.floor(rand() * 90);
    const expired = rand() < 0.05;

    await prisma.job.create({
      data: {
        companyId: company.id,
        title,
        slug: `${slugify(title)}-${slugify(company.name)}-${i}`,
        description: buildDescription(company.name, title, tags),
        salaryMin,
        salaryMax,
        location,
        isRemote,
        jobType: pick(["fulltime", "fulltime", "fulltime", "contract", "parttime", "internship"] as JobType[]),
        category: role.nonTech ? JobCategory.nontech : JobCategory.tech,
        tags,
        benefits: pickN(BENEFITS, randInt(1, 4)),
        applyMethod: rand() < 0.9 ? ApplyMethod.internal : ApplyMethod.external,
        applyUrl: null,
        isActive: true,
        postedAt: new Date(now - postedAgoDays * DAY - randInt(0, DAY)),
        expiredAt: expired ? new Date(now - DAY * 10) : null,
      },
    });
  }

  // 一致性断言
  const allJobs = await prisma.job.findMany({
    select: { salaryMin: true, salaryMax: true, description: true, isActive: true },
  });
  const activeJobs = allJobs.filter((j) => j.isActive);
  if (activeJobs.length < 700) throw new Error(`seed 断言失败: 期望 ≥700 active 职位, 实际 ${activeJobs.length}`);
  if (allJobs.some((j) => j.description.length < 100)) throw new Error("seed 断言失败: 存在描述 <100 字符的职位");
  if (allJobs.some((j) => (j.salaryMax ?? 0) < (j.salaryMin ?? 0))) throw new Error("seed 断言失败: 存在 salaryMax < salaryMin 的职位");
  const companies = await prisma.company.findMany({ select: { name: true } });
  if (new Set(companies.map((c) => c.name)).size !== companies.length) throw new Error("seed 断言失败: 公司名重复");

  console.log(`seed 完成: ${companies.length} 家公司, ${activeJobs.length} 个 active 职位`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
```

- [ ] **Step 3: 运行 seed**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/backend && npm run seed
```

Expected: 输出 `seed 完成: 100 家公司, 800 个 active 职位`。

- [ ] **Step 4: 验证幂等**

```bash
npm run seed
PGPASSWORD=web3jobs psql -h 127.0.0.1 -U web3jobs -d web3jobs -c "SELECT count(*) FROM \"Job\";"
```

Expected: 二次运行无报错；Job 表 800 行（清空后重建）。

- [ ] **Step 5: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/backend/prisma/seed.ts lesson8-project-web3/backend/package.json && git -C /home/administrator/projects/ai-test commit -m "feat(backend): seed 脚本（100 公司 / 800 职位 + 一致性断言）"
```

### Task 5: backend lib/search.ts（可见性 + 筛选构造 + 列表/详情查询）+ 单测

**Files:**
- Create: `lesson8-project-web3/backend/src/lib/db.ts`
- Create: `lesson8-project-web3/backend/src/lib/search.ts`、`src/lib/search.test.ts`

**Interfaces:**
- Produces:
  - `prisma: PrismaClient`（全局单例）
  - `type JobListInput = { q?; tags?; locations?; remote?; category?: "tech" | "nontech"; page?; pageSize? }`
  - `visibleWhere(): Prisma.JobWhereInput`（active 且未过期，每次调用生成新 Date）
  - `JOB_LIST_SELECT`、`type JobListItem = Prisma.JobGetPayload<{ select: typeof JOB_LIST_SELECT }>`
  - `buildJobWhere(input): Prisma.JobWhereInput`（纯函数）
  - `listJobs(input): Promise<{ data: JobListItem[]; total: number; page: number; pageSize: number }>`
  - `getJobDetail(id: number): Promise<(Job & { company: Company; similar: JobListItem[] }) | null>`
- Consumed by: Task 6（routes/jobs、routes/meta）

- [ ] **Step 1: 写失败测试（buildJobWhere 纯函数）**

`backend/src/lib/search.test.ts`：

```ts
import { describe, expect, it } from "vitest";
import { buildJobWhere } from "./search";

describe("buildJobWhere", () => {
  it("恒含 active + 过期过滤", () => {
    const w = buildJobWhere({});
    expect(w.isActive).toBe(true);
    expect(w.AND).toBeDefined();
    const expiry = (w.AND as any[])[0];
    expect(expiry.OR).toHaveLength(2);
  });

  it("q 匹配 title/tags/公司名（OR 组）", () => {
    const w = buildJobWhere({ q: "solidity" });
    const qGroup = (w.AND as any[])[1];
    expect(qGroup.OR).toHaveLength(3);
    expect(qGroup.OR[0].title.contains).toBe("solidity");
    expect(qGroup.OR[1].tags.hasSome).toEqual(["solidity"]);
  });

  it("tags 多选 AND 交集", () => {
    const w = buildJobWhere({ tags: ["solidity", "rust"] });
    const groups = (w.AND as any[]).slice(1);
    expect(groups).toHaveLength(2);
    expect(groups[0].tags.has).toBe("solidity");
    expect(groups[1].tags.has).toBe("rust");
  });

  it("location 多选 OR，remote 特例转 isRemote", () => {
    const w = buildJobWhere({ locations: ["remote", "London"] });
    const loc = (w.AND as any[]).find(
      (g: any) => g.OR && g.OR[0] && (g.OR[0].isRemote !== undefined || g.OR[0].location)
    );
    expect(loc.OR).toEqual([{ isRemote: true }, { location: { contains: "London", mode: "insensitive" } }]);
  });

  it("remote 与 category 组合", () => {
    const w = buildJobWhere({ remote: true, category: "nontech" });
    const groups = w.AND as any[];
    expect(groups.some((g) => g.isRemote === true)).toBe(true);
    expect(groups.some((g) => g.category === "nontech")).toBe(true);
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/backend && npm test -- src/lib/search.test.ts
```

Expected: FAIL（模块不存在）。

- [ ] **Step 3: 实现 db.ts 与 search.ts**

`backend/src/lib/db.ts`：

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

`backend/src/lib/search.ts`：

```ts
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

export interface JobListInput {
  q?: string;
  tags?: string[];
  locations?: string[];
  remote?: boolean;
  category?: "tech" | "nontech";
  page?: number;
  pageSize?: number;
}

export const JOB_LIST_SELECT = {
  id: true,
  title: true,
  slug: true,
  salaryMin: true,
  salaryMax: true,
  location: true,
  isRemote: true,
  category: true,
  jobType: true,
  tags: true,
  postedAt: true,
  company: { select: { id: true, name: true, slug: true, logoUrl: true } },
} satisfies Prisma.JobSelect;

export type JobListItem = Prisma.JobGetPayload<{ select: typeof JOB_LIST_SELECT }>;

// 可见性条件：active 且未过期。函数形式保证每次调用生成新 Date，不缓存过期时间点。
export function visibleWhere(): Prisma.JobWhereInput {
  return { OR: [{ expiredAt: null }, { expiredAt: { gt: new Date() } }] };
}

export function buildJobWhere(input: JobListInput): Prisma.JobWhereInput {
  const base: Prisma.JobWhereInput[] = [visibleWhere()];

  if (input.q) {
    base.push({
      OR: [
        { title: { contains: input.q, mode: "insensitive" } },
        { tags: { hasSome: [input.q] } },
        { company: { name: { contains: input.q, mode: "insensitive" } } },
      ],
    });
  }

  for (const tag of input.tags ?? []) {
    base.push({ tags: { has: tag } });
  }

  if (input.locations?.length) {
    base.push({
      OR: input.locations.map((loc) =>
        loc.toLowerCase() === "remote"
          ? { isRemote: true }
          : { location: { contains: loc, mode: "insensitive" } }
      ),
    });
  }

  if (input.remote) base.push({ isRemote: true });
  if (input.category) base.push({ category: input.category });

  return { isActive: true, AND: base };
}

export async function listJobs(input: JobListInput = {}) {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, input.pageSize ?? 20));
  const where = buildJobWhere(input);
  const [total, data] = await prisma.$transaction([
    prisma.job.count({ where }),
    prisma.job.findMany({
      where,
      select: JOB_LIST_SELECT,
      orderBy: { postedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return { data, total, page, pageSize };
}

export async function getJobDetail(id: number) {
  // 守卫：非正整数 id（含 NaN）直接返回 null，避免 Prisma 校验错误
  if (!Number.isInteger(id) || id <= 0) return null;
  const job = await prisma.job.findFirst({
    where: { id, isActive: true, ...visibleWhere() },
    include: { company: true },
  });
  if (!job) return null;

  const similar = await prisma.job.findMany({
    where: {
      id: { not: id },
      isActive: true,
      ...visibleWhere(),
      tags: { hasSome: job.tags },
    },
    select: JOB_LIST_SELECT,
    orderBy: { postedAt: "desc" },
    take: 5,
  });

  return { ...job, similar };
}
```

- [ ] **Step 4: 运行确认通过**

```bash
npm test -- src/lib/search.test.ts
```

Expected: 5 个用例全部 PASS。

- [ ] **Step 5: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/backend/src/lib/db.ts lesson8-project-web3/backend/src/lib/search.ts lesson8-project-web3/backend/src/lib/search.test.ts && git -C /home/administrator/projects/ai-test commit -m "feat(backend): lib/search 可见性 + 筛选构造 + 列表/详情查询"
```

### Task 6: backend 路由（validators + jobs/meta + 错误中间件）+ supertest

**Files:**
- Create: `lesson8-project-web3/backend/src/lib/validators.ts`
- Create: `lesson8-project-web3/backend/src/middleware/error.ts`
- Create: `lesson8-project-web3/backend/src/routes/jobs.ts`、`src/routes/meta.ts`
- Create: `lesson8-project-web3/backend/src/routes/jobs.test.ts`、`src/routes/meta.test.ts`
- Modify: `lesson8-project-web3/backend/src/app.ts`（挂路由 + 404 兜底 + 错误中间件）

**Interfaces:**
- Consumes: Task 5 的 `listJobs/getJobDetail/visibleWhere`、Task 3 的 `TAGS/LOCATIONS/INDUSTRIES/BENEFITS`、`prisma`
- Produces: `app`（挂载全部路由，Task 13 冒烟复用）；HTTP 契约 = spec §5：
  - `GET /api/jobs` → `{ data: JobListItem[], total, page, pageSize }`
  - `GET /api/jobs/:id` → `{ data: JobDetail }`；404 `JOB_NOT_FOUND`
  - `GET /api/meta` → `{ tags, locations, industries, benefits, totalJobs, totalCompanies }`
  - 错误统一 `{ error: { code, message } }`

- [ ] **Step 1: 写失败测试（supertest，直连已 seed 的真实库）**

`backend/src/routes/jobs.test.ts`：

```ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app";

describe("GET /api/jobs", () => {
  it("返回列表与分页信息", async () => {
    const res = await request(app).get("/api/jobs").expect(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.total).toBeGreaterThan(0);
    expect(res.body.page).toBe(1);
    expect(res.body.pageSize).toBe(20);
    expect(res.body.data[0].company.name).toBeTruthy();
    expect(res.body.data[0].description).toBeUndefined();
  });

  it("tags 多选取交集", async () => {
    const res = await request(app).get("/api/jobs?tags=solidity&tags=rust").expect(200);
    expect(res.body.total).toBeGreaterThan(0);
    for (const job of res.body.data) {
      expect(job.tags).toContain("solidity");
      expect(job.tags).toContain("rust");
    }
  });

  it("未知标签返回 400 INVALID_TAG", async () => {
    const res = await request(app).get("/api/jobs?tags=definitelynotarealtag123").expect(400);
    expect(res.body.error.code).toBe("INVALID_TAG");
  });

  it("pageSize 超上限返回 400", async () => {
    const res = await request(app).get("/api/jobs?pageSize=999").expect(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("非法 page 返回 400", async () => {
    await request(app).get("/api/jobs?page=abc").expect(400);
  });
});

describe("GET /api/jobs/:id", () => {
  it("返回详情与相似职位", async () => {
    const list = await request(app).get("/api/jobs?pageSize=1").expect(200);
    const id = list.body.data[0].id;
    const res = await request(app).get(`/api/jobs/${id}`).expect(200);
    expect(res.body.data.id).toBe(id);
    expect(res.body.data.description.length).toBeGreaterThanOrEqual(100);
    expect(res.body.data.company.techStack).toBeDefined();
    expect(Array.isArray(res.body.data.similar)).toBe(true);
  });

  it("不存在的 id 返回 404 JOB_NOT_FOUND", async () => {
    const res = await request(app).get("/api/jobs/999999999").expect(404);
    expect(res.body.error.code).toBe("JOB_NOT_FOUND");
  });

  it("非法 id 返回 400", async () => {
    await request(app).get("/api/jobs/abc").expect(400);
  });
});
```

`backend/src/routes/meta.test.ts`：

```ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app";

describe("GET /api/meta", () => {
  it("返回标签库与统计", async () => {
    const res = await request(app).get("/api/meta").expect(200);
    expect(res.body.tags).toHaveLength(40);
    expect(res.body.locations).toContain("Remote");
    expect(res.body.industries.length).toBeGreaterThanOrEqual(20);
    expect(res.body.totalJobs).toBeGreaterThan(700);
    expect(res.body.totalCompanies).toBe(100);
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/backend && npm test -- src/routes
```

Expected: FAIL（routes 模块不存在）。

- [ ] **Step 3: 实现 validators.ts 与错误中间件**

`backend/src/lib/validators.ts`：

```ts
import { z } from "zod";

// Express query 里重复参数是数组、单参数是字符串，统一预处理成数组
function strArray(max: number) {
  return z.preprocess(
    (v) => (v === undefined ? undefined : Array.isArray(v) ? v : [v]),
    z.array(z.string().min(1).max(max)).optional()
  );
}

export const jobListQuerySchema = z.object({
  q: z.string().trim().min(1).max(200).optional(),
  tags: strArray(50),
  location: strArray(60),
  remote: z.literal("1").optional(),
  category: z.enum(["tech", "nontech"]).optional(),
  page: z.coerce.number().int().positive().max(10_000).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export const jobIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
```

（未知 query 键被 zod 静默剥离——与旧计划"非法值忽略"的宽松解析一致；但 page/pageSize 类型非法现在返回 400，按 PRD-backend 原则 #1 执行。）

`backend/src/middleware/error.ts`：

```ts
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: err.issues[0]?.message ?? "参数不合法" },
    });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { code: "INTERNAL", message: "服务器内部错误" } });
}
```

- [ ] **Step 4: 实现路由并挂载**

`backend/src/routes/jobs.ts`：

```ts
import { Router } from "express";
import { TAGS } from "../lib/constants";
import { getJobDetail, listJobs } from "../lib/search";
import { jobIdParamSchema, jobListQuerySchema } from "../lib/validators";
import { ApiError } from "../middleware/error";

export const jobsRouter = Router();

// Express 5：async handler 的 rejection 自动转发给错误中间件
jobsRouter.get("/", async (req, res) => {
  const query = jobListQuerySchema.parse(req.query);
  for (const tag of query.tags ?? []) {
    if (!(TAGS as readonly string[]).includes(tag)) {
      throw new ApiError(400, "INVALID_TAG", `未知标签: ${tag}`);
    }
  }
  res.json(
    await listJobs({
      q: query.q,
      tags: query.tags,
      locations: query.location,
      remote: query.remote === "1" ? true : undefined,
      category: query.category,
      page: query.page,
      pageSize: query.pageSize,
    })
  );
});

jobsRouter.get("/:id", async (req, res) => {
  const { id } = jobIdParamSchema.parse(req.params);
  const job = await getJobDetail(id);
  if (!job) throw new ApiError(404, "JOB_NOT_FOUND", "职位不存在或已下线");
  res.json({ data: job });
});
```

`backend/src/routes/meta.ts`：

```ts
import { Router } from "express";
import { BENEFITS, INDUSTRIES, LOCATIONS, TAGS } from "../lib/constants";
import { prisma } from "../lib/db";
import { visibleWhere } from "../lib/search";

export const metaRouter = Router();

metaRouter.get("/", async (_req, res) => {
  const [totalJobs, totalCompanies] = await Promise.all([
    prisma.job.count({ where: { isActive: true, ...visibleWhere() } }),
    prisma.company.count(),
  ]);
  res.json({
    tags: [...TAGS],
    locations: [...LOCATIONS],
    industries: [...INDUSTRIES],
    benefits: [...BENEFITS],
    totalJobs,
    totalCompanies,
  });
});
```

`backend/src/app.ts`（覆盖 Task 1 版本）：

```ts
import cors from "cors";
import express from "express";
import { errorHandler } from "./middleware/error";
import { jobsRouter } from "./routes/jobs";
import { metaRouter } from "./routes/meta";

export const app = express();

app.use(cors());
app.use(express.json());

app.get("/healthz", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/jobs", jobsRouter);
app.use("/api/meta", metaRouter);

// 未匹配路由兜底
app.use((_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "接口不存在" } });
});

app.use(errorHandler);
```

- [ ] **Step 5: 运行确认通过**

```bash
npm test -- src/routes
```

Expected: 全部 PASS（需数据库已 seed——Task 4 完成）。

- [ ] **Step 6: HTTP 冒烟（dev 进程）**

```bash
npm run dev &   # 后台
sleep 2
curl -s "http://127.0.0.1:4000/api/jobs?tags=solidity&pageSize=3" | head -c 400
curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:4000/api/jobs/999999999"
curl -s http://127.0.0.1:4000/api/meta | head -c 200
```

Expected: 第一条输出含 `"total"` 与职位 JSON；第二条输出 `404`；第三条含 `"tags"`。验证后停掉后台进程。

- [ ] **Step 7: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/backend/src && git -C /home/administrator/projects/ai-test commit -m "feat(backend): REST API（/api/jobs /api/jobs/:id /api/meta）+ zod 校验 + 统一错误 + supertest"
```

### Task 7: frontend 脚手架 + apiFetch/types + 单测

**Files:**
- Create: `lesson8-project-web3/frontend/` 下全部脚手架文件（create-next-app 生成）
- Create: `lesson8-project-web3/frontend/vitest.config.ts`、`frontend/src/test/setup.ts`
- Create: `lesson8-project-web3/frontend/.env.local`、`frontend/.env.example`
- Create: `lesson8-project-web3/frontend/src/lib/types.ts`
- Create: `lesson8-project-web3/frontend/src/lib/api.ts`、`src/lib/api.test.ts`
- Modify: `lesson8-project-web3/frontend/package.json`（scripts + 依赖）

**Interfaces:**
- Produces: frontend 可 `npm run dev`；`apiFetch<T>(path)`（读 BACKEND_URL、非 2xx 抛 `ApiError{code,message,status}`）、`ApiError`、响应类型 `JobListItem/JobDetail/JobListResponse/JobDetailResponse/MetaResponse`（与 spec §5 契约一致）

- [ ] **Step 1: 生成 Next.js 项目**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3
npx create-next-app@latest frontend --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack
```

（若交互询问，全部默认。生成的可能是 Next 15 或 16——本计划所用 API 两者兼容，**注意 searchParams 与 params 均为 Promise，需 await**；Tailwind 应为 v4，`@theme` 写法成立——Step 4 验证。）

- [ ] **Step 2: 安装依赖与 vitest 配置**

```bash
cd frontend
npm install lucide-react
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
```

`frontend/vitest.config.ts`：

```ts
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
```

`frontend/src/test/setup.ts`：

```ts
import "@testing-library/jest-dom/vitest";
```

`frontend/package.json` scripts 增加：`"test": "vitest run"`、`"test:watch": "vitest"`。

- [ ] **Step 3: 环境变量**

`frontend/.env.local`（create-next-app 的 .gitignore 已含 `.env*`，不进 git）：

```
BACKEND_URL=http://127.0.0.1:4000
```

`frontend/.env.example`（进 git）：

```
BACKEND_URL=http://127.0.0.1:4000
```

- [ ] **Step 4: 验证 Tailwind v4**

```bash
node -e "console.log(require('./node_modules/tailwindcss/package.json').version)"
```

Expected: 输出 `4.x`。若为 3.x，本计划所有 `@theme` 写法需改为 `tailwind.config.ts` 的 `theme.extend.colors`（同 token 名），遇到再切换。

- [ ] **Step 5: 写失败测试（apiFetch）**

`frontend/src/lib/api.test.ts`：

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "./api";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

afterEach(() => {
  fetchMock.mockReset();
});

describe("apiFetch", () => {
  it("返回解析后的 JSON", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: [1] }), { status: 200 }));
    expect(await apiFetch("/api/jobs")).toEqual({ data: [1] });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:4000/api/jobs",
      expect.objectContaining({ headers: { "Content-Type": "application/json" } })
    );
  });

  it("非 2xx 抛 ApiError（code/message 来自响应体）", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "JOB_NOT_FOUND", message: "职位不存在" } }), {
        status: 404,
      })
    );
    await expect(apiFetch("/api/jobs/1")).rejects.toMatchObject({
      code: "JOB_NOT_FOUND",
      status: 404,
    });
  });

  it("响应体非 JSON 时兜底 INTERNAL", async () => {
    fetchMock.mockResolvedValue(new Response("oops", { status: 500 }));
    await expect(apiFetch("/api/jobs")).rejects.toMatchObject({ code: "INTERNAL" });
  });
});
```

- [ ] **Step 6: 运行确认失败**

```bash
npm test -- src/lib/api.test.ts
```

Expected: FAIL（模块不存在）。

- [ ] **Step 7: 实现 types.ts 与 api.ts**

`frontend/src/lib/types.ts`：

```ts
export type CompanySummary = {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
};

export type CompanyFull = CompanySummary & {
  userId: number;
  description: string | null;
  website: string | null;
  industry: string | null;
  size: string | null;
  location: string | null;
  techStack: string[];
};

export type JobListItem = {
  id: number;
  title: string;
  slug: string;
  salaryMin: number | null;
  salaryMax: number | null;
  location: string;
  isRemote: boolean;
  category: "tech" | "nontech";
  jobType: string;
  tags: string[];
  postedAt: string;
  company: CompanySummary;
};

export type JobDetail = JobListItem & {
  description: string;
  benefits: string[];
  applyMethod: "internal" | "external";
  applyUrl: string | null;
  company: CompanyFull;
  similar: JobListItem[];
};

export type JobListResponse = {
  data: JobListItem[];
  total: number;
  page: number;
  pageSize: number;
};

export type JobDetailResponse = { data: JobDetail };

export type MetaResponse = {
  tags: string[];
  locations: string[];
  industries: string[];
  benefits: string[];
  totalJobs: number;
  totalCompanies: number;
};
```

`frontend/src/lib/api.ts`：

```ts
const BASE = process.env.BACKEND_URL ?? "http://127.0.0.1:4000";

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number
  ) {
    super(message);
  }
}

export async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    let code = "INTERNAL";
    let message = "请求失败";
    try {
      const body = await res.json();
      if (body?.error?.code) {
        code = body.error.code;
        message = body.error.message;
      }
    } catch {
      // 响应体非 JSON，用兜底值
    }
    throw new ApiError(code, message, res.status);
  }
  return res.json() as Promise<T>;
}
```

（Next 15+ 服务端 fetch 默认 no-store，无需显式缓存配置。）

- [ ] **Step 8: 运行确认通过**

```bash
npm test -- src/lib/api.test.ts
```

Expected: 3 个用例全部 PASS。

- [ ] **Step 9: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/frontend/ && git -C /home/administrator/projects/ai-test commit -m "chore(frontend): Next.js 脚手架 + vitest + apiFetch/类型契约"
```

### Task 8: frontend lib（relative-time / markdown）+ 测试

**Files:**
- Create: `lesson8-project-web3/frontend/src/lib/relative-time.ts`、`relative-time.test.ts`
- Create: `lesson8-project-web3/frontend/src/lib/markdown.ts`、`markdown.test.ts`

**Interfaces:**
- Produces:
  - `relativeTime(date: Date, now?: Date): string`
  - `renderMarkdown(md: string): string`（先转义后渲染：`##` 标题 / `-` 列表 / `**粗体**` / `[链接](url)` / 段落）
- Consumed by: Task 10（JobTable）、Task 12（详情页 + MarkdownPreview）

- [ ] **Step 1: 写失败测试（relative-time）**

`frontend/src/lib/relative-time.test.ts`：

```ts
import { describe, expect, it } from "vitest";
import { relativeTime } from "./relative-time";

describe("relativeTime", () => {
  const now = new Date("2026-08-31T12:00:00Z");

  it("59 分钟内显示分钟", () => {
    expect(relativeTime(new Date("2026-08-31T11:01:00Z"), now)).toBe("59m 前");
  });
  it("1-23 小时显示小时", () => {
    expect(relativeTime(new Date("2026-08-30T13:00:00Z"), now)).toBe("23h 前");
  });
  it("1-29 天显示天", () => {
    expect(relativeTime(new Date("2026-08-25T12:00:00Z"), now)).toBe("6d 前");
  });
  it("30-364 天显示周", () => {
    expect(relativeTime(new Date("2026-08-01T12:00:00Z"), now)).toBe("4w 前");
  });
  it("≥365 天显示年", () => {
    expect(relativeTime(new Date("2025-01-01T12:00:00Z"), now)).toBe("1 年前");
  });
  it("不足 1 分钟显示刚刚", () => {
    expect(relativeTime(new Date("2026-08-31T11:59:30Z"), now)).toBe("刚刚");
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/frontend && npm test -- src/lib/relative-time.test.ts
```

Expected: FAIL（模块不存在）。

- [ ] **Step 3: 实现 relative-time**

`frontend/src/lib/relative-time.ts`：

```ts
export function relativeTime(date: Date, now: Date = new Date()): string {
  const diff = now.getTime() - date.getTime();
  if (diff < 60_000) return "刚刚";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes}m 前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h 前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d 前`;
  if (days < 365) return `${Math.floor(days / 7)}w 前`;
  return `${Math.floor(days / 365)} 年前`;
}
```

- [ ] **Step 4: 运行确认通过**

```bash
npm test -- src/lib/relative-time.test.ts
```

Expected: 6 个用例全部 PASS。

- [ ] **Step 5: 写失败测试（renderMarkdown）**

`frontend/src/lib/markdown.test.ts`：

```ts
import { describe, expect, it } from "vitest";
import { renderMarkdown } from "./markdown";

describe("renderMarkdown", () => {
  it("转义 HTML 不执行脚本", () => {
    const out = renderMarkdown("<script>alert(1)</script>");
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;");
  });

  it("渲染 ## 标题", () => {
    const out = renderMarkdown("## 职位职责");
    expect(out).toContain("<h2>职位职责</h2>");
  });

  it("渲染无序列表", () => {
    const out = renderMarkdown("- 第一条\n- 第二条");
    expect(out).toContain("<li>第一条</li>");
    expect(out).toContain("<li>第二条</li>");
  });

  it("渲染粗体与链接（链接 href 白名单 http/https）", () => {
    const out = renderMarkdown("**重要** [官网](https://x.com)");
    expect(out).toContain("<strong>重要</strong>");
    expect(out).toContain('<a href="https://x.com">官网</a>');
  });

  it("渲染段落", () => {
    const out = renderMarkdown("第一段\n\n第二段");
    expect(out).toContain("<p>第一段</p>");
    expect(out).toContain("<p>第二段</p>");
  });
});
```

- [ ] **Step 6: 运行确认失败**

```bash
npm test -- src/lib/markdown.test.ts
```

Expected: FAIL。

- [ ] **Step 7: 实现 renderMarkdown**

`frontend/src/lib/markdown.ts`：

```ts
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function inline(s: string): string {
  // 顺序：先转义，再解析 [text](url) 与 **bold**（url 白名单 http/https）
  const escaped = escapeHtml(s);
  return escaped
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

export function renderMarkdown(md: string): string {
  const lines = md.split("\n");
  const out: string[] = [];
  let list: string[] | null = null;

  const flushList = () => {
    if (list) {
      out.push(`<ul>${list.map((li) => `<li>${li}</li>`).join("")}</ul>`);
      list = null;
    }
  };

  for (const line of lines) {
    const h = line.match(/^##\s+(.+)$/);
    if (h) {
      flushList();
      out.push(`<h2>${inline(h[1])}</h2>`);
      continue;
    }
    const li = line.match(/^-\s+(.+)$/);
    if (li) {
      list ??= [];
      list.push(inline(li[1]));
      continue;
    }
    if (line.trim() === "") {
      flushList();
      continue;
    }
    flushList();
    out.push(`<p>${inline(line)}</p>`);
  }
  flushList();
  return out.join("\n");
}
```

- [ ] **Step 8: 运行确认通过**

```bash
npm test -- src/lib/markdown.test.ts
```

Expected: 5 个用例全部 PASS。

- [ ] **Step 9: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/frontend/src/lib && git -C /home/administrator/projects/ai-test commit -m "feat(frontend): lib 工具（relative-time/markdown 转义渲染）+ 单测"
```

### Task 9: frontend 全局布局 + 霓虹绿终端视觉系统

**Files:**
- Modify: `lesson8-project-web3/frontend/src/app/layout.tsx`（覆盖生成文件）
- Modify: `lesson8-project-web3/frontend/src/app/globals.css`
- Create: `lesson8-project-web3/frontend/src/components/Header.tsx`、`Footer.tsx`、`GridBackground.tsx`、`EmptyState.tsx`、`PageSkeleton.tsx`
- Create: `lesson8-project-web3/frontend/src/app/loading.tsx`、`src/app/error.tsx`

**Interfaces:**
- Produces: 全站深色霓虹主题 + `lang="zh-CN"` + 游客版导航/页脚；`Header`/`Footer`（无 props）、`GridBackground`（无 props）、`EmptyState({title, action?})`、`PageSkeleton({rows})`；`loading.tsx`（路由切换骨架屏）、`error.tsx`（兜底重试）

- [ ] **Step 1: 覆盖 globals.css（token + 终端风动效）**

`frontend/src/app/globals.css`：

```css
@import "tailwindcss";

@theme {
  --color-bg: #0b0f17;
  --color-surface: #111827;
  --color-card: #1a2231;
  --color-border: #2a3447;
  --color-text: #e8edf5;
  --color-muted: #93a1b5;
  --color-primary: #22c55e;
  --color-neon: #4ade80;
  --color-cyan: #22d3ee;
  --color-link: #60a5fa;
  --color-danger: #ef4444;
  --color-warning: #f59e0b;
  --font-mono-num: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
}

body {
  @apply bg-bg text-text antialiased;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
}

/* ── crypto 终端风动效（纯 CSS）────────────────── */

/* Logo 光标闪烁 */
@keyframes cursor-blink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}
.terminal-cursor {
  animation: cursor-blink 1.1s step-end infinite;
}

/* 实色文字辉光 */
.neon-glow {
  text-shadow: 0 0 8px rgba(34, 197, 94, 0.55), 0 0 24px rgba(34, 197, 94, 0.25);
}

/* 卡片/表格行 hover 霓虹 */
.card-glow {
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}
.card-glow:hover {
  border-color: rgba(34, 197, 94, 0.45);
  box-shadow: 0 0 16px rgba(34, 197, 94, 0.15), 0 4px 24px rgba(0, 0, 0, 0.4);
  transform: translateY(-1px);
}

/* 骨架屏 shimmer */
@keyframes shimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}
.shimmer {
  background: linear-gradient(100deg, #1a2231 30%, rgba(34, 197, 94, 0.12) 50%, #1a2231 70%);
  background-size: 200% 100%;
  animation: shimmer 1.6s linear infinite;
}
```

- [ ] **Step 2: 覆盖 layout.tsx**

`frontend/src/app/layout.tsx`：

```tsx
import type { Metadata } from "next";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { GridBackground } from "@/components/GridBackground";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: { default: "Web3 职位 - 招聘信息汇总", template: "%s | Web3 职位" },
  description: "Web3 区块链行业职位聚合平台：浏览、搜索和筛选 Solidity、Rust、Web3 开发及运营岗位。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen flex flex-col">
        <GridBackground />
        <Header />
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
```

- [ ] **Step 3: GridBackground（网格 + 光晕）**

`frontend/src/components/GridBackground.tsx`：

```tsx
export function GridBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* 网格线 */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(rgba(34,197,94,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(34,197,94,0.05) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 30%, transparent 75%)",
        }}
      />
      {/* 光晕 */}
      <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-primary/10 blur-[120px]" />
      <div className="absolute top-1/3 -right-24 h-80 w-80 rounded-full bg-cyan/10 blur-[120px]" />
    </div>
  );
}
```

- [ ] **Step 4: Header（游客版 + 终端 Logo）与 Footer**

`frontend/src/components/Header.tsx`：

```tsx
import Link from "next/link";

const NAV = [
  { href: "/", label: "全部职位" },
  { href: "/remote-jobs", label: "远程职位" },
  { href: "/companies", label: "公司" },
  { href: "/salaries", label: "薪资" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-10 bg-surface/90 backdrop-blur border-b border-border">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-6">
        <Link
          href="/"
          className="font-mono-num font-bold text-lg text-primary neon-glow flex items-center gap-1.5"
        >
          &gt;_ Web3 Jobs<span className="terminal-cursor text-neon">▌</span>
        </Link>
        <nav className="flex gap-4 text-sm">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-muted hover:text-text">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <Link href="/login" className="text-muted hover:text-text">
            登录
          </Link>
          <Link href="/register" className="text-muted hover:text-text">
            注册
          </Link>
          <Link
            href="/post-a-job"
            className="bg-gradient-to-r from-primary to-neon text-bg font-semibold px-4 py-1.5 rounded-lg hover:shadow-[0_0_16px_rgba(34,197,94,0.4)] transition-shadow"
          >
            发布职位
          </Link>
        </div>
      </div>
    </header>
  );
}
```

（/login、/register、/post-a-job、/companies、/salaries 为 M2/M3 页面，M1 期点击 404 属预期。）

`frontend/src/components/Footer.tsx`：

```tsx
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface mt-10">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <div className="text-text font-semibold mb-2">职位</div>
            <ul className="space-y-1">
              <li><Link href="/" className="hover:text-text">全部职位</Link></li>
              <li><Link href="/remote-jobs" className="hover:text-text">远程职位</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-text font-semibold mb-2">公司</div>
            <ul className="space-y-1">
              <li><Link href="/companies" className="hover:text-text">公司列表</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-text font-semibold mb-2">关于</div>
            <ul className="space-y-1">
              <li><Link href="/salaries" className="hover:text-text">薪资数据</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-text font-semibold mb-2">法律</div>
            <ul className="space-y-1">
              <li>隐私政策</li>
              <li>服务条款</li>
            </ul>
          </div>
        </div>
        <div className="mt-6 text-xs font-mono-num">
          © 2026 Web3 Jobs Clone · 课程项目，非商用演示
        </div>
      </div>
    </footer>
  );
}
```

- [ ] **Step 5: EmptyState、PageSkeleton、loading、error**

`frontend/src/components/EmptyState.tsx`：

```tsx
export function EmptyState({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="text-center py-16 text-muted border border-dashed border-border rounded-lg bg-card/30">
      <div className="font-mono-num text-3xl text-primary neon-glow mb-3">$</div>
      <div className="mb-4">{title}</div>
      {action}
    </div>
  );
}
```

`frontend/src/components/PageSkeleton.tsx`：

```tsx
export function PageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="加载中">
      <div className="shimmer h-8 w-64 rounded-lg" />
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="shimmer h-14 rounded-lg border border-border" />
        ))}
      </div>
    </div>
  );
}
```

`frontend/src/app/loading.tsx`：

```tsx
import { PageSkeleton } from "@/components/PageSkeleton";

export default function Loading() {
  return <PageSkeleton />;
}
```

`frontend/src/app/error.tsx`：

```tsx
"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="text-center py-20 text-muted space-y-3">
      <div className="font-mono-num text-3xl text-danger">✗</div>
      <div>页面加载失败，请确认后端服务已启动（根目录 npm run dev:backend）</div>
      <button
        onClick={reset}
        className="bg-gradient-to-r from-primary to-neon text-bg font-semibold px-4 py-1.5 rounded-lg text-sm hover:opacity-90"
      >
        重试
      </button>
    </div>
  );
}
```

- [ ] **Step 6: 验证渲染**

```bash
npm run dev &   # 后台（frontend 目录）
sleep 3
curl -s http://localhost:3000 | grep -o "<html lang=\"zh-CN\""
curl -s http://localhost:3000 | grep -o "Web3 Jobs"
curl -s http://localhost:3000 | grep -o "terminal-cursor"
```

Expected: 三处均命中（默认首页内容先顶着，Task 10 替换）。验证后停掉后台进程。

- [ ] **Step 7: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/frontend/src/app lesson8-project-web3/frontend/src/components && git -C /home/administrator/projects/ai-test commit -m "feat(frontend): 全局布局 + 霓虹绿终端视觉系统（网格背景/辉光/骨架屏/光标 Logo）"
```

### Task 10: 首页职位列表（SSR fetch + 筛选 + 分页）

**Files:**
- Create: `lesson8-project-web3/frontend/src/components/JobTable.tsx`
- Create: `lesson8-project-web3/frontend/src/components/TagFilter.tsx`、`TagFilter.test.tsx`
- Create: `lesson8-project-web3/frontend/src/components/Pagination.tsx`、`Pagination.test.tsx`
- Create: `lesson8-project-web3/frontend/src/components/SearchBox.tsx`
- Rewrite: `lesson8-project-web3/frontend/src/app/page.tsx`

**Interfaces:**
- Consumes: Task 7 的 `apiFetch/types`、Task 8 的 `relativeTime`、Task 9 的 `EmptyState`
- Produces: `JobTable({ jobs: JobListItem[] })`、`TagFilter({ tags, selected, paramName, queryString, basePath? })`（客户端多选 toggle，URL 同步）、`Pagination({ page, total, pageSize, queryString, basePath? })`、`SearchBox({ defaultValue, queryString, basePath? })`

- [ ] **Step 1: 写失败测试（TagFilter）**

`frontend/src/components/TagFilter.test.tsx`：

```tsx
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TagFilter } from "./TagFilter";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: pushMock }),
}));

describe("TagFilter", () => {
  it("点击标签生成保留现有参数的 URL", () => {
    render(
      <TagFilter tags={["solidity", "rust"]} selected={[]} paramName="tags" queryString="q=sol&location=remote" />
    );
    fireEvent.click(screen.getByRole("link", { name: "solidity" }));
    expect(pushMock).toHaveBeenCalledWith("/?q=sol&location=remote&tags=solidity");
  });

  it("已选标签点击后移除", () => {
    render(
      <TagFilter tags={["solidity", "rust"]} selected={["solidity"]} paramName="tags" queryString="" />
    );
    fireEvent.click(screen.getByRole("link", { name: "solidity" }));
    expect(pushMock).toHaveBeenCalledWith("/");
  });

  it("超过 12 个标签时显示更多按钮", () => {
    const many = Array.from({ length: 15 }, (_, i) => `tag${i}`);
    render(<TagFilter tags={many} selected={[]} paramName="tags" queryString="" />);
    expect(screen.getByText("显示更多 ▾")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "tag13" })).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/frontend && npm test -- src/components/TagFilter.test.tsx
```

Expected: FAIL（组件不存在）。

- [ ] **Step 3: 实现 TagFilter**

`frontend/src/components/TagFilter.tsx`：

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const VISIBLE = 12;

export function TagFilter({
  tags,
  selected,
  paramName,
  queryString,
  basePath = "/",
}: {
  tags: readonly string[];
  selected: string[];
  paramName: string;
  queryString: string;
  basePath?: string;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? tags : tags.slice(0, VISIBLE);

  function buildUrl(tag: string): string {
    const params = new URLSearchParams(queryString);
    const current = params.getAll(paramName);
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    params.delete(paramName);
    params.delete("page"); // 筛选变化时回到第 1 页
    next.forEach((t) => params.append(paramName, t));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {visible.map((tag) => {
        const active = selected.includes(tag);
        return (
          <a
            key={tag}
            href={buildUrl(tag)}
            onClick={(e) => {
              e.preventDefault();
              router.push(buildUrl(tag));
            }}
            aria-pressed={active}
            className={`px-2.5 py-1 rounded-full text-xs border transition-shadow ${
              active
                ? "bg-primary text-bg border-primary shadow-[0_0_10px_rgba(34,197,94,0.45)]"
                : "bg-card text-muted border-border hover:text-text hover:border-muted"
            }`}
          >
            {tag}
          </a>
        );
      })}
      {tags.length > VISIBLE && (
        <button
          type="button"
          className="text-xs text-link underline"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? "收起 ▴" : "显示更多 ▾"}
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 4: 写失败测试（Pagination）**

`frontend/src/components/Pagination.test.tsx`：

```tsx
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Pagination } from "./Pagination";

describe("Pagination", () => {
  it("第 1 页时 Prev 禁用", () => {
    render(<Pagination page={1} total={100} pageSize={20} queryString="" />);
    const prev = screen.getByText("‹ Prev");
    expect(prev.getAttribute("aria-disabled")).toBe("true");
  });

  it("共 100 条 / 20 每页 = 5 页", () => {
    render(<Pagination page={3} total={100} pageSize={20} queryString="" />);
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.queryByText("6")).not.toBeInTheDocument();
  });

  it("超 10 页显示省略号", () => {
    render(<Pagination page={1} total={500} pageSize={20} queryString="" />);
    expect(screen.getAllByText("…").length).toBeGreaterThan(0);
  });

  it("页码链接保留现有 query", () => {
    render(<Pagination page={2} total={100} pageSize={20} queryString="tags=solidity" />);
    const next = screen.getByText("Next ›");
    expect(next.closest("a")?.getAttribute("href")).toBe("/?tags=solidity&page=3");
  });
});
```

- [ ] **Step 5: 运行确认失败**

```bash
npm test -- src/components/Pagination.test.tsx
```

Expected: FAIL。

- [ ] **Step 6: 实现 Pagination**

`frontend/src/components/Pagination.tsx`：

```tsx
import Link from "next/link";

function pageUrl(basePath: string, queryString: string, page: number): string {
  const params = new URLSearchParams(queryString);
  if (page <= 1) {
    params.delete("page");
  } else {
    params.set("page", String(page));
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function range(start: number, end: number): number[] {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export function Pagination({
  page,
  total,
  pageSize,
  queryString,
  basePath = "/",
}: {
  page: number;
  total: number;
  pageSize: number;
  queryString: string;
  basePath?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  let pages: (number | "…")[];
  if (totalPages <= 10) {
    pages = range(1, totalPages);
  } else {
    pages = [
      1,
      ...(page > 3 ? (["…"] as const) : []),
      ...range(Math.max(2, page - 1), Math.min(totalPages - 1, page + 1)),
      ...(page < totalPages - 2 ? (["…"] as const) : []),
      totalPages,
    ];
    pages = Array.from(new Set(pages));
  }

  return (
    <nav className="flex items-center gap-1 text-sm mt-4" aria-label="分页">
      <Link
        href={pageUrl(basePath, queryString, page - 1)}
        aria-disabled={page <= 1}
        aria-label="上一页"
        className={page <= 1 ? "pointer-events-none text-muted" : "text-link hover:underline"}
      >
        ‹ Prev
      </Link>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="text-muted">…</span>
        ) : (
          <Link
            key={p}
            href={pageUrl(basePath, queryString, p)}
            aria-current={p === page ? "page" : undefined}
            className={`px-2 py-1 rounded ${
              p === page
                ? "bg-primary text-bg shadow-[0_0_10px_rgba(34,197,94,0.45)]"
                : "text-muted hover:text-text"
            }`}
          >
            {p}
          </Link>
        )
      )}
      <Link
        href={pageUrl(basePath, queryString, page + 1)}
        aria-disabled={page >= totalPages}
        aria-label="下一页"
        className={page >= totalPages ? "pointer-events-none text-muted" : "text-link hover:underline"}
      >
        Next ›
      </Link>
    </nav>
  );
}
```

- [ ] **Step 7: 运行确认通过（两个组件测试）**

```bash
npm test -- src/components/TagFilter.test.tsx src/components/Pagination.test.tsx
```

Expected: 7 个用例全部 PASS。

- [ ] **Step 8: 实现 JobTable 与 SearchBox**

`frontend/src/components/JobTable.tsx`（服务端组件，无 hooks）：

```tsx
import Link from "next/link";
import { relativeTime } from "@/lib/relative-time";
import type { JobListItem } from "@/lib/types";

export function JobTable({ jobs }: { jobs: JobListItem[] }) {
  if (!jobs.length) return null;
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card/40">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted bg-surface/80">
            <th className="px-4 py-3 font-medium">职位与公司</th>
            <th className="px-4 py-3 font-medium w-24">发布时间</th>
            <th className="px-4 py-3 font-medium w-32">地点</th>
            <th className="px-4 py-3 font-medium w-40">薪资</th>
            <th className="px-4 py-3 font-medium hidden lg:table-cell">标签</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id} className="border-t border-border card-glow">
              <td className="px-4 py-3">
                <Link href={`/jobs/${job.id}`} className="text-link hover:underline font-medium">
                  {job.title}
                </Link>
                <div className="text-muted text-xs mt-0.5">
                  <Link href={`/companies/${job.company.slug}`} className="hover:text-text">
                    {job.company.name}
                  </Link>
                </div>
              </td>
              <td className="px-4 py-3 text-muted font-mono-num">
                {relativeTime(new Date(job.postedAt))}
              </td>
              <td className="px-4 py-3">
                {job.isRemote ? <span className="text-neon font-mono-num">Remote</span> : job.location}
              </td>
              <td className="px-4 py-3 font-mono-num whitespace-nowrap">
                {job.salaryMin && job.salaryMax ? (
                  <span className="text-primary">${job.salaryMin}k - ${job.salaryMax}k</span>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
              <td className="px-4 py-3 hidden lg:table-cell">
                <div className="flex flex-wrap gap-1">
                  {job.tags.slice(0, 4).map((t) => (
                    <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-card border border-border text-muted">
                      {t}
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

`frontend/src/components/SearchBox.tsx`：

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SearchBox({
  defaultValue,
  queryString,
  basePath = "/",
}: {
  defaultValue: string;
  queryString: string;
  basePath?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams(queryString);
    const q = value.trim();
    if (q) {
      params.set("q", q);
    } else {
      params.delete("q");
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="按职位、技能或公司搜索"
        aria-label="搜索职位"
        className="flex-1 bg-card border border-border rounded-lg px-3 py-2 text-sm placeholder:text-muted focus:outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(34,197,94,0.15)] transition-shadow"
      />
      <button
        type="submit"
        className="bg-gradient-to-r from-primary to-neon text-bg font-semibold px-4 rounded-lg text-sm hover:shadow-[0_0_16px_rgba(34,197,94,0.4)] transition-shadow"
      >
        搜索
      </button>
    </form>
  );
}
```

- [ ] **Step 9: 重写首页 page.tsx**

`frontend/src/app/page.tsx`：

```tsx
import Link from "next/link";
import { ApiError, apiFetch } from "@/lib/api";
import type { JobListResponse, MetaResponse } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { JobTable } from "@/components/JobTable";
import { Pagination } from "@/components/Pagination";
import { SearchBox } from "@/components/SearchBox";
import { TagFilter } from "@/components/TagFilter";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) value.forEach((v) => sp.append(key, v));
    else if (value !== undefined) sp.set(key, value);
  }
  const queryString = sp.toString();

  let jobsRes: JobListResponse;
  let meta: MetaResponse;
  try {
    [jobsRes, meta] = await Promise.all([
      apiFetch<JobListResponse>(`/api/jobs${queryString ? `?${queryString}` : ""}`),
      apiFetch<MetaResponse>("/api/meta"),
    ]);
  } catch (err) {
    const message =
      err instanceof ApiError ? `${err.code}: ${err.message}` : "无法连接后端服务";
    return (
      <EmptyState
        title={message}
        action={
          <div className="text-sm space-y-1">
            <div>请确认 backend 已启动（根目录 npm run dev:backend）且已执行 seed。</div>
            <Link href="/" className="text-link underline">
              重新加载
            </Link>
          </div>
        }
      />
    );
  }

  const selectedTags = sp.getAll("tags");
  const selectedLocations = sp.getAll("location");

  return (
    <div className="space-y-8">
      <section className="text-center space-y-6 pt-4">
        <h1 className="text-3xl font-bold">
          <span className="bg-gradient-to-r from-primary via-neon to-cyan bg-clip-text text-transparent [filter:drop-shadow(0_0_16px_rgba(34,197,94,0.35))]">
            共 {meta.totalJobs} 个 Web3 职位
          </span>
          <span className="block mt-2 text-base font-normal text-muted">
            来自 {meta.totalCompanies} 家公司 · 浏览、搜索、筛选你的下一份加密世界工作
          </span>
        </h1>
        <div className="max-w-xl mx-auto">
          <SearchBox defaultValue={sp.get("q") ?? ""} queryString={queryString} />
        </div>
        <div className="text-left space-y-4 max-w-4xl mx-auto">
          <div>
            <div className="text-xs text-muted mb-1.5 font-mono-num">$ location --filter</div>
            <TagFilter
              tags={meta.locations}
              selected={selectedLocations}
              paramName="location"
              queryString={queryString}
            />
          </div>
          <div>
            <div className="text-xs text-muted mb-1.5 font-mono-num">$ skill --filter</div>
            <TagFilter
              tags={meta.tags}
              selected={selectedTags}
              paramName="tags"
              queryString={queryString}
            />
          </div>
        </div>
      </section>

      <section>
        <div className="text-sm text-muted mb-3 font-mono-num">
          共找到 {jobsRes.total} 个职位
        </div>
        {jobsRes.data.length ? (
          <>
            <JobTable jobs={jobsRes.data} />
            <Pagination
              page={jobsRes.page}
              total={jobsRes.total}
              pageSize={jobsRes.pageSize}
              queryString={queryString}
            />
          </>
        ) : (
          <EmptyState
            title="未找到匹配的职位"
            action={
              <Link href="/" className="text-link underline text-sm">
                清除筛选条件
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 10: 组件测试全量 + 页面冒烟**

```bash
npm test
```

Expected: 全部 PASS。

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/backend && npm run dev &   # 后台 1
cd /home/administrator/projects/ai-test/lesson8-project-web3/frontend && npm run dev &  # 后台 2
sleep 5
curl -s "http://localhost:3000/" | grep -o "共 [0-9]* 个 Web3 职位"
curl -s "http://localhost:3000/?tags=solidity&location=remote&q=senior" | grep -o "共找到 [0-9]* 个职位"
curl -s "http://localhost:3000/" | grep -o "drop-shadow" | head -1
```

Expected: 统计数字合理（约 800 / 100）；筛选页数字合理；渐变标题类存在。验证后停掉两个后台进程。

- [ ] **Step 11: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/frontend/src/app/page.tsx lesson8-project-web3/frontend/src/components && git -C /home/administrator/projects/ai-test commit -m "feat(frontend): 首页职位列表（SSR fetch 后端 + 搜索/标签/地点筛选 + 分页）"
```

### Task 11: /remote-jobs 远程职位页

**Files:**
- Create: `lesson8-project-web3/frontend/src/app/remote-jobs/page.tsx`

**Interfaces:**
- Consumes: 首页同套组件与 apiFetch
- Produces: `/remote-jobs` 页面，强制 `remote=1`，标题"远程 Web3 职位"

- [ ] **Step 1: 实现页面**

`frontend/src/app/remote-jobs/page.tsx`：

```tsx
import Link from "next/link";
import { ApiError, apiFetch } from "@/lib/api";
import type { JobListResponse, MetaResponse } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { JobTable } from "@/components/JobTable";
import { Pagination } from "@/components/Pagination";
import { SearchBox } from "@/components/SearchBox";
import { TagFilter } from "@/components/TagFilter";

export default async function RemoteJobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) value.forEach((v) => sp.append(key, v));
    else if (value !== undefined) sp.set(key, value);
  }
  const queryString = sp.toString();

  // 本页强制远程：单独构造发给后端的 query（URL 自身不带 remote，保持干净）
  const backendSp = new URLSearchParams(sp);
  backendSp.set("remote", "1");
  const backendQs = backendSp.toString();

  let jobsRes: JobListResponse;
  let meta: MetaResponse;
  try {
    [jobsRes, meta] = await Promise.all([
      apiFetch<JobListResponse>(`/api/jobs?${backendQs}`),
      apiFetch<MetaResponse>("/api/meta"),
    ]);
  } catch (err) {
    const message =
      err instanceof ApiError ? `${err.code}: ${err.message}` : "无法连接后端服务";
    return (
      <EmptyState
        title={message}
        action={
          <Link href="/remote-jobs" className="text-link underline text-sm">
            重新加载
          </Link>
        }
      />
    );
  }

  const selectedTags = sp.getAll("tags");

  return (
    <div className="space-y-8">
      <section className="text-center space-y-6 pt-4">
        <h1 className="text-3xl font-bold">
          <span className="bg-gradient-to-r from-primary via-neon to-cyan bg-clip-text text-transparent [filter:drop-shadow(0_0_16px_rgba(34,197,94,0.35))]">
            远程 Web3 职位
          </span>
          <span className="block mt-2 text-base font-normal text-muted">
            随时随地，加入去中心化团队
          </span>
        </h1>
        <div className="max-w-xl mx-auto">
          <SearchBox defaultValue={sp.get("q") ?? ""} queryString={queryString} basePath="/remote-jobs" />
        </div>
        <div className="text-left max-w-4xl mx-auto">
          <div className="text-xs text-muted mb-1.5 font-mono-num">$ skill --filter</div>
          <TagFilter
            tags={meta.tags}
            selected={selectedTags}
            paramName="tags"
            queryString={queryString}
            basePath="/remote-jobs"
          />
        </div>
      </section>

      <section>
        <div className="text-sm text-muted mb-3 font-mono-num">
          共找到 {jobsRes.total} 个远程职位
        </div>
        {jobsRes.data.length ? (
          <>
            <JobTable jobs={jobsRes.data} />
            <Pagination
              page={jobsRes.page}
              total={jobsRes.total}
              pageSize={jobsRes.pageSize}
              queryString={queryString}
              basePath="/remote-jobs"
            />
          </>
        ) : (
          <EmptyState
            title="未找到匹配的远程职位"
            action={
              <Link href="/remote-jobs" className="text-link underline text-sm">
                清除筛选条件
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 2: 冒烟验证**

```bash
# backend 与 frontend dev 均后台运行（同 Task 10 Step 10）
curl -s "http://localhost:3000/remote-jobs" | grep -o "远程 Web3 职位"
curl -s "http://localhost:3000/remote-jobs?tags=solidity" | grep -o "共找到 [0-9]* 个远程职位"
curl -s "http://localhost:3000/remote-jobs" | grep -o "Remote" | head -3
```

Expected: 标题命中；数字 >0；行内含 Remote 地点。验证后停掉后台进程。

- [ ] **Step 3: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/frontend/src/app/remote-jobs && git -C /home/administrator/projects/ai-test commit -m "feat(frontend): 远程职位页（强制 remote=1）"
```

### Task 12: 职位详情页（/jobs/[id] + Markdown 渲染 + 相似职位 + 404）

**Files:**
- Create: `lesson8-project-web3/frontend/src/components/MarkdownPreview.tsx`、`MarkdownPreview.test.tsx`
- Create: `lesson8-project-web3/frontend/src/app/jobs/[id]/page.tsx`

**Interfaces:**
- Consumes: `apiFetch/types`（Task 7）、`renderMarkdown`（Task 8）、`JobTable`（Task 10）、`relativeTime`
- Produces: `MarkdownPreview({ markdown })`（服务端组件，dangerouslySetInnerHTML + 转义）；详情页含 meta、404、相似职位

- [ ] **Step 1: 写失败测试（MarkdownPreview）**

`frontend/src/components/MarkdownPreview.test.tsx`：

```tsx
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MarkdownPreview } from "./MarkdownPreview";

describe("MarkdownPreview", () => {
  it("渲染标题与列表", () => {
    render(<MarkdownPreview markdown={"## 职位职责\n\n- 任务一\n- 任务二"} />);
    expect(screen.getByText("职位职责")).toBeInTheDocument();
    expect(screen.getByText("任务一")).toBeInTheDocument();
  });

  it("脚本被转义为文本", () => {
    render(<MarkdownPreview markdown={"<script>alert(1)</script>"} />);
    expect(screen.queryByText("alert(1)")).not.toBeNull();
    expect(document.querySelector("script")).toBeNull();
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/frontend && npm test -- src/components/MarkdownPreview.test.tsx
```

Expected: FAIL。

- [ ] **Step 3: 实现 MarkdownPreview**

`frontend/src/components/MarkdownPreview.tsx`（服务端组件）：

```tsx
import { renderMarkdown } from "@/lib/markdown";

export function MarkdownPreview({ markdown }: { markdown: string }) {
  return (
    <div
      className="space-y-4 text-sm leading-relaxed
        [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-text
        [&_h2]:border-l-2 [&_h2]:border-primary [&_h2]:pl-3 [&_h2]:mt-6 [&_h2]:mb-3
        [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1
        [&_li]:text-muted [&_p]:text-text
        [&_strong]:text-neon [&_a]:text-link [&_a]:underline"
      dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown) }}
    />
  );
}
```

- [ ] **Step 4: 运行确认通过**

```bash
npm test -- src/components/MarkdownPreview.test.tsx
```

Expected: 2 个用例全部 PASS。

- [ ] **Step 5: 实现职位详情页**

`frontend/src/app/jobs/[id]/page.tsx`：

```tsx
import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import type { JobDetail, JobDetailResponse } from "@/lib/types";
import { relativeTime } from "@/lib/relative-time";
import { JobTable } from "@/components/JobTable";
import { MarkdownPreview } from "@/components/MarkdownPreview";

// React cache：generateMetadata 与页面共用同一次请求
const getJob = cache(async (id: number): Promise<JobDetail | null> => {
  try {
    const res = await apiFetch<JobDetailResponse>(`/api/jobs/${id}`);
    return res.data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const job = await getJob(Number(id));
  if (!job) return { title: "职位不存在" };
  return {
    title: `${job.title} - ${job.company.name}`,
    description: `${job.company.name} 的 ${job.title} 职位 · ${job.isRemote ? "Remote" : job.location}`,
  };
}

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await getJob(Number(id));
  if (!job) notFound();

  const jobTypeLabel =
    job.jobType === "fulltime" ? "全职"
    : job.jobType === "parttime" ? "兼职"
    : job.jobType === "internship" ? "实习"
    : "合同";

  return (
    <div className="space-y-8">
      <Link href="/" className="text-sm text-muted hover:text-text inline-block">
        ← 返回职位列表
      </Link>

      <section className="bg-card/60 border border-border rounded-lg p-6 space-y-3 card-glow">
        <div className="font-mono-num text-xs text-muted">▍JOB #{job.id}</div>
        <h1 className="text-2xl font-bold">{job.title}</h1>
        <div className="text-sm text-muted">
          <Link href={`/companies/${job.company.slug}`} className="text-link hover:underline">
            {job.company.name}
          </Link>
          {" · "}
          {job.isRemote ? <span className="text-neon font-mono-num">Remote</span> : job.location}
          {" · "}
          <span className="font-mono-num">{relativeTime(new Date(job.postedAt))} 发布</span>
        </div>
        <div className="text-sm">
          薪资：
          {job.salaryMin && job.salaryMax ? (
            <span className="font-mono-num font-semibold text-primary neon-glow">
              ${job.salaryMin}k - ${job.salaryMax}k
            </span>
          ) : (
            "未披露"
          )}
          <span className="text-muted">（估算）</span>
          {" · "}
          {jobTypeLabel}
          {" · "}
          {job.category === "tech" ? "技术" : "非技术"}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {job.tags.map((t) => (
            <span key={t} className="text-xs px-2 py-1 rounded-full bg-surface border border-border text-muted">
              {t}
            </span>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card/60 border border-border rounded-lg p-6">
          <MarkdownPreview markdown={job.description} />
        </div>
        <aside className="space-y-4">
          {job.benefits.length > 0 && (
            <div className="bg-card/60 border border-border rounded-lg p-5 card-glow">
              <div className="font-semibold mb-2">福利</div>
              <ul className="text-sm text-muted space-y-1">
                {job.benefits.map((b) => (
                  <li key={b}>+ {b}</li>
                ))}
              </ul>
            </div>
          )}
          {job.company.description && (
            <div className="bg-card/60 border border-border rounded-lg p-5 card-glow">
              <div className="font-semibold mb-2">公司</div>
              <div className="text-sm text-muted space-y-1">
                <div>{job.company.description}</div>
                {job.company.website && (
                  <a
                    href={job.company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link underline block"
                  >
                    {job.company.website}
                  </a>
                )}
                {job.company.techStack.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {job.company.techStack.map((t) => (
                      <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-surface border border-border">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </section>

      {job.similar.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">相似职位</h2>
          <JobTable jobs={job.similar} />
        </section>
      )}
    </div>
  );
}
```

（M1 期收藏/申请按钮不渲染——spec 偏差 #5；申请方式区块为 M3 占位。）

- [ ] **Step 6: 页面冒烟验证**

```bash
# backend 与 frontend dev 均后台运行
JOB_ID=$(PGPASSWORD=web3jobs psql -h 127.0.0.1 -U web3jobs -d web3jobs -Atc "SELECT id FROM \"Job\" ORDER BY id LIMIT 1;")
curl -s "http://localhost:3000/jobs/$JOB_ID" | grep -o "薪资："
curl -s "http://localhost:3000/jobs/$JOB_ID" | grep -c "相似职位"
curl -s -o /dev/null -w "%{http_code}" "http://localhost:3000/jobs/99999999"
```

Expected: 薪资行命中；相似职位区块存在（无相似则换一个 id 抽查）；不存在 id 返回 404。验证后停掉后台进程。

- [ ] **Step 7: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/frontend/src/app/jobs lesson8-project-web3/frontend/src/components/MarkdownPreview.tsx lesson8-project-web3/frontend/src/components/MarkdownPreview.test.tsx && git -C /home/administrator/projects/ai-test commit -m "feat(frontend): 职位详情页（Markdown 渲染 + 相似职位 + 404）"
```

### Task 13: M1 收尾（README / 全量测试 / 构建 / 生产冒烟 / 最终提交）

**Files:**
- Create: `lesson8-project-web3/README.md`

- [ ] **Step 1: 全量测试 + 类型检查 + 构建**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/backend && npm test && npx tsc --noEmit
cd /home/administrator/projects/ai-test/lesson8-project-web3/frontend && npm test && npm run build
```

Expected: 两包测试全绿；backend tsc 无错；frontend 生产构建成功（TS strict 无错）。

- [ ] **Step 2: 生产模式冒烟**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3/backend && npm run dev &   # 后台 1
cd /home/administrator/projects/ai-test/lesson8-project-web3/frontend && npm run start & # 后台 2（生产）
sleep 5
curl -s http://localhost:3000/ | grep -o "共 [0-9]* 个 Web3 职位"
curl -s "http://localhost:3000/?tags=rust&location=remote" | grep -o "共找到 [0-9]* 个职位"
curl -s http://localhost:3000/remote-jobs | grep -o "远程 Web3 职位"
```

Expected: 全部命中且数字合理。验证后停掉后台进程。

- [ ] **Step 3: 补写 README**

`lesson8-project-web3/README.md`：

```markdown
# Web3 职位聚合平台（复刻 web3.career 标准版）

课程项目，非商用演示。中文界面 + 霓虹绿终端风深色主题；技能标签/职位名保留英文。

前后端分离：`frontend/`（Next.js SSR，端口 3000）· `backend/`（Express REST API，端口 4000）。

## 技术栈

- frontend：Next.js 15+ (App Router) · TypeScript strict · Tailwind CSS v4 · vitest + RTL
- backend：Express 5 · zod · Prisma · vitest + supertest
- 数据库：PostgreSQL 16（本机）

## 运行

1. 数据库（一次）：`CREATE ROLE web3jobs LOGIN PASSWORD 'web3jobs' CREATEDB;` 与 `CREATE DATABASE web3jobs OWNER web3jobs;`
2. backend：`cd backend && npm install && cp .env.example .env && npx prisma db push && npx prisma generate && npm run seed`
3. frontend：`cd frontend && npm install && cp .env.example .env.local`
4. 根目录：`npm install && npm run dev` → http://localhost:3000（backend 自动一起启动于 :4000）

## 测试

- `npm --prefix backend test`（vitest：筛选构造单测 + supertest 路由冒烟，需已 seed）
- `npm --prefix frontend test`（vitest + RTL：apiFetch/相对时间/Markdown/组件）
- 根目录 `npm test` 依次跑两者

## 演示账号（M3 启用登录后可用）

candidate@demo.com / company@demo.com / admin@demo.com

## 已实现（M1）

- [x] 后端 API：GET /api/jobs（q/tags/location/remote/category 筛选 + 分页）、GET /api/jobs/:id（详情 + 相似职位）、GET /api/meta（标签库 + 统计）
- [x] seed：100 公司 / 800 职位 / 40 标签（幂等，SEED 可换种子）
- [x] 首页职位列表：搜索 / 技能标签（40）多选 / 地点筛选 / 分页 / 统计
- [x] 远程职位页（/remote-jobs）
- [x] 职位详情页：Markdown 描述 / 相似职位 / 404
- [ ] M2：公司页 / 薪资页（下一步）

## 范围说明

- 不含 Web3 钱包/链上功能（用户明确排除）
- 数据为脚本生成的模拟数据，公司名含真实 Web3 公司，仅演示用途
```

- [ ] **Step 4: 清理与最终提交**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/ && git -C /home/administrator/projects/ai-test commit -m "docs: M1 收尾（README / 全量验证）"
git -C /home/administrator/projects/ai-test log --oneline -15
```

Expected: 最近提交链覆盖 Task 1-13；`.env`/`.env.local` 不进 git。

---

## Self-Review 记录

- **Spec coverage**：§3 架构（双进程/端口/BACKEND_URL ✓ T1/T7）、§4 目录（逐项 ✓）、§5.1（/api/jobs 全参数 + INVALID_TAG ✓ T6）、§5.2（详情 + similar + 404 ✓ T5/T6/T12）、§5.3（/api/meta ✓ T6）、§6（URL-state/Loading 骨架/首屏统计/apiFetch/错误空态 ✓ T9/T10/T11/T12）、§7 视觉（网格背景/光标 Logo/渐变标题/卡片辉光/chips 辉光/shimmer/等宽数字/纯 CSS ✓ T9/T10）、§8 错误（统一错误中间件 + apiFetch 抛错 + notFound ✓ T6/T7/T12）、§9 测试（search/buildJobWhere、supertest、relative-time、TagFilter、Pagination、MarkdownPreview ✓）、§11 验收（T13 逐项）。
- **Placeholder scan**：无 TBD/TODO；每个代码步骤含完整代码。
- **Type consistency**：`JobListInput` 字段名（q/tags/locations/remote/category/page/pageSize）在 validators → routes → search 间一致（routes 内 location→locations 显式映射）；`JobListItem` 后端由 `JOB_LIST_SELECT` 派生、前端 `types.ts` 手写镜像且字段逐一对应；`visibleWhere()` 在 search/meta 两处同名同签名；组件 props（queryString/basePath）在首页/远程页/TagFilter/Pagination/SearchBox 间一致；`relativeTime(date: Date, now?)` 调用处均传 `new Date(...)`。
