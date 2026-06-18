# 超级农场 ONLINE 技术架构文档

## 1. 架构设计

```mermaid
flowchart TD
  A["浏览器/客户端"] --> B["React 18 + Vite 前端<br/>（3D 场景 / UI / WebSocket 客户端）"]
  B --> C["Express 4 服务器<br/>（静态资源 + REST API + WebSocket 网关）"]
  C --> D["内存态游戏状态<br/>（玩家、农场、聊天、排行榜）"]
  C --> E["ws WebSocket 通道<br/>（实时推送：种植 / 收获 / 聊天 / 在线列表）"]
  A --> F["Three.js + @react-three/fiber + drei<br/>（渲染 3D 农场景观）"]
```

## 2. 技术说明

- **前端**：React 18 + TypeScript + Vite 5 + TailwindCSS 3 + Zustand + React Router v6
- **3D 场景**：`three` + `@react-three/fiber` + `@react-three/drei` + `@react-three/postprocessing`
- **图标**：`lucide-react`
- **后端**：Node.js + Express 4 + TypeScript + `ws` WebSocket 库
- **状态管理**：Zustand（本地） + WebSocket 广播（全局多人共享）
- **数据存储**：开发阶段使用内存持久化（服务器端 Map），便于直接运行；可扩展为 Redis/PostgreSQL
- **构建工具**：Vite（前端）、ts-node/tsc（后端），单仓 monorepo

## 3. 路由定义

| 路由 | 页面 | 说明 |
|------|------|------|
| `/` | 大厅页（Lobby） | 输入昵称，生成随机头像，进入游戏 |
| `/farm` | 主农场 3D 场景 | 默认页面；HUD + 交互面板 |
| `/shop` | 商店 | 买卖种子和作物 |
| `/friends` | 好友列表 | 查看在线玩家、访问他人农场 |
| `/chat` | 聊天窗口 | 全局频道 |
| `/leaderboard` | 排行榜 | 金币/等级排行 |
| `/farm/:userId` | 他人农场 | 访问好友的农场（只读，可聊天） |

### 后端 REST API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET  | `/api/players` | 所有玩家概况 |
| GET  | `/api/players/:id` | 特定玩家的农场数据 |
| GET  | `/api/shop/items` | 商店商品列表与价格 |
| POST | `/api/shop/buy` | 购买种子（需要认证字段） |
| POST | `/api/shop/sell` | 出售作物 |
| GET  | `/api/leaderboard` | 排行榜数据 |
| GET  | `/api/health` | 服务器健康检查 |

### WebSocket 消息协议

| 事件类型 | 方向 | 负载 | 说明 |
|----------|------|------|------|
| `HELLO` | C→S | `{ name }` | 客户端上报昵称 |
| `WELCOME` | S→C | `{ player, players, plots, chatHistory }` | 加入欢迎信息 |
| `PLAYER_LIST` | S→C | `{ players }` | 在线玩家列表变更 |
| `CHAT` | C→S / S→C | `{ id, name, text, ts, color }` | 聊天消息 |
| `PLOT_PLANT` | C→S | `{ plotId, cropType }` | 种植请求 |
| `PLOT_UPDATE` | S→C | `{ plot }` | 地块状态广播 |
| `PLOT_HARVEST` | C→S | `{ plotId }` | 收获请求 |
| `HARVEST_RESULT` | S→C | `{ player, reward, plot }` | 收获奖励广播 |
| `VISIT` | C→S | `{ targetId }` | 请求访问他人农场 |
| `FARM_VIEW` | S→C | `{ owner, plots, player }` | 访问者视角数据 |
| `PING` / `PONG` | 双向 | `{ t }` | 心跳 |

## 4. 服务器架构（简化）

```mermaid
flowchart LR
  W["WebSocket 连接池"] --> H["事件集线器 (EventBus)"]
  H --> P["玩家管理器<br/>（Map<playerId, Player>）"]
  H --> F["农场管理器<br/>（地块、种植、收获逻辑）"]
  H --> C["聊天管理器<br/>（最近 100 条）"]
  H --> L["排行榜管理器<br/>（Top N 排序）"]
```

## 5. 数据模型

### 5.1 实体关系

```mermaid
erDiagram
  PLAYER ||--o{ PLOT : owns
  PLAYER ||--o{ INVENTORY_ITEM : has
  PLAYER ||--o{ CHAT_MESSAGE : sends

  PLAYER {
    string id PK
    string name
    string color
    number gold
    number level
    number exp
    number energy
    boolean online
    number joinedAt
  }
  PLOT {
    string id PK
    string ownerId FK
    number x
    number z
    string cropType
    number plantedAt
    number growDuration
    string status
  }
  INVENTORY_ITEM {
    string itemId PK
    number quantity
    string ownerId FK
  }
  CHAT_MESSAGE {
    string id PK
    string playerId FK
    string name
    string text
    number ts
    string color
  }
```

### 5.2 作物配置（开发态内置）

| 作物 | 种子价格 | 成熟耗时 | 售价 | 经验 |
|------|----------|----------|------|------|
| 小麦 | 10 | 30s | 22 | 5 |
| 番茄 | 25 | 60s | 60 | 12 |
| 胡萝卜 | 40 | 90s | 100 | 25 |
| 南瓜 | 80 | 150s | 220 | 60 |
| 金苹果 | 200 | 300s | 650 | 200 |

## 6. 文件结构

```
/workspace
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── index.html
├── api/                         # 后端
│   ├── server.ts               # Express + ws 主入口
│   ├── types.ts                # 共享类型
│   ├── game/
│   │   ├── PlayerManager.ts
│   │   ├── FarmManager.ts
│   │   ├── ChatManager.ts
│   │   ├── LeaderboardManager.ts
│   │   └── EventBus.ts
│   └── routes/
│       ├── players.ts
│       ├── shop.ts
│       └── leaderboard.ts
├── src/                         # 前端
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── store/gameStore.ts       # Zustand
│   ├── net/ws.ts                # WebSocket 客户端
│   ├── pages/
│   │   ├── Lobby.tsx
│   │   ├── Farm.tsx
│   │   ├── Shop.tsx
│   │   ├── Friends.tsx
│   │   ├── Chat.tsx
│   │   └── Leaderboard.tsx
│   ├── components/
│   │   ├── three/
│   │   │   ├── FarmScene.tsx
│   │   │   ├── Plot.tsx
│   │   │   ├── Cabin.tsx
│   │   │   ├── Sky.tsx
│   │   │   └── Particles.tsx
│   │   ├── ui/
│   │   │   ├── HUD.tsx
│   │   │   ├── BottomMenu.tsx
│   │   │   ├── PlotPanel.tsx
│   │   │   └── GlassCard.tsx
│   │   └── common/
│   │       └── Avatar.tsx
│   └── utils/
│       ├── colors.ts
│       └── format.ts
└── shared/
    └── types.ts                 # 前后端共享类型
```

## 7. 启动与验证

- **开发命令**：`npm install` → `npm run dev`
- **前端**：Vite 在 `http://localhost:5173`（代理 `/api` 与 `/ws` 到后端）
- **后端**：Express + ws 在 `http://localhost:4000`
- **健康检查**：`GET http://localhost:4000/api/health`

---
> 以上技术文档供开发参考。
