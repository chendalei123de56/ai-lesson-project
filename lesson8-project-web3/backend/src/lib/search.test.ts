import { describe, expect, it } from "vitest";
import { buildJobWhere } from "./search";

describe("buildJobWhere", () => {
  it("恒含 active + 过期过滤", () => {
    const w = buildJobWhere({});
    expect(w.isActive).toBe(true);
    expect(w.AND).toBeDefined();
    const expiry = (w.AND as any[])[0];
    expect(expiry.OR).toHaveLength(2);
  });

  it("q 匹配 title/tags/公司名（OR 组）", () => {
    const w = buildJobWhere({ q: "solidity" });
    const qGroup = (w.AND as any[])[1];
    expect(qGroup.OR).toHaveLength(3);
    expect(qGroup.OR[0].title.contains).toBe("solidity");
    expect(qGroup.OR[1].tags.hasSome).toEqual(["solidity"]);
  });

  it("tags 多选 AND 交集", () => {
    const w = buildJobWhere({ tags: ["solidity", "rust"] });
    const groups = (w.AND as any[]).slice(1);
    expect(groups).toHaveLength(2);
    expect(groups[0].tags.has).toBe("solidity");
    expect(groups[1].tags.has).toBe("rust");
  });

  it("location 多选 OR，remote 特例转 isRemote", () => {
    const w = buildJobWhere({ locations: ["remote", "London"] });
    const loc = (w.AND as any[]).find(
      (g: any) => g.OR && g.OR[0] && (g.OR[0].isRemote !== undefined || g.OR[0].location)
    );
    expect(loc.OR).toEqual([{ isRemote: true }, { location: { contains: "London", mode: "insensitive" } }]);
  });

  it("remote 与 category 组合", () => {
    const w = buildJobWhere({ remote: true, category: "nontech" });
    const groups = w.AND as any[];
    expect(groups.some((g) => g.isRemote === true)).toBe(true);
    expect(groups.some((g) => g.category === "nontech")).toBe(true);
  });
});
