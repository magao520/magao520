// 前后端共享的游戏类型定义

export type CropType = 'wheat' | 'tomato' | 'carrot' | 'pumpkin' | 'gold_apple';

export interface CropConfig {
  type: CropType;
  name: string;
  emoji: string;
  color: string;
  seedPrice: number;
  sellPrice: number;
  growDurationMs: number;
  exp: number;
}

export type PlotStatus = 'empty' | 'growing' | 'ripe';

export interface Plot {
  id: string;
  ownerId: string;
  x: number;
  z: number;
  cropType: CropType | null;
  plantedAt: number | null;
  growDurationMs: number;
  status: PlotStatus;
}

export interface InventoryItem {
  itemId: CropType;
  quantity: number;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  gold: number;
  level: number;
  exp: number;
  energy: number;
  online: boolean;
  joinedAt: number;
  inventory: Record<CropType, number>;
  plots: Plot[];
}

export interface ChatMessage {
  id: string;
  playerId: string;
  name: string;
  text: string;
  ts: number;
  color: string;
}

// WebSocket 消息类型
export type WSMessage =
  | { type: 'HELLO'; name: string; color?: string }
  | { type: 'PING'; t: number }
  | { type: 'PONG'; t: number }
  | { type: 'CHAT'; text: string }
  | { type: 'PLOT_PLANT'; plotId: string; cropType: CropType }
  | { type: 'PLOT_HARVEST'; plotId: string }
  | { type: 'VISIT'; targetId: string }
  | { type: 'SHOP_BUY'; cropType: CropType; quantity: number }
  | { type: 'SHOP_SELL'; cropType: CropType; quantity: number }
  | { type: 'WELCOME'; player: Player; players: Player[]; plots: Plot[]; chatHistory: ChatMessage[] }
  | { type: 'PLAYER_LIST'; players: Player[] }
  | { type: 'CHAT_MSG'; message: ChatMessage }
  | { type: 'PLOT_UPDATE'; plot: Plot }
  | { type: 'PLAYER_UPDATE'; player: Player }
  | { type: 'HARVEST_RESULT'; playerId: string; plot: Plot; reward: number; exp: number; cropType: CropType }
  | { type: 'FARM_VIEW'; owner: Player; plots: Plot[]; visitor: Player }
  | { type: 'SHOP_RESULT'; success: boolean; message?: string; player?: Player }
  | { type: 'ERROR'; message: string };

export const CROPS: Record<CropType, CropConfig> = {
  wheat: {
    type: 'wheat',
    name: '小麦',
    emoji: '🌾',
    color: '#f4c95d',
    seedPrice: 10,
    sellPrice: 22,
    growDurationMs: 30_000,
    exp: 5,
  },
  tomato: {
    type: 'tomato',
    name: '番茄',
    emoji: '🍅',
    color: '#d9534f',
    seedPrice: 25,
    sellPrice: 60,
    growDurationMs: 60_000,
    exp: 12,
  },
  carrot: {
    type: 'carrot',
    name: '胡萝卜',
    emoji: '🥕',
    color: '#e07a2b',
    seedPrice: 40,
    sellPrice: 100,
    growDurationMs: 90_000,
    exp: 25,
  },
  pumpkin: {
    type: 'pumpkin',
    name: '南瓜',
    emoji: '🎃',
    color: '#e28743',
    seedPrice: 80,
    sellPrice: 220,
    growDurationMs: 150_000,
    exp: 60,
  },
  gold_apple: {
    type: 'gold_apple',
    name: '金苹果',
    emoji: '🍎',
    color: '#ffd700',
    seedPrice: 200,
    sellPrice: 650,
    growDurationMs: 300_000,
    exp: 200,
  },
};

export const PLAYER_COLORS = [
  '#f4c95d',
  '#8ecae6',
  '#58a450',
  '#d9534f',
  '#5b2a86',
  '#e07a2b',
  '#ff8fab',
  '#ffb703',
  '#06d6a0',
  '#118ab2',
];

export function expToLevel(exp: number): number {
  // 每级递增，n 级需要 50 * n 经验
  let level = 1;
  let remaining = exp;
  let threshold = 50;
  while (remaining >= threshold) {
    remaining -= threshold;
    level += 1;
    threshold = Math.floor(threshold * 1.35);
  }
  return level;
}

export function levelExpThreshold(level: number): number {
  let t = 50;
  for (let i = 1; i < level; i++) {
    t = Math.floor(t * 1.35);
  }
  return t;
}

export function createEmptyInventory(): Record<CropType, number> {
  return {
    wheat: 0,
    tomato: 0,
    carrot: 0,
    pumpkin: 0,
    gold_apple: 0,
  };
}
