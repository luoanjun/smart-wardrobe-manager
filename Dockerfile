# ============ 阶段1: 构建前端 ============
FROM docker.1ms.run/node:20-alpine AS frontend-builder

# 安装原生模块编译依赖（better-sqlite3、sharp）
RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --registry=https://registry.npmmirror.com

COPY . .
RUN npm run build

# ============ 阶段2: 生产镜像 ============
FROM docker.1ms.run/node:20-alpine AS production

# 安装 better-sqlite3 和 sharp 所需的原生编译依赖
RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --registry=https://registry.npmmirror.com && npm install tsx --registry=https://registry.npmmirror.com && npm cache clean --force

# 复制后端源码
COPY api ./api

# 复制前端构建产物到 public 目录（生产模式下后端会 serve 这些文件）
COPY --from=frontend-builder /app/dist ./public

# 创建数据目录
RUN mkdir -p /app/data/uploads/temp

# 环境变量
ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001

# 数据持久化
VOLUME ["/app/data"]

CMD ["node", "--import", "tsx", "api/server.ts"]
