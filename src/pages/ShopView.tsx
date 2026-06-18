import { useState } from 'react';
import { ShoppingCart, Coins, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { sendShopBuy, sendShopSell } from '../net/ws';
import { CROPS } from '../shared/types';
import type { CropType } from '../shared/types';
import { formatNumber, formatDuration } from '../utils/format';

export default function ShopView() {
  const me = useGameStore((s) => s.me);
  const [quantity, setQuantity] = useState<Record<CropType, number>>({
    wheat: 1, tomato: 1, carrot: 1, pumpkin: 1, gold_apple: 1,
  });
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');

  return (
    <div className="absolute right-4 top-24 z-20 w-[380px] md:w-[420px] max-h-[calc(100%-220px)] overflow-hidden flex flex-col glass rounded-2xl p-5 shadow-2xl animate-fade-in-up">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="font-display text-2xl flex items-center gap-2">
            <ShoppingCart className="text-gold" size={22} />
            丰收集市
          </div>
          <div className="text-xs text-white/60 mt-1">
            用金币购买种子，成熟后出售作物赚取差价。
          </div>
        </div>
        <div className="glass-light rounded-xl px-3 py-2 text-right">
          <div className="text-[10px] text-white/60">我的金币</div>
          <div className="font-display text-lg text-gold flex items-center justify-end gap-1">
            <Coins size={14} /> {formatNumber(me?.gold || 0)}
          </div>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setMode('buy')}
          className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold ${mode === 'buy' ? 'bg-gold text-forest' : 'bg-white/8 text-white/80 hover:bg-white/15'}`}
        >
          <ArrowDownLeft size={14} className="inline mr-1" /> 买入种子
        </button>
        <button
          onClick={() => setMode('sell')}
          className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold ${mode === 'sell' ? 'bg-gold text-forest' : 'bg-white/8 text-white/80 hover:bg-white/15'}`}
        >
          <ArrowUpRight size={14} className="inline mr-1" /> 出售作物
        </button>
      </div>

      <div className="overflow-auto scrollbar-fancy pr-1 flex-1 space-y-2">
        {(Object.keys(CROPS) as CropType[]).map((key) => {
          const c = CROPS[key];
          const qty = quantity[key] || 1;
          const stock = me?.inventory?.[key] || 0;
          const price = mode === 'buy' ? c.seedPrice * qty : c.sellPrice * qty;
          const canBuy = (me?.gold || 0) >= price;
          const canSell = stock >= qty;
          const disabled = mode === 'buy' ? !canBuy : !canSell;
          return (
            <div key={key} className="glass-light rounded-xl p-3 flex items-center gap-3">
              <div className="text-3xl">{c.emoji}</div>
              <div className="flex-1">
                <div className="font-semibold">{c.name}</div>
                <div className="text-xs text-white/60">
                  种子 <span className="text-gold">{c.seedPrice}金</span> · 售价{' '}
                  <span className="text-emerald-300">{c.sellPrice}金</span> · 周期{' '}
                  <span className="text-sky-300">{formatDuration(c.growDurationMs)}</span>
                </div>
                <div className="text-xs text-white/50 mt-1">我的库存：{stock}</div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-full bg-black/30">
                  <button
                    onClick={() => setQuantity((q) => ({ ...q, [key]: Math.max(1, qty - 1) }))}
                    className="px-2.5 py-1 text-sm hover:bg-white/10 rounded-l-full"
                  >
                    −
                  </button>
                  <div className="px-2 text-sm min-w-[28px] text-center">{qty}</div>
                  <button
                    onClick={() => setQuantity((q) => ({ ...q, [key]: qty + 1 }))}
                    className="px-2.5 py-1 text-sm hover:bg-white/10 rounded-r-full"
                  >
                    +
                  </button>
                </div>
                <button
                  disabled={disabled}
                  onClick={() => {
                    if (mode === 'buy') sendShopBuy(key, qty);
                    else sendShopSell(key, qty);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                    disabled ? 'bg-white/10 text-white/40' : 'bg-gold text-forest hover:brightness-110'
                  }`}
                >
                  {mode === 'buy' ? `买入 ${price}金` : `卖出 +${price}金`}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="divider-gold my-3" />
      <div className="text-xs text-white/55">
        提示：在农场场景中直接点击地块也可以快速种植或收获。
      </div>
    </div>
  );
}
