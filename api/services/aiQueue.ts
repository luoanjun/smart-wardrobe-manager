import path from 'path'
import { db } from '../database.js'
import { recognizeClothing, type RecognitionResult } from './aiRecognizer.js'

interface QueueItem {
  clothesId: number
  userId: number
  retryCount: number
}

const queue: QueueItem[] = []
let activeCount = 0
const MAX_CONCURRENT = 1
const RATE_LIMIT_PER_MINUTE = 6
const requestTimestamps: number[] = []
let processing = false

function canMakeRequest(): boolean {
  const now = Date.now()
  const oneMinuteAgo = now - 60000
  while (requestTimestamps.length > 0 && requestTimestamps[0] < oneMinuteAgo) {
    requestTimestamps.shift()
  }
  return requestTimestamps.length < RATE_LIMIT_PER_MINUTE
}

export function enqueue(clothesId: number, userId: number): void {
  // 避免重复入队
  const exists = queue.some(item => item.clothesId === clothesId)
  if (!exists) {
    queue.push({ clothesId, userId, retryCount: 0 })
  }
  processQueue()
}

async function processQueue(): Promise<void> {
  if (processing) return
  if (queue.length === 0 || activeCount >= MAX_CONCURRENT) return
  if (!canMakeRequest()) {
    // 等待限流窗口过去
    setTimeout(() => processQueue(), 10000)
    return
  }

  processing = true
  const item = queue.shift()
  if (!item) { processing = false; return }

  activeCount++
  requestTimestamps.push(Date.now())

  try {
    db.prepare('UPDATE clothes SET recognition_status = ? WHERE id = ?').run('processing', item.clothesId)

    const settings = db.prepare('SELECT * FROM settings WHERE user_id = ?').get(item.userId) as any
    if (!settings || !settings.ai_api_key) {
      db.prepare('UPDATE clothes SET recognition_status = ?, recognition_error = ? WHERE id = ?')
        .run('failed', '未配置AI API Key', item.clothesId)
      return
    }

    const clothes = db.prepare('SELECT * FROM clothes WHERE id = ?').get(item.clothesId) as any
    if (!clothes) return

    // image_path 存储的是 URL 路径如 /uploads/xxx.jpg，需要转为文件系统绝对路径
    const absoluteImagePath = path.join(process.cwd(), 'data', clothes.image_path.replace(/^\//, ''))

    const result: RecognitionResult = await recognizeClothing(
      absoluteImagePath,
      settings.ai_model,
      settings.ai_endpoint,
      settings.ai_api_key
    )

    db.prepare(`
      UPDATE clothes SET
        name = ?, category = ?, subcategory = ?, color = ?,
        season = ?, style = ?, thickness = ?, fabric = ?,
        recognition_status = ?, recognition_error = NULL,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      result.name, result.category, result.subcategory, result.color,
      result.season, result.style, result.thickness, result.fabric,
      'completed', item.clothesId
    )
  } catch (error: any) {
    const errorMsg = error.message || '识别失败'
    const isRetryable = errorMsg.includes('429') || errorMsg.includes('rate') || errorMsg.includes('limit') || errorMsg.includes('Too Many')

    if (isRetryable && item.retryCount < 5) {
      // 429限流：等待后重试
      item.retryCount++
      queue.unshift(item)
      console.log(`[AI Queue] 429 rate limited, retry ${item.retryCount}/5 for clothes ${item.clothesId}, waiting 15s...`)
      setTimeout(() => {
        activeCount--
        processing = false
        processQueue()
      }, 15000)
      return
    } else if (!isRetryable && item.retryCount < 2) {
      // 其他错误：重试1次
      item.retryCount++
      queue.unshift(item)
    } else {
      db.prepare('UPDATE clothes SET recognition_status = ?, recognition_error = ? WHERE id = ?')
        .run('failed', errorMsg, item.clothesId)
    }
  } finally {
    activeCount--
    processing = false
    // 延迟处理下一个，避免连续请求
    setTimeout(() => processQueue(), 2000)
  }
}

export function getQueuePosition(clothesId: number): number {
  const index = queue.findIndex(item => item.clothesId === clothesId)
  return index === -1 ? -1 : index + 1
}

export function getQueueLength(): number {
  return queue.length
}
