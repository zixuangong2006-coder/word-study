"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { WordCard } from "@/components/WordCard"

interface Word {
  id: string
  word: string
  pronunciation: string | null
  meaning: string
  exampleSentence: string | null
  exampleTranslation: string | null
}

interface QueueStats {
  reviewCount: number
  newCount: number
  difficultCount: number
}

export default function LearnPage() {
  const params = useParams()
  const router = useRouter()
  const wordBookId = params.wordBookId as string

  const [queue, setQueue] = useState<Word[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [stats, setStats] = useState<QueueStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionComplete, setSessionComplete] = useState(false)
  const [isGuest, setIsGuest] = useState(false)
  const [guestProgress, setGuestProgress] = useState<Record<string, any>>({})

  useEffect(() => {
    fetchQueue()
  }, [wordBookId])

  const fetchQueue = async () => {
    try {
      const token = localStorage.getItem("token")

      const headers: Record<string, string> = {}
      if (token) {
        headers["Authorization"] = `Bearer ${token}`
      }

      const res = await fetch(`/api/learn/queue?wordBookId=${wordBookId}`, {
        headers,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "获取学习队列失败")
      }

      setQueue(data.queue)
      setStats(data.stats)
      setIsGuest(data.isGuest || false)

      // 游客模式：从 localStorage 加载进度
      if (data.isGuest) {
        const savedProgress = localStorage.getItem(`guest-progress-${wordBookId}`)
        if (savedProgress) {
          setGuestProgress(JSON.parse(savedProgress))
        }
      }
    } catch (error) {
      console.error(error)
      alert("加载失败，请重试")
    } finally {
      setLoading(false)
    }
  }

  const handleRate = async (quality: number) => {
    const currentWord = queue[currentIndex]

    try {
      const token = localStorage.getItem("token")

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      }
      if (token) {
        headers["Authorization"] = `Bearer ${token}`
      }

      const res = await fetch("/api/learn/progress", {
        method: "POST",
        headers,
        body: JSON.stringify({
          wordId: currentWord.id,
          quality,
          guestProgress: isGuest ? guestProgress[currentWord.id] : null,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "更新进度失败")
      }

      // 游客模式：保存进度到 localStorage
      if (data.isGuest) {
        const newProgress = {
          ...guestProgress,
          [currentWord.id]: data.progress,
        }
        setGuestProgress(newProgress)
        localStorage.setItem(
          `guest-progress-${wordBookId}`,
          JSON.stringify(newProgress)
        )
      }

      // 移动到下一个单词
      if (currentIndex < queue.length - 1) {
        setCurrentIndex(currentIndex + 1)
      } else {
        // 学习完成
        setSessionComplete(true)
      }
    } catch (error) {
      console.error(error)
      alert("评分失败，请重试")
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">加载中...</div>
      </main>
    )
  }

  if (queue.length === 0) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8" style={{ backgroundColor: "hsl(var(--background))" }}>
        <div className="notebook-card text-center bounce-in max-w-md mx-auto" style={{ minHeight: "300px", padding: "3rem" }}>
          <h2 className="word-title mb-6" style={{ fontSize: "3rem" }}>
            今日学习已完成！
          </h2>
          <p className="font-handwritten text-xl mb-8">
            没有需要学习或复习的单词
          </p>
          <button
            className="font-handwritten text-lg px-6 py-2 rounded hover-lift click-bounce ripple-button"
            style={{
              backgroundColor: "hsl(var(--primary))",
              color: "hsl(var(--primary-foreground))",
            }}
            onClick={() => router.push("/")}
          >
            返回首页
          </button>
        </div>
      </main>
    )
  }

  if (sessionComplete) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8" style={{ backgroundColor: "hsl(var(--background))" }}>
        <div className="notebook-card text-center bounce-in max-w-md mx-auto" style={{ minHeight: "300px", padding: "3rem" }}>
          <h2 className="word-title mb-6" style={{ fontSize: "3rem" }}>
            🎉 学习完成！
          </h2>
          <p className="font-handwritten text-xl mb-8">
            本次学习了 {queue.length} 个单词
          </p>
          <div className="flex gap-4 justify-center">
            <button
              className="font-handwritten text-lg px-6 py-2 rounded hover-lift click-bounce ripple-button"
              style={{
                backgroundColor: "hsl(var(--secondary))",
                color: "hsl(var(--foreground))",
                border: "2px solid hsl(var(--primary))",
              }}
              onClick={() => router.push("/")}
            >
              返回首页
            </button>
            <button
              className="font-handwritten text-lg px-6 py-2 rounded hover-lift click-bounce ripple-button"
              style={{
                backgroundColor: "hsl(var(--primary))",
                color: "hsl(var(--primary-foreground))",
              }}
              onClick={() => router.push("/stats")}
            >
              查看统计
            </button>
          </div>
        </div>
      </main>
    )
  }

  const currentWord = queue[currentIndex]
  const progress = ((currentIndex + 1) / queue.length) * 100

  return (
    <main className="min-h-screen p-8" style={{ backgroundColor: "hsl(var(--background))" }}>
      <div className="max-w-2xl mx-auto">
        {/* 进度指示器 - 复古风格 */}
        <div className="mb-8 notebook-card">
          <div className="flex justify-between font-handwritten text-lg mb-3">
            <span>进度: {currentIndex + 1} / {queue.length}</span>
            {stats && (
              <span className="opacity-70">
                待复习 {stats.reviewCount} | 新词 {stats.newCount}
              </span>
            )}
          </div>
          {/* 进度条 - 铅笔画的线条 */}
          <div
            className="w-full h-2 rounded"
            style={{
              backgroundColor: "hsl(var(--muted))",
              boxShadow: "inset 1px 1px 2px rgba(0,0,0,0.1)",
            }}
          >
            <div
              className="h-2 rounded transition-all"
              style={{
                width: `${progress}%`,
                backgroundColor: "hsl(var(--primary))",
                boxShadow: "inset 1px 1px 2px rgba(255,255,255,0.2)",
              }}
            />
          </div>
        </div>

        {/* 单词卡片 */}
        <WordCard word={currentWord} onRate={handleRate} />

        {/* 退出按钮 */}
        <div className="mt-8 text-center">
          <button
            className="font-handwritten text-lg opacity-70 hover:opacity-100 transition"
            style={{ color: "hsl(var(--muted-foreground))" }}
            onClick={() => router.push("/")}
          >
            ~ 结束学习 ~
          </button>
        </div>
      </div>
    </main>
  )
}