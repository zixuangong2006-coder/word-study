/**
 * 单词数据验证器
 * 验证 DeepSeek API 生成的单词数据
 */

export interface ValidationResult {
  valid: boolean
  errors: string[]
  word?: ValidatedWord
}

export interface ValidatedWord {
  word: string
  pronunciation: string | null
  meaning: string
  exampleSentence: string | null
  exampleTranslation: string | null
}

/**
 * 验证单个单词数据
 */
export function validateWord(rawWord: any): ValidationResult {
  const errors: string[] = []

  // 1. 必填字段检查
  if (!rawWord.word || typeof rawWord.word !== 'string') {
    errors.push('word is required and must be a string')
  } else {
    // 单词格式验证
    const word = rawWord.word.trim()

    // 只包含字母、连字符、撇号
    if (!/^[a-zA-Z\-']+$/.test(word)) {
      errors.push(`word "${word}" contains invalid characters (only letters, hyphens, apostrophes allowed)`)
    }

    // 长度限制
    if (word.length < 2) {
      errors.push('word is too short (minimum 2 characters)')
    }
    if (word.length > 50) {
      errors.push('word is too long (maximum 50 characters)')
    }

    // 转为小写
    rawWord.word = word.toLowerCase()
  }

  // 2. 音标验证（可选）
  if (rawWord.pronunciation) {
    const pronunciation = rawWord.pronunciation.trim()

    // IPA 格式检查（宽松）
    if (!/^\/.*\/$/.test(pronunciation) && pronunciation.length > 0) {
      errors.push('pronunciation should be in IPA format /.../ (optional)')
    }

    rawWord.pronunciation = pronunciation
  } else {
    rawWord.pronunciation = null
  }

  // 3. 释义验证（必填）
  if (!rawWord.meaning || typeof rawWord.meaning !== 'string') {
    errors.push('meaning is required')
  } else {
    const meaning = rawWord.meaning.trim()

    if (meaning.length < 1) {
      errors.push('meaning cannot be empty')
    }
    if (meaning.length > 500) {
      errors.push('meaning is too long (maximum 500 characters)')
    }

    rawWord.meaning = meaning
  }

  // 4. 例句验证（可选但推荐）
  if (rawWord.exampleSentence) {
    const exampleSentence = rawWord.exampleSentence.trim()

    if (exampleSentence.length > 500) {
      errors.push('exampleSentence is too long (maximum 500 characters)')
    }

    // 检查例句中是否包含该单词（宽松检查）
    if (rawWord.word && !exampleSentence.toLowerCase().includes(rawWord.word.toLowerCase())) {
      errors.push(`exampleSentence should contain the word "${rawWord.word}"`)
    }

    rawWord.exampleSentence = exampleSentence
  } else {
    rawWord.exampleSentence = null
  }

  // 5. 例句翻译验证（可选）
  if (rawWord.exampleTranslation) {
    const exampleTranslation = rawWord.exampleTranslation.trim()

    if (exampleTranslation.length > 500) {
      errors.push('exampleTranslation is too long (maximum 500 characters)')
    }

    rawWord.exampleTranslation = exampleTranslation
  } else {
    rawWord.exampleTranslation = null
  }

  // 返回结果
  return {
    valid: errors.length === 0,
    errors,
    word: errors.length === 0 ? {
      word: rawWord.word,
      pronunciation: rawWord.pronunciation,
      meaning: rawWord.meaning,
      exampleSentence: rawWord.exampleSentence,
      exampleTranslation: rawWord.exampleTranslation,
    } : undefined,
  }
}

/**
 * 批量验证单词数据
 */
export function validateWords(rawWords: any[]): {
  validWords: ValidatedWord[]
  invalidWords: { raw: any; errors: string[] }[]
  stats: {
    total: number
    valid: number
    invalid: number
  }
} {
  const validWords: ValidatedWord[] = []
  const invalidWords: { raw: any; errors: string[] }[] = []

  for (const rawWord of rawWords) {
    const result = validateWord(rawWord)

    if (result.valid && result.word) {
      validWords.push(result.word)
    } else {
      invalidWords.push({
        raw: rawWord,
        errors: result.errors,
      })
    }
  }

  return {
    validWords,
    invalidWords,
    stats: {
      total: rawWords.length,
      valid: validWords.length,
      invalid: invalidWords.length,
    },
  }
}

/**
 * 去重检查（单词书内）
 */
export function deduplicateWords(
  words: ValidatedWord[],
  existingWords: string[]
): ValidatedWord[] {
  const existingSet = new Set(existingWords.map(w => w.toLowerCase()))
  const seenInBatch = new Set<string>()

  return words.filter(word => {
    const lowerWord = word.word.toLowerCase()

    // 检查是否已存在于数据库
    if (existingSet.has(lowerWord)) {
      return false
    }

    // 检查是否在当前批次中重复
    if (seenInBatch.has(lowerWord)) {
      return false
    }

    seenInBatch.add(lowerWord)
    return true
  })
}

/**
 * 数据质量评分
 */
export function scoreWordQuality(word: ValidatedWord): number {
  let score = 0

  // 有音标 (+1)
  if (word.pronunciation) score += 1

  // 有例句 (+2)
  if (word.exampleSentence) score += 2

  // 有例句翻译 (+1)
  if (word.exampleTranslation) score += 1

  // 例句包含单词 (+1)
  if (word.exampleSentence && word.exampleSentence.toLowerCase().includes(word.word)) {
    score += 1
  }

  // 释义详细（多个释义）(+1)
  if (word.meaning.includes('；') || word.meaning.includes(',')) {
    score += 1
  }

  return score // 0-6 分
}

/**
 * 生成验证报告
 */
export function generateValidationReport(
  validWords: ValidatedWord[],
  invalidWords: { raw: any; errors: string[] }[]
): string {
  const lines: string[] = []

  lines.push(`=== 单词验证报告 ===`)
  lines.push(``)
  lines.push(`总数量: ${validWords.length + invalidWords.length}`)
  lines.push(`有效: ${validWords.length}`)
  lines.push(`无效: ${invalidWords.length}`)
  lines.push(`有效率: ${((validWords.length / (validWords.length + invalidWords.length)) * 100).toFixed(1)}%`)
  lines.push(``)

  if (invalidWords.length > 0) {
    lines.push(`无效单词列表:`)
    for (const invalid of invalidWords.slice(0, 10)) { // 只显示前10个
      lines.push(`  - ${invalid.raw.word || 'UNKNOWN'}: ${invalid.errors.join(', ')}`)
    }
    if (invalidWords.length > 10) {
      lines.push(`  ... 还有 ${invalidWords.length - 10} 个`)
    }
  }

  lines.push(``)
  lines.push(`质量评分分布:`)
  const qualityScores = validWords.map(scoreWordQuality)
  const avgQuality = qualityScores.reduce((a, b) => a + b, 0) / qualityScores.length
  lines.push(`  平均质量: ${avgQuality.toFixed(2)}/6`)

  return lines.join('\n')
}