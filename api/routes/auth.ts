import { Router, type Request, type Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from '../database.js'
import { JWT_SECRET, authMiddleware } from '../middleware/auth.js'

const router = Router()

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body

  if (!username || !password) {
    res.status(400).json({ success: false, error: '用户名和密码不能为空' })
    return
  }

  if (username.length < 3 || username.length > 20) {
    res.status(400).json({ success: false, error: '用户名长度需为3-20个字符' })
    return
  }

  if (password.length < 6 || password.length > 30) {
    res.status(400).json({ success: false, error: '密码长度需为6-30个字符' })
    return
  }

  // 检查注册是否开放
  const regConfig = db.prepare("SELECT value FROM system_config WHERE key = 'registration_open'").get() as any
  const registrationOpen = regConfig ? regConfig.value === 'true' : true
  if (!registrationOpen) {
    res.status(403).json({ success: false, error: '注册已关闭，请联系管理员' })
    return
  }

  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username)
  if (existing) {
    res.status(409).json({ success: false, error: '用户名已存在' })
    return
  }

  // 所有注册用户都是普通用户，管理员为默认admin账号
  const role = 'user'

  const passwordHash = await bcrypt.hash(password, 10)

  const result = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run(username, passwordHash, role)
  const userId = result.lastInsertRowid as number

  db.prepare('INSERT INTO settings (user_id) VALUES (?)').run(userId)

  const token = jwt.sign({ id: userId, username, role }, JWT_SECRET, { expiresIn: '7d' })

  res.status(201).json({
    success: true,
    data: {
      token,
      user: { id: userId, username, role }
    }
  })
})

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body

  if (!username || !password) {
    res.status(400).json({ success: false, error: '用户名和密码不能为空' })
    return
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any
  if (!user) {
    res.status(401).json({ success: false, error: '用户名或密码错误' })
    return
  }

  const isMatch = await bcrypt.compare(password, user.password_hash)
  if (!isMatch) {
    res.status(401).json({ success: false, error: '用户名或密码错误' })
    return
  }

  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '7d' })

  // 检查是否使用默认密码
  const isDefaultPassword = await bcrypt.compare('admin', user.password_hash)

  res.json({
    success: true,
    data: {
      token,
      user: { id: user.id, username: user.username, role: user.role },
      requirePasswordChange: user.username === 'admin' && isDefaultPassword,
    }
  })
})

// GET /registration-status - 查询注册是否开放（无需认证）
router.get('/registration-status', (_req: Request, res: Response): void => {
  const regConfig = db.prepare("SELECT value FROM system_config WHERE key = 'registration_open'").get() as any
  const registrationOpen = regConfig ? regConfig.value === 'true' : true
  res.json({ success: true, data: { registration_open: registrationOpen } })
})

// PUT /change-password - 修改密码
router.put('/change-password', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  const { old_password, new_password } = req.body
  const userId = req.user!.id

  if (!old_password || !new_password) {
    res.status(400).json({ success: false, error: '请提供旧密码和新密码' })
    return
  }

  if (new_password.length < 6) {
    res.status(400).json({ success: false, error: '新密码长度至少6位' })
    return
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any
  if (!user) {
    res.status(404).json({ success: false, error: '用户不存在' })
    return
  }

  const valid = await bcrypt.compare(old_password, user.password_hash)
  if (!valid) {
    res.status(401).json({ success: false, error: '旧密码错误' })
    return
  }

  const newHash = await bcrypt.hash(new_password, 10)
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, userId)

  res.json({ success: true, data: { message: '密码修改成功' } })
})

export default router
