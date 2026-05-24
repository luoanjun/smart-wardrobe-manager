import { Router, type Request, type Response } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { db } from '../database.js'
import { authMiddleware } from '../middleware/auth.js'
import { compressImage } from '../services/imageProcessor.js'
import { enqueue } from '../services/aiQueue.js'

const router = Router()

router.use(authMiddleware)

const tempDir = path.join(process.cwd(), 'data', 'uploads', 'temp')
const uploadsDir = path.join(process.cwd(), 'data', 'uploads')

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, tempDir)
  },
  filename: (_req, _file, cb) => {
    const ext = path.extname(_file.originalname) || '.jpg'
    const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`
    cb(null, filename)
  }
})

const upload = multer({
  storage,
  limits: { files: 20 }
})

// GET / - 获取用户所有衣物
router.get('/', (req: Request, res: Response): void => {
  const userId = req.user!.id
  const { category, subcategory, color } = req.query

  let sql = 'SELECT * FROM clothes WHERE user_id = ?'
  const params: any[] = [userId]

  if (category) {
    sql += ' AND category = ?'
    params.push(category)
  }
  if (subcategory) {
    sql += ' AND subcategory = ?'
    params.push(subcategory)
  }
  if (color) {
    sql += ' AND color = ?'
    params.push(color)
  }

  sql += ' ORDER BY created_at DESC'

  const clothes = db.prepare(sql).all(...params)
  res.json({ success: true, data: clothes })
})

// POST /upload - 批量上传
router.post('/upload', upload.array('images', 20), async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.id
  const files = req.files as Express.Multer.File[]

  if (!files || files.length === 0) {
    res.status(400).json({ success: false, error: '请上传至少一张图片' })
    return
  }

  const insertStmt = db.prepare(`
    INSERT INTO clothes (user_id, image_path, recognition_status)
    VALUES (?, ?, 'pending')
  `)

  const createdClothes: any[] = []

  for (const file of files) {
    const tempPath = file.path
    const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.jpg`
    const outputPath = path.join(uploadsDir, filename)

    try {
      await compressImage(tempPath, outputPath)

      fs.unlinkSync(tempPath)

      const relativePath = `/uploads/${filename}`
      const result = insertStmt.run(userId, relativePath)

      const clothes = db.prepare('SELECT * FROM clothes WHERE id = ?').get(result.lastInsertRowid)
      createdClothes.push(clothes)

      enqueue(result.lastInsertRowid as number, userId)
    } catch (error) {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath)
      }
      console.error('Error processing image:', error)
    }
  }

  res.status(201).json({ success: true, data: createdClothes })
})

// PUT /:id - 更新衣物信息
router.put('/:id', (req: Request, res: Response): void => {
  const userId = req.user!.id
  const clothesId = parseInt(req.params.id)

  const clothes = db.prepare('SELECT * FROM clothes WHERE id = ?').get(clothesId) as any
  if (!clothes) {
    res.status(404).json({ success: false, error: '衣物不存在' })
    return
  }
  if (clothes.user_id !== userId) {
    res.status(403).json({ success: false, error: '无权操作此衣物' })
    return
  }

  const allowedFields = ['name', 'category', 'subcategory', 'color', 'season', 'style', 'thickness', 'fabric']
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

  updates.push("updated_at = datetime('now')")
  params.push(clothesId)

  db.prepare(`UPDATE clothes SET ${updates.join(', ')} WHERE id = ?`).run(...params)

  const updated = db.prepare('SELECT * FROM clothes WHERE id = ?').get(clothesId)
  res.json({ success: true, data: updated })
})

// DELETE / - 批量删除
router.delete('/', (req: Request, res: Response): void => {
  const userId = req.user!.id
  const { ids } = req.body

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    res.status(400).json({ success: false, error: '请提供要删除的衣物ID列表' })
    return
  }

  const clothesList = db.prepare(`SELECT * FROM clothes WHERE id IN (${ids.map(() => '?').join(', ')})`).all(...ids) as any[]

  for (const clothes of clothesList) {
    if (clothes.user_id !== userId) {
      res.status(403).json({ success: false, error: '无权删除不属于自己的衣物' })
      return
    }
  }

  for (const clothes of clothesList) {
    const imagePath = path.join(process.cwd(), 'data', clothes.image_path.replace(/^\//, ''))
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath)
    }
  }

  db.prepare(`DELETE FROM clothes WHERE id IN (${ids.map(() => '?').join(', ')}) AND user_id = ?`).run(...ids, userId)

  res.json({ success: true, data: { deleted: ids.length } })
})

// POST /:id/replace-image - 替换衣物图片
router.post('/:id/replace-image', upload.single('image'), async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.id
  const clothesId = parseInt(req.params.id)
  const file = req.file

  if (!file) {
    res.status(400).json({ success: false, error: '请上传图片' })
    return
  }

  const clothes = db.prepare('SELECT * FROM clothes WHERE id = ?').get(clothesId) as any
  if (!clothes) {
    res.status(404).json({ success: false, error: '衣物不存在' })
    return
  }
  if (clothes.user_id !== userId) {
    res.status(403).json({ success: false, error: '无权操作此衣物' })
    return
  }

  const tempPath = file.path
  const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.jpg`
  const outputPath = path.join(uploadsDir, filename)

  try {
    await compressImage(tempPath, outputPath)

    // 删除临时文件
    if (fs.existsSync(tempPath)) {
      fs.unlinkSync(tempPath)
    }

    // 删除旧图片
    const oldImagePath = path.join(process.cwd(), 'data', clothes.image_path.replace(/^\//, ''))
    if (fs.existsSync(oldImagePath)) {
      fs.unlinkSync(oldImagePath)
    }

    // 更新数据库
    const relativePath = `/uploads/${filename}`
    db.prepare('UPDATE clothes SET image_path = ?, recognition_status = ?, recognition_error = NULL, updated_at = datetime(\'now\') WHERE id = ?')
      .run(relativePath, 'pending', clothesId)

    // 重新入队识别
    enqueue(clothesId, userId)

    const updated = db.prepare('SELECT * FROM clothes WHERE id = ?').get(clothesId)
    res.json({ success: true, data: updated })
  } catch (error) {
    if (fs.existsSync(tempPath)) {
      fs.unlinkSync(tempPath)
    }
    console.error('Error replacing image:', error)
    res.status(500).json({ success: false, error: '图片替换失败' })
  }
})

// POST /:id/retry - 重新识别
router.post('/:id/retry', (req: Request, res: Response): void => {
  const userId = req.user!.id
  const clothesId = parseInt(req.params.id)

  const clothes = db.prepare('SELECT * FROM clothes WHERE id = ?').get(clothesId) as any
  if (!clothes) {
    res.status(404).json({ success: false, error: '衣物不存在' })
    return
  }
  if (clothes.user_id !== userId) {
    res.status(403).json({ success: false, error: '无权操作此衣物' })
    return
  }

  db.prepare('UPDATE clothes SET recognition_status = ?, recognition_error = NULL WHERE id = ?')
    .run('pending', clothesId)

  enqueue(clothesId, userId)

  res.json({ success: true, data: { id: clothesId, status: 'pending' } })
})

// GET /status - SSE 状态推送
router.get('/status', (req: Request, res: Response): void => {
  const userId = req.user!.id

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')

  const interval = setInterval(() => {
    const items = db.prepare(
      "SELECT id, recognition_status, recognition_error FROM clothes WHERE user_id = ? AND recognition_status IN ('pending', 'processing')"
    ).all(userId)

    res.write(`data: ${JSON.stringify({ items })}\n\n`)
  }, 3000)

  req.on('close', () => {
    clearInterval(interval)
  })
})

export default router
