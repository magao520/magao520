import { create } from 'zustand';
import type { UseBoundStore, StoreApi } from 'zustand';
import type { Player, Plot, ChatMessage, CropType } from '../shared/types';

interface Toast {
  id: number;
  text: string;
  kind?: 'info' | 'success' | 'warn';
}

interface GameState {
  // 当前玩家
  me: Player | null;
  players: Player[];
  chat: ChatMessage[];
  viewingPlayerId: string | null; // 正在访问的他人农场
  selectedPlotId: string | null;
  toasts: Toast[];
  harvestFlash: { plotId: string; at: number; cropType: CropType } | null;

  // Actions
  setMe: (p: Player) => void;
  setPlayers: (list: Player[]) => void;
  mergePlayer: (p: Player) => void;
  mergePlot: (plot: Plot) => void;
  setChat: (msgs: ChatMessage[]) => void;
  appendChat: (msg: ChatMessage) => void;
  setViewingPlayerId: (id: string | null) => void;
  setSelectedPlotId: (id: string | null) => void;
  pushToast: (text: string, kind?: 'info' | 'success' | 'warn') => void;
  clearToast: (id: number) => void;
  setHarvestFlash: (flash: { plotId: string; cropType: CropType } | null) => void;
}

let toastCounter = 1;

export const useGameStore = create<GameState>()((set) => ({
  me: null,
  players: [],
  chat: [],
  viewingPlayerId: null,
  selectedPlotId: null,
  toasts: [],
  harvestFlash: null,

  setMe: (p) => set({ me: p }),
  setPlayers: (list) => set({ players: list }),
  mergePlayer: (p) =>
    set((state) => {
      const next = state.players.map((pl) => (pl.id === p.id ? p : pl));
      if (!next.find((pl) => pl.id === p.id)) next.push(p);
      const me = state.me && state.me.id === p.id ? p : state.me;
      return { players: next, me };
    }),
  mergePlot: (plot) =>
    set((state) => {
      const me = state.me;
      if (!me) return {};
      const newMe: Player = { ...me, plots: me.plots.map((pl) => (pl.id === plot.id ? plot : pl)) };
      const newPlayers = state.players.map((p) =>
        p.id === plot.ownerId ? { ...p, plots: p.plots.map((pl) => (pl.id === plot.id ? plot : pl)) } : p,
      );
      return { me: newMe, players: newPlayers };
    }),
  setChat: (msgs) => set({ chat: msgs }),
  appendChat: (msg) =>
    set((state) => ({
      chat: [...state.chat, msg].slice(-100),
    })),
  setViewingPlayerId: (id) => set({ viewingPlayerId: id }),
  setSelectedPlotId: (id) => set({ selectedPlotId: id }),
  pushToast: (text, kind = 'info') => {
    const id = toastCounter++;
    set((state) => ({ toasts: [...state.toasts, { id, text, kind }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 3000);
  },
  clearToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  setHarvestFlash: (flash) =>
    set({ harvestFlash: flash ? { ...flash, at: Date.now() } : null }),
}));
