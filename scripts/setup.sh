#!/bin/bash

echo "背单词APP 快速设置脚本"
echo "========================"

# 检查 .env 文件
if [ ! -f ".env" ]; then
  echo "❌ 未找到 .env 文件"
  echo "请先创建 .env 文件："
  echo "  cp .env.example .env"
  echo "然后编辑 .env 配置数据库连接"
  exit 1
fi

echo "✅ .env 文件已找到"

# 安装依赖
echo ""
echo "📦 安装依赖..."
npm install

# 生成 Prisma Client
echo ""
echo "🔧 生成 Prisma Client..."
npm run db:generate

# 推送数据库 schema
echo ""
echo "🗄️  推送数据库 schema..."
npm run db:push

# 添加种子数据
echo ""
echo "📝 添加种子数据..."
npm run db:seed

echo ""
echo "✅ 设置完成！"
echo ""
echo "启动开发服务器："
echo "  npm run dev"
echo ""
echo "访问: http://localhost:3000"