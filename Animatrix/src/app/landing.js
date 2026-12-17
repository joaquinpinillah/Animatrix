/* ═══════════════════════════════════════════════════════════════
   Página de inicio (index.html)
   · Fondo vivo que alterna escenas y teclea su ecuación.
   · Galería: cada tarjeta es una animación real que abre el editor.
   · Maqueta de Mac con la animación como fondo de escritorio.
   Sólo se animan los lienzos visibles; con "reducir movimiento"
   se muestra un fotograma fijo.
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';
  const $ = s => document.querySelector(s);
  const I18N = AX.i18n;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const GREEN = '#00ff66';

  /** Lienzo animado: un MatrixRenderer que sigue el tamaño de su elemento. */
  function makeView(canvas, settings, eq) {
    const R = new AX.MatrixRenderer(canvas, Math.floor(Math.random() * 1e9));
    R.setSettings(AX.Scene.normalize(settings));
    const v = { R, canvas, visible: true, t: Math.random() * 20, eq };
    v.fit = () => {
      const w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (w !== R.w || h !== R.h) { R.resize(w, h); R.setEquation(v.eq); }
    };
    return v;
  }

  // ─────────── fondo y ecuación tecleada ───────────
  // Para el fondo sólo escenas de trazo fino: las de campo lleno compiten con el texto
  const BG_IDS = ['flor', 'lissajous', 'senal', 'rosa', 'galaxia'];
  const bgList = AX.Presets.filter(p => BG_IDS.includes(p.id));
  const bg = makeView($('#bg'), { density: 50, rain: 0.55, trail: 0.35, base: 0.12, color: GREEN }, bgList[0].eq);
  let bgIndex = 0, typedTimer = null;

  function typeEquation(text) {
    const el = $('#typed');
    clearInterval(typedTimer);
    if (reduced) { el.textContent = text; return; }
    let i = 0;
    el.textContent = '';
    const step = Math.max(18, Math.min(60, 1400 / text.length));
    typedTimer = setInterval(() => {
      el.textContent = text.slice(0, ++i);
      if (i >= text.length) clearInterval(typedTimer);
    }, step);
  }
  function showBg(i) {
    bgIndex = (i + bgList.length) % bgList.length;
    const p = bgList[bgIndex];
    bg.eq = p.eq;
    bg.R.setSettings(AX.Scene.normalize({ density: 50, rain: 0.55, trail: p.trail ?? 0.35, base: 0.12, color: GREEN }));
    bg.R.setEquation(p.eq);
    typeEquation(p.eq);
  }

  // ─────────── galería ───────────
  const views = [];
  function buildGallery() {
    const grid = $('#grid');
    grid.innerHTML = '';
    views.length = 0;
    for (const p of AX.Presets) {
      const sc = AX.presetScene(p);
      const a = document.createElement('a');
      a.className = 'card';
      a.href = AX.Exporter.shareURL(sc, 'app.html');
      a.style.setProperty('--cc', sc.color);
      const cv = document.createElement('canvas');
      const meta = document.createElement('div');
      meta.className = 'meta';
      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = AX.presetName(p);
      const eq = document.createElement('div');
      eq.className = 'eqn';
      eq.textContent = '> ' + p.eq;
      meta.append(name, eq);
      a.append(cv, meta);
      grid.append(a);
      const v = makeView(cv, { ...sc, density: 22, rain: Math.min(sc.rain, 0.35) }, p.eq);
      v.visible = false;
      views.push(v);
    }
    observe();
  }

  // ─────────── maqueta de Mac ───────────
  const espiral = AX.Presets.find(p => p.id === 'espiral') || AX.Presets[0];
  const mac = makeView($('#macCanvas'), { density: 34, rain: 0.5, color: GREEN }, espiral.eq);
  mac.visible = false;
  function tickClock() {
    const d = new Date();
    $('#macClock').textContent = d.toLocaleTimeString(I18N.lang === 'es' ? 'es-ES' : 'en-US', { hour: '2-digit', minute: '2-digit' });
  }

  // Sólo se animan los lienzos que están en pantalla
  let io;
  function observe() {
    if (io) io.disconnect();
    io = new IntersectionObserver(entries => {
      for (const e of entries) {
        const v = e.target === mac.canvas ? mac : views.find(q => q.canvas === e.target);
        if (v) v.visible = e.isIntersecting;
      }
    }, { rootMargin: '100px' });
    for (const v of views) io.observe(v.canvas);
    io.observe(mac.canvas);
  }

  // ─────────── idioma ───────────
  function localize() {
    I18N.apply();
    document.title = I18N.lang === 'es' ? 'Animatronix · tu ecuación en 0 y 1' : 'Animatronix · your equation in 0s and 1s';
    buildGallery();
    tickClock();
    if (reduced) requestAnimationFrame(staticFrame);
  }

  // ─────────── bucle ───────────
  function renderView(v, dt) {
    v.fit();
    v.t += dt;
    v.R.render(v.t, dt);
  }
  let last = performance.now(), lastSmall = 0, lastSwitch = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    renderView(bg, dt);
    if (now - lastSmall > 33) { // tarjetas y maqueta a ~30 fps
      const d = Math.min(0.1, (now - lastSmall) / 1000);
      lastSmall = now;
      for (const v of views) if (v.visible) renderView(v, d);
      if (mac.visible) renderView(mac, d);
    }
    if (now - lastSwitch > 8000) { lastSwitch = now; showBg(bgIndex + 1); }
  }

  function staticFrame() {
    for (const v of [bg, mac, ...views]) {
      v.fit();
      for (let k = 0; k < 30; k++) v.R.step(2 + k / 30, 1 / 30);
      v.R.draw();
    }
  }

  // ─────────── arranque ───────────
  $('#lang').addEventListener('click', () => I18N.toggle());
  I18N.onChange(localize);
  localize();
  showBg(0);
  setInterval(tickClock, 15000);
  addEventListener('resize', () => { if (reduced) staticFrame(); });
  if (reduced) staticFrame();
  else requestAnimationFrame(frame);
})(globalThis.AX = globalThis.AX || {});
