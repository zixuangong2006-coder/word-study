"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"

interface WordBook {
  id: string
  name: string
  type: string
  totalWords: number
  description: string | null
}

interface Word {
  id: string
  word: string
  pronunciation: string | null
  meaning: string
}

export default function BookDetailPage() {
  const params = useParams()
  const router = useRouter()
  const bookId = params.id as string

  const [book, setBook] = useState<WordBook | null>(null)
  const [words, setWords] = useState<Word[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const wordsPerPage = 20

  useEffect(() => {
    fetchBookDetail()
  }, [bookId])

  const fetchBookDetail = async () => {
    try {
      const res = await fetch(`/api/books/${bookId}`)
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "获取单词书失败")
      }

      setBook(data.book)
      setWords(data.words || [])
    } catch (error) {
      console.error(error)
      alert("加载失败")
      router.push("/books")
    } finally {
      setLoading(false)
    }
  }

  const handleAddBook = async () => {
    try {
      const token = localStorage.getItem("token")

      // 游客模式
      if (!token) {
        const saved = localStorage.getItem("guest-books")
        const guestBooks = saved ? JSON.parse(saved) : []

        if (guestBooks.includes(bookId)) {
          alert("该单词书已添加")
          return
        }

        guestBooks.push(bookId)
        localStorage.setItem("guest-books", JSON.stringify(guestBooks))
        alert("添加成功！进度将保存在本地")
        router.push("/")
        return
      }

      // 登录用户
      const res = await fetch("/api/user/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ wordBookId: bookId }),
      })

      if (res.ok) {
        alert("添加成功！")
        router.push("/")
      } else {
        const data = await res.json()
        alert(data.error || "添加失败")
      }
    } catch (error) {
      alert("添加失败")
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">加载中...</div>
      </main>
    )
  }

  if (!book) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8" style={{ backgroundColor: "hsl(var(--background))" }}>
        <div className="notebook-card text-center bounce-in max-w-md mx-auto" style={{ minHeight: "300px", padding: "3rem" }}>
          <h2 className="word-title mb-6" style={{ fontSize: "2.5rem" }}>
            单词书不存在
          </h2>
          <button
            className="font-handwritten text-lg px-6 py-2 rounded hover-lift click-bounce ripple-button"
            style={{
              backgroundColor: "hsl(var(--primary))",
              color: "hsl(var(--primary-foreground))",
            }}
            onClick={() => router.push("/books")}
          >
            返回列表
          </button>
        </div>
      </main>
    )
  }

  const paginatedWords = words.slice(page * wordsPerPage, (page + 1) * wordsPerPage)
  const totalPages = Math.ceil(words.length / wordsPerPage)

  return (
    <main className="min-h-screen p-8" style={{ backgroundColor: "hsl(var(--background))" }}>
      <div className="max-w-4xl mx-auto">
        {/* 头部信息 */}
        <div className="notebook-card mb-8 fade-in" style={{ padding: "2.5rem" }}>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="word-title mb-4 writing" style={{ fontSize: "3rem" }}>
                {book.name}
              </h1>
              <p className="font-handwritten text-xl mb-3 opacity-70">
                {book.type}
              </p>
              <p className="font-handwritten text-lg opacity-60 mb-4">
                {book.description}
              </p>
              <p className="font-handwritten text-lg">
                共 {book.totalWords} 个单词
              </p>
            </div>
            <button
              className="font-handwritten text-lg px-6 py-3 rounded hover-lift click-bounce ripple-button"
              style={{
                backgroundColor: "hsl(var(--primary))",
                color: "hsl(var(--primary-foreground))",
                boxShadow: "3px 3px 6px rgba(0,0,0,0.25)",
              }}
              onClick={handleAddBook}
            >
              添加到我的书架
            </button>
          </div>
        </div>

        {/* 单词列表 */}
        <div className="notebook-card mb-6" style={{ padding: "2rem" }}>
          <h2 className="font-handwritten text-2xl mb-6">单词预览</h2>

          <div className="space-y-4">
            {paginatedWords.map((word, index) => (
              <div
                key={word.id}
                className="flex items-center justify-between py-3 border-b border-opacity-20 fade-in"
                style={{
                  borderBottomColor: "hsl(var(--primary))",
                  animationDelay: `${index * 0.05}s`,
                }}
              >
                <div className="flex items-center gap-4">
                  <span className="font-handwritten text-lg opacity-50">
                    {page * wordsPerPage + index + 1}.
                  </span>
                  <span className="font-handwritten text-xl font-semibold">
                    {word.word}
                  </span>
                  {word.pronunciation && (
                    <span className="font-handwritten text-lg opacity-60">
                      {word.pronunciation}
                    </span>
                  )}
                </div>
                <span className="font-handwritten text-lg opacity-70">
                  {word.meaning}
                </span>
              </div>
            ))}
          </div>

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-4 mt-8">
              <button
                className="font-handwritten text-lg px-4 py-2 rounded hover-lift click-bounce"
                style={{
                  backgroundColor: page === 0 ? "hsl(var(--muted))" : "hsl(var(--secondary))",
                  color: "hsl(var(--foreground))",
                  border: "2px solid hsl(var(--primary))",
                }}
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                上一页
              </button>
              <span className="font-handwritten text-lg py-2">
                {page + 1} / {totalPages}
              </span>
              <button
                className="font-handwritten text-lg px-4 py-2 rounded hover-lift click-bounce"
                style={{
                  backgroundColor: page === totalPages - 1 ? "hsl(var(--muted))" : "hsl(var(--secondary))",
                  color: "hsl(var(--foreground))",
                  border: "2px solid hsl(var(--primary))",
                }}
                disabled={page === totalPages - 1}
                onClick={() => setPage(page + 1)}
              >
                下一页
              </button>
            </div>
          )}
        </div>

        {/* 返回按钮 */}
        <div className="text-center">
          <button
            className="font-handwritten text-lg opacity-70 hover:opacity-100 transition"
            style={{ color: "hsl(var(--muted-foreground))" }}
            onClick={() => router.push("/books")}
          >
            ~ 返回单词书列表 ~
          </button>
        </div>
      </div>
    </main>
  )
}