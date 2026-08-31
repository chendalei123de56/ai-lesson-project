export function EmptyState({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="text-center py-16 text-muted border border-dashed border-border rounded-lg bg-card/30">
      <div className="font-mono-num text-3xl text-primary neon-glow mb-3">$</div>
      <div className="mb-4">{title}</div>
      {action}
    </div>
  );
}
