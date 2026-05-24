import { Router, type Request, type Response } from 'express'
import { db } from '../database.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

// GET / - 获取用户设置
router.get('/', (req: Request, res: Response): void => {
  const userId = req.user!.id

  let settings = db.prepare('SELECT * FROM settings WHERE user_id = ?').get(userId) as any

  if (!settings) {
    db.prepare('INSERT INTO settings (user_id) VALUES (?)').run(userId)
    settings = db.prepare('SELECT * FROM settings WHERE user_id = ?').get(userId)
  }

  res.json({ success: true, data: settings })
})

// PUT / - 更新用户设置
router.put('/', (req: Request, res: Response): void => {
  const userId = req.user!.id
  const { ai_model, ai_endpoint, ai_api_key } = req.body

  const allowedFields = ['ai_model', 'ai_endpoint', 'ai_api_key']
  const updates: string[] = []
  const params: any[] = []

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`)
      params.push(req.body[field])
    }
  }

  if (updates.length === 0) {
    res.status(400).json({ success: false, error: '没有需要更新的字段' })
    return
  }

  params.push(userId)

  db.prepare(`UPDATE settings SET ${updates.join(', ')} WHERE user_id = ?`).run(...params)

  const updated = db.prepare('SELECT * FROM settings WHERE user_id = ?').get(userId)
  res.json({ success: true, data: updated })
})

export default router
