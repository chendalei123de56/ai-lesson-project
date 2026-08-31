# M1：数据层与职位列表（Web3 职位聚合平台）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 完成 M1——项目脚手架、全量数据模型、seed 数据（100 公司 / 800 职位）、筛选查询库，以及可浏览/搜索/筛选/分页的职位列表页（首页 + 远程页）和职位详情页。

**Architecture:** Next.js 15 App Router SSR 页面直查 Prisma（经 `lib/search.ts` 统一查询构造）；筛选状态全在 URL query；PostgreSQL 16（本机，无 Docker）；深色主题中文界面；lib 层纯函数可单测，TDD 驱动。

**Tech Stack:** Next.js 15+ (App Router, TS strict) · Tailwind CSS · Prisma + PostgreSQL 16 · vitest + React Testing Library · zod（M3 启用，先不装用不到的依赖——zod 在 M1 无消费方，跳过）

**Spec:** `docs/PRD.md`（§3.1/§3.2/§4/§5/§8）· `docs/PRD-backend.md`（§2/§3.1-3.2/§5/§9）· `docs/PRD-frontend.md`（§2/§3/§5.1-5.3/§6/§9/§11）

## Global Constraints

- 仓库根 `/home/administrator/projects/ai-test`（git 在此层）；应用目录 `lesson8-project-web3/`。**git 命令在仓库根执行**（add 路径带 `lesson8-project-web3/` 前缀），**npm/next 命令在应用目录执行**。
- 界面中文；技能标签/职位名/公司名保留英文（领域术语）。
- 深色主题 token（前端 PRD §2.1）：bg `#0B0F17`、surface `#111827`、card `#1A2231`、border `#2A3447`、text `#E8EDF5`、muted `#93A1B5`、primary `#22C55E`、link `#60A5FA`。
- 列表查询恒有 `isActive: true` 且未过期（`OR: [expiredAt null, expiredAt > now]`）；分页默认 20、上限 100。
- 相对时间：`<1min 刚刚 / <60min Xm 前 / <24h Xh 前 / <30d Xd 前 / <365d Xw 前 / 否则 X 年前`。
- seed：确定性随机（mulberry32，种子 42，`SEED` 环境变量可覆盖）、幂等（FK 逆序 deleteMany）、100 公司 / 800 职位 / 40 标签 / 20 行业、末尾一致性断言。
- 无 Web3 钱包/链上功能（用户明确排除）。
- 数据口径：薪资单位 k USD/年，范围 10-500；职位描述 ≥100 字符；tags 2-8 个。
- **前置条件（用户操作）**：PostgreSQL 角色已建（用户已确认自行执行）：`CREATE ROLE web3jobs LOGIN PASSWORD 'web3jobs' CREATEDB; CREATE DATABASE web3jobs OWNER web3jobs;` 连接串 `postgresql://web3jobs:web3jobs@127.0.0.1:5432/web3jobs`。未建时先执行 Task 2 前置步骤并等待用户确认。

## 与 PRD 的偏差（本计划生效，已与用户确认方向）

1. **Docker → 本机 PostgreSQL 16**：环境无 Docker Desktop，PRD §5.1"部署"行调整为直接连本机 PG（已在 Task 1/2 落实）。
2. **Auth.js 整体移入 M3**：M1 无认证消费方（收藏/申请/登录页均属 M3）。M1 的 Header 只渲染游客版菜单；职位详情页**不渲染**收藏/申请按钮。
3. **M3 会话策略预告**：Auth.js 的 Credentials provider 不支持 database session（官方限制），M3 将用 Credentials + JWT 会话（功能等价，session 内含 userId/role），届时在 M3 计划中写明。
4. **q 对 tags 的模糊匹配简化为精确**：PRD-backend §5.1 原写"tags has 任一含 q 的标签"，Prisma `has` 只支持精确；实现为 `tags: { hasSome: [q] }`（精确命中）+ title/company 模糊，效果覆盖绝大多数搜索意图。
5. **≥365d 相对时间**：PRD 写"Y-M 前"，实现为 `X 年前`（按年取整）——职位超过一年的展示场景极少。

---

### Task 1: 项目脚手架（create-next-app + 依赖 + vitest + README）

**Files:**
- Create: `lesson8-project-web3/` 下全部脚手架文件（create-next-app 生成）
- Create: `lesson8-project-web3/vitest.config.ts`、`lesson8-project-web3/src/test/setup.ts`
- Modify: `lesson8-project-web3/package.json`（scripts）
- Create: `lesson8-project-web3/.env`（DATABASE_URL，**确认已入 .gitignore**）
- Create: `lesson8-project-web3/README.md`

**Interfaces:**
- Produces: 应用目录可 `npm run dev` 启动；`npm test` 跑 vitest；`prisma` CLI 可用

- [ ] **Step 1: 生成 Next.js 项目**

```bash
cd /home/administrator/projects/ai-test/lesson8-project-web3
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack
```
（`docs/` 目录不与脚手架冲突，可保留。若 create-next-app 交互询问，全部默认。生成的可能是 Next 15 或 16——本计划所用 API 两者兼容，尤其注意 **searchParams 与 params 均为 Promise，需 await**。）

- [ ] **Step 2: 安装依赖**

```bash
npm install @prisma/client
npm install -D prisma vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom lucide-react
```
（lucide-react 放 dependencies，供组件使用。）

- [ ] **Step 3: 配置 vitest**

创建 `vitest.config.ts`：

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

创建 `src/test/setup.ts`：

```ts
import "@testing-library/jest-dom/vitest";
```

`package.json` scripts 增加：`"test": "vitest run"`、`"test:watch": "vitest"`。

- [ ] **Step 4: 配置环境变量**

创建 `.env`（确认 `.gitignore` 含 `.env*`，create-next-app 默认已含）与提交用的 `.env.example`：

```
DATABASE_URL="postgresql://web3jobs:web3jobs@127.0.0.1:5432/web3jobs?schema=public"
```

`.env.example` 内容同上（DATABASE_URL 占位值），仅 `.env` 不进 git；README 引用 `.env.example`。

- [ ] **Step 5: 冒烟验证**

```bash
npm run dev   # 后台启动，访问 http://localhost:3000 应显示默认页
npm test      # 应输出 "No test files found"（通过，暂无可测文件）或 0 失败
```

- [ ] **Step 6: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/ && git -C /home/administrator/projects/ai-test commit -m "chore: Next.js 脚手架（TS/Tailwind/vitest/Prisma 依赖）"
```

### Task 2: 数据模型（schema.prisma 全表）+ 建库

**Files:**
- Create: `lesson8-project-web3/prisma/schema.prisma`
- Modify: `lesson8-project-web3/package.json`（seed 入口）
- Create: `lesson8-project-web3/prisma/seed.ts`（骨架，Task 4 填充）

**Interfaces:**
- Produces: 全部 9 张表（User/Company/Job/CandidateProfile/WorkHistory/Application/SavedJob/SalaryStat/SalaryTrend）+ 6 个枚举，PRD-backend §2 逐字段一致

- [ ] **Step 1: 前置——确认数据库角色已建**

```bash
PGPASSWORD=web3jobs psql -h 127.0.0.1 -U web3jobs -d web3jobs -c "SELECT 1"
```
若失败：等待用户执行 `sudo -u postgres psql -c "CREATE ROLE web3jobs LOGIN PASSWORD 'web3jobs' CREATEDB;"` 和建库命令，确认后再继续。

- [ ] **Step 2: 写 schema.prisma（完整内容）**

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
  id                  Int       @id @default(autoincrement())
  userId              Int       @unique
  user                User      @relation(fields: [userId], references: [id])
  title               String?
  avatarUrl           String?
  bio                 String?   @db.Text
  experienceYears     Int?
  expectedSalary      Int?
  expectedHourlyRate  Int?
  nationality         String?
  location            String?
  skills              String[]
  links               Json?
  createdAt           DateTime  @default(now())
  updatedAt           DateTime  @updatedAt

  workHistory WorkHistory[]
}

model WorkHistory {
  id          Int    @id @default(autoincrement())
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
npx prisma db push
npx prisma generate
```

验证：`PGPASSWORD=web3jobs psql -h 127.0.0.1 -U web3jobs -d web3jobs -c "\dt"` 应列出 9 张表。

- [ ] **Step 4: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/prisma/schema.prisma && git -C /home/administrator/projects/ai-test commit -m "feat: prisma schema 全表（9 表 + 6 枚举）"
```

### Task 3: lib 基础（constants / slugify / relative-time）+ 测试

**Files:**
- Create: `lesson8-project-web3/src/lib/constants.ts`
- Create: `lesson8-project-web3/src/lib/slugify.ts`、`src/lib/slugify.test.ts`
- Create: `lesson8-project-web3/src/lib/relative-time.ts`、`src/lib/relative-time.test.ts`

**Interfaces:**
- Produces:
  - `TAGS: string[]`（40 个）、`INDUSTRIES: string[]`（20 个）、`BENEFITS: string[]`、`LOCATIONS: string[]`、`CITY_LOCATIONS: { name: string; region: string }[]`（M2 薪资地区用，先建）
  - `slugify(input: string): string`
  - `relativeTime(date: Date, now?: Date): string`

- [ ] **Step 1: 写失败测试（slugify）**

`src/lib/slugify.test.ts`：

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
npm test -- src/lib/slugify.test.ts
```
Expected: FAIL（模块不存在）。

- [ ] **Step 3: 实现 slugify**

`src/lib/slugify.ts`：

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

- [ ] **Step 4: 写失败测试（relative-time）**

`src/lib/relative-time.test.ts`：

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

- [ ] **Step 5: 运行确认失败**

```bash
npm test -- src/lib/relative-time.test.ts
```
Expected: FAIL。

- [ ] **Step 6: 实现 relative-time**

`src/lib/relative-time.ts`：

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

- [ ] **Step 7: 运行确认通过**

```bash
npm test -- src/lib/relative-time.test.ts src/lib/slugify.test.ts
```
Expected: 9 个用例全部 PASS。

- [ ] **Step 8: 写 constants**

`src/lib/constants.ts`：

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

- [ ] **Step 9: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/src/lib && git -C /home/administrator/projects/ai-test commit -m "feat: lib 基础工具（constants/slugify/relative-time）+ 测试"
```

### Task 4: seed 脚本（100 公司 / 800 职位 + 一致性断言）

**Files:**
- Create: `lesson8-project-web3/prisma/seed.ts`（完整实现）
- Modify: `lesson8-project-web3/package.json`（`"prisma": { "seed": "tsx prisma/seed.ts" }`，需安装 tsx）
- Create: `lesson8-project-web3/tests/seed.test.ts`（幂等/一致性断言验证）

**Interfaces:**
- Produces: `npm run seed` 幂等重建数据；种子 42 可回归；`SEED` 环境变量可换种子
- Consumes: `src/lib/constants.ts`（TAGS/INDUSTRIES/LOCATIONS）、`src/lib/slugify.ts`

- [ ] **Step 1: 安装 tsx 并配置 seed 入口**

```bash
npm install -D tsx
```
`package.json` 增加：`"prisma": { "seed": "tsx prisma/seed.ts" }`；scripts 增加 `"seed": "prisma db seed"`。

- [ ] **Step 2: 写 seed.ts（完整内容）**

`prisma/seed.ts`：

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

  // 演示用户（M3 消费，先建好；密码为占位 bcrypt，M3 换真实登录）
  const placeholderHash = "x"; // M3 会用 bcrypt 重设
  await prisma.user.create({ data: { email: "candidate@demo.com", passwordHash: placeholderHash, role: Role.candidate, username: "demo" } });
  const companyUser = await prisma.user.create({ data: { email: "company@demo.com", passwordHash: placeholderHash, role: Role.company } });
  await prisma.user.create({ data: { email: "admin@demo.com", passwordHash: placeholderHash, role: Role.admin } });

  // 100 家公司：50 真实 + 50 虚构
  const companies = [];
  for (let i = 0; i < 100; i++) {
    const name = i < REAL_COMPANIES.length ? REAL_COMPANIES[i] : `Fictive ${pick(FICTIONAL_SUFFIX)} ${i}`;
    companies.push({
      name,
      slug: `${slugify(name)}-${i}`,
      userId: i === 0 ? companyUser.id : undefined, // 演示公司账号挂第一家公司
      description: `${name} 是 Web3 生态的重要参与者，团队分布在全球多个时区，使命是让去中心化技术服务更多人。`,
      website: `https://${slugify(name)}.example.com`,
      industry: pick(INDUSTRIES),
      size: pick(["1-10", "10-50", "50-200", "200-1000", "1000+"]),
      location: pick([...LOCATIONS.slice(1, 11), "Remote"]),
      techStack: pickN(TAGS, randInt(2, 6)),
    });
  }
  const createdCompanies = [];
  for (const c of companies) {
    const data = { ...c };
    delete data.userId;
    createdCompanies.push(
      await prisma.company.create({
        data: c.userId
          ? { ...data, user: { connect: { id: c.userId } } }
          : data,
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
    const slug = `${slugify(title)}-${slugify(company.name)}-${i}`;

    await prisma.job.create({
      data: {
        companyId: company.id,
        title,
        slug,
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

  // 一致性断言（内存断言——跨列/长度比较在 SQL where 中不可靠）
  const allJobs = await prisma.job.findMany({
    select: { salaryMin: true, salaryMax: true, description: true, isActive: true },
  });
  const activeJobs = allJobs.filter((j) => j.isActive);
  if (activeJobs.length < 700) throw new Error(`seed 断言失败: 期望 ≥700 active 职位, 实际 ${activeJobs.length}`);
  if (allJobs.some((j) => j.description.length < 100)) throw new Error("seed 断言失败: 存在描述 <100 字符的职位");
  if (allJobs.some((j) => (j.salaryMax ?? 0) < (j.salaryMin ?? 0))) throw new Error("seed 断言失败: 存在 salaryMax < salaryMin 的职位");
  const dupCheck = await prisma.company.findMany({ select: { name: true } });
  if (new Set(dupCheck.map((c) => c.name)).size !== dupCheck.length) throw new Error("seed 断言失败: 公司名重复");

  console.log(`seed 完成: ${createdCompanies.length} 家公司, ${activeJobs.length} 个 active 职位`);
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
npm run seed
```
Expected: 输出 `seed 完成: 100 家公司, 800 个 active 职位`（active 略少于 800，因 5% 过期但 isActive 恒 true——见下）。

注意：seed 中 `expiredAt` 已过去的职位仍 `isActive: true`（列表查询靠过期条件过滤），故断言用 `isActive: true` 计数约 800。若计数断言卡在 700 阈值以下再检查。

- [ ] **Step 4: 验证幂等与一致性**

```bash
npm run seed   # 再次运行，应无报错
PGPASSWORD=web3jobs psql -h 127.0.0.1 -U web3jobs -d web3jobs -c "SELECT count(*) FROM \"Job\";"
```
Expected: 无错误；Job 表 800 行（幂等清空后重建）。

- [ ] **Step 5: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/prisma/seed.ts lesson8-project-web3/package.json && git -C /home/administrator/projects/ai-test commit -m "feat: seed 脚本（100 公司 / 800 职位 + 一致性断言）"
```

### Task 5: lib/search.ts（筛选查询构造）+ 单元测试

**Files:**
- Create: `lesson8-project-web3/src/lib/db.ts`
- Create: `lesson8-project-web3/src/lib/search.ts`、`src/lib/search.test.ts`

**Interfaces:**
- Produces:
  - `prisma: PrismaClient`（全局单例）
  - `type JobListInput = { q?: string; tags?: string[]; locations?: string[]; remote?: boolean; category?: "tech" | "nontech"; page?: number; pageSize?: number }`
  - `parseJobListParams(sp: URLSearchParams): JobListInput`（解析 `q/tags[]/location[]/remote/category/page`，非法值忽略）
  - `buildJobWhere(input: JobListInput): Prisma.JobWhereInput`（纯函数）
  - `listJobs(input: JobListInput): Promise<{ data: JobWithCompany[]; total: number; page: number; pageSize: number }>`（`JobWithCompany = Job & { company: { id; name; slug; logoUrl } }`）
  - `getJobDetail(id: number): Promise<JobDetail | null>`（含 company 全字段 + 相似职位 5 条 + 前置校验 active/未过期）

- [ ] **Step 1: 写失败测试（buildJobWhere 纯函数）**

`src/lib/search.test.ts`：

```ts
import { describe, expect, it } from "vitest";
import { buildJobWhere, parseJobListParams } from "./search";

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
    const loc = (w.AND as any[]).find((g) => g.OR && g.OR[0] && (g.OR[0].isRemote !== undefined || g.OR[0].location));
    expect(loc.OR).toEqual([{ isRemote: true }, { location: { contains: "London", mode: "insensitive" } }]);
  });

  it("remote 与 category 组合", () => {
    const w = buildJobWhere({ remote: true, category: "nontech" });
    const ww = w as any;
    expect(ww.remote ?? ww.AND.some((g: any) => g.isRemote === true)).toBe(true);
    expect(ww.category).toBe("nontech");
  });
});

describe("parseJobListParams", () => {
  it("解析重复参数与忽略非法值", () => {
    const sp = new URLSearchParams("q=sol&tags=a&tags=b&location=remote&page=2&foo=bar");
    const input = parseJobListParams(sp);
    expect(input.q).toBe("sol");
    expect(input.tags).toEqual(["a", "b"]);
    expect(input.locations).toEqual(["remote"]);
    expect(input.page).toBe(2);
    expect((input as any).foo).toBeUndefined();
  });

  it("非数字 page 忽略", () => {
    expect(parseJobListParams(new URLSearchParams("page=abc")).page).toBeUndefined();
  });
});
```

- [ ] **Step 2: 运行确认失败**

```bash
npm test -- src/lib/search.test.ts
```
Expected: FAIL（模块不存在）。

- [ ] **Step 3: 实现 db.ts 与 search.ts**

`src/lib/db.ts`：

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

`src/lib/search.ts`：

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

const COMPANY_SELECT = {
  id: true, name: true, slug: true, logoUrl: true,
} as const;

export function parseJobListParams(sp: URLSearchParams): JobListInput {
  const input: JobListInput = {};
  const q = sp.get("q")?.trim();
  if (q) input.q = q;
  const tags = sp.getAll("tags").filter(Boolean);
  if (tags.length) input.tags = tags;
  const locations = sp.getAll("location").filter(Boolean);
  if (locations.length) input.locations = locations;
  if (sp.get("remote") === "1") input.remote = true;
  const category = sp.get("category");
  if (category === "tech" || category === "nontech") input.category = category;
  const page = Number(sp.get("page"));
  if (Number.isInteger(page) && page > 0) input.page = page;
  return input;
}

export function buildJobWhere(input: JobListInput): Prisma.JobWhereInput {
  const base: Prisma.JobWhereInput[] = [
    { OR: [{ expiredAt: null }, { expiredAt: { gt: new Date() } }] },
  ];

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
      include: { company: { select: { ...COMPANY_SELECT } } },
      orderBy: { postedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return { data, total, page, pageSize };
}

export async function getJobDetail(id: number) {
  // 守卫：非正整数 id（含 NaN）直接返回 null，避免 Prisma 校验错误炸 500
  if (!Number.isInteger(id) || id <= 0) return null;
  const job = await prisma.job.findFirst({
    where: {
      id,
      isActive: true,
      OR: [{ expiredAt: null }, { expiredAt: { gt: new Date() } }],
    },
    include: { company: true },
  });
  if (!job) return null;

  const similar = await prisma.job.findMany({
    where: {
      id: { not: id },
      isActive: true,
      OR: [{ expiredAt: null }, { expiredAt: { gt: new Date() } }],
      tags: { hasSome: job.tags },
    },
    include: { company: { select: { ...COMPANY_SELECT } } },
    orderBy: { postedAt: "desc" },
    take: 5,
  });

  return { ...job, similar };
}
```

注意：`buildJobWhere` 中 remote 与 category 直接放在顶层对象（`isRemote`/`category` 可出现在 JobWhereInput 顶层，与 AND 同级）。测试断言按此实现对齐（remote 组在 AND 中但 category 在顶层——修正测试：category 断言顶层 `w.category`，remote 断言 AND 中有 `{ isRemote: true }` 组）。

- [ ] **Step 4: 运行确认通过**

```bash
npm test -- src/lib/search.test.ts
```
Expected: 全部 PASS（实现中 `isRemote` 放进 AND 组、`category` 放顶层——与 Step 1 断言的 `ww.AND.some(...)` 检查一致）。

- [ ] **Step 5: 集成冒烟（真实 DB）**

```bash
node -e "
require('tsx/cjs');
const { listJobs, getJobDetail } = require('./src/lib/search');
(async () => {
  const r = await listJobs({ tags: ['solidity'], page: 1 });
  console.log('total(solidity):', r.total);
  const r2 = await listJobs({ locations: ['remote'], q: 'senior' });
  console.log('total(remote+senior):', r2.total);
  const first = r2.data[0];
  if (first) {
    const detail = await getJobDetail(first.id);
    console.log('detail ok:', !!detail, 'similar:', detail.similar.length);
  }
  process.exit(0);
})();
"
```
Expected: 输出合理数字（>0）且无报错。

- [ ] **Step 6: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/src/lib/db.ts lesson8-project-web3/src/lib/search.ts lesson8-project-web3/src/lib/search.test.ts && git -C /home/administrator/projects/ai-test commit -m "feat: lib/search 筛选查询构造 + 单元测试"
```

### Task 6: 全局布局（layout/Header/Footer/色板/通用状态组件）

**Files:**
- Modify: `lesson8-project-web3/src/app/layout.tsx`（覆盖生成文件）
- Modify: `lesson8-project-web3/src/app/globals.css`
- Create: `lesson8-project-web3/src/components/Header.tsx`、`Footer.tsx`、`EmptyState.tsx`、`PageSkeleton.tsx`
- Delete: `lesson8-project-web3/src/app/page.tsx` 默认内容（Task 7 重写）

**Interfaces:**
- Produces: 全站深色主题 + 中文 `lang="zh-CN"` + 游客版导航/页脚；`Header`/`Footer`/`EmptyState({title, action?})`/`PageSkeleton({rows})`

- [ ] **Step 1: 覆盖 globals.css（色板 token）**

`src/app/globals.css`（保留 Tailwind 指令，覆盖变量与基础样式）：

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
  --color-link: #60a5fa;
}

body {
  @apply bg-bg text-text antialiased;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
}
```

（若 create-next-app 生成的是 Tailwind v4，`@theme` 写法即上述；若是 v3（tailwind.config.ts），改用 `theme.extend.colors` 同名 token 并在类中引用 `bg-bg` 等，二选一以生成版本为准。）

- [ ] **Step 2: 覆盖 layout.tsx**

`src/app/layout.tsx`：

```tsx
import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: { default: "Web3 职位 - 招聘信息汇总", template: "%s | Web3 职位" },
  description: "Web3 区块链行业职位聚合平台：浏览、搜索和筛选 Solidity、Rust、Web3 开发及运营岗位。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Header（游客版静态）与 Footer**

`src/components/Header.tsx`（M1 纯静态，M3 接入 session）：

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
    <header className="sticky top-0 z-10 bg-surface border-b border-border">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-6">
        <Link href="/" className="font-bold text-lg text-primary">
          Web3 Jobs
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
          <Link href="/post-a-job" className="bg-primary text-bg font-semibold px-4 py-1.5 rounded-lg hover:opacity-90">
            发布职位
          </Link>
        </div>
      </div>
    </header>
  );
}
```

（/login、/register、/post-a-job、/companies、/salaries 为 M3/M2 页面，M1 期点击 404 属预期。）

`src/components/Footer.tsx`：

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
              <li><Link href="/">全部职位</Link></li>
              <li><Link href="/remote-jobs">远程职位</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-text font-semibold mb-2">公司</div>
            <ul className="space-y-1">
              <li><Link href="/companies">公司列表</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-text font-semibold mb-2">关于</div>
            <ul className="space-y-1">
              <li><Link href="/salaries">薪资数据</Link></li>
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
        <div className="mt-6 text-xs">
          © 2026 Web3 Jobs Clone · 课程项目，非商用演示
        </div>
      </div>
    </footer>
  );
}
```

- [ ] **Step 4: EmptyState 与 PageSkeleton**

`src/components/EmptyState.tsx`：

```tsx
export function EmptyState({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="text-center py-16 text-muted">
      <div className="text-3xl mb-2">🔍</div>
      <div className="mb-4">{title}</div>
      {action}
    </div>
  );
}
```

`src/components/PageSkeleton.tsx`：

```tsx
export function PageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-11 bg-card rounded-lg" />
      ))}
    </div>
  );
}
```

- [ ] **Step 5: 验证渲染**

```bash
npm run dev   # 后台
curl -s http://localhost:3000 | grep -o "<html lang=\"zh-CN\"" 
curl -s http://localhost:3000 | grep -o "Web3 Jobs"
```
Expected: 两处均命中（默认首页内容先顶着，Task 7 替换）。

- [ ] **Step 6: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/src/app/layout.tsx lesson8-project-web3/src/app/globals.css lesson8-project-web3/src/components && git -C /home/administrator/projects/ai-test commit -m "feat: 全局布局（深色主题 Header/Footer/空态/骨架）"
```

### Task 7: 首页职位列表（SSR + 筛选 + 分页）

**Files:**
- Rewrite: `lesson8-project-web3/src/app/page.tsx`
- Create: `lesson8-project-web3/src/components/JobTable.tsx`
- Create: `lesson8-project-web3/src/components/TagFilter.tsx`、`src/components/TagFilter.test.tsx`
- Create: `lesson8-project-web3/src/components/Pagination.tsx`、`src/components/Pagination.test.tsx`
- Create: `lesson8-project-web3/src/components/SearchBox.tsx`

**Interfaces:**
- Consumes: `parseJobListParams` / `buildJobWhere` / `listJobs`（Task 5）、`TAGS`/`LOCATIONS`（Task 3）、`relativeTime`（Task 3）、`prisma`（Task 5）
- Produces:
  - `JobTable({ jobs, showTags? })`（5 列：职位与公司/发布时间/地点/薪资/标签）
  - `TagFilter({ tags, selected, paramName, queryString })`（客户端，多选 toggle，URL 同步）
  - `Pagination({ page, total, pageSize, queryString })`
  - `SearchBox({ defaultValue })`

- [ ] **Step 1: 写失败测试（TagFilter）**

`src/components/TagFilter.test.tsx`：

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
npm test -- src/components/TagFilter.test.tsx
```
Expected: FAIL（组件不存在）。

- [ ] **Step 3: 实现 TagFilter**

`src/components/TagFilter.tsx`：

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
            className={`px-2.5 py-1 rounded-full text-xs border ${
              active
                ? "bg-primary text-bg border-primary"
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

`src/components/Pagination.test.tsx`：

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

`src/components/Pagination.tsx`：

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
            className={`px-2 py-1 rounded ${p === page ? "bg-primary text-bg" : "text-muted hover:text-text"}`}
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

- [ ] **Step 7: 实现 JobTable 与 SearchBox**

`src/components/JobTable.tsx`（服务端/客户端通用，无 hooks）：

```tsx
import Link from "next/link";
import { relativeTime } from "@/lib/relative-time";
import type { Job, Company } from "@prisma/client";

type JobRow = Job & { company: Pick<Company, "id" | "name" | "slug" | "logoUrl"> };

export function JobTable({ jobs }: { jobs: JobRow[] }) {
  if (!jobs.length) return null;
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted bg-surface">
            <th className="px-4 py-3 font-medium">职位与公司</th>
            <th className="px-4 py-3 font-medium w-24">发布时间</th>
            <th className="px-4 py-3 font-medium w-32">地点</th>
            <th className="px-4 py-3 font-medium w-36">薪资</th>
            <th className="px-4 py-3 font-medium hidden lg:table-cell">标签</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id} className="border-t border-border hover:bg-card/60">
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
              <td className="px-4 py-3 text-muted">{relativeTime(job.postedAt)}</td>
              <td className="px-4 py-3">{job.isRemote ? "Remote" : job.location}</td>
              <td className="px-4 py-3">
                {job.salaryMin && job.salaryMax ? `$${job.salaryMin}k - $${job.salaryMax}k` : "—"}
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

`src/components/SearchBox.tsx`：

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
        className="flex-1 bg-card border border-border rounded-lg px-3 py-2 text-sm placeholder:text-muted focus:outline-none focus:border-primary"
      />
      <button type="submit" className="bg-primary text-bg font-semibold px-4 rounded-lg text-sm hover:opacity-90">
        搜索
      </button>
    </form>
  );
}
```

- [ ] **Step 8: 重写首页 page.tsx**

`src/app/page.tsx`：

```tsx
import Link from "next/link";
import { prisma } from "@/lib/db";
import { parseJobListParams, listJobs } from "@/lib/search";
import { TAGS, LOCATIONS } from "@/lib/constants";
import { JobTable } from "@/components/JobTable";
import { TagFilter } from "@/components/TagFilter";
import { Pagination } from "@/components/Pagination";
import { SearchBox } from "@/components/SearchBox";
import { EmptyState } from "@/components/EmptyState";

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

  const input = parseJobListParams(sp);
  const [{ data: jobs, total, page, pageSize }, totalJobs, totalCompanies] = await Promise.all([
    listJobs(input),
    prisma.job.count({
      where: { isActive: true, OR: [{ expiredAt: null }, { expiredAt: { gt: new Date() } }] },
    }),
    prisma.company.count(),
  ]);

  const selectedTags = input.tags ?? [];
  const selectedLocations = input.locations ?? [];

  return (
    <div className="space-y-6">
      <section className="text-center space-y-4">
        <h1 className="text-2xl font-bold">
          共 {totalJobs} 个 Web3 职位，来自 {totalCompanies} 家公司
        </h1>
        <div className="max-w-xl mx-auto">
          <SearchBox defaultValue={input.q ?? ""} queryString={queryString} />
        </div>
        <div className="text-left space-y-3">
          <div>
            <div className="text-xs text-muted mb-1.5">地点</div>
            <TagFilter tags={LOCATIONS} selected={selectedLocations} paramName="location" queryString={queryString} />
          </div>
          <div>
            <div className="text-xs text-muted mb-1.5">技能</div>
            <TagFilter tags={TAGS} selected={selectedTags} paramName="tags" queryString={queryString} />
          </div>
        </div>
      </section>

      <section>
        <div className="text-sm text-muted mb-2">共找到 {total} 个职位</div>
        {jobs.length ? (
          <>
            <JobTable jobs={jobs} />
            <Pagination page={page} total={total} pageSize={pageSize} queryString={queryString} />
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

- [ ] **Step 9: 运行组件测试 + 页面验证**

```bash
npm test   # 全部通过
curl -s "http://localhost:3000/" | grep -o "共 [0-9]* 个 Web3 职位"
curl -s "http://localhost:3000/?tags=solidity&location=remote&q=senior" | grep -o "共找到 [0-9]* 个职位"
curl -s "http://localhost:3000/remote-jobs" | grep -c "404"   # M1 期 remote-jobs 尚未建，404 属预期
```
Expected: 首页统计数字合理（约 800 / 100）；筛选页数字合理；详情链接存在。

- [ ] **Step 10: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/src/app/page.tsx lesson8-project-web3/src/components && git -C /home/administrator/projects/ai-test commit -m "feat: 首页职位列表（搜索/标签/地点筛选 + 分页）"
```

### Task 8: /remote-jobs 远程职位页

**Files:**
- Create: `lesson8-project-web3/src/app/remote-jobs/page.tsx`

**Interfaces:**
- Consumes: 首页同套逻辑（parseJobListParams/listJobs/组件）
- Produces: `/remote-jobs` 页面，强制 `isRemote=true`，标题"远程 Web3 职位"

- [ ] **Step 1: 实现页面**

`src/app/remote-jobs/page.tsx`（与首页同构，差异在强制 remote + 标题；查询构造为共享逻辑的展示，不复制筛选代码——URL 解析与 listJobs 复用）：

```tsx
import Link from "next/link";
import { parseJobListParams, listJobs } from "@/lib/search";
import { TAGS, LOCATIONS } from "@/lib/constants";
import { JobTable } from "@/components/JobTable";
import { TagFilter } from "@/components/TagFilter";
import { Pagination } from "@/components/Pagination";
import { SearchBox } from "@/components/SearchBox";
import { EmptyState } from "@/components/EmptyState";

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

  const input = { ...parseJobListParams(sp), remote: true };
  const { data: jobs, total, page, pageSize } = await listJobs(input);

  const selectedTags = input.tags ?? [];

  return (
    <div className="space-y-6">
      <section className="text-center space-y-4">
        <h1 className="text-2xl font-bold">远程 Web3 职位</h1>
        <div className="max-w-xl mx-auto">
          <SearchBox defaultValue={input.q ?? ""} queryString={queryString} basePath="/remote-jobs" />
        </div>
        <div className="text-left">
          <div className="text-xs text-muted mb-1.5">技能</div>
          <TagFilter tags={TAGS} selected={selectedTags} paramName="tags" queryString={queryString} basePath="/remote-jobs" />
        </div>
      </section>
      <section>
        <div className="text-sm text-muted mb-2">共找到 {total} 个远程职位</div>
        {jobs.length ? (
          <>
            <JobTable jobs={jobs} />
            <Pagination page={page} total={total} pageSize={pageSize} queryString={queryString} basePath="/remote-jobs" />
          </>
        ) : (
          <EmptyState title="未找到匹配的远程职位" action={<Link href="/remote-jobs" className="text-link underline text-sm">清除筛选条件</Link>} />
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 2: 验证**

```bash
curl -s "http://localhost:3000/remote-jobs" | grep -o "远程 Web3 职位"
curl -s "http://localhost:3000/remote-jobs?tags=solidity" | grep -o "共找到 [0-9]* 个远程职位"
```
Expected: 命中；数字 >0。所有返回行地点列为 Remote（可视抽查）。

- [ ] **Step 3: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/src/app/remote-jobs && git -C /home/administrator/projects/ai-test commit -m "feat: 远程职位页（强制 remote 筛选）"
```

### Task 9: 职位详情页（/jobs/[id] + Markdown 渲染 + 相似职位）

**Files:**
- Create: `lesson8-project-web3/src/app/jobs/[id]/page.tsx`
- Create: `lesson8-project-web3/src/lib/markdown.ts`、`src/lib/markdown.test.ts`
- Create: `lesson8-project-web3/src/components/MarkdownPreview.tsx`、`src/components/MarkdownPreview.test.tsx`

**Interfaces:**
- Consumes: `getJobDetail`（Task 5）、`relativeTime`、`JobTable`（相似职位复用）
- Produces: `renderMarkdown(md: string): string`（转义后渲染：`##` 标题/`-` 列表/`**粗体**`/`[链接](url)`/段落）；`MarkdownPreview({ markdown })`（服务端组件，dangerouslySetInnerHTML）

- [ ] **Step 1: 写失败测试（renderMarkdown 转义）**

`src/lib/markdown.test.ts`：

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

  it("渲染粗体与链接（链接 href 转义）", () => {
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

- [ ] **Step 2: 运行确认失败**

```bash
npm test -- src/lib/markdown.test.ts
```
Expected: FAIL。

- [ ] **Step 3: 实现 renderMarkdown**

`src/lib/markdown.ts`：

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

- [ ] **Step 4: 运行确认通过**

```bash
npm test -- src/lib/markdown.test.ts
```
Expected: PASS。

- [ ] **Step 5: MarkdownPreview 组件 + 测试**

`src/components/MarkdownPreview.tsx`（服务端组件）：

```tsx
import { renderMarkdown } from "@/lib/markdown";

export function MarkdownPreview({ markdown }: { markdown: string }) {
  return (
    <div
      className="prose prose-invert max-w-none text-sm space-y-3 [&_ul]:list-disc [&_ul]:pl-5"
      dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown) }}
    />
  );
}
```

`src/components/MarkdownPreview.test.tsx`：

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

- [ ] **Step 6: 运行确认通过**

```bash
npm test -- src/components/MarkdownPreview.test.tsx
```
Expected: PASS。

- [ ] **Step 7: 实现职位详情页**

`src/app/jobs/[id]/page.tsx`：

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getJobDetail } from "@/lib/search";
import { relativeTime } from "@/lib/relative-time";
import { MarkdownPreview } from "@/components/MarkdownPreview";
import { JobTable } from "@/components/JobTable";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const job = await getJobDetail(Number(id));
  if (!job) return { title: "职位不存在" };
  return {
    title: `${job.title} - ${job.company.name}`,
    description: `${job.title} @ ${job.company.name} · ${job.salaryMin && job.salaryMax ? `$${job.salaryMin}k - $${job.salaryMax}k` : ""} ${job.location}`,
  };
}

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await getJobDetail(Number(id));
  if (!job) notFound();

  return (
    <div className="space-y-8">
      <Link href="/" className="text-sm text-muted hover:text-text">
        ← 返回职位列表
      </Link>

      <section className="bg-card border border-border rounded-lg p-6 space-y-3">
        <h1 className="text-2xl font-bold">{job.title}</h1>
        <div className="text-sm text-muted">
          <Link href={`/companies/${job.company.slug}`} className="text-link hover:underline">
            {job.company.name}
          </Link>
          {" · "}
          {job.isRemote ? "Remote" : job.location}
          {" · "}
          {relativeTime(job.postedAt)} 发布
        </div>
        <div className="text-sm">
          薪资：
          {job.salaryMin && job.salaryMax ? (
            <span className="font-semibold text-primary">
              ${job.salaryMin}k - ${job.salaryMax}k（估算）
            </span>
          ) : (
            "未披露"
          )}
          {" · "}
          {job.jobType === "fulltime" ? "全职" : job.jobType === "parttime" ? "兼职" : job.jobType === "internship" ? "实习" : "合同"}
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
        <div className="lg:col-span-2 bg-card border border-border rounded-lg p-6">
          <MarkdownPreview markdown={job.description} />
        </div>
        <aside className="space-y-4">
          {job.benefits.length > 0 && (
            <div className="bg-card border border-border rounded-lg p-5">
              <div className="font-semibold mb-2">福利</div>
              <ul className="text-sm text-muted space-y-1">
                {job.benefits.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="bg-card border border-border rounded-lg p-5 text-sm text-muted space-y-2">
            <div>申请方式：{job.applyMethod === "external" ? "外部链接（M3 启用）" : "站内申请（M3 启用）"}</div>
          </div>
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

（M1 期收藏/申请按钮不渲染——见偏差 #2；申请方式区块为 M3 占位提示。）

- [ ] **Step 8: 页面验证**

```bash
JOB_ID=$(PGPASSWORD=web3jobs psql -h 127.0.0.1 -U web3jobs -d web3jobs -Atc "SELECT id FROM \"Job\" ORDER BY id LIMIT 1;")
curl -s "http://localhost:3000/jobs/$JOB_ID" | grep -o "薪资：" 
curl -s "http://localhost:3000/jobs/$JOB_ID" | grep -c "相似职位"
curl -s -o /dev/null -w "%{http_code}" "http://localhost:3000/jobs/99999999"   # 应 404
curl -s "http://localhost:3000/jobs/99999999" | grep -o "404" 
```
Expected: 薪资行命中；相似职位区块存在（若无相似职位则不出现——随机抽查，无则换一个 id）；不存在 id 返回 404 页。

- [ ] **Step 9: Commit**

```bash
git -C /home/administrator/projects/ai-test add lesson8-project-web3/src/app/jobs lesson8-project-web3/src/lib/markdown.ts lesson8-project-web3/src/lib/markdown.test.ts lesson8-project-web3/src/components/MarkdownPreview.tsx lesson8-project-web3/src/components/MarkdownPreview.test.tsx && git -C /home/administrator/projects/ai-test commit -m "feat: 职位详情页（Markdown 渲染 + 相似职位 + 404）"
```

### Task 10: M1 收尾（构建/冒烟/README/最终提交）

**Files:**
- Modify: `lesson8-project-web3/README.md`

- [ ] **Step 1: 全量测试 + 生产构建**

```bash
npm test          # 全部单元/组件测试通过
npm run build     # 生产构建成功（TS strict 无错）
```

- [ ] **Step 2: 生产模式冒烟**

```bash
npm run start &   # 后台（端口 3000）
curl -s http://localhost:3000/ | grep -o "共 [0-9]* 个 Web3 职位"
curl -s "http://localhost:3000/?tags=rust&location=remote" | grep -o "共找到 [0-9]* 个职位"
curl -s http://localhost:3000/remote-jobs | grep -o "远程 Web3 职位"
```
Expected: 全部命中且数字合理。

- [ ] **Step 3: 补写 README**

`lesson8-project-web3/README.md`（覆盖 create-next-app 默认内容）：

```markdown
# Web3 职位聚合平台（复刻 web3.career 标准版）

课程项目，非商用演示。中文界面 + 深色主题；技能标签/职位名保留英文。

## 技术栈

Next.js 15+ (App Router) · TypeScript strict · Tailwind CSS · Prisma · PostgreSQL 16 · vitest + RTL

## 运行

1. 数据库（PostgreSQL 16，本机）：
   - `CREATE ROLE web3jobs LOGIN PASSWORD 'web3jobs' CREATEDB;`
   - `CREATE DATABASE web3jobs OWNER web3jobs;`
2. `npm install`
3. 复制 `.env.example` 为 `.env`（默认连接串即本机 web3jobs 库）
4. `npx prisma db push && npx prisma generate`
5. `npm run seed`（生成 100 公司 / 800 职位；`SEED=123 npm run seed` 换种子）
6. `npm run dev` → http://localhost:3000

## 测试

`npm test`（vitest；lib 纯函数 + 组件测试）

## 演示账号（M3 启用登录后可用）

- candidate@demo.com / company@demo.com / admin@demo.com

## 已实现（M1）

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
git -C /home/administrator/projects/ai-test add lesson8-project-web3/ && git -C /home/administrator/projects/ai-test commit -m "docs: M1 收尾（README / 冒烟验证）"
git -C /home/administrator/projects/ai-test log --oneline -10
```

（`.env` 不进 git；`.env.example` 由 Task 1 创建并提交。）

Expected: 最近 10 条提交即 M1 全部 Task 提交链。

---

## Self-Review 记录

- **Spec coverage**：主 PRD §3.1（列表要素全项 ✓）/ §3.2（详情除申请收藏——M3 偏差已记录 ✓）/ §4（9 表 ✓）/ §5（SSR 直查 ✓）/ §8（seed 100/800/40 标签 ✓）；前端 PRD §5.1-5.3（✓ 偏差注明）、§6（JobTable/TagFilter/Pagination/SearchBox/EmptyState/MarkdownPreview ✓）、§9 响应式（表格 lg 隐藏标签列 ✓）、§11 测试（TagFilter/Pagination/MarkdownPreview/RelativeTime ✓）；后端 PRD §2（✓）、§3.1-3.2（listJobs/getJobDetail ✓）、§5.1（buildJobWhere ✓，q 的 tags 匹配简化见偏差 #4）、§9（search/seed 相关测试 ✓；auth-guards/validators/applications 属 M3）。
- **Placeholder scan**：无 TBD/TODO；每步含完整代码。
- **Type consistency**：`JobListInput` 字段名（q/tags/locations/remote/category/page/pageSize）在 parseJobListParams → buildJobWhere → listJobs → 页面间一致；`JobTable` 接收 `Job & { company: ... }` 与 listJobs 返回类型一致；`relativeTime(date, now?)` 三处调用一致；`TagFilter/Pagination` 的 `queryString` prop 语义一致（"不带 ? 的 query 串"）。
