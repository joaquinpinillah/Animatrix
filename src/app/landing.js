/* ═══════════════════════════════════════════════════════════════
   Página de inicio (index.html)
   · Fondo vivo que alterna escenas y teclea su ecuación en la terminal.
   · La terminal es un campo real: lo que escribe el usuario se dibuja
     en el fondo al momento y Enter lo abre en el editor.
   · Galería: cada tarjeta es una animación real que abre el editor.
   · Maqueta de Mac: la última escena del usuario o, si no hay, escenas
     de ejemplo que van rotando.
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
  const EDITOR_STORE = 'animatronix.v2'; // la misma clave que usa el editor

  /** Lienzo animado: un MatrixRenderer que sigue el tamaño de su elemento. */
  function makeView(canvas, settings, eq) {
    const R = new AX.MatrixRenderer(canvas, Math.floor(Math.random() * 1e9));
    R.setSettings(AX.Scene.normalize(settings));
    const v = { R, canvas, visible: true, t: Math.random() * 20, eq };
    v.fit = () => {
      const w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
      if (w !== R.w || h !== R.h) { R.resize(w, h); R.setEquation(v.eq); }
    };
    v.show = (sc) => {
      v.eq = sc.eq;
      R.setSettings(AX.Scene.normalize(sc));
      R.setEquation(sc.eq);
    };
    return v;
  }

  // ─────────── fondo y terminal ───────────
  // Para el fondo sólo escenas de trazo fino: las de campo lleno compiten con el texto
  const BG_IDS = ['flor', 'lissajous', 'senal', 'rosa', 'galaxia'];
  const bgList = AX.Presets.filter(p => BG_IDS.includes(p.id));
  const bgSettings = p => ({ density: 50, rain: 0.55, trail: (p && p.trail) ?? 0.35, base: 0.12, color: GREEN });
  const bg = makeView($('#bg'), bgSettings(bgList[0]), bgList[0].eq);
  const input = $('#try'), form = $('#tryForm'), errEl = $('#tryErr'), cta = $('#ctaCreate');
  let bgIndex = 0, typedTimer = null;
  let userEq = false;          // el usuario ya escribió su propia ecuación: el fondo deja de rotar
  let lastProg = { ok: true };

  function stopTyping() {
    clearInterval(typedTimer);
    typedTimer = null;
  }
  function typeEquation(text) {
    stopTyping();
    if (reduced || document.activeElement === input) { input.value = text; return; }
    let i = 0;
    input.value = '';
    const step = Math.max(18, Math.min(60, 1400 / text.length));
    typedTimer = setInterval(() => {
      input.value = text.slice(0, ++i);
      if (i >= text.length) stopTyping();
    }, step);
  }
  function showBg(i) {
    bgIndex = (i + bgList.length) % bgList.length;
    const p = bgList[bgIndex];
    bg.show({ ...bgSettings(p), eq: p.eq });
    typeEquation(p.eq);
  }

  /** Escena que se abre en el editor con la ecuación de la terminal. */
  const userScene = () => AX.Scene.normalize({ name: 'Animatrix', eq: input.value, color: GREEN });

  function showError(prog) {
    const bad = !prog.ok && input.value.trim() !== '';
    form.classList.toggle('bad', bad);
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    errEl.textContent = bad ? prog.errors[0].message : '';
  }

  input.addEventListener('focus', () => {
    // Si estaba tecleando sola, se completa la ecuación para que el usuario parta de ella
    if (typedTimer) { stopTyping(); input.value = bg.eq; }
  });
  input.addEventListener('input', () => {
    userEq = true;
    const prog = bg.R.setEquation(input.value); // si falla, el fondo conserva la última válida
    lastProg = prog;
    if (prog.ok) {
      bg.eq = input.value;
      cta.href = AX.Exporter.shareURL(userScene(), 'app.html');
    }
    showError(prog);
    if (reduced) staticView(bg); // sin animación: se redibuja el fotograma fijo
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (typedTimer) { stopTyping(); input.value = bg.eq; }
    const prog = AX.compileProgram(input.value);
    lastProg = prog;
    if (!prog.ok) { showError(prog); input.focus(); return; }
    location.href = AX.Exporter.shareURL(userScene(), 'app.html');
  });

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
      a.title = p.eq;
      a.style.setProperty('--cc', sc.color);
      const cv = document.createElement('canvas');
      cv.setAttribute('aria-hidden', 'true');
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
  // Si el usuario ya creó algo en el editor, se ve su escena; si no, rotan escenas de ejemplo.
  const MAC_IDS = ['espiral', 'tunel', 'galaxia', 'ondas', 'topografia'];
  const macList = AX.Presets.filter(p => MAC_IDS.includes(p.id));
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(EDITOR_STORE) || 'null');
    if (saved && !AX.compileProgram(saved.eq).ok) saved = null;
  } catch (e) { saved = null; }
  const macScene = p => ({ ...AX.presetScene(p), density: 34, rain: 0.5 });
  const mac = makeView($('#macCanvas'), saved ? { ...saved, density: 34 } : macScene(macList[0]), saved ? saved.eq : macList[0].eq);
  mac.visible = false;
  let macIndex = 0;
  function nextMac() {
    if (saved) return;
    macIndex = (macIndex + 1) % macList.length;
    mac.show(macScene(macList[macIndex]));
  }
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
    document.title = I18N.lang === 'es' ? 'Animatrix · tu ecuación en 0 y 1' : 'Animatrix · your equation in 0s and 1s';
    buildGallery();
    tickClock();
    if (!lastProg.ok && userEq) showError(AX.compileProgram(input.value)); // mensaje en el nuevo idioma
    if (reduced) requestAnimationFrame(staticFrame);
  }

  // ─────────── bucle ───────────
  function renderView(v, dt) {
    v.fit();
    v.t += dt;
    v.R.render(v.t, dt);
  }
  let last = performance.now(), lastSmall = 0, lastSwitch = performance.now(), lastMac = performance.now();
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
    // El fondo rota sólo mientras el usuario no esté escribiendo ni haya escrito su ecuación
    if (now - lastSwitch > 8000) {
      lastSwitch = now;
      if (!userEq && document.activeElement !== input) showBg(bgIndex + 1);
    }
    if (now - lastMac > 10000) { lastMac = now; if (mac.visible) nextMac(); }
  }

  function staticView(v) {
    v.fit();
    for (let k = 0; k < 30; k++) v.R.step(2 + k / 30, 1 / 30);
    v.R.draw();
  }
  function staticFrame() {
    for (const v of [bg, mac, ...views]) staticView(v);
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
