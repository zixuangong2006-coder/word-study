/**
 * DeepSeek API 客户端
 * 用于批量生成单词数据
 */

interface DeepSeekConfig {
  apiKey: string
  baseURL?: string
  model?: string
}

interface GenerateWordsOptions {
  bookType: string        // 如 "CET-4", "IELTS", "TOEFL"
  difficulty: string      // 如 "初级", "中级", "高级"
  batchSize: number       // 每批生成数量 (推荐 50)
  startIndex: number      // 起始索引
  existingWords: string[] // 已存在的单词（避免重复）
}

interface GeneratedWord {
  word: string
  pronunciation: string
  meaning: string
  exampleSentence: string
  exampleTranslation: string
}

export class DeepSeekClient {
  private apiKey: string
  private baseURL: string
  private model: string

  constructor(config: DeepSeekConfig) {
    this.apiKey = config.apiKey
    this.baseURL = config.baseURL || 'https://api.deepseek.com/v1'
    this.model = config.model || 'deepseek-chat'
  }

  /**
   * 批量生成单词数据
   */
  async generateWords(options: GenerateWordsOptions): Promise<GeneratedWord[]> {
    const prompt = this.buildPrompt(options)

    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: '你是专业的英语词汇教育专家，擅长为各类英语考试生成高质量的词汇学习内容。输出必须是纯JSON格式，不要包含任何其他文字或解释。'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 4096,
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`DeepSeek API error: ${response.status} - ${error}`)
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content

    if (!content) {
      throw new Error('DeepSeek API returned empty content')
    }

    return this.parseWords(content)
  }

  /**
   * 构建 Prompt
   */
  private buildPrompt(options: GenerateWordsOptions): string {
    const { bookType, difficulty, batchSize, startIndex, existingWords } = options

    const existingWordsStr = existingWords.length > 0
      ? `\n6. 避免以下已存在的单词：${existingWords.slice(0, 100).join(', ')}`
      : ''

    return `请为${bookType}考试生成${batchSize}个英语单词的学习数据。

要求：
1. 单词难度符合${difficulty}级别
2. 每个单词必须包含以下字段（严格按照JSON格式）：
   - word: 英文单词（纯文本，不含空格）
   - pronunciation: 国际音标（格式：/音标/）
   - meaning: 中文释义（多个释义用"；"分隔）
   - exampleSentence: 英文例句（地道、实用、15-30词）
   - exampleTranslation: 中文翻译
3. 例句要贴近考试场景或日常生活
4. 音标要准确，使用国际音标（IPA）
5. 按JSON数组格式返回，不要有任何其他文字或markdown标记${existingWordsStr}

这是第${startIndex + 1}到第${startIndex + batchSize}个单词。
请直接返回纯JSON数组，格式示例：
[{"word":"example","pronunciation":"/ɪɡˈzæmpəl/","meaning":"例子；榜样","exampleSentence":"This is a good example of how to solve the problem.","exampleTranslation":"这是如何解决问题的好例子。"}]`
  }

  /**
   * 解析生成的单词数据
   */
  private parseWords(content: string): GeneratedWord[] {
    try {
      // 清理可能的markdown标记
      let cleanedContent = content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim()

      // 尝试提取JSON数组
      const jsonMatch = cleanedContent.match(/\[[\s\S]*\]/)
      if (!jsonMatch) {
        console.error('Content:', content)
        throw new Error('No JSON array found in response')
      }

      const words = JSON.parse(jsonMatch[0])

      // 验证并标准化数据结构
      return words.map((w: any) => ({
        word: (w.word || '').trim(),
        pronunciation: (w.pronunciation || '').trim(),
        meaning: (w.meaning || '').trim(),
        exampleSentence: (w.exampleSentence || '').trim(),
        exampleTranslation: (w.exampleTranslation || '').trim(),
      })).filter((w: GeneratedWord) => w.word && w.meaning)
    } catch (error) {
      console.error('Failed to parse words:', error)
      console.error('Original content:', content)
      throw new Error('Failed to parse generated words: ' + (error as Error).message)
    }
  }

  /**
   * 测试 API 连接
   */
  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseURL}/models`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      })
      return response.ok
    } catch (error) {
      return false
    }
  }
}

/**
 * 创建 DeepSeek 客户端实例
 */
export function createDeepSeekClient(): DeepSeekClient {
  const apiKey = process.env.DEEPSEEK_API_KEY

  if (!apiKey) {
    throw new Error('DEEPSEEK_API_KEY environment variable is not set')
  }

  return new DeepSeekClient({
    apiKey,
    baseURL: process.env.DEEPSEEK_BASE_URL,
    model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
  })
}