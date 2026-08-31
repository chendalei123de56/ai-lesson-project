"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SearchBox({
  defaultValue,
  queryString,
  basePath = "/",
}: {
  defaultValue: string;
  queryString: string;
  basePath?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams(queryString);
    const q = value.trim();
    if (q) {
      params.set("q", q);
    } else {
      params.delete("q");
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="按职位、技能或公司搜索"
        aria-label="搜索职位"
        className="flex-1 bg-card border border-border rounded-lg px-3 py-2 text-sm placeholder:text-muted focus:outline-none focus:border-primary focus:shadow-[0_0_0_3px_rgba(34,197,94,0.15)] transition-shadow"
      />
      <button
        type="submit"
        className="bg-gradient-to-r from-primary to-neon text-bg font-semibold px-4 rounded-lg text-sm hover:shadow-[0_0_16px_rgba(34,197,94,0.4)] transition-shadow"
      >
        搜索
      </button>
    </form>
  );
}
