/* ═══════════════════════════════════════════════════════════════
   MÓDULO 4 · Renderizador y exportador — Exportador
   · Imagen PNG (resolución elegida)
   · Vídeo WebM/MP4: cada fotograma se calcula en t = f/fps exacto
   · Enlace que contiene la escena completa
   Se usa un renderizador propio fuera de pantalla, con la misma semilla,
   así el resultado no depende del tamaño de la ventana.
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const slug = s => (String(s || 'animatronix').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'animatronix');

  function offscreen(scene, w, h, mouse) {
    const canvas = document.createElement('canvas');
    const R = new AX.MatrixRenderer(canvas);
    R.setSettings(scene);
    R.resize(w, h);
    R.setEquation(scene.eq);
    if (mouse) { R.P.mx = mouse.x; R.P.my = mouse.y; }
    return R;
  }
  /** Simula un segundo antes del inicio para que la lluvia ya esté cayendo. */
  function warmup(R, fps) {
    for (let f = fps; f > 0; f--) R.step(-f / fps * R.settings.speed, R.settings.speed / fps);
  }

  const Exporter = {
    slug,

    download(blob, name) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    },

    async png(scene, t, w, h, mouse) {
      const R = offscreen(scene, w, h, mouse);
      warmup(R, 30);
      R.render(t, 0);
      const blob = await new Promise(r => R.canvas.toBlob(r, 'image/png'));
      Exporter.download(blob, `${slug(scene.name)}.png`);
    },

    pickVideoType() {
      if (typeof MediaRecorder === 'undefined') return null;
      return ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4;codecs=avc1', 'video/mp4']
        .find(t => MediaRecorder.isTypeSupported(t)) || null;
    },

    async video(scene, { w, h, fps = 30, duration, mouse, onProgress, signal }) {
      const type = Exporter.pickVideoType();
      if (!type) throw new Error('Este navegador no permite grabar vídeo');
      const R = offscreen(scene, w, h, mouse);
      const stream = R.canvas.captureStream(0);
      const track = stream.getVideoTracks()[0];
      const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Math.round(w * h * fps * 0.3) });
      const chunks = [];
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      const stopped = new Promise(r => (rec.onstop = r));
      const total = Math.max(1, Math.round(duration * fps));
      const sp = scene.speed || 1;
      warmup(R, fps);
      rec.start();
      const t0 = performance.now();
      for (let f = 0; f < total; f++) {
        if (signal && signal.aborted) break;
        R.render((f / fps) * sp, sp / fps);
        if (track.requestFrame) track.requestFrame();
        onProgress && onProgress((f + 1) / total);
        await sleep(Math.max(0, t0 + ((f + 1) * 1000) / fps - performance.now()));
      }
      rec.stop();
      await stopped;
      if (signal && signal.aborted) return false;
      Exporter.download(new Blob(chunks, { type: type.split(';')[0] }), `${slug(scene.name)}.${type.includes('mp4') ? 'mp4' : 'webm'}`);
      return true;
    },

    /** Codifica la escena (sólo lo esencial) en base64 apto para URL. */
    encode(scene) {
      const keep = {};
      for (const k of Object.keys(AX.Scene.DEFAULTS).concat('preset')) if (scene[k] !== undefined) keep[k] = scene[k];
      const bytes = new TextEncoder().encode(JSON.stringify(keep));
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },

    /** Enlace a una página del sitio (app.html, wallpaper.html…) con la escena incluida. */
    shareURL(scene, page = 'app.html', query = '') {
      const url = new URL(page, location.href);
      url.search = query;
      url.hash = 's=' + Exporter.encode(scene);
      return url.toString();
    },

    fromURL(hash) {
      const m = /#s=([A-Za-z0-9_-]+)/.exec(hash || '');
      if (!m) return null;
      let b = m[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0))));
    },
  };

  AX.Exporter = Exporter;
})(globalThis.AX = globalThis.AX || {});
