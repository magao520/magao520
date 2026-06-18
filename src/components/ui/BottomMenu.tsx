import { Sprout, Store, Users, MessageCircle, Trophy, Home } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

interface Props {
  currentView: 'farm' | 'shop' | 'friends' | 'chat' | 'leaderboard';
  onChangeView: (v: 'farm' | 'shop' | 'friends' | 'chat' | 'leaderboard') => void;
}

const items: { key: Props['currentView']; label: string; icon: typeof Sprout; hint: string }[] = [
  { key: 'farm', label: '农场', icon: Home, hint: '种植/收获' },
  { key: 'shop', label: '商店', icon: Store, hint: '买卖作物' },
  { key: 'friends', label: '好友', icon: Users, hint: '访问他场' },
  { key: 'chat', label: '聊天', icon: MessageCircle, hint: '全球频道' },
  { key: 'leaderboard', label: '排行', icon: Trophy, hint: '金币榜' },
];

export default function BottomMenu({ currentView, onChangeView }: Props) {
  const me = useGameStore((s) => s.me);
  const players = useGameStore((s) => s.players);
  const unreadChat = 0;
  const online = players.filter((p) => p.online).length;

  return (
    <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 flex justify-center p-4 md:p-6">
      <div className="glass pointer-events-auto mx-auto flex items-center gap-1 rounded-2xl px-3 py-2 shadow-2xl stagger">
        {items.map((it) => {
          const Icon = it.icon;
          const active = currentView === it.key;
          return (
            <button
              key={it.key}
              onClick={() => onChangeView(it.key)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-gold text-forest shadow-[0_10px_30px_-8px_rgba(244,201,93,0.7)]'
                  : 'text-white/85 hover:bg-white/10'
              }`}
              title={it.hint}
            >
              <Icon size={18} />
              <span className="hidden md:inline">{it.label}</span>
              {it.key === 'friends' && me && (
                <span
                  className={`ml-1 rounded-full text-[10px] px-1.5 py-0.5 ${
                    active ? 'bg-forest/40 text-forest' : 'bg-emerald-500/30 text-emerald-300'
                  }`}
                >
                  {online}
                </span>
              )}
              {it.key === 'chat' && unreadChat > 0 && (
                <span
                  className={`ml-1 rounded-full text-[10px] px-1.5 py-0.5 ${
                    active ? 'bg-forest/40 text-forest' : 'bg-gold/20 text-gold'
                  }`}
                >
                  {unreadChat}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
