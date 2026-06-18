import { useMemo, useState } from 'react';
import { Sprout, Scissors, Leaf } from 'lucide-react';
import type { Plot, CropType } from '../../shared/types';
import { CROPS } from '../../shared/types';
import { useGameStore } from '../../store/gameStore';
import { formatDuration, formatNumber } from '../../utils/format';

interface Props {
  onClose: () => void;
  onPlant: (cropType: CropType) => void;
  onHarvest: () => void;
}

export default function PlotPanel({ onClose, onPlant, onHarvest }: Props) {
  const [plotId, selectedPlotId] = useGameStore((s) => [s.selectedPlotId, s.selectedPlotId]);
  const me = useGameStore((s) => s.me);
  const viewingPlayerId = useGameStore((s) => s.viewingPlayerId);
  const players = useGameStore((s) => s.players);

  const plots = useMemo(() => {
    const ownerId = viewingPlayerId || me?.id;
    if (!ownerId) return [];
    const owner = players.find((p) => p.id === ownerId);
    return owner?.plots || [];
  }, [me, players, viewingPlayerId]);

  const plot: Plot | undefined = plots.find((p) => p.id === plotId);
  const [tab, setTab] = useState<'plant' | 'info'>('plant');

  if (!plot || !me) {
    return (
      <div className="glass rounded-2xl p-6 w-[320px] text-sm animate-fade-in-up">
        <div className="font-display text-xl shimmer-text mb-2">地块选择</div>
        <p className="text-white/70">点击 3D 场景中的任意地块，查看详情并种植作物。</p>
      </div>
    );
  }

  const visitingOthers = !!viewingPlayerId && viewingPlayerId !== me.id;
  const cfg = plot.cropType ? CROPS[plot.cropType] : null;
  const timeLeft = plot.plantedAt ? Math.max(0, plot.growDurationMs - (Date.now() - plot.plantedAt)) : 0;
  const progress = plot.plantedAt ? Math.min(1, 1 - timeLeft / plot.growDurationMs) : 0;

  return (
    <div className="glass rounded-2xl p-5 w-[340px] shadow-2xl animate-fade-in-up">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="font-display text-xl">{visitingOthers ? '好友的地块' : '我的地块'}</div>
          <div className="text-xs text-white/60 mt-1">
            状态：
            {plot.status === 'empty' && <span className="text-white/80">空地 · 可种植</span>}
            {plot.status === 'growing' && <span className="text-leaf">生长中…</span>}
            {plot.status === 'ripe' && <span className="text-gold font-semibold">✨ 已成熟，点击收获</span>}
          </div>
        </div>
        <button onClick={onClose} className="text-white/60 hover:text-white text-sm">✕</button>
      </div>

      {cfg && plot.plantedAt && (
        <div className="glass-light rounded-xl p-3 mb-3">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold">{cfg.emoji} {cfg.name}</span>
            <span className="text-white/70">{plot.status === 'ripe' ? '可收获' : `还剩 ${formatDuration(timeLeft)}`}</span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-leaf to-gold"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3 text-[11px]">
            <div className="bg-black/20 rounded-md p-2 text-center">
              <div className="text-gold font-bold">{formatNumber(cfg.sellPrice)}</div>
              <div className="text-white/50">售价</div>
            </div>
            <div className="bg-black/20 rounded-md p-2 text-center">
              <div className="text-sky-300 font-bold">+{cfg.exp}</div>
              <div className="text-white/50">经验</div>
            </div>
            <div className="bg-black/20 rounded-md p-2 text-center">
              <div className="text-emerald-300 font-bold">{formatDuration(cfg.growDurationMs)}</div>
              <div className="text-white/50">周期</div>
            </div>
          </div>
        </div>
      )}

      {!visitingOthers && (
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => setTab('plant')}
            className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium ${tab === 'plant' ? 'bg-gold text-forest' : 'bg-white/8 text-white/80 hover:bg-white/15'}`}
          >
            <Sprout size={14} className="inline mr-1.5" />{plot.status === 'empty' ? '选择作物种植' : '重新种植'}
          </button>
          <button
            onClick={() => setTab('info')}
            disabled={plot.status === 'empty'}
            className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium ${tab === 'info' ? 'bg-gold text-forest' : 'bg-white/8 text-white/80 hover:bg-white/15'}`}
          >
            <Leaf size={14} className="inline mr-1.5" />当前作物
          </button>
        </div>
      )}

      {!visitingOthers && tab === 'plant' && (
        <div className="grid grid-cols-2 gap-2 max-h-[260px] overflow-auto scrollbar-fancy pr-1">
          {(Object.keys(CROPS) as CropType[]).map((key) => {
            const c = CROPS[key];
            const canAfford = (me?.gold || 0) >= c.seedPrice || (me?.inventory?.[key] || 0) > 0;
            return (
              <button
                key={key}
                onClick={() => onPlant(key)}
                disabled={!canAfford}
                className={`glass-light hover:bg-white/15 rounded-xl p-3 text-left transition disabled:opacity-40 ${!canAfford ? 'cursor-not-allowed' : 'hover:scale-[1.02]'}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{c.emoji}</span>
                  <span className="text-[10px] font-bold rounded-full px-2 py-0.5" style={{ color: c.color, background: `${c.color}22` }}>
                    {formatDuration(c.growDurationMs)}
                  </span>
                </div>
                <div className="mt-1 font-semibold text-sm">{c.name}</div>
                <div className="text-[11px] text-white/60">种子 {c.seedPrice} 金 · 售 {c.sellPrice} 金</div>
                <div className="text-[11px] text-sky-300 mt-0.5">库存 {me?.inventory?.[key] || 0}</div>
              </button>
            );
          })}
        </div>
      )}

      {!visitingOthers && tab === 'info' && cfg && (
        <div className="glass-light rounded-xl p-4 text-sm">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl">{cfg.emoji}</span>
            <div>
              <div className="font-display text-lg">{cfg.name}</div>
              <div className="text-xs text-white/60">成长周期 {formatDuration(cfg.growDurationMs)}</div>
            </div>
          </div>
          <div className="text-white/85 space-y-1">
            <div>种子价：<span className="text-gold">{cfg.seedPrice} 金币</span></div>
            <div>售价：<span className="text-emerald-300">{cfg.sellPrice} 金币</span></div>
            <div>每次收获经验：<span className="text-sky-300">+{cfg.exp}</span></div>
          </div>
        </div>
      )}

      {!visitingOthers && plot.status === 'ripe' && (
        <button onClick={onHarvest} className="btn-glow w-full mt-4 pulse-ring inline-flex items-center justify-center">
          <Scissors size={16} className="mr-2" />立即收获
        </button>
      )}

      {visitingOthers && (
        <div className="glass-light rounded-xl p-4 text-sm text-white/80">
          这是好友的农场，你可以参观、留言，但不能操作地块～
        </div>
      )}
    </div>
  );
}
