export function PageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="加载中">
      <div className="shimmer h-8 w-64 rounded-lg" />
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="shimmer h-14 rounded-lg border border-border" />
        ))}
      </div>
    </div>
  );
}
