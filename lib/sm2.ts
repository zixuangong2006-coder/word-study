/**
 * SM-2 间隔重复记忆算法
 * 基于 SuperMemo 算法实现
 */

interface UserWordProgress {
  masteryLevel: number
  easeFactor: number
  nextReviewAt: Date
  lastReviewAt: Date | null
}

interface SM2Result {
  masteryLevel: number
  easeFactor: number
  nextReviewAt: Date
}

/**
 * 计算下一个复习时间
 * @param quality 用户评分 (0-5)
 * @param currentProgress 当前单词进度
 * @returns 更新后的进度数据
 */
export function calculateNextReview(
  quality: number,
  currentProgress: UserWordProgress
): SM2Result {
  // 验证评分范围
  if (quality < 0 || quality > 5) {
    throw new Error("Quality must be between 0 and 5")
  }

  let masteryLevel = currentProgress.masteryLevel
  let easeFactor = currentProgress.easeFactor
  let interval = 0

  if (quality < 3) {
    // 没记住：重置为明天复习
    masteryLevel = 0
    interval = 1
  } else {
    // 记住了：增加间隔
    masteryLevel += 1

    if (masteryLevel === 1) {
      interval = 1
    } else if (masteryLevel === 2) {
      interval = 6
    } else {
      // 使用之前的间隔和难度因子
      const previousInterval = currentProgress.lastReviewAt
        ? Math.ceil(
            (currentProgress.nextReviewAt.getTime() -
              currentProgress.lastReviewAt.getTime()) /
              (1000 * 60 * 60 * 24)
          )
        : 1
      interval = Math.ceil(previousInterval * easeFactor)
    }
  }

  // 更新难度因子
  easeFactor =
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))

  // 难度因子最小值 1.3
  easeFactor = Math.max(1.3, easeFactor)

  // 计算下次复习时间
  const nextReviewAt = new Date()
  nextReviewAt.setDate(nextReviewAt.getDate() + interval)
  nextReviewAt.setHours(0, 0, 0, 0) // 设置为当天开始

  return {
    masteryLevel,
    easeFactor,
    nextReviewAt,
  }
}

/**
 * 获取学习队列优先级权重
 * @param progress 单词进度
 * @param isNew 是否为新单词
 * @returns 优先级分数（越小优先级越高）
 */
export function getQueuePriority(
  progress: UserWordProgress | null,
  isNew: boolean
): number {
  if (isNew) {
    return 2 // 新单词优先级中等
  }

  const now = new Date()
  now.setHours(0, 0, 0, 0)

  // 待复习单词（nextReviewAt <= today）
  if (progress && progress.nextReviewAt <= now) {
    // 超期越久优先级越高
    const overdueDays = Math.ceil(
      (now.getTime() - progress.nextReviewAt.getTime()) / (1000 * 60 * 60 * 24)
    )
    return 0 + overdueDays * 0.1 // 最高优先级
  }

  // 难词强化（masteryLevel < 2）
  if (progress && progress.masteryLevel < 2) {
    return 1 // 中等优先级
  }

  return 3 // 已掌握单词最低优先级
}

/**
 * 获取掌握等级描述
 */
export function getMasteryDescription(level: number): string {
  const descriptions = {
    0: "未学习",
    1: "初步认识",
    2: "基本掌握",
    3: "熟练掌握",
    4: "完全掌握",
    5: "精通",
  }
  return descriptions[level] || "未知"
}