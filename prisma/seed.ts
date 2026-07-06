import prisma from "../lib/db"

async function main() {
  console.log("开始种子数据...")

  // 创建示例单词书
  const wordBooks = [
    {
      name: "CET-4 核心词汇",
      type: "中级,CET-4",
      description: "大学英语四级考试核心词汇，涵盖高频考点词汇",
      totalWords: 20,
    },
    {
      name: "CET-6 高频词汇",
      type: "高级,CET-6",
      description: "大学英语六级考试高频词汇，适合有一定基础的学员",
      totalWords: 20,
    },
    {
      name: "雅思核心词汇",
      type: "高级,IELTS",
      description: "雅思考试核心词汇，涵盖听说读写四大模块",
      totalWords: 20,
    },
    {
      name: "TOEFL 高频词汇",
      type: "高级,TOEFL",
      description: "托福考试高频词汇，帮助您快速提升词汇量",
      totalWords: 20,
    },
    {
      name: "初级日常词汇",
      type: "初级,日常",
      description: "适合零基础学员，包含日常生活中最常用的单词",
      totalWords: 20,
    },
  ]

  for (const bookData of wordBooks) {
    const book = await prisma.wordBook.create({
      data: bookData,
    })

    console.log(`创建单词书: ${book.name}`)

    // 为每个单词书创建示例单词
    const sampleWords = generateSampleWords(book.id, book.type)
    for (const wordData of sampleWords) {
      await prisma.word.create({
        data: wordData,
      })
    }
  }

  console.log("种子数据完成！")
}

function generateSampleWords(wordBookId: string, type: string) {
  // 根据不同类型返回不同的示例单词
  const wordsByType: Record<string, Array<{
    word: string
    pronunciation: string
    meaning: string
    exampleSentence: string
    exampleTranslation: string
  }>> = {
    "初级,日常": [
      {
        word: "hello",
        pronunciation: "/həˈloʊ/",
        meaning: "你好；问候",
        exampleSentence: "Hello, how are you today?",
        exampleTranslation: "你好，今天怎么样？",
      },
      {
        word: "good",
        pronunciation: "/ɡʊd/",
        meaning: "好的；优秀的",
        exampleSentence: "This is a good book.",
        exampleTranslation: "这是一本好书。",
      },
      {
        word: "morning",
        pronunciation: "/ˈmɔːrnɪŋ/",
        meaning: "早晨；上午",
        exampleSentence: "Good morning, everyone!",
        exampleTranslation: "大家早上好！",
      },
    ],
    "中级,CET-4": [
      {
        word: "abandon",
        pronunciation: "/əˈbændən/",
        meaning: "放弃；抛弃",
        exampleSentence: "He abandoned his plan to travel abroad.",
        exampleTranslation: "他放弃了出国旅行的计划。",
      },
      {
        word: "ability",
        pronunciation: "/əˈbɪlɪti/",
        meaning: "能力；才能",
        exampleSentence: "She has the ability to solve complex problems.",
        exampleTranslation: "她有能力解决复杂问题。",
      },
      {
        word: "achieve",
        pronunciation: "/əˈtʃiːv/",
        meaning: "实现；达到",
        exampleSentence: "He achieved his goal through hard work.",
        exampleTranslation: "他通过努力工作实现了目标。",
      },
    ],
    "高级,CET-6": [
      {
        word: "advocate",
        pronunciation: "/ˈædvəkeɪt/",
        meaning: "提倡；拥护",
        exampleSentence: "He advocates for environmental protection.",
        exampleTranslation: "他提倡环境保护。",
      },
      {
        word: "aesthetic",
        pronunciation: "/esˈθetɪk/",
        meaning: "审美的；美学的",
        exampleSentence: "The building has great aesthetic value.",
        exampleTranslation: "这座建筑有很大的审美价值。",
      },
      {
        word: "alleviate",
        pronunciation: "/əˈliːvieɪt/",
        meaning: "减轻；缓和",
        exampleSentence: "This medicine can alleviate the pain.",
        exampleTranslation: "这种药可以减轻疼痛。",
      },
    ],
    "高级,IELTS": [
      {
        word: "analyze",
        pronunciation: "/ˈænəlaɪz/",
        meaning: "分析；解析",
        exampleSentence: "We need to analyze the data carefully.",
        exampleTranslation: "我们需要仔细分析这些数据。",
      },
      {
        word: "comprehensive",
        pronunciation: "/kɒmprɪˈhensɪv/",
        meaning: "全面的；综合的",
        exampleSentence: "This is a comprehensive study of the topic.",
        exampleTranslation: "这是对这个主题的全面研究。",
      },
      {
        word: "controversial",
        pronunciation: "/kɒntrəˈvɜːʃl/",
        meaning: "有争议的",
        exampleSentence: "The issue remains controversial.",
        exampleTranslation: "这个问题仍然有争议。",
      },
    ],
    "高级,TOEFL": [
      {
        word: "accumulate",
        pronunciation: "/əˈkjuːmjəleɪt/",
        meaning: "积累；积聚",
        exampleSentence: "He accumulated a lot of wealth over the years.",
        exampleTranslation: "他在这些年里积累了很多财富。",
      },
      {
        word: "ambiguous",
        pronunciation: "/æmˈbɪɡjuəs/",
        meaning: "模糊的；不明确的",
        exampleSentence: "His answer was ambiguous.",
        exampleTranslation: "他的回答很模糊。",
      },
      {
        word: "collaborate",
        pronunciation: "/kəˈlæbəreɪt/",
        meaning: "合作；协作",
        exampleSentence: "We need to collaborate on this project.",
        exampleTranslation: "我们需要在这个项目上合作。",
      },
    ],
  }

  const words = wordsByType[type] || wordsByType["初级,日常"]

  return words.map((w) => ({
    wordBookId,
    ...w,
  }))
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })