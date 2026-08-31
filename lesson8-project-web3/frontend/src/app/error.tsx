"use client";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="text-center py-20 text-muted space-y-3">
      <div className="font-mono-num text-3xl text-danger">✗</div>
      <div>页面加载失败，请确认后端服务已启动（根目录 npm run dev:backend）</div>
      <button
        onClick={retry}
        className="bg-gradient-to-r from-primary to-neon text-bg font-semibold px-4 py-1.5 rounded-lg text-sm hover:opacity-90"
      >
        重试
      </button>
    </div>
  );
}
