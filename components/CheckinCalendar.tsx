"use client"

import { useMemo } from "react"

interface CheckIn {
  date: Date
  wordsLearned: number
  wordsReviewed: number
  duration: number
}

interface CheckinCalendarProps {
  checkIns: CheckIn[]
}

export function CheckinCalendar({ checkIns }: CheckinCalendarProps) {
  const calendarData = useMemo(() => {
    const today = new Date()
    const weeks = []

    // 生成最近12周的数据
    for (let weekOffset = 11; weekOffset >= 0; weekOffset--) {
      const week = []
      for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
        const date = new Date(today)
        date.setDate(date.getDate() - weekOffset * 7 - (6 - dayOffset))
        date.setHours(0, 0, 0, 0)

        const checkIn = checkIns.find(
          (c) => new Date(c.date).getTime() === date.getTime()
        )

        const isValidCheckIn =
          checkIn && (checkIn.wordsLearned >= 10 || checkIn.duration >= 5)

        week.push({
          date,
          count: checkIn?.wordsLearned + checkIn?.wordsReviewed || 0,
          level: isValidCheckIn ? Math.min(4, Math.ceil((checkIn.wordsLearned + checkIn.wordsReviewed) / 20)) : 0,
        })
      }
      weeks.push(week)
    }

    return weeks
  }, [checkIns])

  const getLevelColor = (level: number) => {
    const colors = [
      "bg-gray-100", // level 0 - 未打卡
      "bg-green-200", // level 1
      "bg-green-300", // level 2
      "bg-green-400", // level 3
      "bg-green-500", // level 4
    ]
    return colors[level]
  }

  const dayLabels = ["日", "一", "二", "三", "四", "五", "六"]

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1">
        {/* 星期标签 */}
        <div className="flex flex-col gap-1 mr-2">
          {dayLabels.map((label) => (
            <div key={label} className="h-3 text-xs text-muted-foreground flex items-center">
              {label}
            </div>
          ))}
        </div>

        {/* 日历格子 */}
        <div className="flex gap-1">
          {calendarData.map((week, weekIdx) => (
            <div key={weekIdx} className="flex flex-col gap-1">
              {week.map((day, dayIdx) => (
                <div
                  key={dayIdx}
                  className={`h-3 w-3 rounded-sm ${getLevelColor(day.level)} hover:ring-1 hover:ring-green-600 transition`}
                  title={`${day.date.toLocaleDateString("zh-CN")} - 学习${day.count}词`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end mt-4 gap-1 text-xs text-muted-foreground">
        <span>少</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className={`h-3 w-3 rounded-sm ${getLevelColor(level)}`}
          />
        ))}
        <span>多</span>
      </div>
    </div>
  )
}