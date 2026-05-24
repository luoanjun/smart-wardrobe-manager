import { Router, type Request, type Response } from 'express'
import { db } from '../database.js'
import { authMiddleware, adminMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware, adminMiddleware)

// GET /registration - 获取注册开关状态
router.get('/registration', (_req: Request, res: Response): void => {
  const config = db.prepare("SELECT value FROM system_config WHERE key = 'registration_open'").get() as any
  const registrationOpen = config ? config.value === 'true' : true
  res.json({ success: true, data: { registration_open: registrationOpen } })
})

// PUT /registration - 切换注册开关
router.put('/registration', (req: Request, res: Response): void => {
  const { registration_open } = req.body

  if (typeof registration_open !== 'boolean') {
    res.status(400).json({ success: false, error: 'registration_open 必须为布尔值' })
    return
  }

  db.prepare("INSERT OR REPLACE INTO system_config (key, value) VALUES ('registration_open', ?)")
    .run(registration_open ? 'true' : 'false')

  res.json({ success: true, data: { registration_open } })
})

export default router
