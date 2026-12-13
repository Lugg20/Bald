// Mapa determinístico (mesma seed = mesmo mapa). Enviado ao cliente ao entrar.
// solids: [tipo,x,y,w,h,extra]  tipo 0=cerca 1=tronco 2=carro 3=parede 4=caixa
// hides:  [x,y,w,h,tipo]        tipo 0=arbusto 1=interior de casa
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

class Grid {
  constructor(solids, cs = 200) { this.cs = cs; this.c = new Map(); for (const s of solids) this.add(s); }
  add(s) {
    const cs = this.cs;
    for (let gx = Math.floor(s[1] / cs); gx <= Math.floor((s[1] + s[3]) / cs); gx++)
      for (let gy = Math.floor(s[2] / cs); gy <= Math.floor((s[2] + s[4]) / cs); gy++) {
        const k = gx * 1000 + gy; let a = this.c.get(k); if (!a) this.c.set(k, a = []); a.push(s);
      }
  }
  query(x, y, r) {
    const cs = this.cs, out = [];
    for (let gx = Math.floor((x - r) / cs); gx <= Math.floor((x + r) / cs); gx++)
      for (let gy = Math.floor((y - r) / cs); gy <= Math.floor((y + r) / cs); gy++) {
        const a = this.c.get(gx * 1000 + gy); if (a) for (const s of a) out.push(s);
      }
    return out;
  }
}

// empurra o círculo p (raio R) para fora do retângulo; true se houve colisão
function pushOut(p, rx, ry, rw, rh, R) {
  const cx = Math.max(rx, Math.min(p.x, rx + rw)), cy = Math.max(ry, Math.min(p.y, ry + rh));
  const dx = p.x - cx, dy = p.y - cy, d2 = dx * dx + dy * dy;
  if (d2 >= R * R) return false;
  if (d2 === 0) {
    const l = p.x - rx, r = rx + rw - p.x, t = p.y - ry, b = ry + rh - p.y, m = Math.min(l, r, t, b);
    if (m === l) p.x = rx - R; else if (m === r) p.x = rx + rw + R; else if (m === t) p.y = ry - R; else p.y = ry + rh + R;
    return true;
  }
  const d = Math.sqrt(d2), k = (R - d) / d; p.x += dx * k; p.y += dy * k; return true;
}

function build(W) {
  const R = rng(1337), solids = [], hides = [], roads = [], ROAD = 130, L = [800, 1600, 2400], taken = [];
  const ed = [0, ...L, W], rd = p => [Math.round(p[0]), Math.round(p[1])];
  for (const c of L) roads.push([0, c - 65, W, ROAD], [c - 65, 0, ROAD, W]);
  const hit = (x, y, w, h, m) => taken.some(t => x < t[0] + t[2] + m && x + w + m > t[0] && y < t[1] + t[3] + m && y + h + m > t[1]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x0 = i ? ed[i] + 75 : 50, x1 = i < 3 ? ed[i + 1] - 75 : W - 50;
    const y0 = j ? ed[j] + 75 : 50, y1 = j < 3 ? ed[j + 1] - 75 : W - 50;
    const put = (w, h, m = 24) => {
      for (let k = 0; k < 30; k++) {
        const x = x0 + R() * (x1 - x0 - w), y = y0 + R() * (y1 - y0 - h);
        if (!hit(x, y, w, h, m)) { taken.push([x, y, w, h]); return rd([x, y]); }
      } return null;
    };
    for (let n = 0, nh = R() < 0.6 ? 2 : 1; n < nh; n++) {
      const w = Math.round(210 + R() * 80), h = Math.round(170 + R() * 60), p = put(w, h, 40); if (!p) continue;
      const [x, y] = p, t = 16, dx = Math.round(t + 10 + R() * (w - 2 * t - 90));
      solids.push([3, x, y, w, t, 0], [3, x, y, t, h, 0], [3, x + w - t, y, t, h, 0], [3, x, y + h - t, dx, t, 0], [3, x + dx + 70, y + h - t, w - dx - 70, t, 0]);
      hides.push([x + t, y + t, w - 2 * t, h - 2 * t, 1]);
    }
    for (let n = 0; n < 7; n++) { const p = put(30, 30, 30); if (p) solids.push([1, p[0], p[1], 30, 30, 0]); }
    for (let n = 0; n < 2; n++) { const hz = R() < .5, w = hz ? 96 : 48, h = hz ? 48 : 96, p = put(w, h, 30); if (p) solids.push([2, p[0], p[1], w, h, Math.floor(R() * 6)]); }
    for (let n = 0; n < 2; n++) { const hz = R() < .5, w = hz ? 170 : 14, h = hz ? 14 : 170, p = put(w, h, 30); if (p) solids.push([0, p[0], p[1], w, h, 0]); }
    for (let n = 0; n < 4; n++) { const p = put(36, 36, 20); if (p) solids.push([4, p[0], p[1], 36, 36, 0]); }
    for (let n = 0; n < 5; n++) { const p = put(80, 80, 10); if (p) hides.push([p[0], p[1], 80, 80, 0]); }
  }
  for (let k = 0; k < 12; k++) { // carros abandonados nas ruas
    const c = L[Math.floor(R() * 3)], a = Math.round(120 + R() * (W - 240));
    if (L.some(l => Math.abs(a - l) < 130)) continue;
    const side = R() < .5 ? -62 : 14;
    if (R() < .5) solids.push([2, a, c + side, 96, 48, Math.floor(R() * 6)]); else solids.push([2, c + side, a, 48, 96, Math.floor(R() * 6)]);
  }
  return { W, solids, hides, roads };
}
module.exports = { build, Grid, pushOut };
