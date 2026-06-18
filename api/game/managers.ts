import type { Player, Plot, CropType } from '../../shared/types.js';
import { CROPS, PLAYER_COLORS, expToLevel, createEmptyInventory } from '../../shared/types.js';
import EventEmitter from 'node:events';

export class EventBus extends EventEmitter {}

export const eventBus = new EventBus();

const PLOT_GRID = 4; // 4x4 = 16 块地

function makeInitialPlots(ownerId: string): Plot[] {
  const plots: Plot[] = [];
  for (let i = 0; i < PLOT_GRID; i++) {
    for (let j = 0; j < PLOT_GRID; j++) {
      const x = (i - (PLOT_GRID - 1) / 2) * 2.2;
      const z = (j - (PLOT_GRID - 1) / 2) * 2.2;
      plots.push({
        id: `${ownerId}-${i}-${j}`,
        ownerId,
        x,
        z,
        cropType: null,
        plantedAt: null,
        growDurationMs: 0,
        status: 'empty',
      });
    }
  }
  return plots;
}

export class PlayerManager {
  players = new Map<string, Player>();
  private recentNames = new Set<string>();

  create(name: string, colorHint?: string): Player {
    const id = `p_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
    const trimmed = name.trim().slice(0, 20) || '无名农夫';
    let finalName = trimmed;
    let n = 1;
    while (this.recentNames.has(finalName)) {
      finalName = `${trimmed}#${++n}`;
    }
    this.recentNames.add(finalName);

    const color = colorHint || PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)];
    const player: Player = {
      id,
      name: finalName,
      color,
      gold: 200,
      level: 1,
      exp: 0,
      energy: 100,
      online: true,
      joinedAt: Date.now(),
      inventory: createEmptyInventory(),
      plots: makeInitialPlots(id),
    };
    // 送一些起步种子，体验更好
    player.inventory.wheat = 5;
    this.players.set(id, player);
    return player;
  }

  get(id: string): Player | undefined {
    return this.players.get(id);
  }

  all(): Player[] {
    return Array.from(this.players.values());
  }

  online(): Player[] {
    return this.all().filter((p) => p.online);
  }

  markOnline(id: string, online: boolean) {
    const p = this.players.get(id);
    if (p) p.online = online;
  }

  remove(id: string) {
    const p = this.players.get(id);
    if (p) this.recentNames.delete(p.name);
    this.players.delete(id);
  }
}

export class FarmManager {
  plant(plot: Plot, cropType: CropType): { ok: boolean; reason?: string } {
    if (plot.status !== 'empty') return { ok: false, reason: '地块已被种植' };
    const cfg = CROPS[cropType];
    if (!cfg) return { ok: false, reason: '未知作物' };
    plot.cropType = cropType;
    plot.plantedAt = Date.now();
    plot.growDurationMs = cfg.growDurationMs;
    plot.status = 'growing';
    return { ok: true };
  }

  tickCheckRipe(plot: Plot): boolean {
    if (plot.status !== 'growing' || !plot.plantedAt) return false;
    if (Date.now() - plot.plantedAt >= plot.growDurationMs) {
      plot.status = 'ripe';
      return true;
    }
    return false;
  }

  harvest(plot: Plot): { ok: boolean; cropType?: CropType; reward?: number; exp?: number; reason?: string } {
    if (plot.status !== 'ripe' || !plot.cropType) {
      return { ok: false, reason: '还未成熟' };
    }
    const cfg = CROPS[plot.cropType];
    const reward = cfg.sellPrice;
    const exp = cfg.exp;
    const cropType = plot.cropType;
    plot.cropType = null;
    plot.plantedAt = null;
    plot.growDurationMs = 0;
    plot.status = 'empty';
    return { ok: true, cropType, reward, exp };
  }

  addGoldAndExp(player: Player, gold: number, exp: number) {
    player.gold = Math.max(0, player.gold + gold);
    player.exp = Math.max(0, player.exp + exp);
    const newLevel = expToLevel(player.exp);
    if (newLevel > player.level) {
      player.level = newLevel;
    }
  }
}

export class ChatManager {
  messages: { id: string; playerId: string; name: string; text: string; ts: number; color: string }[] = [];
  private max = 100;

  add(data: { playerId: string; name: string; text: string; color: string }) {
    const msg = {
      id: `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      ts: Date.now(),
      ...data,
    };
    this.messages.push(msg);
    if (this.messages.length > this.max) this.messages.shift();
    return msg;
  }

  recent() {
    return this.messages.slice(-50);
  }
}

export class LeaderboardManager {
  top(n: number = 20) {
    const players = Array.from(playerManager.players.values());
    players.sort((a, b) => b.gold - a.gold || b.level - a.level);
    return players.slice(0, n).map((p, idx) => ({
      rank: idx + 1,
      id: p.id,
      name: p.name,
      color: p.color,
      gold: p.gold,
      level: p.level,
      exp: p.exp,
      online: p.online,
      joinedAt: p.joinedAt,
    }));
  }
}

export const playerManager = new PlayerManager();
export const farmManager = new FarmManager();
export const chatManager = new ChatManager();
export const leaderboardManager = new LeaderboardManager();

// 每秒检查作物成熟 —— 事件广播
setInterval(() => {
  let updated: Plot[] = [];
  for (const p of playerManager.all()) {
    for (const plot of p.plots) {
      if (farmManager.tickCheckRipe(plot)) {
        updated.push(plot);
      }
    }
  }
  if (updated.length > 0) {
    eventBus.emit('plots:ripe', updated);
  }
}, 1000);
