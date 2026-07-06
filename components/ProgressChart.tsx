"use client"

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"

interface ProgressChartProps {
  data: Array<{
    date: string
    wordsLearned: number
    wordsReviewed: number
  }>
}

export function WeeklyProgressChart({ data }: ProgressChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis />
        <Tooltip />
        <Bar dataKey="wordsLearned" fill="#3b82f6" name="新学单词" />
        <Bar dataKey="wordsReviewed" fill="#10b981" name="复习单词" />
      </BarChart>
    </ResponsiveContainer>
  )
}

interface MasteryChartProps {
  data: {
    notLearned: number
    learning: number
    mastered: number
  }
}

export function MasteryPieChart({ data }: MasteryChartProps) {
  const chartData = [
    { name: "未掌握", value: data.notLearned, color: "#ef4444" },
    { name: "学习中", value: data.learning, color: "#f59e0b" },
    { name: "已掌握", value: data.mastered, color: "#10b981" },
  ]

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={5}
          dataKey="value"
          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  )
}