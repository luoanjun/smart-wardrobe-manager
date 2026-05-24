import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import bcrypt from 'bcryptjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const dataDir = path.join(process.cwd(), 'data')
const uploadsDir = path.join(dataDir, 'uploads')
const tempDir = path.join(uploadsDir, 'temp')

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true })
}

const dbPath = path.join(dataDir, 'wardrobe.db')

export const db = new Database(dbPath)

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS clothes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      image_path TEXT NOT NULL,
      name TEXT DEFAULT '',
      category TEXT DEFAULT '',
      subcategory TEXT DEFAULT '',
      color TEXT DEFAULT '',
      season TEXT DEFAULT '',
      style TEXT DEFAULT '',
      thickness TEXT DEFAULT '',
      fabric TEXT DEFAULT '',
      recognition_status TEXT NOT NULL DEFAULT 'pending',
      recognition_error TEXT DEFAULT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      ai_model TEXT NOT NULL DEFAULT 'glm-4.6v-flash',
      ai_endpoint TEXT NOT NULL DEFAULT 'https://open.bigmodel.cn/api/paas/v4',
      ai_api_key TEXT DEFAULT '',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS system_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_clothes_user_id ON clothes(user_id);
    CREATE INDEX IF NOT EXISTS idx_clothes_category ON clothes(user_id, category);
    CREATE INDEX IF NOT EXISTS idx_clothes_color ON clothes(user_id, color);
    CREATE INDEX IF NOT EXISTS idx_clothes_status ON clothes(user_id, recognition_status);
  `)

  // 迁移：为已有 users 表添加 role 字段
  const userCols = db.prepare("PRAGMA table_info(users)").all() as any[]
  if (!userCols.some(c => c.name === 'role')) {
    db.exec('ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT \'user\'')
  }

  // 确保默认管理员账号存在
  const admin = db.prepare('SELECT id FROM users WHERE username = ?').get('admin') as any
  if (!admin) {
    const hash = bcrypt.hashSync('admin', 10)
    db.prepare('INSERT OR IGNORE INTO users (username, password_hash, role) VALUES (?, ?, ?)').run('admin', hash, 'admin')
    const adminUser = db.prepare('SELECT id FROM users WHERE username = ?').get('admin') as any
    if (adminUser) {
      db.prepare('INSERT OR IGNORE INTO settings (user_id) VALUES (?)').run(adminUser.id)
    }
  }

  // 初始化系统配置：默认开放注册
  const regConfig = db.prepare("SELECT value FROM system_config WHERE key = 'registration_open'").get() as any
  if (!regConfig) {
    db.prepare("INSERT INTO system_config (key, value) VALUES ('registration_open', 'true')").run()
  }
}
