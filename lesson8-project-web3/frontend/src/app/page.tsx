import Link from "next/link";
import { ApiError, apiFetch } from "@/lib/api";
import type { JobListResponse, MetaResponse } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { JobTable } from "@/components/JobTable";
import { Pagination } from "@/components/Pagination";
import { SearchBox } from "@/components/SearchBox";
import { TagFilter } from "@/components/TagFilter";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) value.forEach((v) => sp.append(key, v));
    else if (value !== undefined) sp.set(key, value);
  }
  const queryString = sp.toString();

  let jobsRes: JobListResponse;
  let meta: MetaResponse;
  try {
    [jobsRes, meta] = await Promise.all([
      apiFetch<JobListResponse>(`/api/jobs${queryString ? `?${queryString}` : ""}`),
      apiFetch<MetaResponse>("/api/meta"),
    ]);
  } catch (err) {
    const message =
      err instanceof ApiError ? `${err.code}: ${err.message}` : "无法连接后端服务";
    return (
      <EmptyState
        title={message}
        action={
          <div className="text-sm space-y-1">
            <div>请确认 backend 已启动（根目录 npm run dev:backend）且已执行 seed。</div>
            <Link href="/" className="text-link underline">
              重新加载
            </Link>
          </div>
        }
      />
    );
  }

  const selectedTags = sp.getAll("tags");
  const selectedLocations = sp.getAll("location");

  return (
    <div className="space-y-8">
      <section className="text-center space-y-6 pt-4">
        <h1 className="text-3xl font-bold">
          <span className="bg-gradient-to-r from-primary via-neon to-cyan bg-clip-text text-transparent [filter:drop-shadow(0_0_16px_rgba(34,197,94,0.35))]">
            共 {meta.totalJobs} 个 Web3 职位
          </span>
          <span className="block mt-2 text-base font-normal text-muted">
            来自 {meta.totalCompanies} 家公司 · 浏览、搜索、筛选你的下一份加密世界工作
          </span>
        </h1>
        <div className="max-w-xl mx-auto">
          <SearchBox defaultValue={sp.get("q") ?? ""} queryString={queryString} />
        </div>
        <div className="text-left space-y-4 max-w-4xl mx-auto">
          <div>
            <div className="text-xs text-muted mb-1.5 font-mono-num">$ location --filter</div>
            <TagFilter
              tags={meta.locations}
              selected={selectedLocations}
              paramName="location"
              queryString={queryString}
            />
          </div>
          <div>
            <div className="text-xs text-muted mb-1.5 font-mono-num">$ skill --filter</div>
            <TagFilter
              tags={meta.tags}
              selected={selectedTags}
              paramName="tags"
              queryString={queryString}
            />
          </div>
        </div>
      </section>

      <section>
        <div className="text-sm text-muted mb-3 font-mono-num">
          共找到 {jobsRes.total} 个职位
        </div>
        {jobsRes.data.length ? (
          <>
            <JobTable jobs={jobsRes.data} />
            <Pagination
              page={jobsRes.page}
              total={jobsRes.total}
              pageSize={jobsRes.pageSize}
              queryString={queryString}
            />
          </>
        ) : (
          <EmptyState
            title="未找到匹配的职位"
            action={
              <Link href="/" className="text-link underline text-sm">
                清除筛选条件
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}
