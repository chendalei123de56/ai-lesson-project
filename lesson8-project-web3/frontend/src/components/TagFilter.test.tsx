import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TagFilter } from "./TagFilter";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: pushMock }),
}));

describe("TagFilter", () => {
  it("点击标签生成保留现有参数的 URL", () => {
    render(
      <TagFilter tags={["solidity", "rust"]} selected={[]} paramName="tags" queryString="q=sol&location=remote" />
    );
    fireEvent.click(screen.getByRole("link", { name: "solidity" }));
    expect(pushMock).toHaveBeenCalledWith("/?q=sol&location=remote&tags=solidity");
  });

  it("已选标签点击后移除", () => {
    render(
      <TagFilter tags={["solidity", "rust"]} selected={["solidity"]} paramName="tags" queryString="" />
    );
    fireEvent.click(screen.getByRole("link", { name: "solidity" }));
    expect(pushMock).toHaveBeenCalledWith("/");
  });

  it("超过 12 个标签时显示更多按钮", () => {
    const many = Array.from({ length: 15 }, (_, i) => `tag${i}`);
    render(<TagFilter tags={many} selected={[]} paramName="tags" queryString="" />);
    expect(screen.getByText("显示更多 ▾")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "tag13" })).not.toBeInTheDocument();
  });
});
