import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { jwtVerify } from "jose"

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || "your-secret-key-change-this"
)

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")

    const { searchParams } = new URL(request.url)
    const wordBookId = searchParams.get("wordBookId")

    if (!wordBookId) {
      return NextResponse.json(
        { error: "单词书 ID 不能为空" },
        { status: 400 }
      )
    }

    let userId: string | null = null

    // 如果有 token，验证登录状态
    if (token) {
      try {
        const { payload } = await jwtVerify(token, JWT_SECRET)
        userId = payload.userId as string
      } catch {
        // token 无效，当作游客模式
        userId = null
      }
    }

    // 获取单词书中的所有单词
    const allWords = await prisma.word.findMany({
      where: { wordBookId },
    })

    const now = new Date()
    now.setHours(0, 0, 0, 0)

    // 游客模式：只返回新单词（游客模式下进度存储在本地）
    if (!userId) {
      const queue = allWords.slice(0, 20) // 游客模式最多20个新词

      return NextResponse.json({
        queue,
        isGuest: true,
        stats: {
          reviewCount: 0,
          newCount: allWords.length,
          difficultCount: 0,
        },
      })
    }

    // 登录用户：根据进度生成队列
    const userProgress = await prisma.userWordProgress.findMany({
      where: { userId },
      include: {
        word: {
          where: { wordBookId },
        },
      },
    })

    // 分类单词
    const reviewWords = [] // 待复习
    const newWords = [] // 新单词
    const difficultWords = [] // 难词强化

    for (const word of allWords) {
      const progress = userProgress.find((p) => p.wordId === word.id)

      if (!progress) {
        // 新单词
        newWords.push(word)
      } else if (progress.nextReviewAt <= now) {
        // 待复习
        reviewWords.push({ ...word, progress })
      } else if (progress.masteryLevel < 2) {
        // 难词强化
        difficultWords.push({ ...word, progress })
      }
    }

    // 组成学习队列（优先级：待复习 > 新单词 > 难词）
    // 每次学习最多 20 个单词
    const queue = [
      ...reviewWords.slice(0, 10), // 待复习最多 10 个
      ...newWords.slice(0, 5), // 新单词最多 5 个
      ...difficultWords.slice(0, 5), // 难词最多 5 个
    ].slice(0, 20)

    return NextResponse.json({
      queue,
      isGuest: false,
      stats: {
        reviewCount: reviewWords.length,
        newCount: newWords.length,
        difficultCount: difficultWords.length,
      },
    })
  } catch (error) {
    console.error("获取学习队列失败:", error)

    return NextResponse.json(
      { error: "获取学习队列失败" },
      { status: 500 }
    )
  }
}