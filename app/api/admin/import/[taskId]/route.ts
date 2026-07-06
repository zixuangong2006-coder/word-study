import { NextRequest, NextResponse } from 'next/server'
import { ImportTaskManager, createImportTaskManager } from '@/lib/import-task'
import { prisma } from '@/lib/db'

/**
 * GET: 查询导入任务进度
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const taskId = params.taskId

    const manager = createImportTaskManager()
    const taskDetail = await manager.getTaskDetail(taskId)

    if (!taskDetail) {
      return NextResponse.json(
        { error: '导入任务不存在' },
        { status: 404 }
      )
    }

    const progress = taskDetail.totalWords > 0
      ? Math.round((taskDetail.importedWords / taskDetail.totalWords) * 100)
      : 0

    // 计算剩余时间预估
    let estimatedRemainingMinutes = null
    if (taskDetail.status === 'RUNNING' && taskDetail.startedAt) {
      const elapsedMs = Date.now() - taskDetail.startedAt.getTime()
      const elapsedMinutes = elapsedMs / 60000

      if (taskDetail.importedWords > 0) {
        const wordsPerMinute = taskDetail.importedWords / elapsedMinutes
        const remainingWords = taskDetail.totalWords - taskDetail.importedWords
        estimatedRemainingMinutes = Math.ceil(remainingWords / wordsPerMinute)
      }
    }

    return NextResponse.json({
      task: {
        id: taskDetail.id,
        status: taskDetail.status,
        totalWords: taskDetail.totalWords,
        importedWords: taskDetail.importedWords,
        progress,
        error: taskDetail.error,
        startedAt: taskDetail.startedAt,
        completedAt: taskDetail.completedAt,
        createdAt: taskDetail.createdAt,
        estimatedRemainingMinutes,
        wordBook: taskDetail.wordBook,
      },
    })
  } catch (error) {
    console.error('Failed to get task status:', error)
    return NextResponse.json(
      { error: '获取任务状态失败' },
      { status: 500 }
    )
  }
}

/**
 * DELETE: 取消导入任务
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const taskId = params.taskId

    const task = await prisma.importTask.findUnique({
      where: { id: taskId },
    })

    if (!task) {
      return NextResponse.json(
        { error: '导入任务不存在' },
        { status: 404 }
      )
    }

    // 只能取消 PENDING 或 RUNNING 状态的任务
    if (task.status === 'COMPLETED') {
      return NextResponse.json(
        { error: '任务已完成，无法取消' },
        { status: 400 }
      )
    }

    if (task.status === 'FAILED' || task.status === 'CANCELLED') {
      return NextResponse.json(
        { error: '任务已结束，无法取消' },
        { status: 400 }
      )
    }

    // 取消任务
    const manager = createImportTaskManager()
    await manager.cancelTask(taskId)

    return NextResponse.json({
      success: true,
      message: '导入任务已取消',
      importedWords: task.importedWords,
    })
  } catch (error) {
    console.error('Failed to cancel task:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '取消任务失败' },
      { status: 500 }
    )
  }
}