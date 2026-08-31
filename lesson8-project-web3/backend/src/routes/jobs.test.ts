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
