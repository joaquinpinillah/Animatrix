/* ═══════════════════════════════════════════════════════════════
   Modo fondo de pantalla (wallpaper.html) — pensado para Plash en macOS.
     wallpaper.html?fps=30#s=<escena>
   · Sin interfaz, sin cursor.
   · Limita los fotogramas por segundo (ahorro de batería).
   · Se detiene sola cuando la pantalla no está visible.
   · Doble clic (en un navegador normal) abre la escena en el editor.
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  const canvas = document.getElementById('view');
  const R = new AX.MatrixRenderer(canvas);
  const params = new URLSearchParams(location.search);
  const fps = Math.max(5, Math.min(60, +params.get('fps') || 30));

  let scene = null;
  try { scene = AX.Exporter.fromURL(location.hash); } catch (e) { scene = null; }
  if (!scene) scene = AX.presetScene(AX.Presets[0]);
  scene = AX.Scene.normalize(scene);
  R.setSettings(scene);

  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  function fit() {
    const w = Math.round(innerWidth * dpr()), h = Math.round(innerHeight * dpr());
    if (w !== R.w || h !== R.h) R.resize(w, h);
  }
  fit();
  if (!R.setEquation(scene.eq).ok) R.setEquation(AX.Presets[0].eq);

  addEventListener('pointermove', e => {
    const [x, y] = R.grid.vp.toWorld(e.clientX * dpr(), e.clientY * dpr());
    R.P.mx = x; R.P.my = y;
  });
  addEventListener('dblclick', () => { location.href = AX.Exporter.shareURL(scene, 'app.html'); });

  // Bucle con límite de fps. El tiempo de animación avanza con el reloj real
  // (no con los fotogramas), así la velocidad es la misma a 15 o a 60 fps.
  const minGap = 1000 / fps - 2;
  let lastDraw = -Infinity, lastT = null, t = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - lastDraw < minGap) return;
    lastDraw = now;
    const dt = lastT === null ? 0 : Math.min(0.25, (now - lastT) / 1000) * scene.speed;
    lastT = now;
    t += dt;
    fit();
    R.render(t, dt);
  }
  requestAnimationFrame(frame);

  // Al volver de reposo, que la animación no "salte" ni simule el tiempo perdido
  document.addEventListener('visibilitychange', () => { lastT = null; });
})(globalThis.AX = globalThis.AX || {});
