import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import apiRouter from './routes/api.js';
import { createWSServer } from './net/ws.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// 动态 CORS：支持所有来源（WebSocket 需要宽松的 CORS）
// 在生产环境可通过 ORIGIN 环境变量限制特定域名
const allowedOrigin = process.env.ORIGIN || '*';
app.use(cors({
  origin: allowedOrigin === '*'
    ? true  // 开发环境：允许所有
    : allowedOrigin.split(',').map(s => s.trim()), // 生产环境：允许指定域名
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// WebSocket CORS 头（在连接握手时注入）
const server = createServer(app);
createWSServer(server, allowedOrigin === '*' ? undefined : allowedOrigin.split(',')[0]);

app.use('/api', apiRouter);

// 静态资源：在生产环境下托管 dist/
const distDir = path.join(rootDir, 'dist');
app.use(express.static(distDir, { fallthrough: true }));

app.get('/', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) {
      // dev 模式下无 dist，给出一个提示页
      res.status(200).type('html').send(`
        <!doctype html>
        <html><head><meta charset="utf-8"><title>SuperFarm ONLINE</title></head>
        <body style="font-family:system-ui;padding:40px;background:#0b3b1e;color:#fff;">
          <h1>🌾 SuperFarm ONLINE 后端已启动</h1>
          <p>前端由 Vite 开发服务器托管在 5173 端口，请访问 <a style="color:#f4c95d" href="http://localhost:5173">http://localhost:5173</a> 进入游戏。</p>
          <p>健康检查：<code>/api/health</code></p>
        </body></html>
      `);
    }
  });
});

const port = Number(process.env.PORT || 4000);
const server = createServer(app);
createWSServer(server);

server.listen(port, () => {
  console.log(`🌾 SuperFarm ONLINE — 后端监听 http://localhost:${port}`);
  console.log(`   WebSocket 路径: ws://localhost:${port}/ws`);
});
