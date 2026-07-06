import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bookId = params.id

    // 获取单词书详情
    const book = await prisma.wordBook.findUnique({
      where: { id: bookId },
    })

    if (!book) {
      return NextResponse.json(
        { error: "单词书不存在" },
        { status: 404 }
      )
    }

    // 获取单词列表（只返回基本信息，不包含例句）
    const words = await prisma.word.findMany({
      where: { wordBookId: bookId },
      select: {
        id: true,
        word: true,
        pronunciation: true,
        meaning: true,
      },
      orderBy: { createdAt: "asc" },
    })

    return NextResponse.json({
      book,
      words,
    })
  } catch (error) {
    console.error("获取单词书详情失败:", error)
    return NextResponse.json(
      { error: "获取失败" },
      { status: 500 }
    )
  }
}