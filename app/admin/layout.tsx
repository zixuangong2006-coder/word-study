"use client"

import { useRouter } from "next/navigation"
import Link from "next/link"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()

  return (
    <div className="min-h-screen" style={{ backgroundColor: "hsl(var(--background))" }}>
      {/* 顶部导航栏 */}
      <nav className="notebook-card border-b-2" style={{ padding: "1rem 2rem" }}>
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="word-title" style={{ fontSize: "2rem" }}>
            管理后台
          </h1>

          <div className="flex gap-4 items-center">
            <Link
              href="/admin/books"
              className="font-handwritten text-lg px-4 py-2 rounded border-2 hover:shadow-md transition"
              style={{
                borderColor: "hsl(var(--primary))",
                backgroundColor: "hsl(var(--secondary))",
                color: "hsl(var(--foreground))",
              }}
            >
              单词书管理
            </Link>

            <button
              className="font-handwritten text-lg px-4 py-2 rounded border-2 hover:shadow-md transition"
              style={{
                borderColor: "hsl(var(--border))",
                backgroundColor: "hsl(var(--muted))",
                color: "hsl(var(--foreground))",
              }}
              onClick={() => router.push("/")}
            >
              返回首页
            </button>
          </div>
        </div>
      </nav>

      {/* 内容区域 */}
      <main className="max-w-7xl mx-auto p-8">
        {children}
      </main>
    </div>
  )
}