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
