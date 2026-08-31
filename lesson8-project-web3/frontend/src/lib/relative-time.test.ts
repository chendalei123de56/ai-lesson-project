import { describe, expect, it } from "vitest";
import { relativeTime } from "./relative-time";

describe("relativeTime", () => {
  const now = new Date("2026-08-31T12:00:00Z");

  it("59 分钟内显示分钟", () => {
    expect(relativeTime(new Date("2026-08-31T11:01:00Z"), now)).toBe("59m 前");
  });
  it("1-23 小时显示小时", () => {
    expect(relativeTime(new Date("2026-08-30T13:00:00Z"), now)).toBe("23h 前");
  });
  it("1-29 天显示天", () => {
    expect(relativeTime(new Date("2026-08-25T12:00:00Z"), now)).toBe("6d 前");
  });
  it("30-364 天显示周", () => {
    expect(relativeTime(new Date("2026-08-01T12:00:00Z"), now)).toBe("4w 前");
  });
  it("≥365 天显示年", () => {
    expect(relativeTime(new Date("2025-01-01T12:00:00Z"), now)).toBe("1 年前");
  });
  it("不足 1 分钟显示刚刚", () => {
    expect(relativeTime(new Date("2026-08-31T11:59:30Z"), now)).toBe("刚刚");
  });
});
