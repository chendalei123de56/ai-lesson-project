import type { Metadata } from "next";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { GridBackground } from "@/components/GridBackground";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: { default: "Web3 职位 - 招聘信息汇总", template: "%s | Web3 职位" },
  description: "Web3 区块链行业职位聚合平台：浏览、搜索和筛选 Solidity、Rust、Web3 开发及运营岗位。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen flex flex-col">
        <GridBackground />
        <Header />
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
