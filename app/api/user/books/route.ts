import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"
import { jwtVerify } from "jose"

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || "your-secret-key-change-this"
)

// 获取用户的单词书列表
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")

    if (!token) {
      return NextResponse.json({ error: "未登录" }, { status: 401 })
    }

    // 验证 token
    const { payload } = await jwtVerify(token, JWT_SECRET)
    const userId = payload.userId as string

    const userBooks = await prisma.userWordBook.findMany({
      where: { userId },
      include: {
        wordBook: true,
      },
      orderBy: {
        startedAt: "desc",
      },
    })

    return NextResponse.json({ userBooks })
  } catch (error) {
    console.error("获取用户单词书失败:", error)

    return NextResponse.json(
      { error: "获取用户单词书失败" },
      { status: 500 }
    )
  }
}

// 添加单词书到用户学习计划
export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")

    if (!token) {
      return NextResponse.json({ error: "未登录" }, { status: 401 })
    }

    // 验证 token
    const { payload } = await jwtVerify(token, JWT_SECRET)
    const userId = payload.userId as string

    const body = await request.json()
    const { wordBookId } = body

    if (!wordBookId) {
      return NextResponse.json(
        { error: "单词书 ID 不能为空" },
        { status: 400 }
      )
    }

    // 检查单词书是否存在
    const book = await prisma.wordBook.findUnique({
      where: { id: wordBookId },
    })

    if (!book) {
      return NextResponse.json({ error: "单词书不存在" }, { status: 404 })
    }

    // 检查是否已经添加
    const existing = await prisma.userWordBook.findUnique({
      where: {
        userId_wordBookId: {
          userId,
          wordBookId,
        },
      },
    })

    if (existing) {
      return NextResponse.json(
        { error: "该单词书已在学习计划中" },
        { status: 400 }
      )
    }

    // 添加到学习计划
    const userBook = await prisma.userWordBook.create({
      data: {
        userId,
        wordBookId,
      },
    })

    return NextResponse.json({
      success: true,
      userBook,
    })
  } catch (error) {
    console.error("添加单词书失败:", error)

    return NextResponse.json(
      { error: "添加单词书失败" },
      { status: 500 }
    )
  }
}