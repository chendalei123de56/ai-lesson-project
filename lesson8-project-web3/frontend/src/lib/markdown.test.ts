import { describe, expect, it } from "vitest";
import { renderMarkdown } from "./markdown";

describe("renderMarkdown", () => {
  it("转义 HTML 不执行脚本", () => {
    const out = renderMarkdown("<script>alert(1)</script>");
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;");
  });

  it("渲染 ## 标题", () => {
    const out = renderMarkdown("## 职位职责");
    expect(out).toContain("<h2>职位职责</h2>");
  });

  it("渲染无序列表", () => {
    const out = renderMarkdown("- 第一条\n- 第二条");
    expect(out).toContain("<li>第一条</li>");
    expect(out).toContain("<li>第二条</li>");
  });

  it("渲染粗体与链接（链接 href 白名单 http/https）", () => {
    const out = renderMarkdown("**重要** [官网](https://x.com)");
    expect(out).toContain("<strong>重要</strong>");
    expect(out).toContain('<a href="https://x.com" rel="noopener noreferrer">官网</a>');
  });

  it("渲染段落", () => {
    const out = renderMarkdown("第一段\n\n第二段");
    expect(out).toContain("<p>第一段</p>");
    expect(out).toContain("<p>第二段</p>");
  });
});
