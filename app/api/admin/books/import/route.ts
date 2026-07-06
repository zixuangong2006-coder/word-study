import { NextRequest, NextResponse } from 'next/server'
import { ImportTaskManager, createImportTaskManager } from '@/lib/import-task'
import { prisma } from '@/lib/db'

/**
 * POST: 启动单词导入任务
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { wordBookId, wordList } = body

    // 验证输入
    if (!wordBookId || !wordList || !Array.isArray(wordList) || wordList.length === 0) {
      return NextResponse.json(
        { error: '缺少必填字段：wordBookId 和 wordList（单词数组）' },
        { status: 400 }
      )
    }

    // 验证数量范围
    const maxWords = parseInt(process.env.IMPORT_MAX_WORDS || '5000')
    if (wordList.length > maxWords) {
      return NextResponse.json(
        { error: `单词数量超过最大限制 ${maxWords}` },
        { status: 400 }
      )
    }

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

    // 检查是否有正在运行的导入任务
    const existingTask = await prisma.importTask.findFirst({
      where: {
        wordBookId,
        status: 'RUNNING',
      },
    })

    if (existingTask) {
      return NextResponse.json(
        { error: '该单词书已有导入任务正在运行', taskId: existingTask.id },
        { status: 409 }
      )
    }

    // 清理单词列表（去空、去重、转小写）
    const cleanedWordList = wordList
      .map(w => w.trim().toLowerCase())
      .filter(w => w && /^[a-zA-Z\-']+$/.test(w))
      .filter((w, i, arr) => arr.indexOf(w) === i) // 去重

    if (cleanedWordList.length === 0) {
      return NextResponse.json(
        { error: '单词列表无效或为空' },
        { status: 400 }
      )
    }

    // 启动导入任务
    const manager = createImportTaskManager()
    const taskId = await manager.startTask({
      wordBookId,
      wordList: cleanedWordList,
    })

    // 计算预估耗时（Free Dictionary API 约 200ms/词）
    const estimatedTime = Math.ceil(cleanedWordList.length * 0.2 / 60) // 分钟

    return NextResponse.json({
      success: true,
      taskId,
      wordCount: cleanedWordList.length,
      estimatedTime,
      message: `导入任务已启动，共 ${cleanedWordList.length} 个单词，预计 ${estimatedTime} 分钟完成`,
    })
  } catch (error) {
    console.error('Failed to start import task:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '启动导入任务失败' },
      { status: 500 }
    )
  }
}