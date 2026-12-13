// Lógica autoritativa de uma sala: o servidor decide movimento, infecção, tiros e resultado.
const C = require('../config');
const { build, Grid, pushOut } = require('./map');
const MAP = build(C.WORLD), GRID = new Grid(MAP.solids);
const rr = (a, b) => a + Math.random() * (b - a), rd = Math.round;
const clean = n => String(n || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 14) || 'Careca';
const inRect = (x, y, r) => x >= r[1] && x <= r[1] + r[3] && y >= r[2] && y <= r[2] + r[4];
const circRect = (x, y, R, r) => { const cx = Math.max(r[1], Math.min(x, r[1] + r[3])), cy = Math.max(r[2], Math.min(y, r[2] + r[4])); return (x - cx) ** 2 + (y - cy) ** 2 < R * R; };
const STC = { lobby: 0, countdown: 1, playing: 2, ended: 3 };
const R_ = 16; // raio dos jogadores

class Room {
  constructor(io, code, priv) {
    Object.assign(this, { io, code, priv, players: new Map(), bars: [], bullets: [], items: [], state: 'lobby', timer: 0, grace: 0, winner: null, tick: 0, nid: 1 });
    this.iv = setInterval(() => this.step(1 / C.TICK), 1000 / C.TICK);
  }
  emit(e, d) { this.io.to(this.code).emit(e, d); }
  msg(t, c = 'sys') { this.emit('msg', { t, c }); }
  roster() { this.emit('roster', [...this.players.values()].map(p => [p.id, p.name, p.skin])); }
  free(r = 16) {
    for (let k = 0; k < 60; k++) {
      const x = rr(80, C.WORLD - 80), y = rr(80, C.WORLD - 80);
      if (!GRID.query(x, y, r + 4).some(s => circRect(x, y, r + 4, s))) return { x, y };
    }
    return { x: 1600, y: 1600 };
  }
  reset(p) { Object.assign(p, this.free(), { role: 'h', a: 0, sta: 100, exh: false, ammo: 6, wood: 2, inf: null, by: '', stun: 0, hid: false, mv: false, spr: false, cd: 0, bcd: 0 }); }

  add(sid, name, skin) {
    const sk = skin | 0;
    const p = { id: this.nid++, sid, token: Math.random().toString(36).slice(2) + Date.now().toString(36), name: clean(name), skin: sk >= 0 && sk < 8 ? sk : 0, disc: false, dt: null, in: { mx: 0, my: 0, a: 0, s: 0 } };
    this.reset(p);
    if (this.state === 'playing' || this.state === 'ended') p.role = 's'; // entra como espectador até a próxima rodada
    this.players.set(p.id, p); this.roster(); this.msg(p.name + ' entrou');
    return p;
  }
  remove(p) {
    if (!this.players.has(p.id)) return;
    clearTimeout(p.dt); this.players.delete(p.id); this.roster(); this.msg(p.name + ' saiu');
  }

  // ---------- Bots (modo solo) ----------
  addBot() {
    const names = ['Bot Careca', 'Bot Zeca', 'Bot Lisa', 'Bot Tonho', 'Bot Mimi'];
    const p = { id: this.nid++, sid: null, token: '', name: names[this.nid % names.length], skin: Math.floor(Math.random() * 8), disc: false, dt: null, bot: true, in: { mx: 0, my: 0, a: 0, s: 0 } };
    this.reset(p); this.players.set(p.id, p); this.roster(); return p;
  }
  ai(p, dt) {
    if ((p.think = (p.think || 0) - dt) > 0) return;
    p.think = .1; const i = p.in, act = this.state === 'playing', P = [...this.players.values()];
    let tx = null, ty = null, flee = false, aim = null; i.s = 0;
    const near = (role, max, hid) => { let b = null, bd = max * max; for (const q of P) if (q.role === role && q !== p) { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (hid && q.hid && d > 3600) continue; if (d < bd) { bd = d; b = q; } } return b ? { q: b, d: Math.sqrt(bd) } : null; };
    if (p.role === 'z') { const t = near('h', 4000, true); if (t) { tx = t.q.x; ty = t.q.y; } }
    else if (p.role === 'h') {
      const z = act && near('z', 380);
      if (z) {
        flee = true; tx = p.x - (z.q.x - p.x); ty = p.y - (z.q.y - p.y); i.s = z.d < 230 ? 1 : 0;
        const ang = Math.atan2(z.q.y - p.y, z.q.x - p.x);
        if (z.d < 170 && p.wood > 0 && p.bcd <= 0) this.build(p, ang);
        else if (z.d < 430 && p.ammo > 0 && z.q.stun <= 0) { this.shoot(p, ang); aim = ang; }
      } else if (act && (p.ammo < 10 || p.wood < 4)) {
        let b = null, bd = 700 * 700; for (const it of this.items) { const d = (it.x - p.x) ** 2 + (it.y - p.y) ** 2; if (d < bd && it.t !== 2) { bd = d; b = it; } }
        if (b) { tx = b.x; ty = b.y; }
      }
    }
    if (tx === null) { // vagar
      if (!p.wp || (p.wp.x - p.x) ** 2 + (p.wp.y - p.y) ** 2 < 3600 || (p.wt -= .1) <= 0) { p.wp = this.free(); p.wt = 8; }
      tx = p.wp.x; ty = p.wp.y;
    }
    if (p.mv && Math.hypot(p.x - (p.lx || 0), p.y - (p.ly || 0)) < 4) { p.stk = .8; p.sd = (Math.random() < .5 ? -1 : 1) * (1.1 + Math.random()); }
    p.lx = p.x; p.ly = p.y;
    let a = Math.atan2(ty - p.y, tx - p.x);
    if (p.stk > 0) { a += p.sd; p.stk -= .1; }
    i.mx = Math.cos(a); i.my = Math.sin(a); i.a = aim !== null ? aim : a;
    if (p.role === 'z' && p.stun > 0) i.s = 0;
  }

  step(dt) {
    this.tick++;
    const P = [...this.players.values()], conn = P.filter(p => !p.disc).length;
    switch (this.state) {
      case 'lobby': if (conn >= C.MIN_PLAYERS) { this.state = 'countdown'; this.timer = C.LOBBY_COUNTDOWN; } break;
      case 'countdown': if (conn < C.MIN_PLAYERS) this.state = 'lobby'; else if ((this.timer -= dt) <= 0) this.begin(P); break;
      case 'playing': this.timer -= dt; if (this.grace > 0) this.grace -= dt; this.rules(P, dt); break;
      case 'ended': if ((this.timer -= dt) <= 0) this.toLobby(P); break;
    }
    for (const p of this.players.values()) if (p.bot) this.ai(p, dt);
    for (const p of this.players.values()) { p.cd -= dt; p.bcd -= dt; this.move(p, dt); }
    this.bulletsStep(dt);
    this.bars = this.bars.filter(b => b.hp > 0);
    if (this.state === 'playing') { this.pickups(); if (this.tick % 60 === 0 && this.items.length < 30) this.spawnItem(); }
    if (this.tick % C.SNAP_EVERY === 0) this.snap([...this.players.values()]);
  }

  begin(P) {
    this.state = 'playing'; this.timer = C.ROUND_SECONDS; this.grace = C.GRACE; this.bars = []; this.bullets = []; this.items = []; this.winner = null;
    const A = P.filter(p => !p.disc);
    for (const p of P) if (p.disc) p.role = 's';
    for (const p of A) this.reset(p);
    const sh = A.slice().sort(() => Math.random() - .5), k = Math.max(1, Math.floor(A.length / 5));
    for (let i = 0; i < k; i++) {
      const z = sh[i]; z.role = 'z'; z.ammo = 0; z.wood = 0;
      for (let t = 0; t < 40; t++) { Object.assign(z, this.free()); if (A.every(h => h === z || h.role === 'z' || (h.x - z.x) ** 2 + (h.y - z.y) ** 2 > 900 * 900)) break; }
    }
    for (let i = 0; i < 28; i++) this.spawnItem();
    this.msg(`Rodada iniciada! ${k} zumbi(s) entre ${A.length} jogadores.`);
  }
  toLobby(P) {
    this.state = 'lobby'; this.bars = []; this.bullets = []; this.items = []; this.winner = null;
    for (const p of P) { if (p.disc) this.remove(p); else this.reset(p); }
  }
  end(w) { this.state = 'ended'; this.timer = C.END_SECONDS; this.winner = w; this.msg(w === 'z' ? 'Os zumbis venceram!' : 'Os humanos sobreviveram!'); }

  rules(P, dt) {
    if (P.filter(p => !p.disc).length < 2) return this.toLobby(P);
    const H = P.filter(p => p.role === 'h'), Z = P.filter(p => p.role === 'z');
    if (this.grace <= 0) for (const z of Z) if (z.stun <= 0 && !z.disc) for (const h of H) if (h.inf === null && (h.x - z.x) ** 2 + (h.y - z.y) ** 2 < 38 * 38) { h.inf = C.INFECT_TIME; h.by = z.name; }
    for (const h of H) if (h.inf !== null && (h.inf -= dt) <= 0) { h.role = 'z'; h.inf = null; h.stun = 1; h.ammo = 0; h.wood = 0; this.msg(`${h.name} foi infectado por ${h.by}!`, 'inf'); }
    const left = P.filter(p => p.role === 'h');
    if (!left.length) return this.end('z');
    if (!P.some(p => p.role === 'z')) { const c = left[Math.floor(Math.random() * left.length)]; c.role = 'z'; c.inf = null; this.msg(`${c.name} virou zumbi (a partida ficou sem zumbis)`, 'inf'); }
    if (this.timer <= 0) this.end('h');
  }

  move(p, dt) {
    if (p.role === 's') return;
    const i = p.in; let mx = p.disc ? 0 : i.mx, my = p.disc ? 0 : i.my; const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    let sp = p.role === 'z' ? C.ZOMBIE_SPEED : C.HUMAN_SPEED; p.spr = false;
    if (p.role === 'h') {
      if (i.s && !p.exh && p.sta > 0 && m > .1) { sp = C.HUMAN_SPRINT; p.sta = Math.max(0, p.sta - 35 * dt); p.spr = true; if (p.sta <= 0) p.exh = true; }
      else { p.sta = Math.min(100, p.sta + (m > .1 ? 12 : 22) * dt); if (p.exh && p.sta >= 25) p.exh = false; }
      if (p.inf !== null) sp *= .6;
    }
    if (p.stun > 0) { p.stun -= dt; sp *= .35; }
    if (p.role === 'z' && this.state === 'playing' && this.grace > 0) sp = 0;
    if (!p.disc && isFinite(i.a)) p.a = i.a;
    p.x += mx * sp * dt; p.y += my * sp * dt; p.mv = m > .1 && sp > 0;
    this.collide(p);
    if (this.tick % 3 === 0) p.hid = MAP.hides.some(h => p.x > h[0] && p.x < h[0] + h[2] && p.y > h[1] && p.y < h[1] + h[3]);
  }
  collide(p) {
    p.x = Math.max(R_, Math.min(C.WORLD - R_, p.x)); p.y = Math.max(R_, Math.min(C.WORLD - R_, p.y));
    for (const s of GRID.query(p.x, p.y, R_)) pushOut(p, s[1], s[2], s[3], s[4], R_);
    const atk = p.role === 'z' && this.state === 'playing' && this.grace <= 0 && p.stun <= 0;
    for (const b of this.bars) if (pushOut(p, b.x, b.y, b.w, b.h, R_) && atk) b.hp -= 40 / C.TICK;
    p.x = Math.max(R_, Math.min(C.WORLD - R_, p.x)); p.y = Math.max(R_, Math.min(C.WORLD - R_, p.y));
  }

  shoot(p, a) {
    if (this.state !== 'playing' || p.role !== 'h' || p.ammo < 1 || p.cd > 0 || !isFinite(a)) return;
    p.cd = .33; p.ammo--; p.a = a;
    this.bullets.push({ x: p.x + Math.cos(a) * 22, y: p.y + Math.sin(a) * 22, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, l: .75 });
  }
  build(p, a) {
    if (this.state !== 'playing' || p.role !== 'h' || p.wood < 1 || p.bcd > 0 || this.bars.length >= 40 || !isFinite(a)) return;
    const hz = Math.abs(Math.sin(a)) > Math.abs(Math.cos(a)), w = hz ? 72 : 16, h = hz ? 16 : 72;
    const cx = p.x + Math.cos(a) * 44, cy = p.y + Math.sin(a) * 44, x = cx - w / 2, y = cy - h / 2;
    const ov = r => x < r[1] + r[3] && x + w > r[1] && y < r[2] + r[4] && y + h > r[2];
    if (cx < 20 || cy < 20 || cx > C.WORLD - 20 || cy > C.WORLD - 20) return;
    if (GRID.query(cx, cy, 50).some(ov) || this.bars.some(b => ov([0, b.x, b.y, b.w, b.h]))) return;
    for (const q of this.players.values()) if (q.role !== 's' && circRect(q.x, q.y, 20, [0, x, y, w, h])) return;
    p.wood--; p.bcd = .5; this.bars.push({ id: this.nid++, x, y, w, h, hp: 120 });
  }
  bulletsStep(dt) {
    if (!this.bullets.length) return;
    const Z = [...this.players.values()].filter(p => p.role === 'z');
    this.bullets = this.bullets.filter(b => {
      if ((b.l -= dt) <= 0) return false;
      for (let s = 0; s < 2; s++) {
        b.x += b.vx * dt / 2; b.y += b.vy * dt / 2;
        if (GRID.query(b.x, b.y, 2).some(r => inRect(b.x, b.y, r)) || this.bars.some(q => inRect(b.x, b.y, [0, q.x, q.y, q.w, q.h]))) return false;
        for (const z of Z) if ((z.x - b.x) ** 2 + (z.y - b.y) ** 2 < 400) {
          z.stun = C.STUN_TIME; const m = Math.hypot(b.vx, b.vy); z.x += b.vx / m * 28; z.y += b.vy / m * 28; this.collide(z); return false;
        }
      }
      return true;
    });
  }
  spawnItem() { const t = Math.random(); this.items.push({ id: this.nid++, t: t < .45 ? 0 : t < .88 ? 1 : 2, ...this.free(12) }); }
  pickups() {
    if (!this.items.length) return;
    const gone = new Set();
    for (const p of this.players.values()) if (p.role === 'h') for (const it of this.items) {
      if (gone.has(it.id) || (p.x - it.x) ** 2 + (p.y - it.y) ** 2 > 28 * 28) continue;
      if (it.t === 0 && p.ammo < 30) p.ammo = Math.min(30, p.ammo + 8);
      else if (it.t === 1 && p.wood < 9) p.wood = Math.min(9, p.wood + 2);
      else if (it.t === 2 && p.inf !== null) p.inf = null; // antídoto só funciona se estiver infectado
      else continue;
      gone.add(it.id);
    }
    if (gone.size) this.items = this.items.filter(i => !gone.has(i.id));
  }

  snap(P) {
    const hn = P.filter(p => p.role === 'h').length, zn = P.filter(p => p.role === 'z').length;
    const base = { s: STC[this.state], tl: Math.max(0, Math.ceil(this.timer)), g: Math.max(0, Math.ceil(this.grace)), h: hn, z: zn, w: this.winner, n: P.length };
    const camDef = P.find(p => p.role === 'h' && !p.disc);
    for (const p of P) {
      if (p.disc || p.bot) continue;
      const cm = p.role === 's' ? (camDef || p) : p, ok = (x, y) => Math.abs(x - cm.x) < 980 && Math.abs(y - cm.y) < 720;
      const pl = [];
      for (const q of P) {
        if (q.role === 's' || !ok(q.x, q.y)) continue;
        if (q !== p && q.hid && q.role === 'h' && p.role === 'z' && (q.x - p.x) ** 2 + (q.y - p.y) ** 2 > 3600) continue; // escondido
        pl.push([q.id, rd(q.x), rd(q.y), +q.a.toFixed(2), q.role === 'z' ? 1 : 0, (q.inf !== null ? 1 : 0) | (q.stun > 0 ? 2 : 0) | (q.spr ? 4 : 0) | (q.mv ? 8 : 0) | (q.hid ? 16 : 0)]);
      }
      this.io.to(p.sid).volatile.emit('s', {
        ...base, cam: cm.id,
        y: { r: p.role === 'h' ? 0 : p.role === 'z' ? 1 : 2, a: p.ammo, w: p.wood, st: rd(p.sta), i: p.inf === null ? 0 : +p.inf.toFixed(2) },
        p: pl,
        b: this.bullets.filter(b => ok(b.x, b.y)).map(b => [rd(b.x), rd(b.y)]),
        br: this.bars.filter(b => ok(b.x, b.y)).map(b => [b.id, rd(b.x), rd(b.y), b.w, b.h, rd(b.hp)]),
        it: this.items.filter(i => ok(i.x, i.y)).map(i => [i.id, i.t, rd(i.x), rd(i.y)]),
      });
    }
  }
}
module.exports = { Room, MAP };
