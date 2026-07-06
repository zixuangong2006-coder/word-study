import { NextResponse } from "next/server"
import prisma from "@/lib/db"

export async function GET() {
  try {
    const books = await prisma.wordBook.findMany({
      orderBy: {
        createdAt: "desc",
      },
    })

    return NextResponse.json({ books })
  } catch (error) {
    console.error("获取单词书失败:", error)

    return NextResponse.json(
      { error: "获取单词书失败" },
      { status: 500 }
    )
  }
}