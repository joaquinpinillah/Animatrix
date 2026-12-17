/* ═══════════════════════════════════════════════════════════════
   MÓDULO 2 · Sistemas de coordenadas — Rejilla de celdas
   La pantalla es una matriz de celdas (una cifra 0/1 cada una).
   Este módulo conecta tres espacios:
     mundo (x, y)  ↔  pantalla (píxeles)  ↔  celda (columna, fila)
   · Para campos: precalcula x, y, r, a del centro de cada celda.
   · Para curvas: muestrea en el mundo y rasteriza en celdas.
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  class CellGrid {
    constructor() {
      this.vp = new AX.Viewport();
      this.cols = 0; this.rows = 0;
    }

    /** rows = número de filas visibles; el ancho de celda sale de la proporción de un dígito. */
    resize(w, h, rows, aspect = 0.62) {
      rows = Math.max(4, Math.round(rows));
      const ch = h / rows, cw = ch * aspect;
      const cols = Math.max(4, Math.floor(w / cw));
      this.vp.set({ w, h });
      Object.assign(this, { w, h, rows, cols, cw, ch, ox: (w - cols * cw) / 2, oy: 0 });
      const N = cols * rows;
      this.size = N;
      this.X = new Float32Array(N); this.Y = new Float32Array(N);
      this.R = new Float32Array(N); this.A = new Float32Array(N);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const [x, y] = this.vp.toWorld(this.ox + (c + 0.5) * cw, (r + 0.5) * ch);
          this.X[i] = x; this.Y[i] = y;
          this.R[i] = Math.hypot(x, y); this.A[i] = Math.atan2(y, x);
        }
      }
      return this;
    }

    /** Celda que contiene un punto del mundo (o −1). */
    cellOf(x, y) {
      const [sx, sy] = this.vp.toScreen(x, y);
      const c = Math.floor((sx - this.ox) / this.cw), r = Math.floor(sy / this.ch);
      return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? -1 : r * this.cols + c;
    }

    /** Rasteriza una polilínea del mundo en buf (valor 1), con grosor en celdas. */
    stamp(buf, xs, ys, thick = 1) {
      const vp = this.vp, cw = this.cw, ch = this.ch, ox = this.ox, cols = this.cols, rows = this.rows;
      const rad = Math.max(0, Math.round(thick) - 1);
      const put = (sx, sy) => {
        const c = Math.floor((sx - ox) / cw), r = Math.floor(sy / ch);
        for (let dr = -rad; dr <= rad; dr++) {
          const rr = r + dr;
          if (rr < 0 || rr >= rows) continue;
          for (let dc = -rad; dc <= rad; dc++) {
            const cc = c + dc;
            if (cc >= 0 && cc < cols) buf[rr * cols + cc] = 1;
          }
        }
      };
      const W = this.w, H = this.h;
      // Recorta el segmento al rectángulo de pantalla (Liang–Barsky); null si queda fuera
      const clip = (x0, y0, x1, y1) => {
        let a = 0, b = 1;
        const dx = x1 - x0, dy = y1 - y0;
        const edges = [[-dx, x0 + cw], [dx, W + cw - x0], [-dy, y0 + ch], [dy, H + ch - y0]];
        for (const [p, q] of edges) {
          if (p === 0) { if (q < 0) return null; continue; }
          const r = q / p;
          if (p < 0) { if (r > b) return null; if (r > a) a = r; }
          else { if (r < a) return null; if (r < b) b = r; }
        }
        return [x0 + a * dx, y0 + a * dy, x0 + b * dx, y0 + b * dy];
      };
      let px = NaN, py = NaN;
      for (let j = 0; j < xs.length; j++) {
        const [sx, sy] = vp.toScreen(xs[j], ys[j]);
        if (px === px) {
          // Densifica: ningún hueco mayor que media celda entre puntos consecutivos
          const s = clip(px, py, sx, sy);
          if (s) {
            const steps = Math.ceil(Math.max(Math.abs(s[2] - s[0]) / cw, Math.abs(s[3] - s[1]) / ch) * 2) + 1;
            for (let k = 0; k <= steps; k++) put(s[0] + ((s[2] - s[0]) * k) / steps, s[1] + ((s[3] - s[1]) * k) / steps);
          }
        } else put(sx, sy);
        px = sx; py = sy;
      }
    }

    /** Límites visibles del mundo. */
    bounds() { return this.vp.bounds(); }

    /** Muestrea una curva y devuelve polilíneas del mundo (cortadas en discontinuidades). */
    sampleCurve(item, t) {
      const b = this.bounds();
      const big = Math.max(b.x1 - b.x0, b.y1 - b.y0);
      let a0, a1, N, ev;
      switch (item.kind) {
        case 'cartesian':
          a0 = b.x0; a1 = b.x1; N = this.cols * 3;
          ev = x => [x, item.fn(x, t)];
          break;
        case 'polar':
          a0 = 0; a1 = Math.PI * 8; N = 4000;
          ev = th => { const r = item.fn(th, t); return [r * Math.cos(th), r * Math.sin(th)]; };
          break;
        case 'parametric':
          a0 = 0; a1 = Math.PI * 2; N = 2400;
          ev = u => [item.fx(u, t), item.fy(u, t)];
          break;
        default: return [];
      }
      const paths = [];
      let xs = [], ys = [], lx = NaN, ly = NaN;
      const flush = () => { if (xs.length) paths.push([xs, ys]); xs = []; ys = []; };
      for (let j = 0; j <= N; j++) {
        const [x, y] = ev(a0 + ((a1 - a0) * j) / N);
        const bad = !(Math.abs(x) < 1e5 && Math.abs(y) < 1e5);
        if (bad || (lx === lx && (Math.abs(x - lx) > big || Math.abs(y - ly) > big))) {
          flush();
          if (bad) { lx = ly = NaN; continue; }
        }
        xs.push(x); ys.push(y); lx = x; ly = y;
      }
      flush();
      return paths;
    }
  }

  AX.CellGrid = CellGrid;
})(globalThis.AX = globalThis.AX || {});
