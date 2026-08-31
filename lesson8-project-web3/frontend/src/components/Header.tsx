import Link from "next/link";

const NAV = [
  { href: "/", label: "全部职位" },
  { href: "/remote-jobs", label: "远程职位" },
  { href: "/companies", label: "公司" },
  { href: "/salaries", label: "薪资" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-10 bg-surface/90 backdrop-blur border-b border-border">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-6">
        <Link
          href="/"
          className="font-mono-num font-bold text-lg text-primary neon-glow flex items-center gap-1.5"
        >
          &gt;_ Web3 Jobs<span className="terminal-cursor text-neon">▌</span>
        </Link>
        <nav className="flex gap-4 text-sm">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-muted hover:text-text">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <Link href="/login" className="text-muted hover:text-text">
            登录
          </Link>
          <Link href="/register" className="text-muted hover:text-text">
            注册
          </Link>
          <Link
            href="/post-a-job"
            className="bg-gradient-to-r from-primary to-neon text-bg font-semibold px-4 py-1.5 rounded-lg hover:shadow-[0_0_16px_rgba(34,197,94,0.4)] transition-shadow"
          >
            发布职位
          </Link>
        </div>
      </div>
    </header>
  );
}
