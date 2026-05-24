## 1. 架构设计

```mermaid
flowchart TB
    subgraph Frontend["前端 (React + Vite)"]
        A["登录/注册页"]
        B["衣柜主页"]
        C["上传弹窗"]
        D["详情弹窗"]
        E["设置页"]
    end

    subgraph Backend["后端 (Express)"]
        F["认证中间件"]
        G["衣物路由"]
        H["上传路由"]
        I["AI识别队列服务"]
        J["图片处理服务"]
    end

    subgraph Data["数据层"]
        K["SQLite 数据库"]
        L["本地文件存储"]
    end

    subgraph External["外部服务"]
        M["智谱 GLM-4.7-Flash"]
        N["其他 OpenAI 兼容模型"]
    end

    Frontend -->|HTTP/REST| Backend
    Backend --> Data
    I --> External
```

## 2. 技术说明

- **前端**：React@18 + TypeScript + Tailwind CSS@3 + Vite
- **初始化工具**：vite-init (react-express-ts 模板)
- **后端**：Express@4 + TypeScript (ESM)
- **数据库**：SQLite (better-sqlite3)
- **状态管理**：Zustand
- **图标库**：lucide-react
- **图片处理**：sharp (压缩至 800×800, JPEG 80%)
- **认证**：JWT (jsonwebtoken)
- **AI 调用**：OpenAI 兼容 API (zhipu 默认端点)
- **文件上传**：multer

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/login` | 登录/注册页 |
| `/` | 衣柜主页（默认首页） |
| `/settings` | 设置页（AI模型配置） |

### 后端 API 路由

| 方法 | 路径 | 用途 |
|------|------|------|
| POST | `/api/auth/register` | 用户注册 |
| POST | `/api/auth/login` | 用户登录 |
| GET | `/api/clothes` | 获取用户所有衣物（支持筛选参数） |
| POST | `/api/clothes/upload` | 批量上传衣物图片 |
| PUT | `/api/clothes/:id` | 更新衣物信息（手动纠错） |
| DELETE | `/api/clothes` | 批量删除衣物 |
| POST | `/api/clothes/:id/retry` | 重新识别单件衣物 |
| GET | `/api/clothes/status` | 获取识别状态（SSE 流式推送） |
| GET | `/api/settings` | 获取用户设置 |
| PUT | `/api/settings` | 更新用户设置 |

## 4. API 定义

### 4.1 认证相关

```typescript
// 请求
interface RegisterRequest {
  username: string;
  password: string;
}

interface LoginRequest {
  username: string;
  password: string;
}

// 响应
interface AuthResponse {
  token: string;
  user: { id: number; username: string };
}
```

### 4.2 衣物相关

```typescript
// 衣物数据模型
interface ClothingItem {
  id: number;
  userId: number;
  imagePath: string;
  name: string;
  category: CategoryType;
  subcategory: SubcategoryType;
  color: ColorType;
  season: string;
  style: string;
  thickness: string;
  fabric: string;
  recognitionStatus: "pending" | "processing" | "completed" | "failed";
  recognitionError: string | null;
  createdAt: string;
  updatedAt: string;
}

// 类别枚举
type CategoryType = "上衣" | "外套" | "下装" | "裙装" | "鞋";

// 子类别联合类型
type SubcategoryType =
  | "T恤" | "衬衫" | "卫衣" | "针织衫/毛衣" | "打底衫" | "马甲/背心"
  | "夹克" | "牛仔外套" | "西装外套" | "风衣" | "棉服/棉袄" | "羽绒服" | "大衣"
  | "牛仔裤" | "休闲裤" | "运动裤" | "西裤" | "短裤" | "半身裙"
  | "连衣裙" | "吊带裙" | "背带裙"
  | "板鞋/帆布鞋" | "运动鞋" | "休闲皮鞋" | "凉鞋" | "短靴" | "长靴";

// 颜色枚举
type ColorType =
  | "黑色" | "白色" | "浅灰" | "深灰" | "米白"
  | "正红" | "酒红" | "橘色" | "姜黄" | "杏色" | "卡其" | "驼色" | "咖啡色"
  | "天蓝" | "藏蓝" | "墨绿" | "草绿" | "青色"
  | "浅粉" | "玫红" | "淡紫" | "深紫";

// 上传响应
interface UploadResponse {
  items: ClothingItem[];
}

// 筛选参数
interface FilterParams {
  category?: CategoryType;
  subcategory?: SubcategoryType;
  color?: ColorType;
}
```

### 4.3 设置相关

```typescript
interface UserSettings {
  aiModel: string;
  aiEndpoint: string;
  aiApiKey: string;
}
```

## 5. 服务端架构图

```mermaid
flowchart LR
    A["Controller 层"] --> B["Service 层"]
    B --> C["Repository 层"]
    C --> D["SQLite 数据库"]
    B --> E["图片处理服务"]
    B --> F["AI识别队列服务"]
    F --> G["外部AI模型"]
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "users" {
        int id PK
        string username UK
        string password_hash
        string created_at
    }
    "clothes" {
        int id PK
        int user_id FK
        string image_path
        string name
        string category
        string subcategory
        string color
        string season
        string style
        string thickness
        string fabric
        string recognition_status
        string recognition_error
        string created_at
        string updated_at
    }
    "settings" {
        int id PK
        int user_id FK
        string ai_model
        string ai_endpoint
        string ai_api_key
    }
    "users" ||--o{ "clothes" : "拥有"
    "users" ||--o| "settings" : "拥有"
```

### 6.2 数据定义语言

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE clothes (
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

CREATE TABLE settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,
  ai_model TEXT NOT NULL DEFAULT 'glm-4.7-flash',
  ai_endpoint TEXT NOT NULL DEFAULT 'https://open.bigmodel.cn/api/paas/v4',
  ai_api_key TEXT DEFAULT '',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_clothes_user_id ON clothes(user_id);
CREATE INDEX idx_clothes_category ON clothes(user_id, category);
CREATE INDEX idx_clothes_color ON clothes(user_id, color);
CREATE INDEX idx_clothes_status ON clothes(user_id, recognition_status);
```

## 7. AI 识别队列设计

### 7.1 队列机制

- 使用内存队列管理待识别任务
- 并发控制：最大同时 2 个 AI 请求
- 限流策略：每分钟最多 10 次请求
- 超出限制时任务排队等待，前端显示排队位置
- 识别失败自动重试 1 次，仍失败则标记为 failed

### 7.2 AI 识别 Prompt 设计

向 AI 模型发送衣物图片，要求返回 JSON 格式的识别结果：

```json
{
  "name": "白色圆领T恤",
  "category": "上衣",
  "subcategory": "T恤",
  "color": "白色",
  "season": "春夏",
  "style": "休闲",
  "thickness": "薄",
  "fabric": "棉"
}
```

### 7.3 状态推送

- 使用 SSE (Server-Sent Events) 向前端推送识别状态变更
- 前端也可通过轮询 `/api/clothes/status` 获取状态
- 状态类型：pending → processing → completed / failed
