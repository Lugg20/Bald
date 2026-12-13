// Teste headless da lógica do servidor (sem rede): lobby, infecção, tiro, barricada, vitória, reconexão.
const assert = require('assert'), C = require('../config'), { Room } = require('../server/room');
const io = { to: () => ({ emit() {}, volatile: { emit() {} } }) };
const r = new Room(io, 'T', true); clearInterval(r.iv);
const ps = [1, 2, 3, 4].map(i => r.add('s' + i, 'P' + i, i));
const step = s => { for (let i = 0; i < s * C.TICK; i++) r.step(1 / C.TICK); };
step(C.LOBBY_COUNTDOWN + 1); assert.equal(r.state, 'playing', 'deve iniciar a partida');
let Z = ps.filter(p => p.role === 'z'), H = ps.filter(p => p.role === 'h');
assert.equal(Z.length, 1); assert.equal(H.length, 3);
step(C.GRACE + 1);
// tiro
const s = H[1]; Object.assign(s, r.free(80)); s.ammo = 6; r.shoot(s, 0); assert.equal(s.ammo, 5); assert.equal(r.bullets.length, 1);
// barricada
s.wood = 2; r.build(s, 0); assert.equal(r.bars.length, 1, 'barricada criada'); assert.equal(s.wood, 1);
// infecção
const z = Z[0], h = H[0]; z.x = h.x + 10; z.y = h.y; z.stun = 0;
step(1); assert(h.inf !== null || h.role === 'z', 'infecção iniciada');
step(C.INFECT_TIME + 1); assert.equal(h.role, 'z', 'humano virou zumbi');
// humanos não somem; infectar todos => zumbis vencem
for (const p of ps) if (p.role === 'h') { p.x = z.x + 5; p.y = z.y; }
step(C.INFECT_TIME + 2); assert.equal(r.state, 'ended'); assert.equal(r.winner, 'z');
step(C.END_SECONDS + 1); assert(['lobby','countdown'].includes(r.state),'reinicio automatico'); assert(ps.every(p => p.role === 'h'));
// desconexão/reconexão e saída
ps[0].disc = true; r.remove(ps[1]); assert.equal(r.players.size, 3);
// tempo esgotado => humanos vencem
const r2 = new Room(io, 'T2', true); clearInterval(r2.iv); const q = [1, 2, 3].map(i => r2.add('x' + i, 'Q' + i, 0));
for (let i = 0; i < C.TICK * (C.LOBBY_COUNTDOWN + 1); i++) r2.step(1 / C.TICK);
for (const p of q) p.x = p.role === 'z' ? 100 : 3000, p.y = 100;
for (let i = 0; i < C.TICK * (C.ROUND_SECONDS + 2); i++) r2.step(1 / C.TICK);
assert(r2.state === 'ended' && r2.winner === 'h', 'humanos vencem por tempo');
// modo solo: 1 humano + 1 bot completam uma rodada sozinhos
const r3 = new Room(io, 'T3', true); clearInterval(r3.iv); r3.solo = true; r3.add('h1', 'Eu', 0); r3.addBot();
let ended = false; for (let i = 0; i < C.TICK * (C.LOBBY_COUNTDOWN + C.ROUND_SECONDS + 5); i++) { r3.step(1 / C.TICK); if (r3.state === 'ended') ended = true; }
assert(ended, 'rodada solo com bot termina');
console.log('OK: todos os testes passaram');
