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
