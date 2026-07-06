"use client"

import Link from "next/link"

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center p-8" style={{ backgroundColor: "hsl(var(--background))" }}>
      <div className="notebook-card text-center bounce-in max-w-md mx-auto" style={{ minHeight: "300px", padding: "3rem" }}>
        <h2 className="word-title mb-6" style={{ fontSize: "3rem" }}>
          404
        </h2>
        <p className="font-handwritten text-xl mb-8 opacity-70">
          找不到这个页面
        </p>
        <Link
          href="/"
          className="font-handwritten text-lg px-6 py-2 rounded hover-lift click-bounce ripple-button inline-block"
          style={{
            backgroundColor: "hsl(var(--primary))",
            color: "hsl(var(--primary-foreground))",
          }}
        >
          返回首页
        </Link>
      </div>
    </main>
  )
}