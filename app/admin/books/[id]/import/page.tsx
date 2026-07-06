"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter } from "next/navigation"

interface WordBook {
  id: string
  name: string
  type: string
  totalWords: number
}

export default function ImportPage() {
  const params = useParams()
  const router = useRouter()
  const wordBookId = params.id as string
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [book, setBook] = useState<WordBook | null>(null)
  const [wordListText, setWordListText] = useState("")
  const [importing, setImporting] = useState(false)
  const [taskId, setTaskId] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState<string>('')
  const [estimatedTime, setEstimatedTime] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [wordCount, setWordCount] = useState(0)

  useEffect(() => {
    fetchBook()
  }, [wordBookId])

  // 计算单词数量
  useEffect(() => {
    const words = wordListText
      .split(/[\n,\s]+/)
      .map(w => w.trim().toLowerCase())
      .filter(w => w && /^[a-zA-Z\-']+$/.test(w))
      .filter((w, i, arr) => arr.indexOf(w) === i) // 去重
    setWordCount(words.length)
  }, [wordListText])

  // 轮询进度
  useEffect(() => {
    if (!taskId || !importing) return

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/admin/import/${taskId}`)
        const data = await res.json()

        if (!res.ok) {
          throw new Error(data.error)
        }

        setProgress(data.task.progress)
        setStatus(data.task.status)

        if (data.task.estimatedRemainingMinutes) {
          setEstimatedTime(`约 ${data.task.estimatedRemainingMinutes} 分钟`)
        }

        // 任务完成
        if (data.task.status === 'COMPLETED') {
          setImporting(false)
          clearInterval(interval)
          alert(`导入完成！共导入 ${data.task.importedWords} 个单词`)
          router.push(`/admin/books`)
        }

        // 任务失败
        if (data.task.status === 'FAILED') {
          setImporting(false)
          clearInterval(interval)
          setError(data.task.error || '导入失败')
        }

        // 任务取消
        if (data.task.status === 'CANCELLED') {
          setImporting(false)
          clearInterval(interval)
          alert('导入任务已取消')
          router.push(`/admin/books`)
        }
      } catch (err) {
        console.error('Failed to poll progress:', err)
      }
    }, 2000) // 每2秒查询一次

    return () => clearInterval(interval)
  }, [taskId, importing])

  const fetchBook = async () => {
    try {
      const res = await fetch(`/api/books/${wordBookId}`)
      const data = await res.json()
      setBook(data.book)
    } catch (error) {
      console.error('Failed to fetch book:', error)
      alert('加载单词书失败')
      router.push('/admin/books')
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      setWordListText(text)
    }
    reader.readAsText(file)
  }

  const handleImport = async () => {
    // 解析单词列表
    const wordList = wordListText
      .split(/[\n,\s]+/)
      .map(w => w.trim().toLowerCase())
      .filter(w => w && /^[a-zA-Z\-']+$/.test(w))
      .filter((w, i, arr) => arr.indexOf(w) === i) // 去重

    if (wordList.length === 0) {
      alert("请输入单词列表或上传文件")
      return
    }

    const timeEstimate = Math.ceil(wordList.length * 0.2 / 60)

    if (!confirm(
      `确定要导入 ${wordList.length} 个单词吗？\n\n` +
      `预估耗时：${timeEstimate} 分钟\n\n` +
      `数据来源：Free Dictionary API（免费）\n` +
      `释义将使用英文定义，可后续手动翻译`
    )) {
      return
    }

    setImporting(true)
    setProgress(0)
    setError(null)
    setStatus('PENDING')
    setEstimatedTime(`约 ${timeEstimate} 分钟`)

    try {
      const res = await fetch('/api/admin/books/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wordBookId,
          wordList,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setTaskId(data.taskId)
        setStatus('RUNNING')
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      alert('导入失败：' + (error as Error).message)
      setImporting(false)
      setError((error as Error).message)
    }
  }

  const handleCancel = async () => {
    if (!taskId) return

    if (!confirm('确定要取消导入任务吗？')) {
      return
    }

    try {
      const res = await fetch(`/api/admin/import/${taskId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        alert('任务已取消')
        router.push('/admin/books')
      } else {
        const data = await res.json()
        alert(data.error || '取消失败')
      }
    } catch (error) {
      alert('取消失败')
    }
  }

  const vocabularySources = [
    {
      name: "ECDICT 开源词汇库",
      url: "https://github.com/skywind3000/ECDICT",
      description: "包含 CET-4/6, TOEFL, IELTS 等词汇表",
    },
    {
      name: "COCA 词频表",
      url: "https://www.wordfrequency.info/",
      description: "美国当代英语语料库词频统计",
    },
    {
      name: "自定义单词列表",
      url: "#",
      description: "手动输入或上传 TXT/CSV 文件",
    },
  ]

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="word-title mb-8" style={{ fontSize: "2.5rem" }}>
        导入单词
      </h2>

      {/* 单词书信息 */}
      {book && (
        <div className="notebook-card mb-6 fade-in" style={{ padding: "2rem" }}>
          <h3 className="font-handwritten text-xl mb-2">{book.name}</h3>
          <p className="font-handwritten text-lg opacity-70">{book.type}</p>
          <p className="font-handwritten text-base mt-2">
            当前单词数: {book.totalWords}
          </p>
        </div>
      )}

      {/* 导入配置 */}
      <div className="notebook-card mb-6" style={{ padding: "2.5rem" }}>
        {/* 词汇来源建议 */}
        <div className="mb-6">
          <label className="block font-handwritten text-lg mb-3">
            词汇来源推荐
          </label>
          <div className="space-y-2">
            {vocabularySources.map(source => (
              <div
                key={source.name}
                className="p-3 rounded border"
                style={{
                  borderColor: "hsl(var(--border))",
                  backgroundColor: "hsl(var(--muted))",
                }}
              >
                <p className="font-handwritten text-base font-semibold">
                  {source.name}
                </p>
                <p className="font-handwritten text-sm opacity-70">
                  {source.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 单词列表输入 */}
        <div className="mb-6">
          <label className="block font-handwritten text-lg mb-3">
            单词列表（每行一个单词或用逗号分隔）
          </label>
          <textarea
            value={wordListText}
            onChange={(e) => setWordListText(e.target.value)}
            placeholder="hello, world, example, vocabulary, ..."
            rows={8}
            className="w-full p-3 border-2 rounded font-handwritten text-base resize-none"
            style={{
              borderColor: "hsl(var(--primary))",
              backgroundColor: "hsl(var(--card))",
            }}
            disabled={importing}
          />
          <p className="font-handwritten text-sm mt-2 opacity-70">
            已输入 {wordCount} 个有效单词（自动去重）
          </p>
        </div>

        {/* 文件上传 */}
        <div className="mb-6">
          <label className="block font-handwritten text-lg mb-3">
            或上传单词文件（TXT/CSV）
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv"
            onChange={handleFileUpload}
            disabled={importing}
            className="hidden"
          />
          <button
            className="font-handwritten text-lg px-6 py-3 rounded hover-lift w-full"
            style={{
              backgroundColor: "hsl(var(--secondary))",
              color: "hsl(var(--foreground))",
              border: "2px solid hsl(var(--primary))",
            }}
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
          >
            📄 选择文件
          </button>
        </div>

        {/* Free Dictionary API 说明 */}
        <div className="mb-6 p-4 rounded" style={{ backgroundColor: "hsl(var(--muted))" }}>
          <p className="font-handwritten text-base mb-2">
            💡 使用 Free Dictionary API（免费，无需 API Key）
          </p>
          <p className="font-handwritten text-sm opacity-70 mb-2">
            API 会自动获取每个单词的：
          </p>
          <ul className="font-handwritten text-sm opacity-70 list-disc list-inside">
            <li>音标</li>
            <li>英文定义</li>
            <li>例句（如有）</li>
          </ul>
          <p className="font-handwritten text-sm mt-2 opacity-50">
            注意：释义为英文，可后续手动翻译为中文
          </p>
        </div>
      </div>

      {/* 进度显示 */}
      {importing && (
        <div className="notebook-card mb-6 bounce-in" style={{ padding: "2.5rem" }}>
          <div className="mb-4">
            <div className="flex justify-between font-handwritten text-lg mb-3">
              <span>
                {status === 'PENDING' ? '准备中...' :
                 status === 'RUNNING' ? '正在导入...' :
                 status === 'COMPLETED' ? '已完成！' :
                 status === 'FAILED' ? '失败' :
                 status === 'CANCELLED' ? '已取消' : ''}
              </span>
              <span>{progress}%</span>
            </div>

            {/* 进度条 */}
            <div
              className="w-full h-6 rounded overflow-hidden"
              style={{
                backgroundColor: "hsl(var(--muted))",
                boxShadow: "inset 2px 2px 4px rgba(0,0,0,0.1)",
              }}
            >
              <div
                className="h-6 rounded transition-all duration-500"
                style={{
                  width: `${progress}%`,
                  backgroundColor: status === 'FAILED'
                    ? "hsl(var(--destructive))"
                    : status === 'COMPLETED'
                    ? "hsl(142, 76%, 36%)" // 绿色
                    : "hsl(var(--primary))",
                }}
              />
            </div>
          </div>

          {/* 状态信息 */}
          <div className="text-center space-y-2">
            {estimatedTime && (
              <p className="font-handwritten text-lg opacity-70">
                剩余时间: {estimatedTime}
              </p>
            )}

            {error && (
              <p className="font-handwritten text-lg" style={{ color: "hsl(var(--destructive))" }}>
                错误: {error}
              </p>
            )}

            <p className="font-handwritten text-base opacity-50">
              请勿关闭页面，导入任务正在后台执行...
            </p>
          </div>

          {/* 取消按钮 */}
          {status === 'RUNNING' && (
            <button
              className="font-handwritten text-lg w-full py-3 rounded mt-4 hover-lift"
              style={{
                backgroundColor: "hsl(var(--destructive))",
                color: "hsl(var(--destructive-foreground))",
              }}
              onClick={handleCancel}
            >
              取消导入
            </button>
          )}
        </div>
      )}

      {/* 开始导入按钮 */}
      {!importing && (
        <div className="flex gap-4">
          <button
            className="font-handwritten text-lg px-8 py-3 rounded hover-lift click-bounce ripple-button flex-1"
            style={{
              backgroundColor: wordCount > 0 ? "hsl(var(--primary))" : "hsl(var(--muted))",
              color: "hsl(var(--primary-foreground))",
              boxShadow: "3px 3px 6px rgba(0,0,0,0.25)",
            }}
            onClick={handleImport}
            disabled={wordCount === 0}
          >
            开始导入 ({wordCount} 词)
          </button>

          <button
            className="font-handwritten text-lg px-6 py-3 rounded hover-lift"
            style={{
              backgroundColor: "hsl(var(--secondary))",
              color: "hsl(var(--foreground))",
              border: "2px solid hsl(var(--primary))",
            }}
            onClick={() => router.push('/admin/books')}
          >
            返回
          </button>
        </div>
      )}
    </div>
  )
}