/**
 * 导入任务管理器
 * 管理批量导入单词的异步任务
 */

import { prisma } from './db'
import { fetchWordsFromFreeDict, ProcessedWord } from './freedict'
import { validateWords, deduplicateWords, ValidatedWord, generateValidationReport } from './word-validator'

export interface ImportTaskOptions {
  wordBookId: string
  wordList: string[]    // 单词列表（用户提供）
  batchSize?: number
}

export interface TaskProgress {
  taskId: string
  status: string
  totalWords: number
  importedWords: number
  progress: number
  error?: string
  startedAt?: Date
  completedAt?: Date
}

/**
 * 导入任务管理器类
 */
export class ImportTaskManager {
  private batchSize: number
  private delayMs: number

  constructor() {
    this.batchSize = parseInt(process.env.IMPORT_BATCH_SIZE || '10')
    this.delayMs = parseInt(process.env.IMPORT_DELAY_MS || '200')
  }

  /**
   * 启动导入任务
   */
  async startTask(options: ImportTaskOptions): Promise<string> {
    // 创建任务记录
    const task = await prisma.importTask.create({
      data: {
        wordBookId: options.wordBookId,
        totalWords: options.wordList.length,
        status: 'PENDING',
      },
    })

    // 异步执行导入（不阻塞响应）
    this.executeImport(task.id, options).catch(error => {
      console.error(`Import task ${task.id} failed:`, error)
    })

    return task.id
  }

  /**
   * 执行导入（异步）
   */
  private async executeImport(taskId: string, options: ImportTaskOptions): Promise<void> {
    const { wordBookId, wordList } = options

    try {
      // 1. 更新状态为运行中
      await prisma.importTask.update({
        where: { id: taskId },
        data: {
          status: 'RUNNING',
          startedAt: new Date(),
        },
      })

      // 2. 获取已存在的单词（避免重复）
      const existingWords = await this.getExistingWords(wordBookId)

      console.log(`[Task ${taskId}] Starting import: ${wordList.length} words`)

      // 3. 批量获取单词信息
      const { successful, failed } = await fetchWordsFromFreeDict(
        wordList,
        this.batchSize,
        this.delayMs
      )

      console.log(`[Task ${taskId}] Fetched: ${successful.length} successful, ${failed.length} failed`)

      // 4. 转换为数据库格式
      const dbWords: ValidatedWord[] = successful.map(w => ({
        word: w.word.toLowerCase(),
        pronunciation: w.pronunciation,
        meaning: w.meaning,  // 英文定义（用户可手动翻译）
        exampleSentence: w.exampleSentence,
        exampleTranslation: null,  // 需要用户手动翻译
      }))

      // 5. 去重
      const deduplicatedWords = deduplicateWords(dbWords, existingWords)

      console.log(`[Task ${taskId}] After dedup: ${deduplicatedWords.length} words`)

      // 6. 批量插入数据库
      if (deduplicatedWords.length > 0) {
        await this.batchInsertWords(wordBookId, deduplicatedWords)
      }

      const importedCount = deduplicatedWords.length

      // 7. 更新单词书总数
      await prisma.wordBook.update({
        where: { id: wordBookId },
        data: { totalWords: importedCount },
      })

      // 8. 完成任务
      await prisma.importTask.update({
        where: { id: taskId },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          importedWords: importedCount,
        },
      })

      console.log(`[Task ${taskId}] Import completed: ${importedCount} words imported`)

    } catch (error) {
      console.error(`[Task ${taskId}] Import failed:`, error)

      // 更新任务状态为失败
      await prisma.importTask.update({
        where: { id: taskId },
        data: {
          status: 'FAILED',
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      })
    }
  }

  /**
   * 获取已存在的单词列表
   */
  private async getExistingWords(wordBookId: string): Promise<string[]> {
    const words = await prisma.word.findMany({
      where: { wordBookId },
      select: { word: true },
    })
    return words.map(w => w.word.toLowerCase())
  }

  /**
   * 批量插入单词（高效）
   */
  private async batchInsertWords(wordBookId: string, words: ValidatedWord[]): Promise<void> {
    const insertBatchSize = 100 // PostgreSQL 最优批量大小

    for (let i = 0; i < words.length; i += insertBatchSize) {
      const batch = words.slice(i, i + insertBatchSize)

      await prisma.word.createMany({
        data: batch.map(w => ({
          wordBookId,
          word: w.word,
          pronunciation: w.pronunciation,
          meaning: w.meaning,
          exampleSentence: w.exampleSentence,
          exampleTranslation: w.exampleTranslation,
        })),
        skipDuplicates: true, // 跳过重复单词（基于唯一索引）
      })
    }
  }

  /**
   * 取消导入任务
   */
  async cancelTask(taskId: string): Promise<void> {
    const task = await prisma.importTask.findUnique({
      where: { id: taskId },
    })

    if (!task) {
      throw new Error('Task not found')
    }

    if (task.status === 'COMPLETED' || task.status === 'FAILED') {
      throw new Error('Cannot cancel completed or failed task')
    }

    await prisma.importTask.update({
      where: { id: taskId },
      data: { status: 'CANCELLED' },
    })

    console.log(`[Task ${taskId}] Task cancelled by user`)
  }

  /**
   * 获取任务进度
   */
  async getTaskProgress(taskId: string): Promise<TaskProgress> {
    const task = await prisma.importTask.findUnique({
      where: { id: taskId },
      include: { wordBook: true },
    })

    if (!task) {
      throw new Error('Task not found')
    }

    const progress = task.totalWords > 0
      ? Math.round((task.importedWords / task.totalWords) * 100)
      : 0

    return {
      taskId: task.id,
      status: task.status,
      totalWords: task.totalWords,
      importedWords: task.importedWords,
      progress,
      error: task.error,
      startedAt: task.startedAt,
      completedAt: task.completedAt,
    }
  }

  /**
   * 获取任务详情（包含单词书信息）
   */
  async getTaskDetail(taskId: string) {
    const task = await prisma.importTask.findUnique({
      where: { id: taskId },
      include: {
        wordBook: {
          select: {
            id: true,
            name: true,
            type: true,
            totalWords: true,
          },
        },
      },
    })

    return task
  }

  /**
   * 获取单词书的导入历史
   */
  async getWordBookImportHistory(wordBookId: string) {
    const tasks = await prisma.importTask.findMany({
      where: { wordBookId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    })

    return tasks
  }

  /**
   * 延迟函数
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

/**
 * 创建导入任务管理器实例
 */
export function createImportTaskManager(): ImportTaskManager {
  return new ImportTaskManager()
}