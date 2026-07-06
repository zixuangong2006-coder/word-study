"use client"

import Link from "next/link"

export default function AdminHomePage() {
  return (
    <div>
      <h2 className="word-title mb-8" style={{ fontSize: "2.5rem" }}>
        管理面板
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 单词书管理卡片 */}
        <Link
          href="/admin/books"
          className="notebook-card hover-lift fade-in"
          style={{ minHeight: "200px", padding: "2rem", animationDelay: "0s" }}
        >
          <h3 className="font-handwritten text-2xl mb-4">📚 单词书管理</h3>
          <p className="font-handwritten text-lg opacity-70">
            创建、删除单词书，批量导入单词
          </p>
        </Link>

        {/* 导入任务卡片 */}
        <Link
          href="/admin/tasks"
          className="notebook-card hover-lift fade-in"
          style={{ minHeight: "200px", padding: "2rem", animationDelay: "0.1s" }}
        >
          <h3 className="font-handwritten text-2xl mb-4">⏳ 导入任务</h3>
          <p className="font-handwritten text-lg opacity-70">
            查看导入进度、取消任务、历史记录
          </p>
        </Link>

        {/* Free Dictionary API 说明卡片 */}
        <div
          className="notebook-card fade-in"
          style={{ minHeight: "200px", padding: "2rem", animationDelay: "0.2s" }}
        >
          <h3 className="font-handwritten text-2xl mb-4">🔑 Free Dictionary API</h3>
          <p className="font-handwritten text-lg opacity-70 mb-4">
            使用免费 API，无需配置 API Key
          </p>
          <p className="font-handwritten text-base opacity-50">
            自动获取单词音标、释义、例句
          </p>
        </div>

        {/* 导入说明卡片 */}
        <div
          className="notebook-card fade-in"
          style={{ minHeight: "200px", padding: "2rem", animationDelay: "0.3s" }}
        >
          <h3 className="font-handwritten text-2xl mb-4">📋 导入流程</h3>
          <div className="font-handwritten text-base opacity-70 space-y-2">
            <p>1. 创建单词书</p>
            <p>2. 输入或上传单词列表</p>
            <p>3. 系统自动获取单词信息</p>
            <p>4. 免费，无需 API Key</p>
          </div>
        </div>
      </div>
    </div>
  )
}