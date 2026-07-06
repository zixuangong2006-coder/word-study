"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export default function NewBookPage() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [type, setType] = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name || !type) {
      alert("请填写单词书名称和类型")
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/api/admin/books', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          type,
          description,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        alert('单词书创建成功！')
        router.push(`/admin/books/${data.wordBook.id}/import`)
      } else {
        alert(data.error || '创建失败')
      }
    } catch (error) {
      alert('创建失败')
    } finally {
      setLoading(false)
    }
  }

  const typeOptions = [
    { value: "初级,日常", label: "初级 - 日常词汇" },
    { value: "初级,CET-4", label: "初级 - CET-4" },
    { value: "中级,CET-4", label: "中级 - CET-4" },
    { value: "中级,CET-6", label: "中级 - CET-6" },
    { value: "高级,CET-6", label: "高级 - CET-6" },
    { value: "高级,IELTS", label: "高级 - 雅思 (IELTS)" },
    { value: "高级,TOEFL", label: "高级 - 托福 (TOEFL)" },
    { value: "高级,GRE", label: "高级 - GRE" },
  ]

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="word-title mb-8" style={{ fontSize: "2.5rem" }}>
        创建新单词书
      </h2>

      <form onSubmit={handleSubmit}>
        <div className="notebook-card" style={{ padding: "2.5rem" }}>
          {/* 单词书名称 */}
          <div className="mb-6">
            <label className="block font-handwritten text-lg mb-3">
              单词书名称 *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="如：CET-4 核心词汇"
              className="w-full p-3 border-2 rounded font-handwritten text-lg"
              style={{
                borderColor: "hsl(var(--primary))",
                backgroundColor: "hsl(var(--card))",
              }}
              required
            />
          </div>

          {/* 类型 */}
          <div className="mb-6">
            <label className="block font-handwritten text-lg mb-3">
              类型 *
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full p-3 border-2 rounded font-handwritten text-lg"
              style={{
                borderColor: "hsl(var(--primary))",
                backgroundColor: "hsl(var(--card))",
              }}
              required
            >
              <option value="">请选择类型...</option>
              {typeOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* 描述 */}
          <div className="mb-8">
            <label className="block font-handwritten text-lg mb-3">
              描述（可选）
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="单词书的简单介绍..."
              rows={3}
              className="w-full p-3 border-2 rounded font-handwritten text-lg resize-none"
              style={{
                borderColor: "hsl(var(--primary))",
                backgroundColor: "hsl(var(--card))",
              }}
            />
          </div>

          {/* 提交按钮 */}
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="font-handwritten text-lg px-8 py-3 rounded hover-lift click-bounce ripple-button flex-1"
              style={{
                backgroundColor: loading ? "hsl(var(--muted))" : "hsl(var(--primary))",
                color: "hsl(var(--primary-foreground))",
                boxShadow: "3px 3px 6px rgba(0,0,0,0.25)",
              }}
            >
              {loading ? "创建中..." : "创建单词书"}
            </button>

            <button
              type="button"
              onClick={() => router.push('/admin/books')}
              className="font-handwritten text-lg px-6 py-3 rounded hover-lift"
              style={{
                backgroundColor: "hsl(var(--secondary))",
                color: "hsl(var(--foreground))",
                border: "2px solid hsl(var(--primary))",
              }}
            >
              取消
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}