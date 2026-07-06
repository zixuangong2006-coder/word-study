/**
 * Free Dictionary API 客户端
 * https://dictionaryapi.dev/
 * 免费、无需 API Key
 */

interface FreeDictResponse {
  word: string
  phonetics: Array<{
    text?: string    // 音标
    audio?: string   // 音频 URL
  }>
  meanings: Array<{
    partOfSpeech: string
    definitions: Array<{
      definition: string
      example?: string
      synonyms?: string[]
      antonyms?: string[]
    }>
  }>
  origin?: string  // 词源
}

interface ProcessedWord {
  word: string
  pronunciation: string | null
  meaning: string          // 中文释义（需要翻译）
  exampleSentence: string | null
  exampleTranslation: string | null  // 中文翻译（需要翻译）
  definitions: string[]    // 英文定义（原始）
  partOfSpeech: string[]   // 词性
}

/**
 * 从 Free Dictionary API 获取单词信息
 */
export async function fetchWordFromFreeDict(word: string): Promise<ProcessedWord | null> {
  try {
    const response = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${word.toLowerCase()}`,
      {
        headers: {
          'Accept': 'application/json',
        },
      }
    )

    if (!response.ok) {
      if (response.status === 404) {
        console.warn(`Word "${word}" not found in Free Dictionary API`)
        return null
      }
      throw new Error(`API error: ${response.status}`)
    }

    const data: FreeDictResponse[] = await response.json()

    if (!data || data.length === 0) {
      return null
    }

    // 解析第一个结果（最常用）
    const entry = data[0]

    // 提取音标（优先有音频的）
    let pronunciation = null
    for (const phonetic of entry.phonetics) {
      if (phonetic.text) {
        pronunciation = phonetic.text
        // 如果有音频，优先使用这个音标
        if (phonetic.audio) break
      }
    }

    // 提取所有释义和例句
    const definitions: string[] = []
    const partOfSpeech: string[] = []
    let exampleSentence: string | null = null

    for (const meaning of entry.meanings) {
      partOfSpeech.push(meaning.partOfSpeech)

      for (const def of meaning.definitions) {
        definitions.push(`${meaning.partOfSpeech}: ${def.definition}`)

        // 提取第一个例句
        if (!exampleSentence && def.example) {
          exampleSentence = def.example
        }
      }
    }

    // 合并释义（英文）
    const combinedMeaning = definitions.slice(0, 3).join('; ')

    return {
      word: entry.word,
      pronunciation,
      meaning: combinedMeaning,  // 英文定义（用户可以手动翻译）
      exampleSentence,
      exampleTranslation: null,   // 需要用户手动翻译或使用翻译服务
      definitions,
      partOfSpeech,
    }
  } catch (error) {
    console.error(`Failed to fetch word "${word}":`, error)
    return null
  }
}

/**
 * 批量获取单词信息（带重试和限流处理）
 */
export async function fetchWordsFromFreeDict(
  words: string[],
  batchSize: number = 5,   // 降低批量大小
  delayMs: number = 1000,  // 增加延迟到1秒
  maxRetries: number = 3
): Promise<{
  successful: ProcessedWord[]
  failed: string[]
}> {
  const successful: ProcessedWord[] = []
  const failed: string[] = []

  for (let i = 0; i < words.length; i += batchSize) {
    const batch = words.slice(i, i + batchSize)

    // 逐个请求（避免并发触发限流）
    for (const word of batch) {
      let retries = 0
      let success = false

      while (retries < maxRetries && !success) {
        try {
          const result = await fetchWordFromFreeDict(word)
          if (result) {
            successful.push(result)
            success = true
          } else {
            failed.push(word)
            success = true // 不再重试
          }
        } catch (error) {
          retries++
          if (retries >= maxRetries) {
            failed.push(word)
            console.error(`Failed to fetch "${word}" after ${maxRetries} retries`)
          } else {
            // 等待更长时间后重试
            await sleep(2000)
          }
        }
      }

      // 每个单词之间延迟
      await sleep(delayMs)
    }

    // 进度报告
    console.log(`Progress: ${successful.length}/${words.length} (${Math.round(successful.length / words.length * 100)}%)`)
  }

  return { successful, failed }
}

/**
 * 常用词汇列表来源建议
 */
export const VOCABULARY_SOURCE_RECOMMENDATIONS = [
  {
    name: 'CET-4 核心词汇（4500词）',
    url: 'https://github.com/skywind3000/ECDICT',
    description: '从 ECDICT 项目下载 CET-4 词汇表',
  },
  {
    name: 'CET-6 核心词汇（5500词）',
    url: 'https://github.com/skywind3000/ECDICT',
    description: '从 ECDICT 项目下载 CET-6 词汇表',
  },
  {
    name: 'TOEFL 核心词汇',
    url: 'https://github.com/skywind3000/ECDICT',
    description: '从 ECDICT 项目下载 TOEFL 词汇表',
  },
  {
    name: '雅思核心词汇',
    url: 'https://github.com/skywind3000/ECDICT',
    description: '从 ECDICT 项目下载 IELTS 词汇表',
  },
]

/**
 * 延迟函数
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}