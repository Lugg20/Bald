const Input = {
  mx: 0, my: 0, s: false, fire: false, run: false, jx: 0, jy: 0, k: {}, m: { x: 0, y: 0 }, onBuild: null,
  touch: 'ontouchstart' in window || navigator.maxTouchPoints > 0,
  update() {
    const K = Input.k;
    let x = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), y = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0);
    if (Input.jx || Input.jy) { x = Input.jx; y = Input.jy; }
    Input.mx = x; Input.my = y; Input.s = !!(K.ShiftLeft || K.ShiftRight || Input.run);
  },
  init() {
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      Input.k[e.code] = 1;
      if ((e.code === 'KeyE' || e.code === 'KeyB') && !e.repeat && Input.onBuild) Input.onBuild();
      if (e.code === 'Space') { Input.fire = true; e.preventDefault(); }
    });
    addEventListener('keyup', e => { Input.k[e.code] = 0; if (e.code === 'Space') Input.fire = false; });
    addEventListener('blur', () => { Input.k = {}; Input.fire = false; });
    const cv = document.getElementById('c');
    cv.addEventListener('mousemove', e => { Input.m.x = e.clientX; Input.m.y = e.clientY; });
    cv.addEventListener('mousedown', e => { Input.m.x = e.clientX; Input.m.y = e.clientY; if (e.button === 2) Input.onBuild && Input.onBuild(); else Input.fire = true; });
    addEventListener('mouseup', e => { if (e.button === 0) Input.fire = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    // joystick virtual flutuante
    const joy = document.getElementById('joy'), jb = document.getElementById('jb'), jk = document.getElementById('jk');
    let id = null, ox = 0, oy = 0;
    const mv = t => {
      let dx = t.clientX - ox, dy = t.clientY - oy; const m = Math.hypot(dx, dy), M = 55;
      if (m > M) { dx = dx / m * M; dy = dy / m * M; }
      Input.jx = Math.abs(dx) / M < .12 ? 0 : dx / M; Input.jy = Math.abs(dy) / M < .12 ? 0 : dy / M;
      jk.style.transform = `translate(${dx}px,${dy}px)`;
    };
    joy.addEventListener('touchstart', e => { e.preventDefault(); if (id !== null) return; const t = e.changedTouches[0]; id = t.identifier; ox = t.clientX; oy = t.clientY; jb.style.display = 'block'; jb.style.left = ox + 'px'; jb.style.top = oy + 'px'; mv(t); }, { passive: false });
    joy.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) mv(t); }, { passive: false });
    const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; Input.jx = Input.jy = 0; jb.style.display = 'none'; jk.style.transform = ''; } };
    joy.addEventListener('touchend', end); joy.addEventListener('touchcancel', end);
    const btn = (el, down, up) => {
      const b = document.getElementById(el);
      b.addEventListener('touchstart', e => { e.preventDefault(); down(); }, { passive: false });
      const u = e => { e.preventDefault(); up && up(); }; b.addEventListener('touchend', u); b.addEventListener('touchcancel', u);
    };
    btn('bFire', () => Input.fire = true, () => Input.fire = false);
    btn('bBuild', () => Input.onBuild && Input.onBuild());
    btn('bRun', () => Input.run = true, () => Input.run = false);
    document.body.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  },
};
