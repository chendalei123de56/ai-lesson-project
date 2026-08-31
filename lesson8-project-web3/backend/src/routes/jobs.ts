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
