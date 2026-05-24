# 我的智能衣柜

一款基于 AI 视觉识别的智能衣柜管理工具，拍照上传衣物即可自动识别分类，轻松管理你的衣橱。

## 功能特性

- **AI 智能识别**：拍照上传衣物图片，自动识别名称、分类、颜色、季节、风格、厚度、面料
- **衣柜管理**：添加、编辑、删除衣物，支持多维度筛选和搜索
- **批量操作**：批量删除、批量 AI 识别
- **用户系统**：注册/登录，管理员可控制注册开关
- **图片压缩**：自动压缩至 800×800，节省存储空间
- **深色模式**：支持亮色/暗色主题切换
- **Docker 部署**：一键 Docker 部署，支持 NAS 等设备

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Tailwind CSS 3 + Vite |
| 后端 | Express 4 + TypeScript (ESM) |
| 数据库 | SQLite (better-sqlite3) |
| 状态管理 | Zustand |
| 认证 | JWT + bcryptjs |
| 图片处理 | sharp (压缩) + multer (上传) |
| AI 识别 | OpenAI 兼容 API + 视觉模型 (如智谱 GLM-4V-Flash) |
| 部署 | Docker + docker-compose |

## 本地开发

### 环境要求

- Node.js 20+
- npm

### 启动步骤

```bash
# 安装依赖
npm install

# 启动开发服务器（前端 + 后端同时运行）
npm run dev
```

- 前端：http://localhost:5173
- 后端：http://localhost:3001

### 环境变量

在项目根目录创建 `.env` 文件（可选）：

```env
PORT=3001
JWT_SECRET=your-secret-key
```

## Docker 部署

### 方式一：docker-compose（推荐）

```bash
docker compose up -d
```

访问 http://localhost:3001

### 方式二：手动构建

```bash
# 构建镜像
docker build -t wodeyigui .

# 运行容器
docker run -d \
  --name wodeyigui \
  -p 3001:3001 \
  -v wodeyigui-data:/app/data \
  -e NODE_ENV=production \
  --restart unless-stopped \
  wodeyigui
```

### 数据持久化

数据存储在容器内 `/app/data` 目录，包含：
- `wardrobe.db` - SQLite 数据库
- `uploads/` - 上传的衣物图片

使用 Docker Volume 或绑定挂载来持久化数据。

## AI 识别配置

1. 注册/登录后进入「设置」页面
2. 填写 AI 配置信息：
   - **模型名称**：如 `glm-4v-flash`
   - **端点 URL**：如 `https://open.bigmodel.cn/api/paas/v4`
   - **API Key**：你的 API 密钥
3. 保存设置后，上传衣物图片即可自动识别

推荐使用智谱 GLM-4V-Flash（免费视觉模型），也可使用任何 OpenAI 兼容的视觉模型。

## 默认账号

首次启动会自动创建管理员账号：
- 用户名：`admin`
- 密码：`admin123`

请在首次登录后及时修改密码。

## 项目结构

```
├── api/                  # 后端代码
│   ├── middleware/        # 中间件（认证）
│   ├── routes/            # API 路由
│   ├── services/          # 业务逻辑（AI识别、图片处理）
│   ├── app.ts             # Express 应用
│   ├── database.ts        # 数据库初始化
│   └── server.ts          # 入口文件
├── src/                   # 前端代码
│   ├── components/        # React 组件
│   ├── pages/             # 页面
│   ├── stores/            # Zustand 状态管理
│   ├── lib/               # 工具函数
│   └── hooks/             # 自定义 Hooks
├── Dockerfile             # Docker 构建文件
├── docker-compose.yml     # Docker Compose 配置
└── package.json           # 项目配置
```

## License

MIT
