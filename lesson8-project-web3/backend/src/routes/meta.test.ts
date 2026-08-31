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
