import { describe, expect, it } from "vitest";
import { slugify } from "./slugify";

describe("slugify", () => {
  it("小写并转连字符", () => {
    expect(slugify("Binance Labs")).toBe("binance-labs");
  });
  it("去掉首尾连字符", () => {
    expect(slugify("  Uniswap!  ")).toBe("uniswap");
  });
  it("连续非字母数字合并为一个连字符", () => {
    expect(slugify("A&B  C")).toBe("a-b-c");
  });
  it("空输入兜底", () => {
    expect(slugify("!!!")).toBe("untitled");
  });
});
