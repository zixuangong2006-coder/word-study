import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/**
 * GET: 获取单词书的单词列表（管理后台，支持分页）
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const wordBookId = params.id
    const { searchParams } = new URL(request.url)

    // 分页参数
    const page = parseInt(searchParams.get('page') || '0')
    const limit = parseInt(searchParams.get('limit') || '100')
    const skip = page * limit

    // 搜索参数
    const search = searchParams.get('search') || ''

    // 获取单词列表
    const words = await prisma.word.findMany({
      where: {
        wordBookId,
        ...(search && {
          OR: [
            { word: { contains: search, mode: 'insensitive' } },
            { meaning: { contains: search, mode: 'insensitive' } },
          ]
        })
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        word: true,
        pronunciation: true,
        meaning: true,
        exampleSentence: true,
        exampleTranslation: true,
        createdAt: true,
      }
    })

    // 获取总数
    const total = await prisma.word.count({
      where: {
        wordBookId,
        ...(search && {
          OR: [
            { word: { contains: search, mode: 'insensitive' } },
            { meaning: { contains: search, mode: 'insensitive' } },
          ]
        })
      }
    })

    return NextResponse.json({
      words,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      }
    })
  } catch (error) {
    console.error('Failed to fetch words:', error)
    return NextResponse.json(
      { error: '获取单词列表失败' },
      { status: 500 }
    )
  }
}

/**
 * DELETE: 清空单词书的所有单词
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const wordBookId = params.id

    // 检查单词书是否存在
    const wordBook = await prisma.wordBook.findUnique({
      where: { id: wordBookId },
    })

    if (!wordBook) {
      return NextResponse.json(
        { error: '单词书不存在' },
        { status: 404 }
      )
    }

    // 获取当前单词数量
    const wordCount = await prisma.word.count({
      where: { wordBookId }
    })

    // 删除所有单词
    await prisma.word.deleteMany({
      where: { wordBookId }
    })

    // 更新单词书总数
    await prisma.wordBook.update({
      where: { id: wordBookId },
      data: { totalWords: 0 }
    })

    return NextResponse.json({
      success: true,
      deletedCount: wordCount,
      message: `已清空 ${wordCount} 个单词`,
    })
  } catch (error) {
    console.error('Failed to delete words:', error)
    return NextResponse.json(
      { error: '清空单词失败' },
      { status: 500 }
    )
  }
}