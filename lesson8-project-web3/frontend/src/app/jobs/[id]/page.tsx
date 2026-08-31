import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import type { JobDetail, JobDetailResponse } from "@/lib/types";
import { relativeTime } from "@/lib/relative-time";
import { JobTable } from "@/components/JobTable";
import { MarkdownPreview } from "@/components/MarkdownPreview";

// React cache：generateMetadata 与页面共用同一次请求
const getJob = cache(async (id: number): Promise<JobDetail | null> => {
  try {
    const res = await apiFetch<JobDetailResponse>(`/api/jobs/${id}`);
    return res.data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const job = await getJob(Number(id));
  if (!job) return { title: "职位不存在" };
  return {
    title: `${job.title} - ${job.company.name}`,
    description: `${job.company.name} 的 ${job.title} 职位 · ${job.isRemote ? "Remote" : job.location}`,
  };
}

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await getJob(Number(id));
  if (!job) notFound();

  const jobTypeLabel =
    job.jobType === "fulltime" ? "全职"
    : job.jobType === "parttime" ? "兼职"
    : job.jobType === "internship" ? "实习"
    : "合同";

  return (
    <div className="space-y-8">
      <Link href="/" className="text-sm text-muted hover:text-text inline-block">
        ← 返回职位列表
      </Link>

      <section className="bg-card/60 border border-border rounded-lg p-6 space-y-3 card-glow">
        <div className="font-mono-num text-xs text-muted">▍JOB #{job.id}</div>
        <h1 className="text-2xl font-bold">{job.title}</h1>
        <div className="text-sm text-muted">
          <Link href={`/companies/${job.company.slug}`} className="text-link hover:underline">
            {job.company.name}
          </Link>
          {" · "}
          {job.isRemote ? <span className="text-neon font-mono-num">Remote</span> : job.location}
          {" · "}
          <span className="font-mono-num">{relativeTime(new Date(job.postedAt))} 发布</span>
        </div>
        <div className="text-sm">
          薪资：
          {job.salaryMin && job.salaryMax ? (
            <span className="font-mono-num font-semibold text-primary neon-glow">
              ${job.salaryMin}k - ${job.salaryMax}k
            </span>
          ) : (
            "未披露"
          )}
          <span className="text-muted">（估算）</span>
          {" · "}
          {jobTypeLabel}
          {" · "}
          {job.category === "tech" ? "技术" : "非技术"}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {job.tags.map((t) => (
            <span key={t} className="text-xs px-2 py-1 rounded-full bg-surface border border-border text-muted">
              {t}
            </span>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card/60 border border-border rounded-lg p-6">
          <MarkdownPreview markdown={job.description} />
        </div>
        <aside className="space-y-4">
          {job.benefits.length > 0 && (
            <div className="bg-card/60 border border-border rounded-lg p-5 card-glow">
              <div className="font-semibold mb-2">福利</div>
              <ul className="text-sm text-muted space-y-1">
                {job.benefits.map((b) => (
                  <li key={b}>+ {b}</li>
                ))}
              </ul>
            </div>
          )}
          {job.company.description && (
            <div className="bg-card/60 border border-border rounded-lg p-5 card-glow">
              <div className="font-semibold mb-2">公司</div>
              <div className="text-sm text-muted space-y-1">
                <div>{job.company.description}</div>
                {job.company.website && (
                  <a
                    href={job.company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-link underline block"
                  >
                    {job.company.website}
                  </a>
                )}
                {job.company.techStack.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {job.company.techStack.map((t) => (
                      <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-surface border border-border">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </section>

      {job.similar.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">相似职位</h2>
          <JobTable jobs={job.similar} />
        </section>
      )}
    </div>
  );
}
