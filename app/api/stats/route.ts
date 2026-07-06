import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { jwtVerify } from "jose"

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || "your-secret-key-change-this"
)

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")

    if (!token) {
      return NextResponse.json({ error: "未登录" }, { status: 401 })
    }

    const { payload } = await jwtVerify(token, JWT_SECRET)
    const userId = payload.userId as string

    // 获取用户的所有单词进度
    const allProgress = await prisma.userWordProgress.findMany({
      where: { userId },
    })

    // 掌握等级分布
    const masteryDistribution = {
      notLearned: 0, // 0
      learning: 0, // 1-2
      mastered: 0, // 3-5
    }

    for (const p of allProgress) {
      if (p.masteryLevel === 0) masteryDistribution.notLearned++
      else if (p.masteryLevel <= 2) masteryDistribution.learning++
      else masteryDistribution.mastered++
    }

    // 获取最近30天打卡记录
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    thirtyDaysAgo.setHours(0, 0, 0, 0)

    const recentCheckIns = await prisma.dailyCheckIn.findMany({
      where: {
        userId,
        date: { gte: thirtyDaysAgo },
      },
      orderBy: { date: "asc" },
    })

    // 计算连续打卡天数
    let streak = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    for (let i = 0; i < 365; i++) {
      const checkDate = new Date(today)
      checkDate.setDate(checkDate.getDate() - i)

      const checkIn = recentCheckIns.find(
        (c) => c.date.getTime() === checkDate.getTime()
      )

      if (checkIn && (checkIn.wordsLearned >= 10 || checkIn.duration >= 5)) {
        streak++
      } else if (i > 0) {
        break
      }
    }

    // 今日统计
    const todayCheckIn = await prisma.dailyCheckIn.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    })

    // 本周统计
    const weekStart = new Date(today)
    weekStart.setDate(weekStart.getDate() - 7)

    const weekCheckIns = await prisma.dailyCheckIn.findMany({
      where: {
        userId,
        date: { gte: weekStart },
      },
    })

    const weekStats = {
      wordsLearned: weekCheckIns.reduce((sum, c) => sum + c.wordsLearned, 0),
      wordsReviewed: weekCheckIns.reduce((sum, c) => sum + c.wordsReviewed, 0),
      days: weekCheckIns.length,
    }

    return NextResponse.json({
      masteryDistribution,
      streak,
      today: todayCheckIn || { wordsLearned: 0, wordsReviewed: 0, duration: 0 },
      weekStats,
      recentCheckIns,
      totalWords: allProgress.length,
    })
  } catch (error) {
    console.error("获取统计数据失败:", error)
    return NextResponse.json({ error: "获取统计数据失败" }, { status: 500 })
  }
}