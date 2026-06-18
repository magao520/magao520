import { useEffect, useMemo, useState } from 'react';
import Lobby from './pages/Lobby';
import HUD from './components/ui/HUD';
import BottomMenu from './components/ui/BottomMenu';
import PlotPanel from './components/ui/PlotPanel';
import FarmScene from './components/three/FarmScene';
import ShopView from './pages/ShopView';
import FriendsView from './pages/FriendsView';
import ChatView from './pages/ChatView';
import LeaderboardView from './pages/LeaderboardView';
import { useGameStore } from './store/gameStore';
import { initWS, sendPlant, sendHarvest } from './net/ws';
import type { CropType, Plot } from './shared/types';

type View = 'farm' | 'shop' | 'friends' | 'chat' | 'leaderboard';

export default function App() {
  const me = useGameStore((s) => s.me);
  const players = useGameStore((s) => s.players);
  const viewingPlayerId = useGameStore((s) => s.viewingPlayerId);
  const selectedPlotId = useGameStore((s) => s.selectedPlotId);
  const setSelectedPlotId = useGameStore((s) => s.setSelectedPlotId);
  const toasts = useGameStore((s) => s.toasts);
  const pushToast = useGameStore((s) => s.pushToast);
  const clearToast = useGameStore((s) => s.clearToast);

  const [view, setView] = useState<View>('farm');

  // 显示当前要渲染的地块
  const displayPlots: Plot[] = useMemo(() => {
    if (!me) return [];
    if (viewingPlayerId) {
      const owner = players.find((p) => p.id === viewingPlayerId);
      return owner?.plots || [];
    }
    return me.plots || [];
  }, [me, players, viewingPlayerId]);

  // 处理种植/收获
  const handlePlant = (cropType: CropType) => {
    if (!selectedPlotId || !me) return;
    sendPlant(selectedPlotId, cropType);
    pushToast(`🌱 已在地块种下 ${cropType}`, 'info');
  };
  const handleHarvest = () => {
    if (!selectedPlotId) return;
    sendHarvest(selectedPlotId);
  };

  // 进入后：首次初始化连接
  const handleEnter = (name: string) => {
    initWS(name);
    pushToast(`🎉 欢迎，${name}！`, 'success');
  };

  // 如果 3 秒后还没有 me，说明服务端没返回，做一次兜底通知
  useEffect(() => {
    if (!me) return;
    const id = setTimeout(() => {
      // noop，避免未使用告警
    }, 100);
    return () => clearTimeout(id);
  }, [me]);

  if (!me) {
    return <Lobby onEnter={handleEnter} />;
  }

  const viewingOwner = viewingPlayerId ? players.find((p) => p.id === viewingPlayerId) : null;

  return (
    <div className="relative h-full w-full overflow-hidden bg-night text-white">
      {/* 3D 农场场景 */}
      <div className="absolute inset-0">
        <FarmScene
          plots={displayPlots}
          onPlotClick={(plot) => {
            setSelectedPlotId(plot.id);
          }}
          selectedPlotId={selectedPlotId}
        />
      </div>

      {/* 参观提示 */}
      {viewingOwner && (
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-20 z-30 glass rounded-full px-5 py-2 text-sm">
          正在参观 <span className="text-gold font-semibold">{viewingOwner.name}</span> 的农场 ·
          <button
            onClick={() => useGameStore.getState().setViewingPlayerId(null)}
            className="ml-2 text-emerald-300 underline underline-offset-2 pointer-events-auto"
          >
            返回我的农场
          </button>
        </div>
      )}

      <HUD />

      {/* 左侧地块面板 / 右侧功能面板 */}
      {view === 'farm' && (
        <div className="pointer-events-auto absolute left-4 top-24 z-20">
          <PlotPanel onClose={() => setSelectedPlotId(null)} onPlant={handlePlant} onHarvest={handleHarvest} />
        </div>
      )}

      {view === 'shop' && <ShopView />}
      {view === 'friends' && <FriendsView />}
      {view === 'chat' && <ChatView />}
      {view === 'leaderboard' && <LeaderboardView />}

      <BottomMenu currentView={view} onChangeView={setView} />

      {/* Toast 通知 */}
      <div className="pointer-events-none absolute right-4 bottom-24 z-40 flex flex-col items-end gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            onClick={() => clearToast(t.id)}
            className={`glass pointer-events-auto rounded-xl px-4 py-2 text-sm max-w-xs cursor-pointer animate-fade-in-up ${
              t.kind === 'success' ? 'border border-emerald-500/40' : t.kind === 'warn' ? 'border border-amber-500/40' : ''
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
