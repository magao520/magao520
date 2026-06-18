import type { WSMessage, CropType } from '../shared/types';
import { useGameStore } from '../store/gameStore';

let ws: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let nameOnFile = '';

function onMessage(evt: MessageEvent) {
  let msg: WSMessage;
  try {
    msg = JSON.parse(evt.data);
  } catch {
    return;
  }
  const store = useGameStore.getState();
  switch (msg.type) {
    case 'WELCOME': {
      store.setMe(msg.player);
      store.setPlayers(msg.players);
      store.setChat(msg.chatHistory);
      break;
    }
    case 'PLAYER_LIST': {
      store.setPlayers(msg.players);
      break;
    }
    case 'PLAYER_UPDATE': {
      store.mergePlayer(msg.player);
      break;
    }
    case 'PLOT_UPDATE': {
      store.mergePlot(msg.plot);
      break;
    }
    case 'CHAT_MSG': {
      store.appendChat(msg.message);
      break;
    }
    case 'HARVEST_RESULT': {
      const me = useGameStore.getState().me;
      if (me && msg.playerId === me.id) {
        store.pushToast(`🌾 收获成功！+${msg.reward} 金币 +${msg.exp} 经验`, 'success');
        store.setHarvestFlash({ plotId: msg.plot.id, cropType: msg.cropType });
        setTimeout(() => store.setHarvestFlash(null), 1200);
      }
      break;
    }
    case 'FARM_VIEW': {
      store.setViewingPlayerId(msg.owner.id);
      const prev = store.getState().players;
      const map = new Map(prev.map((p) => [p.id, p]));
      map.set(msg.owner.id, msg.owner);
      store.setPlayers(Array.from(map.values()));
      break;
    }
    case 'SHOP_RESULT': {
      if (msg.success && msg.player) {
        store.mergePlayer(msg.player);
        store.pushToast('交易完成', 'success');
      } else {
        store.pushToast(msg.message || '交易失败', 'warn');
      }
      break;
    }
    case 'ERROR': {
      store.pushToast(msg.message, 'warn');
      break;
    }
    default:
      break;
  }
}

function connect() {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = `${proto}//${window.location.host}/ws`;
  ws = new WebSocket(url);
  ws.addEventListener('open', () => {
    if (nameOnFile) send({ type: 'HELLO', name: nameOnFile });
  });
  ws.addEventListener('message', onMessage);
  ws.addEventListener('close', () => {
    if (reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, 1500);
  });
  ws.addEventListener('error', () => {
    try {
      ws?.close();
    } catch {
      /* ignore */
    }
  });
  setInterval(() => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'PING', t: Date.now() }));
    }
  }, 15000);
}

export function initWS(name: string) {
  nameOnFile = name;
  if (!ws || ws.readyState === WebSocket.CLOSED) {
    connect();
  } else if (ws.readyState === WebSocket.OPEN) {
    send({ type: 'HELLO', name });
  }
}

export function send(msg: WSMessage) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export function sendChat(text: string) {
  send({ type: 'CHAT', text });
}

export function sendPlant(plotId: string, cropType: CropType) {
  send({ type: 'PLOT_PLANT', plotId, cropType });
}

export function sendHarvest(plotId: string) {
  send({ type: 'PLOT_HARVEST', plotId });
}

export function sendVisit(targetId: string) {
  send({ type: 'VISIT', targetId });
}

export function sendShopBuy(cropType: CropType, quantity: number = 1) {
  send({ type: 'SHOP_BUY', cropType, quantity });
}

export function sendShopSell(cropType: CropType, quantity: number = 1) {
  send({ type: 'SHOP_SELL', cropType, quantity });
}
