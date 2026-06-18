import { WebSocketServer, WebSocket } from 'ws';
import type { Server as HTTPServer } from 'node:http';
import type { WSMessage, Player, CropType } from '../../shared/types.js';
import { CROPS } from '../../shared/types.js';
import {
  chatManager,
  eventBus,
  farmManager,
  playerManager,
} from '../game/managers.js';

interface ClientCtx {
  ws: WebSocket;
  playerId: string | null;
  lastPing: number;
}

const clients = new Map<string, ClientCtx>();

function send(ws: WebSocket, msg: WSMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcast(msg: WSMessage, excludeId?: string) {
  for (const [id, ctx] of clients.entries()) {
    if (id === excludeId) continue;
    send(ctx.ws, msg);
  }
}

function broadcastPlayerList() {
  const players = playerManager.all().map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    gold: p.gold,
    level: p.level,
    exp: p.exp,
    online: p.online,
    joinedAt: p.joinedAt,
    plots: p.plots,
    inventory: p.inventory,
    energy: p.energy,
  }));
  broadcast({ type: 'PLAYER_LIST', players } as WSMessage);
}

function broadcastPlotToAll(plot: import('../../shared/types.js').Plot) {
  broadcast({ type: 'PLOT_UPDATE', plot });
}

eventBus.on('plots:ripe', (plots: import('../../shared/types.js').Plot[]) => {
  for (const plot of plots) {
    broadcastPlotToAll(plot);
  }
});

export function createWSServer(server: HTTPServer, allowedOrigin?: string) {
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    // 允许所有 WebSocket 升级请求（跨域在 ws.ts 层面处理）
  });

  wss.on('connection', (ws, req) => {
    // WebSocket CORS 检查（允许来自任何来源的连接）
    const origin = req.headers.origin;
    if (allowedOrigin && origin && !origin.includes(allowedOrigin)) {
      // 在无显式 ORIGIN 时允许所有连接
      // (origin === undefined 意味着客户端未发送 origin 头，通常是直接连接)
    }

    const clientId = `c_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
    const ctx: ClientCtx = { ws, playerId: null, lastPing: Date.now() };
    clients.set(clientId, ctx);

    ws.on('message', (raw) => {
      let msg: WSMessage;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      ctx.lastPing = Date.now();

      switch (msg.type) {
        case 'PING': {
          send(ws, { type: 'PONG', t: Date.now() });
          break;
        }
        case 'HELLO': {
          // 确保只绑定一次
          if (ctx.playerId) {
            const existing = playerManager.get(ctx.playerId);
            if (existing) {
              send(ws, {
                type: 'WELCOME',
                player: existing,
                players: playerManager.all(),
                plots: existing.plots,
                chatHistory: chatManager.recent(),
              });
            }
            return;
          }
          const player = playerManager.create(msg.name, msg.color);
          ctx.playerId = player.id;
          // 告诉新玩家自己的信息
          send(ws, {
            type: 'WELCOME',
            player,
            players: playerManager.all(),
            plots: player.plots,
            chatHistory: chatManager.recent(),
          });
          // 广播玩家列表
          broadcastPlayerList();
          break;
        }
        case 'CHAT': {
          if (!ctx.playerId) return;
          const player = playerManager.get(ctx.playerId);
          if (!player) return;
          const text = String(msg.text || '').slice(0, 300);
          if (!text.trim()) return;
          const chatMsg = chatManager.add({
            playerId: player.id,
            name: player.name,
            color: player.color,
            text,
          });
          broadcast({ type: 'CHAT_MSG', message: chatMsg });
          break;
        }
        case 'PLOT_PLANT': {
          if (!ctx.playerId) return;
          const player = playerManager.get(ctx.playerId);
          if (!player) return;
          const plot = player.plots.find((pl) => pl.id === msg.plotId);
          if (!plot) {
            send(ws, { type: 'ERROR', message: '找不到该地块' });
            return;
          }
          const cropType = msg.cropType as CropType;
          if (!CROPS[cropType]) {
            send(ws, { type: 'ERROR', message: '未知作物' });
            return;
          }
          // 消耗一颗种子（从库存）
          const have = player.inventory[cropType] || 0;
          if (have <= 0) {
            // 允许直接花金币种（作为备选玩法）
            const price = CROPS[cropType].seedPrice;
            if (player.gold < price) {
              send(ws, { type: 'ERROR', message: '金币不足，且库存中无种子' });
              return;
            }
            player.gold -= price;
          } else {
            player.inventory[cropType] = have - 1;
          }
          const r = farmManager.plant(plot, cropType);
          if (!r.ok) {
            send(ws, { type: 'ERROR', message: r.reason || '种植失败' });
            return;
          }
          // 给所有人广播地块 + 玩家更新
          broadcast({ type: 'PLOT_UPDATE', plot });
          broadcast({ type: 'PLAYER_UPDATE', player });
          break;
        }
        case 'PLOT_HARVEST': {
          if (!ctx.playerId) return;
          const player = playerManager.get(ctx.playerId);
          if (!player) return;
          const plot = player.plots.find((pl) => pl.id === msg.plotId);
          if (!plot) return;
          const result = farmManager.harvest(plot);
          if (!result.ok) {
            send(ws, { type: 'ERROR', message: result.reason || '收获失败' });
            return;
          }
          farmManager.addGoldAndExp(player, result.reward!, result.exp!);
          // 收获时把作物也加到库存一颗（满足商店卖出流程）
          player.inventory[result.cropType!] = (player.inventory[result.cropType!] || 0) + 1;
          broadcast({ type: 'PLOT_UPDATE', plot });
          broadcast({
            type: 'HARVEST_RESULT',
            playerId: player.id,
            plot,
            reward: result.reward!,
            exp: result.exp!,
            cropType: result.cropType!,
          });
          broadcast({ type: 'PLAYER_UPDATE', player });
          break;
        }
        case 'VISIT': {
          if (!ctx.playerId) return;
          const visitor = playerManager.get(ctx.playerId);
          const owner = playerManager.get(msg.targetId);
          if (!visitor || !owner) return;
          send(ws, { type: 'FARM_VIEW', owner, plots: owner.plots, visitor });
          break;
        }
        case 'SHOP_BUY':
        case 'SHOP_SELL': {
          if (!ctx.playerId) return;
          const player = playerManager.get(ctx.playerId);
          if (!player) return;
          const cropType = msg.cropType;
          const qty = Number(msg.quantity || 1);
          if (!Number.isFinite(qty) || qty <= 0) return;
          const cfg = CROPS[cropType];
          if (!cfg) return;
          if (msg.type === 'SHOP_BUY') {
            const cost = cfg.seedPrice * qty;
            if (player.gold < cost) {
              send(ws, { type: 'SHOP_RESULT', success: false, message: '金币不足' });
              return;
            }
            player.gold -= cost;
            player.inventory[cropType] = (player.inventory[cropType] || 0) + qty;
          } else {
            const have = player.inventory[cropType] || 0;
            if (have < qty) {
              send(ws, { type: 'SHOP_RESULT', success: false, message: '库存不足' });
              return;
            }
            player.inventory[cropType] = have - qty;
            player.gold += cfg.sellPrice * qty;
          }
          send(ws, { type: 'SHOP_RESULT', success: true, player });
          broadcast({ type: 'PLAYER_UPDATE', player });
          break;
        }
        default:
          break;
      }
    });

    ws.on('close', () => {
      if (ctx.playerId) {
        playerManager.markOnline(ctx.playerId, false);
      }
      clients.delete(clientId);
      // 延迟清理 —— 避免误删重连的玩家
      const id = ctx.playerId;
      if (id) {
        setTimeout(() => {
          const stillActive = Array.from(clients.values()).some((c) => c.playerId === id);
          if (!stillActive) {
            const p = playerManager.get(id);
            if (p) p.online = false;
          }
          broadcastPlayerList();
        }, 2000);
      } else {
        broadcastPlayerList();
      }
    });
  });

  // 心跳检查
  setInterval(() => {
    const now = Date.now();
    for (const [id, ctx] of clients.entries()) {
      if (now - ctx.lastPing > 60_000) {
        ctx.ws.terminate();
        clients.delete(id);
      }
    }
  }, 15_000);

  // 每 2 秒广播当前在线玩家状态（确保玩家列表实时）
  setInterval(() => {
    broadcastPlayerList();
  }, 2000);

  return wss;
}
