"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface WordBook {
  id: string
  name: string
  type: string
  totalWords: number
  description: string | null
}

export default function BooksPage() {
  const [books, setBooks] = useState<WordBook[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("")

  useEffect(() => {
    fetchBooks()
  }, [])

  const fetchBooks = async () => {
    try {
      const res = await fetch("/api/books")
      const data = await res.json()
      setBooks(data.books || [])
    } catch (error) {
      console.error("获取单词书失败:", error)
    } finally {
      setLoading(false)
    }
  }

  const filteredBooks = books.filter((book) => {
    const matchSearch = book.name.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter ? book.type.includes(filter) : true
    return matchSearch && matchFilter
  })

  const handleAddBook = async (bookId: string) => {
    try {
      const token = localStorage.getItem("token")

      // 游客模式：保存到 localStorage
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
        return
      }

      // 登录用户：保存到数据库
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
      <main className="min-h-screen p-8">
        <div className="text-center">加载中...</div>
      </main>
    )
  }

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">单词书列表</h1>

        {/* 搜索和筛选 */}
        <div className="flex gap-4 mb-6">
          <Input
            placeholder="搜索单词书..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 border rounded-md"
          >
            <option value="">全部类型</option>
            <option value="初级">初级</option>
            <option value="中级">中级</option>
            <option value="高级">高级</option>
            <option value="CET-4">CET-4</option>
            <option value="CET-6">CET-6</option>
            <option value="IELTS">IELTS</option>
            <option value="TOEFL">TOEFL</option>
            <option value="日常">日常</option>
          </select>
        </div>

        {/* 单词书卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBooks.map((book) => (
            <Card key={book.id} className="hover:shadow-lg transition">
              <CardHeader>
                <CardTitle>{book.name}</CardTitle>
                <CardDescription>{book.type}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  {book.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-sm">
                    共 {book.totalWords} 词
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.location.href = `/books/${book.id}`}
                    >
                      查看
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleAddBook(book.id)}
                    >
                      添加
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredBooks.length === 0 && (
          <div className="text-center text-muted-foreground mt-12">
            没有找到匹配的单词书
          </div>
        )}
      </div>
    </main>
  )
}