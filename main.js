(() => {
  const $ = id => document.getElementById(id), cv = $('c'), c = cv.getContext('2d');
  const G = { in: false, id: 0, map: null, roster: {}, snaps: [], last: null, self: { x: 0, y: 0, ok: 0 }, cam: { x: 0, y: 0 }, role: 0, pr: -1, ps: -1,
    prev: new Map(), parts: [], ents: [], cfg: { min: 2, infect: 2.5 }, code: '', lt: 0, aim: 0, face: 0, W: 0, H: 0, Z: 1, dpr: 1, emit: 0 };

  // ---------- Menu ----------
  let skin = +localStorage.bz_skin || 0;
  const sk = $('skins'), cvs = [];
  SKINS.forEach((s, i) => {
    const e = document.createElement('canvas'); e.width = e.height = 72; e.className = 'sk';
    const x = e.getContext('2d'); R.char(x, 36, 38, -1.3, { skin: i, sc: 1.6 });
    e.onclick = () => { skin = i; localStorage.bz_skin = i; mark(); }; sk.appendChild(e); cvs.push(e);
  });
  const mark = () => cvs.forEach((e, i) => e.classList.toggle('on', i === skin)); mark();
  $('nm').value = localStorage.bz_name || '';
  const nm = () => { const n = $('nm').value.trim().slice(0, 14); localStorage.bz_name = n; return n; };
  const join = code => { G.code = code || ''; $('err').textContent = ''; Net.join({ name: nm(), skin, code: G.code, token: '' }); };
  $('play').onclick = () => join('');
  $('solo').onclick = () => { G.code = ''; $('err').textContent = ''; Net.join({ name: nm(), skin, code: '', token: '', bots: 1 }); };
  $('joinCode').onclick = () => { const v = $('code').value.trim(); if (v) join(v); else $('err').textContent = 'Digite um código de sala'; };
  $('leave').onclick = () => leave(true);
  function leave(emit) {
    if (emit) Net.send('leave'); G.in = false; G.last = null; localStorage.removeItem('bz_token');
    $('game').hidden = true; $('menu').hidden = false; $('end').hidden = true;
  }

  // ---------- Rede ----------
  Net.on('online', n => $('online').textContent = n);
  Net.on('err', m => { $('err').textContent = m; if (G.in) leave(false); });
  Net.on('joined', d => {
    G.in = true; G.id = d.id; G.map = d.map; G.cfg = d.cfg; G.snaps = []; G.last = null; G.self.ok = 0; G.prev.clear(); G.pr = -1; G.ps = -1;
    localStorage.bz_token = d.token; G.code = d.priv && !d.solo ? d.room : '';
    $('roomtag').textContent = d.solo ? 'Treino com bot' : d.priv ? 'Sala ' + d.room : 'Sala pública';
    $('menu').hidden = true; $('game').hidden = false; $('conn').hidden = true; resize();
  });
  Net.on('roster', a => { G.roster = {}; for (const [id, n, s] of a) G.roster[id] = { n, s }; });
  Net.on('s', d => { G.snaps.push({ t: performance.now(), d }); if (G.snaps.length > 6) G.snaps.shift(); G.last = d; hud(d); });
  Net.on('msg', m => {
    const f = $('feed'), e = document.createElement('div'); e.textContent = m.t; if (m.c === 'inf') e.className = 'inf';
    f.appendChild(e); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => e.remove(), 6000);
  });
  Net.on('connect', () => { $('conn').hidden = true; if (G.in) Net.join({ name: nm(), skin, code: G.code, token: localStorage.bz_token || '' }); });
  Net.on('disconnect', () => { if (G.in) $('conn').hidden = false; });

  // ---------- HUD ----------
  const set = (el, v) => { if (el.textContent !== String(v)) el.textContent = v; };
  let bt = 0;
  const banner = t => { const b = $('banner'); b.textContent = t; b.classList.add('show'); clearTimeout(bt); bt = setTimeout(() => b.classList.remove('show'), 2600); };
  function hud(d) {
    const y = d.y; G.role = y.r;
    document.body.classList.toggle('zb', y.r === 1); document.body.classList.toggle('sp', y.r === 2); document.body.classList.toggle('tc', Input.touch);
    set($('nH'), d.h); set($('nZ'), d.z);
    set($('tm'), d.s === 2 ? Math.floor(d.tl / 60) + ':' + String(d.tl % 60).padStart(2, '0') : '--:--');
    let st;
    if (d.s === 0) st = `Aguardando jogadores (${d.n}/${G.cfg.min})`;
    else if (d.s === 1) st = `Partida começa em ${d.tl}s`;
    else if (d.s === 2) st = d.g > 0 ? `Zumbis liberados em ${d.g}s` : y.r === 0 ? 'Sobreviva!' : y.r === 1 ? 'Infecte todos os humanos!' : 'Espectador: você entra na próxima rodada';
    else st = d.w === 'z' ? 'Os zumbis venceram' : 'Os humanos sobreviveram';
    set($('st'), st); set($('ammo'), y.a); set($('wood'), y.w);
    $('stab').style.width = y.st + '%';
    const iw = $('infw'); iw.style.display = y.i > 0 ? 'block' : 'none'; $('infb').style.width = (y.i / G.cfg.infect * 100) + '%';
    $('vig').classList.toggle('inf', y.i > 0);
    if (G.pr === 0 && y.r === 1) banner('VOCÊ FOI INFECTADO!');
    if (G.ps !== 2 && d.s === 2) banner(y.r === 1 ? 'VOCÊ É UM ZUMBI!' : y.r === 0 ? 'SOBREVIVA!' : '');
    if (d.s === 1 && G.ps !== 1) banner('PREPARE-SE');
    G.pr = y.r; G.ps = d.s;
    const e = $('end');
    if (d.s === 3) {
      const win = (d.w === 'h' && y.r === 0) || (d.w === 'z' && y.r === 1);
      e.hidden = false; e.className = y.r === 2 ? '' : win ? 'win' : 'lose';
      set($('endT'), y.r === 2 ? (d.w === 'z' ? 'ZUMBIS VENCERAM' : 'HUMANOS VENCERAM') : win ? 'VITÓRIA!' : 'DERROTA');
      set($('endS'), (d.w === 'z' ? 'Todos os humanos foram infectados.' : 'O tempo acabou com humanos vivos.') + ` Nova rodada em ${d.tl}s`);
    } else e.hidden = true;
  }

  // ---------- Interpolação ----------
  const lerpA = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return a + d * k; };
  const TAU = 6.2832;
  function interp(now) {
    const S = G.snaps; if (!S.length) return [];
    const rt = now - 110; let a = null, b = S[S.length - 1];
    for (let i = S.length - 1; i > 0; i--) if (S[i - 1].t <= rt) { a = S[i - 1]; b = S[i]; break; }
    const k = a && b.t > a.t ? Math.min(1, Math.max(0, (rt - a.t) / (b.t - a.t))) : 1, am = new Map();
    if (a) for (const e of a.d.p) am.set(e[0], e);
    return b.d.p.map(e => {
      const o = am.get(e[0]);
      if (o && k < 1 && Math.abs(o[1] - e[1]) < 300 && Math.abs(o[2] - e[2]) < 300) return { id: e[0], x: o[1] + (e[1] - o[1]) * k, y: o[2] + (e[2] - o[2]) * k, a: lerpA(o[3], e[3], k), z: e[4], f: e[5] };
      return { id: e[0], x: e[1], y: e[2], a: e[3], z: e[4], f: e[5] };
    });
  }

  // ---------- Envio de input ----------
  const aimAngle = () => Input.touch ? G.face : G.aim;
  function shootAngle() {
    if (!Input.touch) return G.aim;
    let best = null, bd = 520 * 520;
    for (const e of G.ents) if (e.z && e.id !== G.id) { const d = (e.x - G.self.x) ** 2 + (e.y - G.self.y) ** 2; if (d < bd) { bd = d; best = e; } }
    return best ? Math.atan2(best.y - G.self.y, best.x - G.self.x) : G.face;
  }
  Input.onBuild = () => { if (G.in && G.role === 0) Net.send('build', aimAngle()); };
  setInterval(() => {
    if (!G.in) return; Input.update();
    if (Input.touch && (Input.mx || Input.my)) G.face = Math.atan2(Input.my, Input.mx);
    Net.send('in', { mx: Input.mx, my: Input.my, a: aimAngle(), s: Input.s ? 1 : 0 });
  }, 50);
  setInterval(() => { if (G.in && G.role === 0 && Input.fire) Net.send('shoot', shootAngle()); }, 110);

  // ---------- Loop de render ----------
  function resize() {
    const low = (navigator.hardwareConcurrency || 4) <= 4;
    G.dpr = Math.min(window.devicePixelRatio || 1, low ? 1 : 1.5); G.W = innerWidth; G.H = innerHeight;
    cv.width = G.W * G.dpr; cv.height = G.H * G.dpr; G.Z = Math.max(.65, Math.min(1.25, Math.min(G.W, G.H) / 700));
  }
  addEventListener('resize', resize); Input.init(); resize();
  const burst = (x, y, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = 40 + Math.random() * 90; G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: .6 + Math.random() * .4, r: 3 + Math.random() * 3 }); } };

  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (ts - G.lt) / 1000 || .016); G.lt = ts;
    if (!G.in || !G.last || !G.map) return;
    const d = G.last, now = performance.now(), E = interp(now), t = ts / 1000;
    const me = d.p.find(e => e[0] === G.id);
    if (me) {
      if (!G.self.ok || Math.hypot(me[1] - G.self.x, me[2] - G.self.y) > 150) { G.self.x = me[1]; G.self.y = me[2]; G.self.ok = 1; }
      else { const k = 1 - Math.exp(-dt * 16); G.self.x += (me[1] - G.self.x) * k; G.self.y += (me[2] - G.self.y) * k; }
    }
    let tx = G.self.x, ty = G.self.y;
    if (!me) { const ce = E.find(e => e.id === d.cam); if (ce) { tx = ce.x; ty = ce.y; } }
    if (!G.cam.x && !G.cam.y) { G.cam.x = tx; G.cam.y = ty; }
    const ck = 1 - Math.exp(-dt * 10); G.cam.x += (tx - G.cam.x) * ck; G.cam.y += (ty - G.cam.y) * ck;
    if (!Input.touch) G.aim = Math.atan2(Input.m.y - ((G.self.y - G.cam.y) * G.Z + G.H / 2), Input.m.x - ((G.self.x - G.cam.x) * G.Z + G.W / 2));

    const Z = G.Z, k = G.dpr * Z, v = { x: G.cam.x - G.W / Z / 2, y: G.cam.y - G.H / Z / 2, w: G.W / Z, h: G.H / Z };
    c.setTransform(k, 0, 0, k, -v.x * k, -v.y * k);
    R.ground(c, v, G.map); R.solids(c, v, G.map);
    for (const it of d.it) R.item(c, it, t);
    for (const b of d.br) R.bar(c, b);

    const ents = []; G.ents = ents;
    for (const e of E) if (e.id !== G.id) ents.push(e);
    if (me) ents.push({ id: G.id, x: G.self.x, y: G.self.y, a: aimAngle(), z: me[4], f: me[5], me: 1 });
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      const r = G.roster[e.id] || { n: '?', s: 0 }, pz = G.prev.get(e.id);
      if (pz === 0 && e.z) burst(e.x, e.y, 22); if (e.f & 1 && Math.random() < .5) burst(e.x, e.y, 1);
      G.prev.set(e.id, e.z);
      R.char(c, e.x, e.y, e.a, { skin: r.s, z: e.z, t, mv: e.f & 8, inf: e.f & 1, stun: e.f & 2 });
    }
    c.fillStyle = '#ffe066'; for (const b of d.b) { c.beginPath(); c.arc(b[0], b[1], 3.5, 0, TAU); c.fill(); }
    R.top(c, v, G.map);
    c.fillStyle = '#7cff4d';
    for (let i = G.parts.length - 1; i >= 0; i--) {
      const p = G.parts[i]; p.l -= dt; if (p.l <= 0) { G.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = Math.min(1, p.l * 2); c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    for (const e of ents) { const r = G.roster[e.id]; if (r) R.name(c, e.x, e.y, r.n, e.me ? '#ffe066' : e.z ? '#8fd14f' : '#fff'); }
  }
  requestAnimationFrame(frame);
})();
