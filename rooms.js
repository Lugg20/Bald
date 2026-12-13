// Gerenciador de salas: matchmaking público, salas privadas por código, reconexão por token.
const C = require('../config');
const { Room, MAP } = require('./room');
const rooms = new Map(), tokens = new Map();
const busy = r => r.state === 'playing' || r.state === 'ended';
const num = (v, a, b) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; };
const rand = () => { let s; do s = Math.random().toString(36).slice(2, 6).toUpperCase(); while (rooms.has(s)); return s; };
const mk = (io, code, priv) => { const r = new Room(io, code, priv); rooms.set(code, r); return r; };
const ctx = sock => { const d = sock.data; if (!d || !d.room) return null; const room = rooms.get(d.room), p = room && room.players.get(d.pid); return p ? { room, p } : null; };
function drop(room) { if (![...room.players.values()].some(p => !p.bot)) { clearInterval(room.iv); rooms.delete(room.code); } }

function join(io, sock, d) {
  if (ctx(sock)) leave(sock, true);
  let room, p;
  const tk = d.token && tokens.get(String(d.token));
  if (tk && rooms.get(tk.room) && rooms.get(tk.room).players.get(tk.pid)) { // reconexão
    room = rooms.get(tk.room); p = room.players.get(tk.pid); clearTimeout(p.dt); p.disc = false; p.sid = sock.id;
  } else {
    if (d.bots) { room = mk(io, 'S' + rand(), true); room.solo = true; }
    const code = String(d.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (room) { /* sala solo já criada */ }
    else if (code) room = rooms.get(code) || mk(io, code, true);
    else room = [...rooms.values()].filter(r => !r.priv && r.players.size < C.MAX_PLAYERS)
      .sort((a, b) => busy(a) - busy(b) || b.players.size - a.players.size)[0] || mk(io, rand(), false);
    if (room.players.size >= C.MAX_PLAYERS) return sock.emit('err', 'Sala cheia');
    p = room.add(sock.id, d.name, d.skin); tokens.set(p.token, { room: room.code, pid: p.id });
    if (room.solo && !room.hasBot) { room.hasBot = true; room.addBot(); }
  }
  sock.join(room.code); sock.data = { room: room.code, pid: p.id };
  sock.emit('joined', { id: p.id, token: p.token, room: room.code, priv: room.priv, solo: !!room.solo, map: MAP, cfg: { round: C.ROUND_SECONDS, min: C.MIN_PLAYERS, infect: C.INFECT_TIME } });
  room.roster();
}
function leave(sock, now) {
  const x = ctx(sock); if (!x) return;
  const { room, p } = x;
  if (!now && p.sid !== sock.id) return; // socket antigo após reconexão
  if (now) { room.remove(p); tokens.delete(p.token); sock.leave(room.code); sock.data = null; drop(room); return; }
  p.disc = true; p.in = { mx: 0, my: 0, a: p.a, s: 0 };
  p.dt = setTimeout(() => { room.remove(p); tokens.delete(p.token); drop(room); }, C.RECONNECT_MS);
}
function input(sock, d) {
  const x = ctx(sock); if (!x || !d) return;
  x.p.in = { mx: num(d.mx, -1, 1), my: num(d.my, -1, 1), a: +d.a, s: d.s ? 1 : 0 };
}
function act(sock, kind, a) { const x = ctx(sock); if (x) x.room[kind](x.p, +a); }
module.exports = { join, leave, input, act };
