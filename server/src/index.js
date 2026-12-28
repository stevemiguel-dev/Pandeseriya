// Pandeseriya multiplayer: one shared Bayan room. Positions live in memory only.
import { DurableObject } from 'cloudflare:workers';

const MAX_PLAYERS = 20;
const MAX_PER_SECOND = 20; // extra messages are ignored
const FLOOD = 100; // this many in one second gets you disconnected
const JOIN_TIMEOUT = 10000; // ms to send "join" after connecting
const BOUNDS = { minx: 87, maxx: 113, minz: -8, maxz: 9 }; // the bayan grid in js/layout.js
const COLORS = ['skin', 'shirt', 'pants', 'hair', 'apron', 'cap'];
const STYLES = ['baker', 'short', 'bun', 'pony', 'long', 'cap'];

// ---------- the front door ----------
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/') return new Response('Pandeseriya multiplayer server is running.');
    if (pathname !== '/room/bayan') return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (!allowed(request.headers.get('Origin'), env)) return new Response('Origin not allowed', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName('bayan')).fetch(request);
  },
};

function allowed(origin, env) {
  if (!origin) return true; // not a browser
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return (env.ALLOWED_ORIGINS || '').split(',').includes(origin);
}

// ---------- checking what players send ----------
const within = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;

function readPosition(m) {
  if (!within(m.x, BOUNDS.minx, BOUNDS.maxx) || !within(m.z, BOUNDS.minz, BOUNDS.maxz) || !Number.isFinite(m.ry)) return null;
  return { x: m.x, z: m.z, ry: Math.atan2(Math.sin(m.ry), Math.cos(m.ry)), moving: m.moving === true };
}

function readLook(look) {
  if (!look || !STYLES.includes(look.style)) return null;
  const clean = { style: look.style };
  for (const key of COLORS) {
    const c = look[key];
    if (c === undefined && (key === 'apron' || key === 'cap')) continue;
    if (!Number.isInteger(c) || !within(c, 0, 0xffffff)) return null;
    clean[key] = c;
  }
  return clean;
}

// ---------- the room ----------
export class BayanRoom extends DurableObject {
  fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    const reply = new Response(null, { status: 101, webSocket: client });

    // Drop connections that never joined, so they can't hold a seat.
    const now = Date.now();
    let taken = 0;
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState !== 1) continue;
      const p = ws.deserializeAttachment();
      if (!p.player && now - p.opened > JOIN_TIMEOUT) ws.close(4001, 'join timeout');
      else taken++;
    }

    if (taken >= MAX_PLAYERS) { // turn them away without giving them a seat
      server.accept();
      server.send(JSON.stringify({ type: 'full' }));
      server.close(4000, 'room full');
      return reply;
    }

    this.ctx.acceptWebSocket(server); // lets the room sleep when nobody is talking
    server.serializeAttachment({ id: crypto.randomUUID(), opened: now, second: now, count: 0, player: null });
    return reply;
  }

  webSocketMessage(ws, data) {
    if (ws.readyState !== 1) return;
    const me = ws.deserializeAttachment();

    const now = Date.now();
    if (now - me.second >= 1000) { me.second = now; me.count = 0; }
    me.count++;
    ws.serializeAttachment(me);
    if (me.count > FLOOD) return this.drop(ws, 4002, 'too many messages');
    if (me.count > MAX_PER_SECOND) return;

    if (typeof data !== 'string' || data.length > 1000) return;
    let m;
    try { m = JSON.parse(data); } catch { return; }
    if (!m) return;

    if (m.type === 'join' && !me.player) {
      const pos = readPosition(m), look = readLook(m.look);
      if (!pos || !look) return this.drop(ws, 4003, 'bad join');
      const players = this.others(ws).map(([, p]) => ({ id: p.id, look: p.player.look, ...p.player.pos }));
      me.player = { look, pos };
      ws.serializeAttachment(me);
      this.send(ws, { type: 'welcome', id: me.id, players });
      this.broadcast(ws, { type: 'join', id: me.id, look, ...pos });
    } else if (m.type === 'move' && me.player) {
      const pos = readPosition(m);
      if (!pos) return;
      me.player.pos = pos;
      ws.serializeAttachment(me);
      this.broadcast(ws, { type: 'move', id: me.id, ...pos });
    } else if (m.type === 'look' && me.player) {
      const look = readLook(m.look);
      if (!look) return;
      me.player.look = look;
      ws.serializeAttachment(me);
      this.broadcast(ws, { type: 'look', id: me.id, look });
    }
  }

  webSocketClose(ws) { this.drop(ws, 1000, 'bye'); }
  webSocketError(ws) { this.drop(ws, 1011, 'error'); }

  // Tell everyone once that a player left, then close.
  drop(ws, code, reason) {
    const me = ws.deserializeAttachment();
    if (me.player) {
      me.player = null;
      ws.serializeAttachment(me);
      this.broadcast(ws, { type: 'leave', id: me.id });
    }
    try { ws.close(code, reason); } catch { /* already closed */ }
  }

  // Every joined player except this one.
  others(ws) {
    return this.ctx.getWebSockets()
      .filter(o => o !== ws && o.readyState === 1)
      .map(o => [o, o.deserializeAttachment()])
      .filter(([, p]) => p.player);
  }

  send(ws, message) {
    try { ws.send(JSON.stringify(message)); } catch { /* it is leaving */ }
  }

  broadcast(from, message) {
    for (const [ws] of this.others(from)) this.send(ws, message);
  }
}
