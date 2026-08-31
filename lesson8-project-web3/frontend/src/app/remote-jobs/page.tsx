import Link from "next/link";
import { ApiError, apiFetch } from "@/lib/api";
import type { JobListResponse, MetaResponse } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";
import { JobTable } from "@/components/JobTable";
import { Pagination } from "@/components/Pagination";
import { SearchBox } from "@/components/SearchBox";
import { TagFilter } from "@/components/TagFilter";

export default async function RemoteJobsPage({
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

  // 本页强制远程：单独构造发给后端的 query（URL 自身不带 remote，保持干净）
  const backendSp = new URLSearchParams(sp);
  backendSp.set("remote", "1");
  const backendQs = backendSp.toString();

  let jobsRes: JobListResponse;
  let meta: MetaResponse;
  try {
    [jobsRes, meta] = await Promise.all([
      apiFetch<JobListResponse>(`/api/jobs?${backendQs}`),
      apiFetch<MetaResponse>("/api/meta"),
    ]);
  } catch (err) {
    const message =
      err instanceof ApiError ? `${err.code}: ${err.message}` : "无法连接后端服务";
    return (
      <EmptyState
        title={message}
        action={
          <Link href="/remote-jobs" className="text-link underline text-sm">
            重新加载
          </Link>
        }
      />
    );
  }

  const selectedTags = sp.getAll("tags");

  return (
    <div className="space-y-8">
      <section className="text-center space-y-6 pt-4">
        <h1 className="text-3xl font-bold">
          <span className="bg-gradient-to-r from-primary via-neon to-cyan bg-clip-text text-transparent [filter:drop-shadow(0_0_16px_rgba(34,197,94,0.35))]">
            远程 Web3 职位
          </span>
          <span className="block mt-2 text-base font-normal text-muted">
            随时随地，加入去中心化团队
          </span>
        </h1>
        <div className="max-w-xl mx-auto">
          <SearchBox defaultValue={sp.get("q") ?? ""} queryString={queryString} basePath="/remote-jobs" />
        </div>
        <div className="text-left max-w-4xl mx-auto">
          <div className="text-xs text-muted mb-1.5 font-mono-num">$ skill --filter</div>
          <TagFilter
            tags={meta.tags}
            selected={selectedTags}
            paramName="tags"
            queryString={queryString}
            basePath="/remote-jobs"
          />
        </div>
      </section>

      <section>
        <div className="text-sm text-muted mb-3 font-mono-num">
          共找到 {jobsRes.total} 个远程职位
        </div>
        {jobsRes.data.length ? (
          <>
            <JobTable jobs={jobsRes.data} />
            <Pagination
              page={jobsRes.page}
              total={jobsRes.total}
              pageSize={jobsRes.pageSize}
              queryString={queryString}
              basePath="/remote-jobs"
            />
          </>
        ) : (
          <EmptyState
            title="未找到匹配的远程职位"
            action={
              <Link href="/remote-jobs" className="text-link underline text-sm">
                清除筛选条件
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}
