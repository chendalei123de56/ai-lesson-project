const BASE = process.env.BACKEND_URL ?? "http://127.0.0.1:4000";

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number
  ) {
    super(message);
  }
}

export async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    let code = "INTERNAL";
    let message = "请求失败";
    try {
      const body = await res.json();
      if (body?.error?.code) {
        code = body.error.code;
        message = body.error.message;
      }
    } catch {
      // 响应体非 JSON，用兜底值
    }
    throw new ApiError(code, message, res.status);
  }
  return res.json() as Promise<T>;
}
