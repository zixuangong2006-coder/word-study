import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/**
 * GET: 获取单个单词书详情（管理后台）
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const wordBookId = params.id

    const wordBook = await prisma.wordBook.findUnique({
      where: { id: wordBookId },
      include: {
        _count: {
          select: { words: true }
        }
      }
    })

    if (!wordBook) {
      return NextResponse.json(
        { error: '单词书不存在' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      wordBook: {
        id: wordBook.id,
        name: wordBook.name,
        type: wordBook.type,
        description: wordBook.description,
        totalWords: wordBook.totalWords,
        actualWords: wordBook._count.words,
        createdAt: wordBook.createdAt,
      }
    })
  } catch (error) {
    console.error('Failed to fetch word book:', error)
    return NextResponse.json(
      { error: '获取单词书详情失败' },
      { status: 500 }
    )
  }
}

/**
 * DELETE: 删除单词书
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
      include: {
        _count: {
          select: { words: true, userBooks: true }
        }
      }
    })

    if (!wordBook) {
      return NextResponse.json(
        { error: '单词书不存在' },
        { status: 404 }
      )
    }

    // 删除单词书（级联删除会自动删除关联的单词和用户记录）
    await prisma.wordBook.delete({
      where: { id: wordBookId }
    })

    return NextResponse.json({
      success: true,
      message: `已删除单词书 "${wordBook.name}" 及 ${wordBook._count.words} 个单词`,
      deletedWords: wordBook._count.words,
    })
  } catch (error) {
    console.error('Failed to delete word book:', error)
    return NextResponse.json(
      { error: '删除单词书失败' },
      { status: 500 }
    )
  }
}