import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Pagination } from "./Pagination";

describe("Pagination", () => {
  it("第 1 页时 Prev 禁用", () => {
    render(<Pagination page={1} total={100} pageSize={20} queryString="" />);
    const prev = screen.getByText("‹ Prev");
    expect(prev.getAttribute("aria-disabled")).toBe("true");
  });

  it("共 100 条 / 20 每页 = 5 页", () => {
    render(<Pagination page={3} total={100} pageSize={20} queryString="" />);
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.queryByText("6")).not.toBeInTheDocument();
  });

  it("超 10 页显示省略号", () => {
    render(<Pagination page={1} total={500} pageSize={20} queryString="" />);
    expect(screen.getAllByText("…").length).toBeGreaterThan(0);
  });

  it("页码链接保留现有 query", () => {
    render(<Pagination page={2} total={100} pageSize={20} queryString="tags=solidity" />);
    const next = screen.getByText("Next ›");
    expect(next.closest("a")?.getAttribute("href")).toBe("/?tags=solidity&page=3");
  });
});
