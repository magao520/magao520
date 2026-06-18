import { useState } from 'react';
import { Sparkles, Leaf, ArrowRight } from 'lucide-react';

interface Props {
  onEnter: (name: string) => void;
}

export default function Lobby({ onEnter }: Props) {
  const [name, setName] = useState('');

  return (
    <div className="min-h-full w-full relative overflow-hidden flex items-center justify-center">
      {/* 动态背景渐变 */}
      <div className="absolute inset-0 bg-gradient-to-br from-forest via-[#0e2c1a] to-night" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(244,201,93,0.25),transparent_60%)]" />

      {/* 漂浮 emoji */}
      <div className="pointer-events-none absolute inset-0">
        {['🌾', '🍅', '🥕', '🎃', '🍎', '🌽', '🌻', '🐔', '🐄', '🐑'].map((e, i) => (
          <span
            key={i}
            className="absolute text-3xl md:text-4xl opacity-40"
            style={{
              left: `${(i * 37) % 95}%`,
              top: `${((i * 53) % 85) + 5}%`,
              animation: `float ${4 + (i % 3)}s ease-in-out ${i * 0.3}s infinite`,
            }}
          >
            {e}
          </span>
        ))}
      </div>

      <div className="relative z-10 max-w-xl w-full mx-auto p-6 stagger">
        <div className="glass rounded-3xl p-8 md:p-10 text-center">
          <div className="inline-flex items-center gap-2 text-gold text-xs tracking-widest uppercase mb-3 bg-black/30 rounded-full px-4 py-1.5">
            <Sparkles size={12} />
            实时多人联机 · 全球同服
          </div>
          <h1 className="font-display text-5xl md:text-6xl leading-tight mb-2">
            <span className="shimmer-text">SuperFarm</span>
            <span className="text-white"> ONLINE</span>
          </h1>
          <p className="text-white/70 mt-2 mb-6">
            一个由 Three.js 驱动、支持实时多人互动的 3D 在线农场平台 —— 种植、收获、交易、交友。
          </p>

          <div className="divider-gold my-6" />

          <div className="text-left">
            <label className="text-xs tracking-widest text-white/60 uppercase">
              给自己取一个农场名
            </label>
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 relative">
                <Leaf className="absolute left-4 top-1/2 -translate-y-1/2 text-gold" size={18} />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 20))}
                  onKeyDown={(e) => e.key === 'Enter' && name.trim() && onEnter(name.trim())}
                  placeholder="例：田园诗人小明"
                  autoFocus
                  className="w-full rounded-full bg-black/30 border border-white/10 focus:border-gold/60 pl-11 pr-4 py-3.5 text-base outline-none placeholder:text-white/40 transition"
                />
              </div>
              <button
                onClick={() => name.trim() && onEnter(name.trim())}
                disabled={!name.trim()}
                className="btn-glow whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed pulse-ring"
              >
                进入农场
                <ArrowRight size={16} className="inline ml-1.5" />
              </button>
            </div>
            <div className="text-[11px] text-white/40 mt-3 flex items-center justify-center gap-4 flex-wrap">
              <span>· 种植 5 种作物</span>
              <span>· 实时聊天</span>
              <span>· 访问好友农场</span>
              <span>· 全球排行</span>
            </div>
          </div>
        </div>

        <div className="mt-4 text-center text-[11px] text-white/40">
          Built with React · Three.js · WebSocket · Express · Zustand
        </div>
      </div>
    </div>
  );
}
