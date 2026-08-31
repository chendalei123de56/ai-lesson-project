import "dotenv/config";
import { PrismaClient, JobCategory, JobType, ApplyMethod, Role } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { TAGS, INDUSTRIES, LOCATIONS, CITY_LOCATIONS, BENEFITS } from "../src/lib/constants";
import { slugify } from "../src/lib/slugify";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" });
const prisma = new PrismaClient({ adapter });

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
    const tags = Array.from(new Set([...role.tags, ...pickN(TAGS.filter((t) => !role.tags.includes(t)), randInt(1, 4))])).slice(0, 8);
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
    select: { salaryMin: true, salaryMax: true, description: true, isActive: true, tags: true },
  });
  const activeJobs = allJobs.filter((j) => j.isActive);
  if (activeJobs.length < 700) throw new Error(`seed 断言失败: 期望 ≥700 active 职位, 实际 ${activeJobs.length}`);
  if (allJobs.some((j) => j.description.length < 100)) throw new Error("seed 断言失败: 存在描述 <100 字符的职位");
  const tagCounts = allJobs.map((j) => j.tags.length); // 需要 select 增加 tags
  if (tagCounts.some((n) => n < 2 || n > 8)) throw new Error("seed 断言失败: 存在 tags 数量不在 2-8 的职位");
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
