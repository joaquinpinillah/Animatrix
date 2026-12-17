/* ═══════════════════════════════════════════════════════════════
   Editor (app.html) — pantalla completa, una ecuación, una barra mínima.
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';
  const $ = s => document.querySelector(s);
  const t = AX.t;
  const I18N = AX.i18n;
  const STORE = 'animatronix.v2';

  const canvas = $('#view');
  const R = new AX.MatrixRenderer(canvas);
  const clock = new AX.Clock({ duration: 1e9, loop: 'infinite' });
  let scene = AX.Scene.normalize();
  let presetIndex = 0;

  // ─────────── utilidades ───────────
  function toast(msg, ms = 2200) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove('on'), ms);
  }
  function showTitle(text) {
    const el = $('#title');
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(showTitle.t);
    showTitle.t = setTimeout(() => el.classList.remove('on'), 2600);
  }
  function save() {
    clearTimeout(save.t);
    save.t = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify(scene)); } catch (e) { /* sin almacenamiento */ } }, 300);
    if (!$('#wallpaper').hidden) updateWallpaperURL();
  }
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);

  // ─────────── escena ───────────
  function load(sc, title = true) {
    scene = AX.Scene.normalize(sc);
    R.setSettings(scene);
    clock.speed = scene.speed;
    clock.time = 0;
    $('#eq').value = scene.eq;
    applyEquation(scene.eq);
    syncSettings();
    document.documentElement.style.setProperty('--c', scene.color);
    if (title) showTitle(scene.name);
    save();
  }

  function applyEquation(text) {
    const prog = R.setEquation(text);
    const input = $('#eq'), err = $('#err');
    if (prog.ok) {
      scene.eq = text;
      const p = AX.Presets.find(q => q.id === scene.preset);
      if (p && p.eq !== text) { scene.preset = undefined; scene.name = 'Animatronix'; }
      input.classList.remove('bad');
      err.textContent = '';
      save();
    } else {
      const e = prog.errors[0];
      input.classList.add('bad');
      err.textContent = e.message + (text.trim() ? ` · ${t('err.column')} ${e.pos + 1}` : '');
    }
  }

  function goPreset(i) {
    const n = AX.Presets.length;
    presetIndex = ((i % n) + n) % n;
    // Los ajustes que la escena no fija vuelven a sus valores por defecto, salvo densidad y velocidad
    load(AX.presetScene(AX.Presets[presetIndex], { density: scene.density, speed: scene.speed }));
  }

  // ─────────── ajustes ───────────
  const SLIDERS = { sDensity: 'density', sRain: 'rain', sTrail: 'trail', sBase: 'base', sThick: 'thick', sSpeed: 'speed' };
  function syncSettings() {
    for (const [id, key] of Object.entries(SLIDERS)) $('#' + id).value = scene[key];
    for (const b of $('#swatches').children) b.classList.toggle('on', b.dataset.color === scene.color);
    $('#xDur').value = scene.duration;
    $('#langEs').classList.toggle('on', I18N.lang === 'es');
    $('#langEn').classList.toggle('on', I18N.lang === 'en');
  }
  function buildSettings() {
    const sw = $('#swatches');
    for (const [color, name] of AX.Scene.COLORS) {
      const b = document.createElement('button');
      b.dataset.color = color;
      b.title = name;
      b.style.background = color;
      b.style.boxShadow = `0 0 10px ${color}`;
      b.addEventListener('click', () => {
        scene.color = color;
        R.setSettings(scene);
        document.documentElement.style.setProperty('--c', color);
        syncSettings();
        save();
      });
      sw.append(b);
    }
    for (const [id, key] of Object.entries(SLIDERS)) {
      $('#' + id).addEventListener('input', e => {
        scene[key] = +e.target.value;
        R.setSettings(scene);
        clock.speed = scene.speed;
        save();
      });
    }
    $('#xDur').addEventListener('input', e => { const v = +e.target.value; if (v > 0) { scene.duration = v; save(); } });
    $('#langEs').addEventListener('click', () => I18N.set('es'));
    $('#langEn').addEventListener('click', () => I18N.set('en'));
  }

  /** Textos que dependen del idioma y no se resuelven con data-i18n. */
  function localize() {
    const w = Math.round(screen.width * dpr()), h = Math.round(screen.height * dpr());
    $('#xResScreen').textContent = `${t('exp.myScreen')} · ${w} × ${h}`;
    $('#xResV').textContent = `1080 × 1920 ${t('exp.vertical')}`;
    $('#xResSq').textContent = `1080 × 1080 ${t('exp.square')}`;
    if (!exporting) $('#xVideo').textContent = t('exp.video');
    const p = AX.Presets.find(q => q.id === scene.preset);
    if (p) scene.name = AX.presetName(p);
    if ($('#eq').classList.contains('bad')) applyEquation($('#eq').value);
    document.title = 'Animatronix · ' + (I18N.lang === 'es' ? 'Editor' : 'Editor');
    syncSettings();
  }

  function togglePop(id) {
    for (const p of document.querySelectorAll('.pop')) if (p.id !== id) p.hidden = true;
    const el = $('#' + id);
    el.hidden = !el.hidden;
    if (id === 'wallpaper' && !el.hidden) updateWallpaperURL();
  }

  // ─────────── fondo de pantalla ───────────
  function wallpaperURL() {
    return AX.Exporter.shareURL(scene, 'wallpaper.html', '?fps=' + $('#wFps').value);
  }
  function updateWallpaperURL() { $('#wUrl').value = wallpaperURL(); }

  // ─────────── exportación ───────────
  let exporting = null;
  function exportSize() {
    const v = $('#xRes').value;
    if (v === 'screen') return [Math.round(screen.width * dpr()), Math.round(screen.height * dpr())];
    return v.split('x').map(Number);
  }
  const mouse = () => ({ x: R.P.mx, y: R.P.my });

  async function exportVideo() {
    const btn = $('#xVideo'), prog = $('#xProg');
    if (exporting) { exporting.abort(); return; }
    if (!AX.Exporter.pickVideoType()) { toast(t('toast.noVideo')); return; }
    const [w, h] = exportSize();
    exporting = new AbortController();
    btn.textContent = t('exp.cancel');
    prog.hidden = false;
    try {
      const ok = await AX.Exporter.video(scene, {
        w, h, fps: 30, duration: scene.duration, mouse: mouse(), signal: exporting.signal,
        onProgress: f => { prog.firstElementChild.style.width = (f * 100).toFixed(1) + '%'; },
      });
      toast(ok ? t('toast.videoReady') : t('toast.cancelled'));
    } catch (e) {
      toast(t('toast.exportFail') + e.message, 4000);
    }
    exporting = null;
    btn.textContent = t('exp.video');
    prog.hidden = true;
  }

  // ─────────── tamaño, ratón e inactividad ───────────
  function fit() {
    const w = Math.round(innerWidth * dpr()), h = Math.round(innerHeight * dpr());
    if (w !== R.w || h !== R.h) R.resize(w, h);
  }
  canvas.addEventListener('pointermove', e => {
    const [x, y] = R.grid.vp.toWorld(e.clientX * dpr(), e.clientY * dpr());
    R.P.mx = x; R.P.my = y;
  });
  canvas.addEventListener('click', () => { for (const p of document.querySelectorAll('.pop')) p.hidden = true; });

  let idleTimer;
  function wake() {
    document.body.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      const busy = document.activeElement === $('#eq') || [...document.querySelectorAll('.pop')].some(p => !p.hidden) || exporting;
      if (!busy) document.body.classList.add('idle');
      else wake();
    }, 3000);
  }
  addEventListener('pointermove', wake);
  addEventListener('keydown', wake);

  addEventListener('keydown', e => {
    const typing = document.activeElement && ['INPUT', 'SELECT'].includes(document.activeElement.tagName);
    if (typing) {
      if (e.key === 'Escape' || e.key === 'Enter') document.activeElement.blur();
      return;
    }
    if (e.code === 'Space') { e.preventDefault(); clock.toggle(); }
    else if (e.key === 'ArrowRight') goPreset(presetIndex + 1);
    else if (e.key === 'ArrowLeft') goPreset(presetIndex - 1);
    else if (e.key === 'f' || e.key === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    else if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('hide-ui');
    else if (e.key === 'Escape') for (const p of document.querySelectorAll('.pop')) p.hidden = true;
  });

  // ─────────── arranque ───────────
  function init() {
    I18N.apply();
    I18N.onChange(localize);
    buildSettings();
    $('#eq').addEventListener('input', e => applyEquation(e.target.value));
    $('#prev').addEventListener('click', () => goPreset(presetIndex - 1));
    $('#next').addEventListener('click', () => goPreset(presetIndex + 1));
    $('#play').addEventListener('click', () => clock.toggle());
    $('#btnWallpaper').addEventListener('click', () => togglePop('wallpaper'));
    $('#btnSettings').addEventListener('click', () => togglePop('settings'));
    $('#btnExport').addEventListener('click', () => togglePop('export'));
    $('#btnHelp').addEventListener('click', () => togglePop('help'));

    $('#wFps').addEventListener('change', updateWallpaperURL);
    $('#wUrl').addEventListener('focus', e => e.target.select());
    $('#wCopy').addEventListener('click', async () => {
      updateWallpaperURL();
      try { await navigator.clipboard.writeText($('#wUrl').value); toast(t('toast.wpCopied')); }
      catch (e) { $('#wUrl').select(); toast(t('toast.linkInBar')); }
    });
    $('#wTest').addEventListener('click', () => window.open(wallpaperURL(), '_blank', 'noopener'));

    $('#xPng').addEventListener('click', async () => {
      const [w, h] = exportSize();
      await AX.Exporter.png(scene, clock.time, w, h, mouse());
      toast(t('toast.imageSaved'));
    });
    $('#xVideo').addEventListener('click', exportVideo);
    $('#xLink').addEventListener('click', async () => {
      const url = AX.Exporter.shareURL(scene, 'app.html');
      try { await navigator.clipboard.writeText(url); toast(t('toast.linkCopied')); }
      catch (e) { history.replaceState(null, '', url); toast(t('toast.linkInBar')); }
    });

    fit();
    // Escena inicial: enlace (#s=…) > autoguardado > primera escena de ejemplo
    let initial = null;
    if (location.hash.startsWith('#s=')) {
      try { initial = AX.Exporter.fromURL(location.hash); } catch (e) { toast(t('toast.badLink'), 3500); }
      history.replaceState(null, '', location.pathname); // los cambios siguientes se guardan localmente
    }
    if (!initial) { try { initial = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { initial = null; } }
    if (initial) {
      const k = AX.Presets.findIndex(p => p.id === initial.preset);
      if (k >= 0) { presetIndex = k; initial.name = AX.presetName(AX.Presets[k]); }
      load(initial);
    } else goPreset(0);
    localize();
    wake();

    let last = performance.now();
    function frame(now) {
      const dtReal = Math.min(0.1, (now - last) / 1000);
      last = now;
      fit();
      const dt = clock.tick(dtReal);
      try { R.render(clock.time, dt); } catch (e) { console.error(e); }
      $('#play').textContent = clock.playing ? '❚❚' : '▶';
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  init();
  globalThis.App = { get scene() { return scene; }, R, clock, load, goPreset };
})(globalThis.AX = globalThis.AX || {});
