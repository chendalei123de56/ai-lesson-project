"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const VISIBLE = 12;

export function TagFilter({
  tags,
  selected,
  paramName,
  queryString,
  basePath = "/",
}: {
  tags: readonly string[];
  selected: string[];
  paramName: string;
  queryString: string;
  basePath?: string;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? tags : tags.slice(0, VISIBLE);

  function buildUrl(tag: string): string {
    const params = new URLSearchParams(queryString);
    const next = selected.includes(tag)
      ? selected.filter((t) => t !== tag)
      : [...selected, tag];
    params.delete(paramName);
    params.delete("page"); // 筛选变化时回到第 1 页
    next.forEach((t) => params.append(paramName, t));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {visible.map((tag) => {
        const active = selected.includes(tag);
        return (
          <a
            key={tag}
            href={buildUrl(tag)}
            onClick={(e) => {
              e.preventDefault();
              router.push(buildUrl(tag));
            }}
            aria-pressed={active}
            className={`px-2.5 py-1 rounded-full text-xs border transition-shadow ${
              active
                ? "bg-primary text-bg border-primary shadow-[0_0_10px_rgba(34,197,94,0.45)]"
                : "bg-card text-muted border-border hover:text-text hover:border-muted"
            }`}
          >
            {tag}
          </a>
        );
      })}
      {tags.length > VISIBLE && (
        <button
          type="button"
          className="text-xs text-link underline"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? "收起 ▴" : "显示更多 ▾"}
        </button>
      )}
    </div>
  );
}
