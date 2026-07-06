"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckinCalendar } from "@/components/CheckinCalendar"
import { MasteryPieChart } from "@/components/ProgressChart"

interface Stats {
  masteryDistribution: {
    notLearned: number
    learning: number
    mastered: number
  }
  streak: number
  today: {
    wordsLearned: number
    wordsReviewed: number
    duration: number
  }
  weekStats: {
    wordsLearned: number
    wordsReviewed: number
    days: number
  }
  recentCheckIns: Array<{
    date: Date
    wordsLearned: number
    wordsReviewed: number
  }>
  totalWords: number
}

export default function StatsPage() {
  const router = useRouter()
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        router.push("/auth/login")
        return
      }

      const res = await fetch("/api/stats", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error)
      }

      setStats(data)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen p-8">
        <div className="text-center">加载中...</div>
      </main>
    )
  }

  if (!stats) {
    return (
      <main className="min-h-screen p-8">
        <div className="text-center">请先登录</div>
      </main>
    )
  }

  const weeklyData = stats.recentCheckIns
    .slice(-7)
    .map((c) => ({
      date: new Date(c.date).toLocaleDateString("zh-CN", { weekday: "short" }),
      wordsLearned: c.wordsLearned,
      wordsReviewed: c.wordsReviewed,
    }))

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">学习统计</h1>

        {/* 核心数据卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                连续打卡
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.streak}</div>
              <p className="text-xs text-muted-foreground">天</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                今日学习
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {stats.today.wordsLearned + stats.today.wordsReviewed}
              </div>
              <p className="text-xs text-muted-foreground">词</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                本周学习
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {stats.weekStats.wordsLearned + stats.weekStats.wordsReviewed}
              </div>
              <p className="text-xs text-muted-foreground">词</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                已学单词
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalWords}</div>
              <p className="text-xs text-muted-foreground">词</p>
            </CardContent>
          </Card>
        </div>

        {/* 掌握度分布和打卡日历 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>单词掌握度分布</CardTitle>
            </CardHeader>
            <CardContent>
              <MasteryPieChart data={stats.masteryDistribution} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>打卡日历（最近12周）</CardTitle>
            </CardHeader>
            <CardContent>
              <CheckinCalendar checkIns={stats.recentCheckIns} />
            </CardContent>
          </Card>
        </div>

        {/* 最近7天学习趋势 */}
        <Card>
          <CardHeader>
            <CardTitle>最近7天学习趋势</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <div className="flex gap-4 h-full items-end">
                {weeklyData.map((day, idx) => (
                  <div key={idx} className="flex-1 flex flex-col gap-2">
                    <div className="text-xs text-center text-muted-foreground">
                      {day.date}
                    </div>
                    <div className="flex-1 flex flex-col gap-1">
                      <div
                        className="bg-green-500 rounded-t"
                        style={{
                          height: `${(day.wordsReviewed / Math.max(...weeklyData.map(d => d.wordsLearned + d.wordsReviewed), 1)) * 100}%`,
                        }}
                        title={`复习 ${day.wordsReviewed} 词`}
                      />
                      <div
                        className="bg-blue-500"
                        style={{
                          height: `${(day.wordsLearned / Math.max(...weeklyData.map(d => d.wordsLearned + d.wordsReviewed), 1)) * 100}%`,
                        }}
                        title={`新学 ${day.wordsLearned} 词`}
                      />
                    </div>
                    <div className="text-xs text-center">
                      {day.wordsLearned + day.wordsReviewed}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}