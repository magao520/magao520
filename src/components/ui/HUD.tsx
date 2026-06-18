import { Sparkles, Coins, Trophy, Zap } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { formatNumber } from '../../utils/format';
import { levelExpThreshold } from '../../shared/types';

export default function HUD() {
  const me = useGameStore((s) => s.me);
  const players = useGameStore((s) => s.players);
  const online = players.filter((p) => p.online).length;

  if (!me) return null;

  const nextThreshold = levelExpThreshold(me.level);
  const progress = Math.min(100, (me.exp / nextThreshold) * 100);

  return (
    <div className="pointer-events-none absolute left-0 right-0 top-0 z-20 p-4 md:p-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between stagger">
        {/* 左：玩家信息 */}
        <div className="glass rounded-2xl px-5 py-3 flex items-center gap-4 pointer-events-auto">
          <div
            className="h-11 w-11 rounded-full flex items-center justify-center text-lg font-bold shadow-lg animate-pulse-slow"
            style={{ backgroundColor: me.color, color: '#1a1a1a' }}
          >
            {me.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-xl">{me.name}</span>
              <span className="rounded-full bg-gold/20 text-gold text-xs px-2 py-0.5 font-semibold">
                Lv.{me.level}
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm opacity-90">
              <span className="inline-flex items-center gap-1 text-gold">
                <Coins size={14} /> {formatNumber(me.gold)}
              </span>
              <span className="inline-flex items-center gap-1 text-sky-300">
                <Sparkles size={14} /> 经验 {formatNumber(me.exp)}
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Trophy size={14} /> 在线 {online}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-64 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-gold to-emerald-400 transition-all duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* 右：小徽章 */}
        <div className="glass rounded-2xl px-5 py-3 flex items-center gap-3 pointer-events-auto">
          <div className="flex items-center gap-2 text-sm">
            <Zap className="text-gold" size={18} />
            <span className="font-semibold">SuperFarm ONLINE</span>
          </div>
          <div className="h-5 w-px bg-white/15" />
          <div className="text-sm opacity-85">
            实时多人 · WebSocket · Three.js
          </div>
        </div>
      </div>
    </div>
  );
}
