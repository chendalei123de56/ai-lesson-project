import { z } from "zod";

// Express query 里重复参数是数组、单参数是字符串，统一预处理成数组
function strArray(max: number) {
  return z.preprocess(
    (v) => (v === undefined ? undefined : Array.isArray(v) ? v : [v]),
    z.array(z.string().min(1).max(max)).max(50).optional()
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
