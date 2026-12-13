// Desenho 2D: personagens carecas, mapa, itens, barricadas. Tudo vetorial (sem imagens) para rodar leve.
const SKINS = [
  { skin: '#f5cba7', shirt: '#e74c3c', acc: 0 }, { skin: '#e0ac69', shirt: '#3498db', acc: 1 },
  { skin: '#8d5524', shirt: '#f1c40f', acc: 2 }, { skin: '#ffdbac', shirt: '#9b59b6', acc: 3 },
  { skin: '#c68642', shirt: '#2ecc71', acc: 4 }, { skin: '#f1c27d', shirt: '#e67e22', acc: 5 },
  { skin: '#6b4423', shirt: '#ecf0f1', acc: 1 }, { skin: '#ffe0bd', shirt: '#1abc9c', acc: 2 },
];
const CARS = ['#e74c3c', '#3498db', '#f1c40f', '#ecf0f1', '#9b59b6', '#e67e22'], TAU = 6.2832;
const vis = (v, x, y, w, h) => x < v.x + v.w && x + w > v.x && y < v.y + v.h && y + h > v.y;

const R = {
  char(c, x, y, a, o) {
    const S = SKINS[o.skin || 0], z = !!o.z, t = o.t || 0, w = o.mv ? Math.sin(t * 14) : 0, hx = 3;
    c.save(); c.translate(x, y); if (o.sc) c.scale(o.sc, o.sc);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 4, 17, 13, 0, 0, TAU); c.fill();
    c.rotate(a); c.lineWidth = 1.5; c.strokeStyle = 'rgba(0,0,0,.35)';
    c.fillStyle = z ? '#7aa84f' : S.skin;
    for (const s of [-1, 1]) { c.beginPath(); c.arc(z ? 22 + w * s * 2 : 8 + w * 6 * s, s * (z ? 12 : 15), 6, 0, TAU); c.fill(); c.stroke(); }
    c.fillStyle = z ? '#55703a' : S.shirt; c.beginPath(); c.ellipse(0, 0, 10, 16, 0, 0, TAU); c.fill(); c.stroke();
    if (z) { c.fillStyle = '#8b1a1a'; c.fillRect(-4, -9, 6, 3); c.fillRect(-2, 5, 7, 3); }
    c.fillStyle = z ? '#8fbf5f' : S.skin;
    for (const s of [-1, 1]) { c.beginPath(); c.arc(hx - 1, s * 14, 3.5, 0, TAU); c.fill(); c.stroke(); }
    c.beginPath(); c.arc(hx, 0, 14, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(hx - 4, -5, 5, 3, -.6, 0, TAU); c.fill(); // brilho de careca
    for (const s of [-1, 1]) {
      c.fillStyle = z ? '#d63031' : '#fff'; c.beginPath(); c.arc(hx + 8, s * 5, 3.2, 0, TAU); c.fill();
      if (!z) { c.fillStyle = '#222'; c.beginPath(); c.arc(hx + 9.2, s * 5, 1.5, 0, TAU); c.fill(); }
    }
    if (z) { c.fillStyle = '#3a0d0d'; c.beginPath(); c.ellipse(hx + 11, 0, 2, 4, 0, 0, TAU); c.fill(); }
    else {
      const k = S.acc; c.lineWidth = 2;
      if (k === 1) { c.fillStyle = '#2c3e50'; c.beginPath(); c.arc(hx, 0, 14, 1.57, 4.71); c.fill(); c.beginPath(); c.ellipse(hx + 13, 0, 5, 8, 0, 0, TAU); c.fill(); }
      else if (k === 2) { c.fillStyle = '#111'; c.fillRect(hx + 5, -8, 7, 16); }
      else if (k === 3) { c.fillStyle = '#f1c40f'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 11; c.lineTo(hx + Math.cos(i * .6283) * r, Math.sin(i * .6283) * r); } c.closePath(); c.fill(); c.stroke(); }
      else if (k === 4) { c.strokeStyle = '#e74c3c'; c.lineWidth = 3; c.beginPath(); c.arc(hx, 0, 11, 0, TAU); c.stroke(); }
      else if (k === 5) { c.strokeStyle = '#222'; c.beginPath(); c.moveTo(hx, 0); c.quadraticCurveTo(hx - 6, -6, hx - 10, -2); c.stroke(); } // um único fio de cabelo
    }
    c.restore();
    if (o.inf) { c.fillStyle = `rgba(80,255,80,${.25 + .2 * Math.sin(t * 10)})`; c.beginPath(); c.arc(x, y, 24, 0, TAU); c.fill(); }
    if (o.stun) { c.fillStyle = '#ffd43b'; for (let i = 0; i < 3; i++) { const q = t * 5 + i * 2.09; c.beginPath(); c.arc(x + Math.cos(q) * 14, y - 22 + Math.sin(q) * 4, 3, 0, TAU); c.fill(); } }
  },
  name(c, x, y, s, col) {
    c.font = 'bold 12px system-ui,sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.8)';
    c.strokeText(s, x, y - 26); c.fillStyle = col; c.fillText(s, x, y - 26);
  },
  ground(c, v, m) {
    const W = m.W; c.fillStyle = '#1b1f24'; c.fillRect(v.x, v.y, v.w, v.h);
    c.fillStyle = '#6fb34a'; c.fillRect(0, 0, W, W);
    const T = 200; c.fillStyle = '#78bd52';
    for (let gx = Math.max(0, Math.floor(v.x / T)); gx <= Math.min(W / T - 1, (v.x + v.w) / T); gx++)
      for (let gy = Math.max(0, Math.floor(v.y / T)); gy <= Math.min(W / T - 1, (v.y + v.h) / T); gy++) if ((gx + gy) & 1) c.fillRect(gx * T, gy * T, T, T);
    c.fillStyle = '#4b5058'; for (const r of m.roads) if (vis(v, r[0], r[1], r[2], r[3])) c.fillRect(r[0], r[1], r[2], r[3]);
    c.strokeStyle = '#d9c35a'; c.lineWidth = 4; c.setLineDash([40, 30]); c.beginPath();
    for (const r of m.roads) if (vis(v, r[0], r[1], r[2], r[3])) { if (r[2] > r[3]) { c.moveTo(r[0], r[1] + r[3] / 2); c.lineTo(r[0] + r[2], r[1] + r[3] / 2); } else { c.moveTo(r[0] + r[2] / 2, r[1]); c.lineTo(r[0] + r[2] / 2, r[1] + r[3]); } }
    c.stroke(); c.setLineDash([]);
    for (const h of m.hides) if (h[4] === 1 && vis(v, h[0], h[1], h[2], h[3])) {
      c.fillStyle = '#d8b98a'; c.fillRect(h[0], h[1], h[2], h[3]); c.strokeStyle = '#c2a070'; c.lineWidth = 1; c.beginPath();
      for (let y = h[1] + 20; y < h[1] + h[3]; y += 20) { c.moveTo(h[0], y); c.lineTo(h[0] + h[2], y); } c.stroke();
    }
  },
  solids(c, v, m) {
    for (const s of m.solids) {
      const [ty, x, y, w, h, k] = s; if (!vis(v, x, y, w, h)) continue;
      if (ty === 3) { c.fillStyle = '#a7adb5'; c.fillRect(x, y, w, h); c.strokeStyle = '#5f6670'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2); }
      else if (ty === 0) { c.fillStyle = '#9c6b3a'; c.fillRect(x, y, w, h); c.strokeStyle = '#5e3d1c'; c.lineWidth = 2; c.strokeRect(x, y, w, h); }
      else if (ty === 4) { c.fillStyle = '#c58a45'; c.fillRect(x, y, w, h); c.strokeStyle = '#7a4f1f'; c.lineWidth = 2; c.strokeRect(x, y, w, h); c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + h); c.moveTo(x + w, y); c.lineTo(x, y + h); c.stroke(); }
      else if (ty === 1) { c.fillStyle = '#6b4423'; c.beginPath(); c.arc(x + 15, y + 15, 12, 0, TAU); c.fill(); }
      else if (ty === 2) {
        c.fillStyle = '#111'; const hz = w > h;
        if (hz) { c.fillRect(x + 8, y - 3, 16, 6); c.fillRect(x + w - 24, y - 3, 16, 6); c.fillRect(x + 8, y + h - 3, 16, 6); c.fillRect(x + w - 24, y + h - 3, 16, 6); }
        else { c.fillRect(x - 3, y + 8, 6, 16); c.fillRect(x - 3, y + h - 24, 6, 16); c.fillRect(x + w - 3, y + 8, 6, 16); c.fillRect(x + w - 3, y + h - 24, 6, 16); }
        c.fillStyle = CARS[k]; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; c.strokeRect(x, y, w, h);
        c.fillStyle = '#34495e'; if (hz) c.fillRect(x + w * .55, y + 6, w * .22, h - 12); else c.fillRect(x + 6, y + h * .55, w - 12, h * .22);
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 4, y + 4, 6, 6); // carro abandonado: sujo/quebrado
      }
    }
  },
  top(c, v, m) { // copas de árvores e arbustos (por cima dos jogadores = esconderijo)
    for (const s of m.solids) if (s[0] === 1 && vis(v, s[1] - 46, s[2] - 46, 122, 122)) {
      const x = s[1] + 15, y = s[2] + 15;
      c.fillStyle = 'rgba(30,110,50,.9)'; c.beginPath(); c.arc(x, y, 46, 0, TAU); c.fill();
      c.fillStyle = 'rgba(70,170,80,.9)'; c.beginPath(); c.arc(x - 8, y - 8, 28, 0, TAU); c.fill();
    }
    for (const h of m.hides) if (h[4] === 0 && vis(v, h[0], h[1], h[2], h[3])) {
      c.fillStyle = 'rgba(25,120,55,.9)'; c.beginPath(); c.ellipse(h[0] + 40, h[1] + 40, 40, 36, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(60,170,80,.9)'; c.beginPath(); c.arc(h[0] + 28, h[1] + 30, 18, 0, TAU); c.arc(h[0] + 54, h[1] + 48, 16, 0, TAU); c.fill();
    }
  },
  bar(c, b) { c.globalAlpha = .45 + .55 * Math.min(1, b[5] / 120); c.fillStyle = '#b5803f'; c.fillRect(b[1], b[2], b[3], b[4]); c.strokeStyle = '#5e3d1c'; c.lineWidth = 2; c.strokeRect(b[1], b[2], b[3], b[4]); c.globalAlpha = 1; },
  item(c, it, t) {
    const y = it[3] + Math.sin(t * 3 + it[0]) * 2, x = it[2];
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fill();
    if (it[1] === 0) { c.fillStyle = '#f1c40f'; for (let i = -1; i <= 1; i++) c.fillRect(x + i * 6 - 2, y - 7, 4, 14); }
    else if (it[1] === 1) { c.fillStyle = '#8b5a2b'; c.fillRect(x - 9, y - 7, 18, 5); c.fillRect(x - 9, y + 2, 18, 5); c.strokeStyle = '#4a2f12'; c.lineWidth = 1; c.strokeRect(x - 9, y - 7, 18, 5); c.strokeRect(x - 9, y + 2, 18, 5); }
    else { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fill(); c.fillStyle = '#e03131'; c.fillRect(x - 2.5, y - 8, 5, 16); c.fillRect(x - 8, y - 2.5, 16, 5); }
  },
};
