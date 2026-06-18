# 🌾 SuperFarm ONLINE

> 一款多人联机、实时互动的 3D 在线农场平台

基于 **React 18 + Three.js + WebSocket** 构建，支持多人实时种植、收获、交易与聊天。

---

## ✨ 功能特性

- 🌱 **3D 农场场景** — 使用 Three.js + @react-three/fiber 渲染可交互的农场地块
- 👥 **多人联机** — WebSocket 实时同步玩家状态与地块数据
- 💰 **经济系统** — 金币管理、种植/收获、商店买卖
- 💬 **实时聊天** — 全服广播消息
- 🏆 **排行榜** — 等级/经验值排名
- 📱 **响应式 UI** — TailwindCSS + Glassmorphism 设计
- 🔄 **自动重连** — WebSocket 断连后自动恢复
- 🌍 **内网穿透** — serveo.net / localtunnel 一键公网分享

---

## 🛠️ 技术栈

| 层级 | 技术选型 | 说明 |
|------|---------|------|
| 前端 UI | **React 18 + TypeScript + Vite 6** | 极速开发与构建 |
| 3D 渲染 | **Three.js + @react-three/fiber + drei** | 高性能 3D 农场场景 |
| 状态管理 | **Zustand** | 轻量、极简 API |
| 样式 | **TailwindCSS 3 + tailwind-merge + clsx** | 原子化 CSS |
| 图标 | **lucide-react** | 轻量 SVG 图标库 |
| 路由 | **react-router-dom 7** | 前端路由 |
| 后端 | **Express 4 + ws** | REST API + WebSocket 实时通信 |
| 构建 | **Vite 6 + Rollup** | ES Module 打包 |
| 开发 | **tsx + concurrently** | TS 免编译运行、前后端并行 |

---

## 📦 目录结构

```
superfarm-online/
├── api/                          # 后端
│   ├── server.ts                 # Express + WebSocket 入口
│   ├── net/ws.ts                 # WebSocket 协议解析
│   ├── routes/api.ts             # REST API 路由
│   └── game/managers.ts          # 游戏逻辑（玩家/农场/聊天/排行榜）
├── src/                          # 前端
│   ├── App.tsx                   # 主应用入口
│   ├── main.tsx                  # React 入口
│   ├── index.css                 # Tailwind + 自定义动画
│   ├── store/gameStore.ts        # Zustand 全局状态
│   ├── net/ws.ts                 # WebSocket 客户端（自动重连）
│   ├── components/
│   │   ├── three/FarmScene.tsx   # 3D 农场场景
│   │   └── ui/                   # HUD / PlotPanel / BottomMenu
│   ├── pages/                    # Lobby / Farm / Shop / Friends / Chat / Leaderboard
│   └── lib/utils.ts              # 工具函数
├── shared/types.ts               # 前后端共享类型与配置
├── index.html                    # 入口 HTML
├── vite.config.ts                # Vite 配置
├── tailwind.config.js            # Tailwind 配置
├── tsconfig.json                 # TypeScript 配置
├── eslint.config.js              # ESLint 配置
└── package.json
```

---

## 🚀 快速开始

### 环境要求

- **Node.js ≥ 20.0.0**
- **npm** （或 pnpm / yarn）

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发模式（前后端同时运行）

```bash
npm run dev
```

- 前端开发服务器：http://localhost:5173
- 后端服务器：http://localhost:4000
- WebSocket 入口：ws://localhost:4000/ws

### 3. 生产构建

```bash
# 仅构建前端（推荐，tsc 严格检查可能因 shared/ 路径问题报错）
npm run build

# 构建产物位于 dist/
npm run preview  # 本地预览生产构建
```

### 4. 启动生产服务器

```bash
# 启动后端，后端会托管 dist/ 静态资源
npm start
# 访问 http://localhost:4000
```

---

## 🌍 公网分享（内网穿透）

### 方案 A：Serveo.net（推荐，免费，无需注册）

```bash
# 确保后端已运行于 4000 端口，然后：
ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 \
    -R 80:localhost:4000 serveo.net
# 输出类似：Forwarding HTTP traffic from https://xxxx.serveousercontent.com
```

访问输出的链接即可让朋友加入你的农场！

### 方案 B：localtunnel

```bash
npm install -g localtunnel
lt --port 4000
```

---

## 📡 API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/health` | 健康检查 |
| GET | `/api/players` | 所有玩家列表 |
| GET | `/api/players/:id` | 单个玩家详情 |
| GET | `/api/shop/items` | 商店作物列表 |
| POST | `/api/shop/buy` | 购买种子（`{ playerId, cropType, quantity }`） |
| POST | `/api/shop/sell` | 出售作物（`{ playerId, cropType, quantity }`） |
| GET | `/api/leaderboard` | Top 50 排行榜 |
| WS | `/ws` | WebSocket 实时通信入口 |

---

## 🕹️ 游戏玩法

1. 进入大厅，输入昵称加入游戏
2. 点击农场地块选择种植作物
3. 等待生长时间后收获，出售获得金币
4. 升级经验，解锁更多作物
5. 与其他玩家聊天互动
6. 访问他人农场，查看好友排行榜

---

## 📝 License

MIT — 欢迎 Fork & PR！

---

<div align="center">

**用 ❤️ 与 🌾 打造**

*Happy Farming!*

</div>
