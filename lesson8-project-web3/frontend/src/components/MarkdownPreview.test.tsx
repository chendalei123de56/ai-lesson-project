import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MarkdownPreview } from "./MarkdownPreview";

describe("MarkdownPreview", () => {
  it("渲染标题与列表", () => {
    render(<MarkdownPreview markdown={"## 职位职责\n\n- 任务一\n- 任务二"} />);
    expect(screen.getByText("职位职责")).toBeInTheDocument();
    expect(screen.getByText("任务一")).toBeInTheDocument();
  });

  it("脚本被转义为文本", () => {
    render(<MarkdownPreview markdown={"<script>alert(1)</script>"} />);
    expect(screen.queryByText("alert(1)", { exact: false })).not.toBeNull();
    expect(document.querySelector("script")).toBeNull();
  });
});
