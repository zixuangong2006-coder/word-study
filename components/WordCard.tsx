"use client"

import { useState } from "react"

interface WordCardProps {
  word: {
    word: string
    pronunciation: string | null
    meaning: string
    exampleSentence: string | null
    exampleTranslation: string | null
  }
  onRate: (quality: number) => void
}

export function WordCard({ word, onRate }: WordCardProps) {
  const [flipped, setFlipped] = useState(false)

  // 使用 Web Speech API 发音
  const speak = (text: string) => {
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = "en-US"
      utterance.rate = 0.8
      speechSynthesis.speak(utterance)
    }
  }

  const handleFlip = () => {
    setFlipped(!flipped)
  }

  const handleRate = (quality: number) => {
    onRate(quality)
    setFlipped(false)
  }

  // 评分按钮 - 彩色铅笔风格
  const ratingLabels = [
    { quality: 0, label: "忘记", color: "#c0392b" }, // 红铅笔
    { quality: 1, label: "错误", color: "#e67e22" }, // 橙铅笔
    { quality: 2, label: "模糊", color: "#f39c12" }, // 黄铅笔
    { quality: 3, label: "记得", color: "#27ae60" }, // 绿铅笔
    { quality: 4, label: "熟悉", color: "#3498db" }, // 蓝铅笔
    { quality: 5, label: "掌握", color: "#2c3e50" }, // 黑铅笔
  ]

  return (
    <div className="flex flex-col items-center gap-6">
      {/* 笔记本卡片 - 翻转动画 */}
      <div
        className="flip-card w-full max-w-lg cursor-pointer"
        onClick={handleFlip}
        style={{ minHeight: "400px" }}
      >
        <div className={`flip-card-inner ${flipped ? "flipped" : ""}`}>
          {/* 正面 */}
          <div
            className="notebook-card flip-card-front hover-lift"
            style={{ minHeight: "400px", padding: "3rem" }}
          >
            <div className="flex flex-col items-center justify-center h-full">
              {/* 单词 - 手写体大字 + 书写动画 */}
              <h2 className="word-title mb-4 writing" style={{ fontSize: "3.5rem" }}>
                {word.word}
              </h2>

              {/* 音标 */}
              {word.pronunciation && (
                <p
                  className="font-handwritten text-xl mb-8 fade-in"
                  style={{ color: "hsl(var(--muted-foreground))", animationDelay: "0.2s" }}
                >
                  {word.pronunciation}
                </p>
              )}

              {/* 铅笔发音按钮 - 点击动画 */}
              <button
                className="pencil-button hover-lift click-bounce pulse"
                onClick={(e) => {
                  e.stopPropagation()
                  speak(word.word)
                }}
                title="点击发音"
                style={{ padding: "1rem" }}
              >
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                </svg>
              </button>

              {/* 提示 */}
              <p
                className="font-handwritten text-base mt-10 opacity-60 fade-in"
                style={{ animationDelay: "0.4s" }}
              >
                ~ 点击翻转查看释义 ~
              </p>
            </div>
          </div>

          {/* 背面 */}
          <div
            className="notebook-card flip-card-back"
            style={{ minHeight: "400px", padding: "2rem" }}
          >
            {/* 释义 */}
            <div className="mb-8 slide-up">
              <p className="font-handwritten text-xl mb-3 opacity-70">释义:</p>
              <p
                className="font-handwritten text-2xl leading-relaxed writing"
                style={{ lineHeight: "32px" }}
              >
                {word.meaning}
              </p>
            </div>

            {/* 例句 */}
            {word.exampleSentence && (
              <div className="mb-6 slide-up" style={{ animationDelay: "0.1s" }}>
                <p className="font-handwritten text-xl mb-3 opacity-70">例句:</p>
                <p
                  className="font-handwritten text-lg italic leading-relaxed fade-in"
                  style={{ lineHeight: "32px", animationDelay: "0.2s" }}
                >
                  {word.exampleSentence}
                </p>
                {word.exampleTranslation && (
                  <p
                    className="font-handwritten text-base mt-3 opacity-80 fade-in"
                    style={{ lineHeight: "32px", animationDelay: "0.3s" }}
                  >
                    {word.exampleTranslation}
                  </p>
                )}

                {/* 铅笔发音例句 */}
                <button
                  className="pencil-button hover-lift click-bounce mt-4"
                  onClick={(e) => {
                    e.stopPropagation()
                    speak(word.exampleSentence!)
                  }}
                  title="播放例句"
                  style={{ padding: "0.8rem" }}
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 评分按钮 - 彩色铅笔风格 + 弹跳动画 */}
      {flipped && (
        <div className="grid grid-cols-3 gap-3 w-full max-w-lg bounce-in">
          {ratingLabels.map(({ quality, label, color }, index) => (
            <button
              key={quality}
              className="rating-button font-handwritten text-xl hover-lift click-bounce ripple-button fade-in"
              style={{
                backgroundColor: color,
                color: "white",
                borderColor: color,
                animationDelay: `${index * 0.05}s`,
              }}
              onClick={() => handleRate(quality)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* 提示 */}
      {!flipped && (
        <p className="font-handwritten text-sm opacity-70 fade-in pulse">
          翻转卡片后评分哦~
        </p>
      )}
    </div>
  )
}