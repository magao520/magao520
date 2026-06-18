import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { sendChat } from '../net/ws';
import { formatTime } from '../utils/format';

export default function ChatView() {
  const me = useGameStore((s) => s.me);
  const chat = useGameStore((s) => s.chat);
  const [text, setText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chat.length]);

  const submit = () => {
    const content = text.trim();
    if (!content || !me) return;
    sendChat(content);
    setText('');
  };

  return (
    <div className="absolute right-4 top-24 z-20 w-[380px] max-h-[calc(100%-220px)] flex flex-col glass rounded-2xl p-5 shadow-2xl animate-fade-in-up">
      <div className="flex items-center justify-between mb-3">
        <div className="font-display text-2xl flex items-center gap-2">
          <MessageCircle className="text-gold" size={22} />
          全球频道
        </div>
        <div className="text-xs text-white/60">
          最近 {chat.length} 条消息
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-auto scrollbar-fancy pr-1 space-y-2"
      >
        {chat.length === 0 && (
          <div className="glass-light rounded-xl p-4 text-xs text-white/60 text-center">
            成为第一个发言的农夫吧 🌾
          </div>
        )}
        {chat.map((msg) => {
          const mine = msg.playerId === me?.id;
          return (
            <div
              key={msg.id}
              className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[80%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
                <div className={`text-[11px] text-white/60 mb-1 flex items-center gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
                  <span
                    className="rounded-full px-2 py-0.5 font-bold text-[10px]"
                    style={{ background: `${msg.color}33`, color: msg.color }}
                  >
                    {msg.name}
                  </span>
                  <span>{formatTime(msg.ts)}</span>
                </div>
                <div
                  className={`rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                    mine
                      ? 'bg-gold text-forest rounded-br-sm'
                      : 'glass-light rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="divider-gold my-3" />
      <div className="flex items-center gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="和全世界的农场主聊聊…"
          className="flex-1 rounded-full bg-black/25 border border-white/10 focus:border-gold/60 outline-none px-4 py-2.5 text-sm placeholder:text-white/40"
        />
        <button
          onClick={submit}
          disabled={!text.trim()}
          className="rounded-full bg-gold text-forest px-4 py-2.5 font-bold text-sm flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110"
        >
          <Send size={14} />
          发送
        </button>
      </div>
    </div>
  );
}
