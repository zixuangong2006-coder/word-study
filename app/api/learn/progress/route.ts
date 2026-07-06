import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { jwtVerify } from "jose"
import { calculateNextReview } from "@/lib/sm2"

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || "your-secret-key-change-this"
)

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")

    const body = await request.json()
    const { wordId, quality, guestProgress } = body // guestProgress 用于游客模式

    let userId: string | null = null

    // 如果有 token，验证登录状态
    if (token) {
      try {
        const { payload } = await jwtVerify(token, JWT_SECRET)
        userId = payload.userId as string
      } catch {
        userId = null
      }
    }

    if (!wordId || quality === undefined) {
      return NextResponse.json(
        { error: "单词 ID 和评分不能为空" },
        { status: 400 }
      )
    }

    if (quality < 0 || quality > 5) {
      return NextResponse.json(
        { error: "评分必须在 0-5 之间" },
        { status: 400 }
      )
    }

    // 游客模式：返回计算结果但不保存到数据库
    if (!userId) {
      // 使用前端传来的进度或默认值
      const currentProgress = guestProgress || {
        masteryLevel: 0,
        easeFactor: 2.5,
        nextReviewAt: new Date(),
        lastReviewAt: null,
      }

      const { masteryLevel, easeFactor, nextReviewAt } = calculateNextReview(
        quality,
        currentProgress
      )

      return NextResponse.json({
        success: true,
        isGuest: true,
        progress: {
          wordId,
          masteryLevel,
          easeFactor,
          nextReviewAt,
          lastReviewAt: new Date(),
          reviewCount: currentProgress.reviewCount ? currentProgress.reviewCount + 1 : 1,
          correctCount: quality >= 3 ? (currentProgress.correctCount || 0) + 1 : (currentProgress.correctCount || 0),
        },
      })
    }

    // 登录用户：保存到数据库
    let progress = await prisma.userWordProgress.findUnique({
      where: {
        userId_wordId: {
          userId,
          wordId,
        },
      },
    })

    if (!progress) {
      progress = await prisma.userWordProgress.create({
        data: {
          userId,
          wordId,
          masteryLevel: 0,
          easeFactor: 2.5,
          nextReviewAt: new Date(),
        },
      })
    }

    const { masteryLevel, easeFactor, nextReviewAt } = calculateNextReview(
      quality,
      {
        masteryLevel: progress.masteryLevel,
        easeFactor: progress.easeFactor,
        nextReviewAt: progress.nextReviewAt,
        lastReviewAt: progress.lastReviewAt,
      }
    )

    const updatedProgress = await prisma.userWordProgress.update({
      where: {
        userId_wordId: {
          userId,
          wordId,
        },
      },
      data: {
        masteryLevel,
        easeFactor,
        nextReviewAt,
        lastReviewAt: new Date(),
        reviewCount: progress.reviewCount + 1,
        correctCount: quality >= 3 ? progress.correctCount + 1 : progress.correctCount,
      },
    })

    // 更新打卡记录
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const checkIn = await prisma.dailyCheckIn.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    })

    if (checkIn) {
      await prisma.dailyCheckIn.update({
        where: { id: checkIn.id },
        data: {
          wordsLearned: checkIn.wordsLearned + (progress.masteryLevel === 0 ? 1 : 0),
          wordsReviewed: checkIn.wordsReviewed + (progress.masteryLevel > 0 ? 1 : 0),
        },
      })
    } else {
      await prisma.dailyCheckIn.create({
        data: {
          userId,
          date: today,
          wordsLearned: progress.masteryLevel === 0 ? 1 : 0,
          wordsReviewed: progress.masteryLevel > 0 ? 1 : 0,
        },
      })
    }

    return NextResponse.json({
      success: true,
      isGuest: false,
      progress: updatedProgress,
    })
  } catch (error) {
    console.error("更新进度失败:", error)

    return NextResponse.json(
      { error: "更新进度失败" },
      { status: 500 }
    )
  }
}