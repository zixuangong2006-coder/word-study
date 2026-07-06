import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/**
 * GET: 获取所有单词书列表（管理后台）
 */
export async function GET(request: NextRequest) {
  try {
    const wordBooks = await prisma.wordBook.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { words: true }
        }
      }
    })

    return NextResponse.json({
      wordBooks: wordBooks.map(book => ({
        id: book.id,
        name: book.name,
        type: book.type,
        description: book.description,
        totalWords: book.totalWords,
        actualWords: book._count.words,
        createdAt: book.createdAt,
      }))
    })
  } catch (error) {
    console.error('Failed to fetch word books:', error)
    return NextResponse.json(
      { error: '获取单词书列表失败' },
      { status: 500 }
    )
  }
}

/**
 * POST: 创建新单词书
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, type, description } = body

    // 验证必填字段
    if (!name || !type) {
      return NextResponse.json(
        { error: '缺少必填字段：name 和 type' },
        { status: 400 }
      )
    }

    // 创建单词书
    const wordBook = await prisma.wordBook.create({
      data: {
        name,
        type,
        description: description || null,
        totalWords: 0,
      }
    })

    return NextResponse.json({
      success: true,
      wordBook: {
        id: wordBook.id,
        name: wordBook.name,
        type: wordBook.type,
        description: wordBook.description,
        totalWords: wordBook.totalWords,
        createdAt: wordBook.createdAt,
      }
    })
  } catch (error) {
    console.error('Failed to create word book:', error)
    return NextResponse.json(
      { error: '创建单词书失败' },
      { status: 500 }
    )
  }
}