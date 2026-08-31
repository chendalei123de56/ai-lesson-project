import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "./api";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

afterEach(() => {
  fetchMock.mockReset();
});

describe("apiFetch", () => {
  it("返回解析后的 JSON", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: [1] }), { status: 200 }));
    expect(await apiFetch("/api/jobs")).toEqual({ data: [1] });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:4000/api/jobs",
      expect.objectContaining({ headers: { "Content-Type": "application/json" } })
    );
  });

  it("非 2xx 抛 ApiError（code/message 来自响应体）", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "JOB_NOT_FOUND", message: "职位不存在" } }), {
        status: 404,
      })
    );
    await expect(apiFetch("/api/jobs/1")).rejects.toMatchObject({
      code: "JOB_NOT_FOUND",
      status: 404,
    });
  });

  it("响应体非 JSON 时兜底 INTERNAL", async () => {
    fetchMock.mockResolvedValue(new Response("oops", { status: 500 }));
    await expect(apiFetch("/api/jobs")).rejects.toMatchObject({ code: "INTERNAL" });
  });
});
