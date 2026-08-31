import Link from "next/link";
import { relativeTime } from "@/lib/relative-time";
import type { JobListItem } from "@/lib/types";

export function JobTable({ jobs }: { jobs: JobListItem[] }) {
  if (!jobs.length) return null;
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card/40">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted bg-surface/80">
            <th className="px-4 py-3 font-medium">职位与公司</th>
            <th className="px-4 py-3 font-medium w-24">发布时间</th>
            <th className="px-4 py-3 font-medium w-32">地点</th>
            <th className="px-4 py-3 font-medium w-40">薪资</th>
            <th className="px-4 py-3 font-medium hidden lg:table-cell">标签</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id} className="border-t border-border card-glow">
              <td className="px-4 py-3">
                <Link href={`/jobs/${job.id}`} className="text-link hover:underline font-medium">
                  {job.title}
                </Link>
                <div className="text-muted text-xs mt-0.5">
                  <Link href={`/companies/${job.company.slug}`} className="hover:text-text">
                    {job.company.name}
                  </Link>
                </div>
              </td>
              <td className="px-4 py-3 text-muted font-mono-num">
                {relativeTime(new Date(job.postedAt))}
              </td>
              <td className="px-4 py-3">
                {job.isRemote ? <span className="text-neon font-mono-num">Remote</span> : job.location}
              </td>
              <td className="px-4 py-3 font-mono-num whitespace-nowrap">
                {job.salaryMin && job.salaryMax ? (
                  <span className="text-primary">${job.salaryMin}k - ${job.salaryMax}k</span>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
              <td className="px-4 py-3 hidden lg:table-cell">
                <div className="flex flex-wrap gap-1">
                  {job.tags.slice(0, 4).map((t) => (
                    <span key={t} className="text-xs px-1.5 py-0.5 rounded bg-card border border-border text-muted">
                      {t}
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
