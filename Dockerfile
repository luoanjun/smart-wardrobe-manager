# ============ 使用 Debian 基础镜像（自带编译工具，避免 Alpine 安装 gcc 缓慢）============
FROM node:20-slim

# 安装 better-sqlite3 和 sharp 所需原生依赖（slim 镜像需手动安装）
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 复制依赖文件并安装
COPY package.json package-lock.json ./
RUN npm ci --registry=https://registry.npmmirror.com

# 复制所有源码
COPY . .

# 构建前端（跳过 tsc 类型检查，只跑 vite 打包）
RUN npx vite build

# 清理 devDependencies（生产环境不需要）
RUN npm prune --omit=dev && npm install tsx --registry=https://registry.npmmirror.com

# 创建数据目录
RUN mkdir -p /app/data/uploads/temp

# 环境变量
ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001
VOLUME ["/app/data"]

CMD ["node", "--import", "tsx", "api/server.ts"]