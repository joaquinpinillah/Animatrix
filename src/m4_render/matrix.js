/* ═══════════════════════════════════════════════════════════════
   MÓDULO 4 · Renderizador y exportador — Renderizador binario
   Cada celda muestra un 0 o un 1:
     · la FIGURA (lo que dibuja la ecuación) se escribe con 1 brillantes
       que, al apagarse, se disuelven en 0;
     · el FONDO es una trama tenue de 0;
     · la LLUVIA son columnas de cifras que caen y parpadean.
   Dos fases: step(t, dt) actualiza los búferes, draw() los pinta.
   Las cifras se dibujan desde un atlas precalculado (rápido y con brillo).
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  const LEVELS = 24;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hexToRgb(hex) {
    let h = String(hex || '#00ff66').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [0, 255, 102];
  }

  class MatrixRenderer {
    constructor(canvas, seed = 1337) {
      this.canvas = canvas || null;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.grid = new AX.CellGrid();
      this.P = Object.create(null);
      this.P.mx = 0; this.P.my = 0;
      this.seed = seed;
      this.rng = mulberry32(seed);
      this.items = [];
      this.settings = AX.Scene.normalize();
      this.stats = { cells: 0, lit: 0 };
    }

    /** Compila la ecuación. Si tiene errores, conserva la última versión válida. */
    setEquation(text) {
      const prog = AX.compileProgram(text, this.P);
      if (prog.ok) this.items = prog.items;
      return prog;
    }

    setSettings(s) {
      const old = this.settings;
      this.settings = AX.Scene.normalize(s);
      if (old.color !== this.settings.color) this.atlas = null;
      if (old.density !== this.settings.density && this.w) this.resize(this.w, this.h);
    }

    resize(w, h) {
      if (this.canvas) { this.canvas.width = w; this.canvas.height = h; }
      this.w = w; this.h = h;
      const g = this.grid.resize(w, h, this.settings.density);
      const N = g.size;
      this.F = new Float32Array(N);    // figura (con estela)
      this.now = new Float32Array(N);  // figura de este fotograma
      this.rainB = new Float32Array(N);
      this.bits = new Uint8Array(N);
      for (let i = 0; i < N; i++) this.bits[i] = this.rng() < 0.5 ? 1 : 0;
      this.drops = Array.from({ length: g.cols }, () => this.newDrop(true));
      this.atlas = null;
      this.stats.cells = N;
    }

    newDrop(initial) {
      const rows = this.grid.rows, r = this.rng;
      const gap = 0.15 + 3 * (1 - this.settings.rain);
      return {
        y: initial ? r() * rows * (1 + gap) - rows * gap : -r() * rows * gap,
        speed: rows * (0.25 + r() * 0.55),   // filas por segundo
        len: Math.round(rows * (0.15 + r() * 0.35)),
      };
    }

    /** Avanza la simulación al instante t (dt = paso de animación). */
    step(t, dt) {
      const g = this.grid, N = g.size, s = this.settings;
      const F = this.F, now = this.now;
      now.fill(0);

      // 1) Figura: campos (brillo por celda) y curvas (rasterizadas)
      for (const it of this.items) {
        if (it.kind === 'field') {
          const fn = it.fn, X = g.X, Y = g.Y, R = g.R, A = g.A;
          for (let i = 0; i < N; i++) {
            const v = fn(X[i], Y[i], R[i], A[i], t);
            if (v > now[i]) now[i] = v > 1 ? 1 : v;
          }
        } else {
          let paths = [];
          try { paths = g.sampleCurve(it, t); } catch (e) { /* ecuación inválida en este instante */ }
          for (const [xs, ys] of paths) g.stamp(now, xs, ys, s.thick);
        }
      }

      // 2) Estela: decaimiento exponencial con semivida según "trail"
      const half = 0.03 + s.trail * s.trail * 2.5;
      const decay = dt > 0 ? Math.pow(0.5, dt / half) : 1;
      for (let i = 0; i < N; i++) {
        const v = F[i] * decay;
        F[i] = now[i] > v ? now[i] : v;
      }

      // 3) Lluvia
      const rain = this.rainB;
      rain.fill(0);
      if (s.rain > 0) {
        const cols = g.cols, rows = g.rows;
        for (let c = 0; c < cols; c++) {
          let d = this.drops[c];
          if (dt > 0) d.y += d.speed * dt;
          if (d.y - d.len > rows) d = this.drops[c] = this.newDrop(false);
          const head = Math.floor(d.y);
          for (let k = 0; k < d.len; k++) {
            const r = head - k;
            if (r < 0) break;
            if (r >= rows) continue;
            rain[r * cols + c] = k === 0 ? 1 : Math.pow(1 - k / d.len, 1.6) * 0.8;
          }
        }
      }

      // 4) Parpadeo de cifras
      if (dt > 0) {
        const flips = Math.round(N * 1.2 * dt);
        for (let j = 0; j < flips; j++) { const i = (this.rng() * N) | 0; this.bits[i] ^= 1; }
      }
    }

    /** Construye el atlas: 2 cifras × LEVELS brillos + 1 variante "caliente" (casi blanca). */
    buildAtlas() {
      const g = this.grid, pad = Math.ceil(g.ch * 0.6);
      const sw = Math.ceil(g.cw + pad * 2), sh = Math.ceil(g.ch + pad * 2);
      const cv = document.createElement('canvas');
      cv.width = sw * (LEVELS + 1); cv.height = sh * 2;
      const ctx = cv.getContext('2d');
      const [R, G, B] = hexToRgb(this.settings.color);
      ctx.font = `700 ${Math.round(g.ch * 0.551)}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let ch = 0; ch < 2; ch++) {
        for (let l = 0; l <= LEVELS; l++) {
          const hot = l === LEVELS;
          const v = hot ? 1 : (l + 1) / LEVELS;
          const w = hot ? 0.78 : Math.max(0, v - 0.82) * 1.6; // mezcla hacia blanco en los niveles altos
          const col = [R + (255 - R) * w, G + (255 - G) * w, B + (255 - B) * w].map(x => Math.round(x * (hot ? 1 : Math.min(1, 0.15 + v))));
          ctx.fillStyle = `rgb(${col})`;
          ctx.globalAlpha = hot ? 1 : Math.min(1, 0.25 + v);
          ctx.shadowColor = `rgb(${R},${G},${B})`;
          ctx.shadowBlur = hot ? g.ch * 0.5 : v > 0.7 ? g.ch * 0.35 * v : 0;
          ctx.fillText(String(ch), l * sw + sw / 2, ch * sh + sh / 2 + g.ch * 0.04);
        }
      }
      this.atlas = { cv, sw, sh, pad };
    }

    draw() {
      const ctx = this.ctx, g = this.grid, s = this.settings;
      if (!this.atlas) this.buildAtlas();
      const { cv, sw, sh, pad } = this.atlas;
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.globalCompositeOperation = 'lighter';
      const F = this.F, now = this.now, rain = this.rainB, bits = this.bits;
      const cols = g.cols, base = s.base, rainLvl = s.rain > 0 ? 0.45 + 0.55 * s.rain : 0;
      let lit = 0;
      for (let i = 0, N = g.size; i < N; i++) {
        const f = F[i], rr = rain[i] * rainLvl;
        let ch, v, hot = false;
        if (f >= 0.5) { ch = 1; v = f; lit++; }
        else if (rr > f && rr > base) { ch = bits[i]; v = rr; hot = rain[i] === 1; }
        else { ch = 0; v = f > base ? f : base; }
        const l = hot ? LEVELS : Math.round(v * (LEVELS - 1));
        if (l < 1 && !hot) continue;
        const c = i % cols, r = (i - c) / cols;
        ctx.drawImage(cv, l * sw, ch * sh, sw, sh, g.ox + c * g.cw - pad, r * g.ch - pad, sw, sh);
      }
      this.stats.lit = lit;
    }

    render(t, dt) {
      this.step(t, dt);
      this.draw();
    }
  }

  AX.MatrixRenderer = MatrixRenderer;
})(globalThis.AX = globalThis.AX || {});
