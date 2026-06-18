import express from 'express';
import { leaderboardManager, playerManager } from '../game/managers.js';
import type { CropType } from '../../shared/types.js';
import { CROPS } from '../../shared/types.js';

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    server: 'superfarm-online',
    uptime: process.uptime(),
    playersOnline: playerManager.online().length,
    playersTotal: playerManager.all().length,
  });
});

router.get('/players', (_req, res) => {
  res.json(
    playerManager.all().map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      gold: p.gold,
      level: p.level,
      exp: p.exp,
      online: p.online,
      joinedAt: p.joinedAt,
      plotCount: p.plots.length,
    })),
  );
});

router.get('/players/:id', (req, res) => {
  const p = playerManager.get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Player not found' });
  res.json({
    id: p.id,
    name: p.name,
    color: p.color,
    gold: p.gold,
    level: p.level,
    exp: p.exp,
    online: p.online,
    plots: p.plots,
    inventory: p.inventory,
  });
});

router.get('/shop/items', (_req, res) => {
  const items: Array<{
    type: CropType;
    name: string;
    emoji: string;
    color: string;
    seedPrice: number;
    sellPrice: number;
    growDurationMs: number;
    exp: number;
  }> = [];
  (Object.keys(CROPS) as CropType[]).forEach((key) => {
    const c = CROPS[key];
    items.push({ ...c });
  });
  res.json(items);
});

router.post('/shop/buy', express.json(), (req, res) => {
  const { playerId, cropType, quantity } = req.body as {
    playerId: string;
    cropType: CropType;
    quantity?: number;
  };
  const qty = Number(quantity || 1);
  if (!playerId || !cropType || !Number.isFinite(qty) || qty <= 0) {
    return res.status(400).json({ ok: false, message: '参数非法' });
  }
  const cfg = CROPS[cropType];
  if (!cfg) return res.status(400).json({ ok: false, message: '未知作物' });
  const player = playerManager.get(playerId);
  if (!player) return res.status(404).json({ ok: false, message: '找不到玩家' });
  const cost = cfg.seedPrice * qty;
  if (player.gold < cost) return res.json({ ok: false, message: '金币不足' });
  player.gold -= cost;
  player.inventory[cropType] = (player.inventory[cropType] || 0) + qty;
  res.json({ ok: true, player });
});

router.post('/shop/sell', express.json(), (req, res) => {
  const { playerId, cropType, quantity } = req.body as {
    playerId: string;
    cropType: CropType;
    quantity?: number;
  };
  const qty = Number(quantity || 1);
  if (!playerId || !cropType || !Number.isFinite(qty) || qty <= 0) {
    return res.status(400).json({ ok: false, message: '参数非法' });
  }
  const cfg = CROPS[cropType];
  if (!cfg) return res.status(400).json({ ok: false, message: '未知作物' });
  const player = playerManager.get(playerId);
  if (!player) return res.status(404).json({ ok: false, message: '找不到玩家' });
  const have = player.inventory[cropType] || 0;
  if (have < qty) return res.json({ ok: false, message: '库存不足' });
  player.inventory[cropType] = have - qty;
  player.gold += cfg.sellPrice * qty;
  res.json({ ok: true, player });
});

router.get('/leaderboard', (_req, res) => {
  res.json(leaderboardManager.top(50));
});

export default router;
