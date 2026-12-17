/* ═══════════════════════════════════════════════════════════════
   MÓDULO 2 · Sistemas de coordenadas — Viewport / cámara
   Transforma mundo ↔ pantalla con traslación, zoom y rotación.
   Independiente de la resolución: a zoom 1 se ven 10 unidades de alto.
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  class Viewport {
    constructor() {
      this.w = 800; this.h = 600;
      this.cx = 0; this.cy = 0;      // centro en el mundo
      this.zoom = 1; this.rot = 0;   // rotación en radianes
      this.half = 5;                 // semialtura visible a zoom 1
      this.update();
    }
    set(o) { Object.assign(this, o); this.update(); return this; }
    update() {
      if (!(this.zoom > 1e-6)) this.zoom = 1e-6;
      this.s = (this.h / (2 * this.half)) * this.zoom; // píxeles por unidad
      this.cos = Math.cos(this.rot);
      this.sin = Math.sin(this.rot);
    }
    toScreen(x, y) {
      const dx = x - this.cx, dy = y - this.cy;
      const rx = dx * this.cos - dy * this.sin, ry = dx * this.sin + dy * this.cos;
      return [this.w / 2 + rx * this.s, this.h / 2 - ry * this.s];
    }
    toWorld(sx, sy) {
      const rx = (sx - this.w / 2) / this.s, ry = (this.h / 2 - sy) / this.s;
      return [rx * this.cos + ry * this.sin + this.cx, -rx * this.sin + ry * this.cos + this.cy];
    }
    /** Caja alineada a ejes (en el mundo) que cubre toda la pantalla. */
    bounds() {
      const c = [this.toWorld(0, 0), this.toWorld(this.w, 0), this.toWorld(0, this.h), this.toWorld(this.w, this.h)];
      const xs = c.map(p => p[0]), ys = c.map(p => p[1]);
      return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    }
    /** Proyecta in-place un array plano [x,y,x,y…] del mundo a pantalla. */
    project(xs, ys, out) {
      const n = xs.length, w2 = this.w / 2, h2 = this.h / 2, s = this.s, c = this.cos, sn = this.sin;
      out = out || new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const dx = xs[i] - this.cx, dy = ys[i] - this.cy;
        out[2 * i] = w2 + (dx * c - dy * sn) * s;
        out[2 * i + 1] = h2 - (dx * sn + dy * c) * s;
      }
      return out;
    }
  }

  /** Paso "bonito" (1, 2, 5 × 10ⁿ) para que la retícula quede a ~targetPx. */
  function niceStep(pxPerUnit, targetPx) {
    const raw = targetPx / pxPerUnit;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }

  AX.Viewport = Viewport;
  AX.niceStep = niceStep;
})(globalThis.AX = globalThis.AX || {});
