## 1. 架构设计

```mermaid
flowchart TD
    subgraph "前端 React"
        A["UI 组件层"] --> B["状态管理 (Zustand)"]
        B --> C["API 请求层 (fetch)"]
    end
    subgraph "后端 Express"
        D["路由层 /api"] --> E["服务层"]
        E --> F["HTML 抓取 (axios)"]
        E --> G["内容解析 (cheerio)"]
    end
    subgraph "数据层"
        H["LocalStorage (浏览器本地)"]
    end
    C --> D
    B --> H
```

## 2. 技术描述
- **前端**：React@18 + TypeScript + Vite + TailwindCSS@3 + Zustand + lucide-react
- **后端**：Express@4 + TypeScript + axios + cheerio
- **初始化工具**：vite-init (react-express-ts 模板)
- **数据持久化**：浏览器 LocalStorage（无数据库，纯前端存储）
- **外部依赖**：无需外部服务，后端仅做代理请求避免CORS

## 3. 路由定义
| 路由 | 用途 |
|-------|-------|
| / | 首页，展示所有功能 |
| /api/fetch | POST，抓取并解析指定URL的文章列表 |

## 4. API 定义

### POST /api/fetch
请求体：
```typescript
interface FetchRequest {
  url: string;
}
```

响应体：
```typescript
interface FetchResponse {
  siteTitle: string;
  siteUrl: string;
  articles: {
    id: string;
    title: string;
    url: string;
    summary: string;
    publishedAt: string | null;
  }[];
}
```

## 5. 数据模型

### 6.1 数据模型定义
```mermaid
erDiagram
    FEED ||--o{ ARTICLE : contains
    ARTICLE ||--o| NOTE : has
    FEED {
        string id PK
        string url
        string title
        string lastFetchedAt
    }
    ARTICLE {
        string id PK
        string feedId FK
        string title
        string url
        string summary
        string publishedAt
        boolean isRead
        string fetchedAt
    }
    NOTE {
        string id PK
        string articleId FK
        string content
        string updatedAt
    }
```

### 6.2 TypeScript 类型定义
```typescript
interface Feed {
  id: string;
  url: string;
  title: string;
  lastFetchedAt: string;
  unreadCount: number;
  articles: Article[];
}

interface Article {
  id: string;
  feedId: string;
  title: string;
  url: string;
  summary: string;
  publishedAt: string | null;
  fetchedAt: string;
  isRead: boolean;
  isNew: boolean;
  note?: string;
}
```
