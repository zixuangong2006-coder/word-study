"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

interface WordBook {
  id: string
  name: string
  type: string
  description: string | null
  totalWords: number
  actualWords: number
  createdAt: string
}

export default function AdminBooksPage() {
  const router = useRouter()
  const [wordBooks, setWordBooks] = useState<WordBook[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchWordBooks()
  }, [])

  const fetchWordBooks = async () => {
    try {
      const res = await fetch('/api/admin/books')
      const data = await res.json()
      setWordBooks(data.wordBooks || [])
    } catch (error) {
      console.error('Failed to fetch word books:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (bookId: string, bookName: string) => {
    if (!confirm(`确定要删除 "${bookName}" 吗？\n这将删除该单词书及其所有单词和学习进度！`)) {
      return
    }

    try {
      const res = await fetch(`/api/admin/books/${bookId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        alert('删除成功')
        fetchWordBooks()
      } else {
        const data = await res.json()
        alert(data.error || '删除失败')
      }
    } catch (error) {
      alert('删除失败')
    }
  }

  const handleClearWords = async (bookId: string, bookName: string, wordCount: number) => {
    if (!confirm(`确定要清空 "${bookName}" 的所有单词吗？\n当前有 ${wordCount} 个单词，此操作不可恢复！`)) {
      return
    }

    try {
      const res = await fetch(`/api/admin/books/${bookId}/words`, {
        method: 'DELETE',
      })

      if (res.ok) {
        alert('清空成功')
        fetchWordBooks()
      } else {
        const data = await res.json()
        alert(data.error || '清空失败')
      }
    } catch (error) {
      alert('清空失败')
    }
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <p className="font-handwritten text-xl">加载中...</p>
      </div>
    )
  }

  return (
    <div>
      {/* 头部 */}
      <div className="flex justify-between items-center mb-8">
        <h2 className="word-title" style={{ fontSize: "2.5rem" }}>
          单词书管理
        </h2>

        <button
          className="font-handwritten text-lg px-6 py-3 rounded hover-lift click-bounce ripple-button"
          style={{
            backgroundColor: "hsl(var(--primary))",
            color: "hsl(var(--primary-foreground))",
            boxShadow: "3px 3px 6px rgba(0,0,0,0.25)",
          }}
          onClick={() => router.push('/admin/books/new')}
        >
          + 创建新单词书
        </button>
      </div>

      {/* 单词书列表 */}
      {wordBooks.length === 0 ? (
        <div className="notebook-card text-center" style={{ minHeight: "200px", padding: "3rem" }}>
          <p className="font-handwritten text-xl mb-4">还没有单词书</p>
          <p className="font-handwritten text-lg opacity-70">
            点击上方按钮创建第一个单词书
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {wordBooks.map((book, index) => (
            <div
              key={book.id}
              className="notebook-card hover-lift fade-in"
              style={{ padding: "2rem", animationDelay: `${index * 0.05}s` }}
            >
              <div className="flex justify-between items-start">
                {/* 单词书信息 */}
                <div className="flex-1">
                  <h3 className="font-handwritten text-2xl mb-2">{book.name}</h3>
                  <p className="font-handwritten text-lg opacity-70 mb-2">{book.type}</p>
                  {book.description && (
                    <p className="font-handwritten text-base opacity-50 mb-2">
                      {book.description}
                    </p>
                  )}
                  <div className="flex gap-4 font-handwritten text-base">
                    <span>单词数: {book.actualWords} / {book.totalWords}</span>
                    <span className="opacity-50">
                      创建于: {new Date(book.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex gap-2">
                  <button
                    className="font-handwritten text-lg px-4 py-2 rounded hover-lift"
                    style={{
                      backgroundColor: "hsl(var(--secondary))",
                      color: "hsl(var(--foreground))",
                      border: "2px solid hsl(var(--primary))",
                    }}
                    onClick={() => router.push(`/admin/books/${book.id}/import`)}
                  >
                    导入单词
                  </button>

                  {book.actualWords > 0 && (
                    <button
                      className="font-handwritten text-lg px-4 py-2 rounded hover-lift"
                      style={{
                        backgroundColor: "hsl(var(--accent))",
                        color: "hsl(var(--accent-foreground))",
                        border: "2px solid hsl(var(--destructive))",
                      }}
                      onClick={() => handleClearWords(book.id, book.name, book.actualWords)}
                    >
                      清空单词
                    </button>
                  )}

                  <button
                    className="font-handwritten text-lg px-4 py-2 rounded hover-lift"
                    style={{
                      backgroundColor: "hsl(var(--destructive))",
                      color: "hsl(var(--destructive-foreground))",
                    }}
                    onClick={() => handleDelete(book.id, book.name)}
                  >
                    删除
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}