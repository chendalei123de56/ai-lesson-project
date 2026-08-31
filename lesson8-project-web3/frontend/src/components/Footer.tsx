import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface mt-10">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <div className="text-text font-semibold mb-2">职位</div>
            <ul className="space-y-1">
              <li><Link href="/" className="hover:text-text">全部职位</Link></li>
              <li><Link href="/remote-jobs" className="hover:text-text">远程职位</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-text font-semibold mb-2">公司</div>
            <ul className="space-y-1">
              <li><Link href="/companies" className="hover:text-text">公司列表</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-text font-semibold mb-2">关于</div>
            <ul className="space-y-1">
              <li><Link href="/salaries" className="hover:text-text">薪资数据</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-text font-semibold mb-2">法律</div>
            <ul className="space-y-1">
              <li>隐私政策</li>
              <li>服务条款</li>
            </ul>
          </div>
        </div>
        <div className="mt-6 text-xs font-mono-num">
          © 2026 Web3 Jobs Clone · 课程项目，非商用演示
        </div>
      </div>
    </footer>
  );
}
