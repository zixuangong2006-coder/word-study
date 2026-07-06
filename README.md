# 📚 背单词 - 智能词汇学习平台

基于间隔重复记忆算法的科学背单词工具，采用复古笔记本手写风格UI。

## ✨ 功能特性

### 🎯 核心功能
- ✅ 无需登录，游客模式可用
- ✅ 多种单词书选择（CET-4、CET-6、IELTS、TOEFL）
- ✅ SM-2 间隔重复记忆算法
- ✅ 单词卡片翻转学习 + TTS 发音
- ✅ 例句场景学习
- ✅ 学习进度统计
- ✅ 单词掌握度分析
- ✅ 打卡日历记录
- ✅ 用户自定义词汇书（手动输入或上传文件）
- ✅ Free Dictionary API 自动获取单词信息

### 🎨 UI 设计
- ✅ 复古笔记本风格（米黄纸张纹理、手写字体）
- ✅ 丰富动画效果（翻转、悬浮、点击、进度条）
- ✅ 响应式设计（桌面 + 移动端）
- ✅ 铅笔图标、横线纸张效果

## 技术栈

- **前端**: Next.js 14 + React 18 + TypeScript
- **样式**: Tailwind CSS + Shadcn/UI
- **数据库**: PostgreSQL + Prisma ORM
- **图表**: Recharts
- **认证**: JWT Token

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

创建 `.env` 文件：

```bash
cp .env.example .env
```

编辑 `.env` 文件，配置数据库连接：

```env
DATABASE_URL="postgresql://user:password@localhost:5432/vocabulary_app?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-change-this"
```

### 3. 初始化数据库

```bash
# 生成 Prisma Client
npm run db:generate

# 推送数据库 schema
npm run db:push

# 批量导入词汇表（可选）
npm run import:vocabulary
```

**注意**：项目已预置4种词汇表（CET-4/6/IELTS/TOEFL），导入脚本位于 `scripts/batch-import.ts`

### 4. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000 开始学习！

## 项目结构

```
背单词APP/
├── app/                     # Next.js App Router
│   ├── (auth)/             # 认证页面
│   ├── books/              # 单词书管理
│   ├── learn/              # 学习系统
│   ├── stats/              # 统计系统
│   ├── api/                # API routes
│   └── page.tsx            # 首页
├── components/             # React 组件
│   ├── ui/                 # 基础 UI
│   ├── WordCard.tsx        # 单词卡片
│   ├── ProgressChart.tsx   # 进度图表
│   └── CheckinCalendar.tsx # 打卡日历
├── lib/                    # 核心逻辑
│   ├── db.ts               # Prisma client
│   ├── sm2.ts              # SM-2 算法
│   ├── sms.ts              # 短信服务
│   └── utils.ts            # 工具函数
├── prisma/
│   ├── schema.prisma       # 数据库模型
│   └── seed.ts             # 种子数据
└── README.md
```

## 核心功能说明

### 📖 Free Dictionary API

- **免费使用**：无需 API Key
- **自动获取**：音标、英文释义、例句
- **限流处理**：智能延迟和重试机制
- **词汇来源**：支持用户自定义词汇表

### 🎓 SM-2 间隔重复算法

基于 SuperMemo 算法，根据用户评分（0-5）自动计算下次复习时间：

- 评分 0-2：未记住，明天复习
- 评分 3：正确但费力，1天后复习
- 评分 4：正确且轻松，6天后复习
- 评分 5：完全掌握，根据难度因子延长间隔

### 学习队列优先级

系统自动推送学习队列：

1. 待复习单词（nextReviewAt <= today）
2. 新单词（每日最多5个）
3. 难词强化（masteryLevel < 2）

### 打卡判定

满足以下任一条件即算打卡成功：

- 学习时长 >= 5 分钟
- 学习单词数 >= 10 词

## 生产部署

### Vercel 部署（推荐）

1. 连接 GitHub仓库到 Vercel
2. 配置环境变量（DATABASE_URL, NEXTAUTH_SECRET等）
3. 自动部署

### 自托管

```bash
npm run build
npm run start
```

## 注意事项

- 短信验证码功能目前为模拟实现，生产环境需对接真实短信服务商（阿里云/腾讯云）
- 建议使用 Redis 缓存验证码（当前使用内存缓存）
- PostgreSQL 数据库需提前创建

## 后续优化

- [ ] 排行榜/成就系统
- [ ] 学习提醒推送
- [ ] AI 学习助手
- [ ] 社区功能
- [ ] 多语言支持

## License

MIT