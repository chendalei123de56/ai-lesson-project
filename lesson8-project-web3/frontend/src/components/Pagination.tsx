import Link from "next/link";

function pageUrl(basePath: string, queryString: string, page: number): string {
  const params = new URLSearchParams(queryString);
  if (page <= 1) {
    params.delete("page");
  } else {
    params.set("page", String(page));
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function range(start: number, end: number): number[] {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export function Pagination({
  page,
  total,
  pageSize,
  queryString,
  basePath = "/",
}: {
  page: number;
  total: number;
  pageSize: number;
  queryString: string;
  basePath?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  let pages: (number | "…")[];
  if (totalPages <= 10) {
    pages = range(1, totalPages);
  } else {
    pages = [
      1,
      ...(page > 3 ? (["…"] as const) : []),
      ...range(Math.max(2, page - 1), Math.min(totalPages - 1, page + 1)),
      ...(page < totalPages - 2 ? (["…"] as const) : []),
      totalPages,
    ];
    pages = Array.from(new Set(pages));
  }

  return (
    <nav className="flex items-center gap-1 text-sm mt-4" aria-label="分页">
      <Link
        href={pageUrl(basePath, queryString, page - 1)}
        aria-disabled={page <= 1}
        aria-label="上一页"
        className={page <= 1 ? "pointer-events-none text-muted" : "text-link hover:underline"}
      >
        ‹ Prev
      </Link>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="text-muted">…</span>
        ) : (
          <Link
            key={p}
            href={pageUrl(basePath, queryString, p)}
            aria-current={p === page ? "page" : undefined}
            className={`px-2 py-1 rounded ${
              p === page
                ? "bg-primary text-bg shadow-[0_0_10px_rgba(34,197,94,0.45)]"
                : "text-muted hover:text-text"
            }`}
          >
            {p}
          </Link>
        )
      )}
      <Link
        href={pageUrl(basePath, queryString, page + 1)}
        aria-disabled={page >= totalPages}
        aria-label="下一页"
        className={page >= totalPages ? "pointer-events-none text-muted" : "text-link hover:underline"}
      >
        Next ›
      </Link>
    </nav>
  );
}
