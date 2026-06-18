import { Trophy, Medal } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { formatNumber } from '../utils/format';

export default function LeaderboardView() {
  const me = useGameStore((s) => s.me);
  const players = [...useGameStore((s) => s.players)];
  players.sort((a, b) => b.gold - a.gold || b.level - a.level);

  const top3 = players.slice(0, 3);
  const rest = players.slice(3);
  const myRank = me ? players.findIndex((p) => p.id === me.id) + 1 : null;

  return (
    <div className="absolute right-4 top-24 z-20 w-[420px] max-h-[calc(100%-220px)] flex flex-col glass rounded-2xl p-5 shadow-2xl animate-fade-in-up">
      <div className="flex items-center justify-between mb-3">
        <div className="font-display text-2xl flex items-center gap-2">
          <Trophy className="text-gold" size={22} /> 全球农夫榜
        </div>
        {myRank && (
          <div className="text-xs text-white/70">我的排名：<span className="text-gold font-bold">#{myRank}</span></div>
        )}
      </div>

      <div className="flex items-end justify-center gap-2 mb-4">
        {top3.map((p, idx) => {
          const rank = idx + 1;
          const heights = [120, 90, 70];
          const colors = ['#ffd700', '#e5e4e2', '#cd7f32'];
          return (
            <div key={p.id} className="flex flex-col items-center">
              <div className="h-12 w-12 rounded-full flex items-center justify-center text-xl font-bold shadow mb-1" style={{ backgroundColor: p.color, color: '#1a1a1a' }}>
                {p.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="text-xs font-semibold text-white/90 max-w-[80px] truncate">{p.name}</div>
              <div className="text-[10px] text-gold">Lv.{p.level}</div>
              <div
                className="mt-2 rounded-t-xl flex items-center justify-center font-display text-2xl font-bold text-forest"
                style={{ height: `${heights[idx]}px`, width: '70px', backgroundColor: colors[idx], boxShadow: `0 -8px 30px -6px ${colors[idx]}88` }}
              >
                {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
              </div>
            </div>
          );
        })}
        {top3.length < 3 &&
          Array.from({ length: 3 - top3.length }).map((_, i) => (
            <div key={`ph-${i}`} className="flex flex-col items-center opacity-30">
              <div className="h-12 w-12 rounded-full bg-white/10" />
              <div className="h-8" />
              <div className="rounded-t-xl flex items-center justify-center text-xl" style={{ height: `${[70, 90, 120][i]}px`, width: '70px', backgroundColor: '#ffffff20' }}>?</div>
            </div>
          ))}
      </div>

      <div className="overflow-auto scrollbar-fancy pr-1 space-y-1.5">
        {rest.map((p, i) => {
          const rank = 4 + i;
          const mine = me && p.id === me.id;
          return (
            <div key={p.id} className={`glass-light rounded-xl px-3 py-2 flex items-center gap-3 ${mine ? 'border border-gold/60' : ''}`}>
              <div className="w-6 text-center text-sm text-white/70 font-bold">{rank}</div>
              <div className="h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold shadow" style={{ backgroundColor: p.color, color: '#1a1a1a' }}>
                {p.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">{p.name}</div>
                <div className="text-xs text-white/55">Lv.{p.level}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-gold">{formatNumber(p.gold)}</div>
                <div className="text-[10px] text-white/50 flex items-center gap-1 justify-end"><Medal size={10} />{p.online ? '在线' : '离线'}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
