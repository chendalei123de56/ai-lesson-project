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
