import { Users, ExternalLink } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { sendVisit } from '../net/ws';
import { formatNumber } from '../utils/format';

export default function FriendsView() {
  const me = useGameStore((s) => s.me);
  const players = useGameStore((s) => s.players);
  const viewingPlayerId = useGameStore((s) => s.viewingPlayerId);
  const setViewing = useGameStore((s) => s.setViewingPlayerId);

  if (!me) return null;

  const others = players
    .filter((p) => p.id !== me.id)
    .sort((a, b) => Number(b.online) - Number(a.online) || b.gold - a.gold);

  return (
    <div className="absolute right-4 top-24 z-20 w-[360px] max-h-[calc(100%-220px)] overflow-hidden flex flex-col glass rounded-2xl p-5 shadow-2xl animate-fade-in-up">
      <div className="flex items-center justify-between mb-3">
        <div className="font-display text-2xl flex items-center gap-2">
          <Users className="text-gold" size={22} /> 在线农夫
        </div>
        <div className="text-xs text-white/60">{players.filter((p) => p.online).length} 在线</div>
      </div>

      {viewingPlayerId && viewingPlayerId !== me.id && (
        <div className="glass-light rounded-xl p-3 mb-3 flex items-center justify-between">
          <div className="text-sm">正在参观：<span className="font-semibold text-gold">{players.find((p) => p.id === viewingPlayerId)?.name}</span></div>
          <button onClick={() => setViewing(null)} className="btn-ghost text-xs py-1.5 px-3">返回我的农场</button>
        </div>
      )}

      <div className="overflow-auto scrollbar-fancy pr-1 flex-1 space-y-2">
        {others.length === 0 && (
          <div className="glass-light rounded-xl p-4 text-sm text-white/60 text-center">
            当前没有其他玩家，快去邀请朋友加入吧～
          </div>
        )}
        {others.map((p) => (
          <div key={p.id} className="glass-light rounded-xl p-3 flex items-center gap-3">
            <div
              className="h-11 w-11 rounded-full flex items-center justify-center text-lg font-bold shadow"
              style={{ backgroundColor: p.color, color: '#1a1a1a' }}
            >
              {p.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold flex items-center gap-2 truncate">
                {p.name}
                <span className={`rounded-full text-[10px] px-2 py-0.5 ${p.online ? 'bg-emerald-500/30 text-emerald-300' : 'bg-white/10 text-white/50'}`}>
                  {p.online ? '在线' : '离线'}
                </span>
              </div>
              <div className="text-xs text-white/60 flex gap-3">
                <span>Lv.{p.level}</span>
                <span className="text-gold">{formatNumber(p.gold)}金</span>
                <span>地块 {p.plots?.length || 0}</span>
              </div>
            </div>
            <button
              onClick={() => sendVisit(p.id)}
              disabled={!p.online}
              className={`rounded-full px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1 ${
                viewingPlayerId === p.id
                  ? 'bg-emerald-500 text-white'
                  : p.online
                  ? 'bg-gold text-forest hover:brightness-110'
                  : 'bg-white/10 text-white/40 cursor-not-allowed'
              }`}
            >
              <ExternalLink size={12} />
              {viewingPlayerId === p.id ? '参观中' : '参观'}
            </button>
          </div>
        ))}
      </div>

      <div className="divider-gold my-3" />
      <div className="text-xs text-white/55">
        在 3D 场景中点击「参观」，你将进入该玩家的农场视角，无法操作他人地块。
      </div>
    </div>
  );
}
