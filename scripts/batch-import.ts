/**
 * 批量导入词汇表脚本
 * 从 data 目录读取词汇表文件，创建单词书并导入词汇
 */

const { PrismaClient } = require('@prisma/client')
const { fetchWordsFromFreeDict } = require('../lib/freedict')
const fs = require('fs')
const path = require('path')

const prisma = new PrismaClient()

interface VocabularyBook {
  name: string
  type: string
  description: string
  file: string
}

const vocabularyBooks: VocabularyBook[] = [
  {
    name: 'CET-4 核心词汇',
    type: '中级,CET-4',
    description: '大学英语四级考试核心词汇，包含四级考试常用词汇',
    file: 'data/vocabulary-cet4.txt'
  },
  {
    name: 'CET-6 核心词汇',
    type: '高级,CET-6',
    description: '大学英语六级考试核心词汇，包含六级考试高频词汇',
    file: 'data/vocabulary-cet6.txt'
  },
  {
    name: '雅思核心词汇',
    type: '高级,IELTS',
    description: '雅思考试核心词汇，涵盖听说读写四大模块',
    file: 'data/vocabulary-ielts.txt'
  },
  {
    name: '托福核心词汇',
    type: '高级,TOEFL',
    description: '托福考试核心词汇，帮助您快速提升词汇量',
    file: 'data/vocabulary-toefl.txt'
  },
]

async function main() {
  console.log('开始批量导入词汇表...\n')

  for (const bookInfo of vocabularyBooks) {
    try {
      console.log(`\n处理：${bookInfo.name}`)

      // 1. 创建单词书
      const wordBook = await prisma.wordBook.create({
        data: {
          name: bookInfo.name,
          type: bookInfo.type,
          description: bookInfo.description,
          totalWords: 0,
        },
      })

      console.log(`✓ 单词书已创建：${wordBook.id}`)

      // 2. 读取词汇表文件
      const filePath = path.join(process.cwd(), bookInfo.file)

      if (!fs.existsSync(filePath)) {
        console.error(`✗ 文件不存在：${filePath}`)
        continue
      }

      const wordListText = fs.readFileSync(filePath, 'utf-8')
      const wordList = wordListText
        .split('\n')
        .map((w: string) => w.trim().toLowerCase())
        .filter((w: string) => w && /^[a-zA-Z\-']+$/.test(w))
        .filter((w: string, i: number, arr: string[]) => arr.indexOf(w) === i) // 去重
        .slice(0, 50) // 先导入前50个单词进行测试

      console.log(`✓ 读取词汇：${wordList.length} 个单词（测试版本，仅导入前50个）`)

      // 3. 批量获取单词信息（分批处理，避免 API 过载）
      const batchSize = 20
      const totalBatches = Math.ceil(wordList.length / batchSize)

      console.log(`开始从 Free Dictionary API 获取单词信息...`)
      console.log(`共 ${totalBatches} 批次，每批 ${batchSize} 个单词\n`)

      const { successful, failed } = await fetchWordsFromFreeDict(wordList, batchSize, 300)

      console.log(`✓ 成功获取：${successful.length} 个单词`)
      if (failed.length > 0) {
        console.log(`✗ 失败：${failed.length} 个单词`)
        console.log(`  失败单词（前10个）：${failed.slice(0, 10).join(', ')}`)
      }

      // 4. 批量插入数据库
      const insertBatchSize = 100
      let insertedCount = 0

      for (let i = 0; i < successful.length; i += insertBatchSize) {
        const batch = successful.slice(i, i + insertBatchSize)

        await prisma.word.createMany({
          data: batch.map(w => ({
            wordBookId: wordBook.id,
            word: w.word,
            pronunciation: w.pronunciation,
            meaning: w.meaning,
            exampleSentence: w.exampleSentence,
            exampleTranslation: w.exampleTranslation,
          })),
          skipDuplicates: true,
        })

        insertedCount += batch.length
        console.log(`  进度：${insertedCount}/${successful.length}`)
      }

      // 5. 更新单词书总数
      await prisma.wordBook.update({
        where: { id: wordBook.id },
        data: { totalWords: insertedCount },
      })

      console.log(`\n✓ 完成：${bookInfo.name}，共导入 ${insertedCount} 个单词\n`)
      console.log('----------------------------------------\n')

    } catch (error) {
      console.error(`✗ 处理失败：${bookInfo.name}`)
      console.error(error)
    }
  }

  console.log('\n批量导入完成！')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())