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
