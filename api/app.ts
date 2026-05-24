import express, { type Request, type Response, type NextFunction } from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { initDatabase } from './database.js'
import authRoutes from './routes/auth.js'
import clothesRoutes from './routes/clothes.js'
import settingsRoutes from './routes/settings.js'
import adminRoutes from './routes/admin.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

// 初始化数据库
initDatabase()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// 静态文件服务 - 衣物图片
app.use('/uploads', express.static(path.join(process.cwd(), 'data', 'uploads')))

// API 路由
app.use('/api/auth', authRoutes)
app.use('/api/clothes', clothesRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/admin', adminRoutes)

// 健康检查
app.use('/api/health', (req: Request, res: Response): void => {
  res.status(200).json({ success: true, message: 'ok' })
})

// 错误处理
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Server error:', error)
  res.status(500).json({ success: false, error: 'Server internal error' })
})

// 生产模式：服务前端静态文件
if (process.env.NODE_ENV === 'production') {
  const frontendPath = path.join(__dirname, '..', 'public')
  app.use(express.static(frontendPath))
  // SPA fallback: 所有非 API/非 uploads 路由返回 index.html
  app.get('*', (req: Request, res: Response, next: NextFunction): void => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next()
    }
    res.sendFile(path.join(frontendPath, 'index.html'))
  })
}

// 404
app.use((req: Request, res: Response) => {
  res.status(404).json({ success: false, error: 'API not found' })
})

export default app
