"use client"

import { useEffect } from "react"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="min-h-screen flex items-center justify-center p-8" style={{ backgroundColor: "hsl(var(--background))" }}>
      <div className="notebook-card text-center bounce-in max-w-md mx-auto" style={{ minHeight: "300px", padding: "3rem" }}>
        <h2 className="word-title mb-6" style={{ fontSize: "2.5rem" }}>
          出错了！
        </h2>
        <p className="font-handwritten text-xl mb-8 opacity-70">
          {error.message || "发生了一个错误"}
        </p>
        <button
          className="font-handwritten text-lg px-6 py-2 rounded hover-lift click-bounce ripple-button"
          style={{
            backgroundColor: "hsl(var(--primary))",
            color: "hsl(var(--primary-foreground))",
          }}
          onClick={() => reset()}
        >
          重试
        </button>
      </div>
    </main>
  )
}