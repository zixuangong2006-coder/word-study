"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface UserBook {
  id: string
  wordBook: {
    id: string
    name: string
    totalWords: number
  }
  progress: number
  status: string
}

interface User {
  id: string
  phone: string
}

export default function Home() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [guestBooks, setGuestBooks] = useState<string[]>([])
  const [userBooks, setUserBooks] = useState<UserBook[]>([])
  const [loading, setLoading] = useState(true)
  const [allBooks, setAllBooks] = useState<any[]>([])
  const [avatar, setAvatar] = useState<string>("")
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    checkAuth()
    fetchAllBooks()
    loadAvatar()
  }, [])

  const loadAvatar = () => {
    const savedAvatar = localStorage.getItem("user-avatar")
    if (savedAvatar) {
      setAvatar(savedAvatar)
    } else {
      // 默认头像
      setAvatar("https://api.dicebear.com/7.x/avataaars/svg?seed=default")
    }
  }

  const fetchAllBooks = async () => {
    try {
      const res = await fetch("/api/books")
      const data = await res.json()
      setAllBooks(data.books || [])
    } catch (error) {
      console.error(error)
    }
  }

  const checkAuth = () => {
    const userStr = localStorage.getItem("user")
    const token = localStorage.getItem("token")

    if (userStr && token) {
      setUser(JSON.parse(userStr))
      fetchUserBooks(token)
    } else {
      const saved = localStorage.getItem("guest-books")
      if (saved) {
        setGuestBooks(JSON.parse(saved))
      }
      setLoading(false)
    }
  }

  const fetchUserBooks = async (token: string) => {
    try {
      const res = await fetch("/api/user/books", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (res.ok) {
        const data = await res.json()
        setUserBooks(data.userBooks || [])
      }
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    router.push("/auth/login")
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const result = e.target?.result as string
        setAvatar(result)
        localStorage.setItem("user-avatar", result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleAvatarClick = () => {
    fileInputRef.current?.click()
  }

  const generateRandomAvatar = () => {
    const randomSeed = Math.random().toString(36).substring(7)
    const newAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${randomSeed}`
    setAvatar(newAvatar)
    localStorage.setItem("user-avatar", newAvatar)
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">加载中...</div>
      </main>
    )
  }

  const guestBookDetails = allBooks.filter((b) => guestBooks.includes(b.id))
  const displayBooks = user ? userBooks.map(ub => ({
    id: ub.wordBook.id,
    name: ub.wordBook.name,
    totalWords: ub.wordBook.totalWords,
    progress: ub.progress,
  })) : guestBookDetails.map(b => ({
    id: b.id,
    name: b.name,
    totalWords: b.totalWords,
    progress: 0,
  }))

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        {/* 顶部导航 - 复古风格 */}
        <div className="flex justify-between items-center mb-8">
          <h1
            className="word-title"
            style={{ fontSize: "2.5rem" }}
          >
            背单词
          </h1>

          <div className="flex gap-3 items-center">
            {/* 添加单词书按钮 */}
            <button
              className="font-handwritten text-lg px-3 py-1 rounded border-2 transition hover:shadow-md"
              style={{
                borderColor: "hsl(var(--primary))",
                backgroundColor: "hsl(var(--secondary))",
                color: "hsl(var(--foreground))",
              }}
              onClick={() => router.push("/books")}
            >
              + 添加
            </button>

            {/* 统计按钮（仅登录用户） */}
            {user && (
              <button
                className="font-handwritten text-lg px-3 py-1 rounded border-2 transition hover:shadow-md"
                style={{
                  borderColor: "hsl(var(--primary))",
                  backgroundColor: "hsl(var(--secondary))",
                  color: "hsl(var(--foreground))",
                }}
                onClick={() => router.push("/stats")}
              >
                统计
              </button>
            )}

            {/* 圆形头像 */}
            <div className="relative">
              <button
                onClick={handleAvatarClick}
                onContextMenu={(e) => {
                  e.preventDefault()
                  generateRandomAvatar()
                }}
                className="w-10 h-10 rounded-full overflow-hidden border-2 border-primary hover:ring-2 hover:ring-primary/50 transition"
                title="点击更换头像 • 右键随机生成"
              >
                <img
                  src={avatar}
                  alt="用户头像"
                  className="w-full h-full object-cover"
                />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
              {/* 退出按钮（仅登录用户） */}
              {user && (
                <button
                  className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center hover:scale-110 transition"
                  onClick={handleLogout}
                  title="退出登录"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 单词书卡片 - 居中显示，放大 */}
        {displayBooks.length === 0 ? (
          <div
            className="notebook-card text-center max-w-lg mx-auto bounce-in hover-lift"
            style={{ minHeight: "280px", padding: "2.5rem" }}
          >
            <div className="pt-8">
              <h3 className="font-handwritten text-2xl mb-6">
                选择单词书开始学习
              </h3>
              <button
                className="font-handwritten text-lg px-6 py-2 rounded transition hover-lift click-bounce ripple-button"
                style={{
                  backgroundColor: "hsl(var(--primary))",
                  color: "hsl(var(--primary-foreground))",
                  boxShadow: "2px 2px 4px rgba(0,0,0,0.2)",
                }}
                onClick={() => router.push("/books")}
              >
                选择单词书
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-8">
            {displayBooks.map((book, index) => (
              <div
                key={book.id}
                className="notebook-card hover-lift click-bounce fade-in"
                style={{
                  width: "360px",
                  minHeight: "260px",
                  padding: "2.5rem",
                  animationDelay: `${index * 0.1}s`,
                }}
              >
                <h3 className="font-handwritten text-3xl mb-5 writing">
                  {book.name}
                </h3>
                <div className="mb-6">
                  <p className="font-handwritten text-lg mb-2 opacity-70">
                    进度: {book.progress} / {book.totalWords}
                  </p>
                  {/* 进度条 - 动画 */}
                  <div
                    className="w-full h-3 rounded overflow-hidden"
                    style={{
                      backgroundColor: "hsl(var(--muted))",
                      boxShadow: "inset 1px 1px 2px rgba(0,0,0,0.1)",
                    }}
                  >
                    <div
                      className="h-3 rounded progress-bar"
                      style={{
                        width: `${(book.progress / book.totalWords) * 100}%`,
                        backgroundColor: "hsl(var(--primary))",
                      }}
                    />
                  </div>
                </div>
                <button
                  className="font-handwritten text-xl w-full py-3 rounded ripple-button hover-lift click-bounce"
                  style={{
                    backgroundColor: "hsl(var(--primary))",
                    color: "hsl(var(--primary-foreground))",
                    boxShadow: "3px 3px 6px rgba(0,0,0,0.25)",
                  }}
                  onClick={() => router.push(`/learn/${book.id}`)}
                >
                  开始学习
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 头像选择提示 */}
        <div className="fixed bottom-8 right-8 font-handwritten text-xs opacity-40">
          点击头像更换 • 右键随机生成
        </div>
      </div>
    </main>
  )
}