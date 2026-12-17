/* ═══════════════════════════════════════════════════════════════
   MÓDULO 3 · Motor de tiempo y easing — Biblioteca de easings
   Funciones de [0,1] → ℝ. Incluye las 31 curvas clásicas,
   cubic-bezier, steps() y easings personalizados por ecuación.
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  const PI = Math.PI;
  const c1 = 1.70158, c2 = c1 * 1.525, c3 = c1 + 1;
  const c4 = (2 * PI) / 3, c5 = (2 * PI) / 4.5;

  function outBounce(x) {
    const n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  }

  const E = {
    linear: x => x,

    inQuad: x => x * x,
    outQuad: x => 1 - (1 - x) * (1 - x),
    inOutQuad: x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2,

    inCubic: x => x * x * x,
    outCubic: x => 1 - Math.pow(1 - x, 3),
    inOutCubic: x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,

    inQuart: x => x * x * x * x,
    outQuart: x => 1 - Math.pow(1 - x, 4),
    inOutQuart: x => x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2,

    inQuint: x => x * x * x * x * x,
    outQuint: x => 1 - Math.pow(1 - x, 5),
    inOutQuint: x => x < 0.5 ? 16 * Math.pow(x, 5) : 1 - Math.pow(-2 * x + 2, 5) / 2,

    inSine: x => 1 - Math.cos((x * PI) / 2),
    outSine: x => Math.sin((x * PI) / 2),
    inOutSine: x => -(Math.cos(PI * x) - 1) / 2,

    inExpo: x => x === 0 ? 0 : Math.pow(2, 10 * x - 10),
    outExpo: x => x === 1 ? 1 : 1 - Math.pow(2, -10 * x),
    inOutExpo: x => x === 0 ? 0 : x === 1 ? 1 : x < 0.5
      ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2,

    inCirc: x => 1 - Math.sqrt(1 - x * x),
    outCirc: x => Math.sqrt(1 - Math.pow(x - 1, 2)),
    inOutCirc: x => x < 0.5
      ? (1 - Math.sqrt(1 - Math.pow(2 * x, 2))) / 2
      : (Math.sqrt(1 - Math.pow(-2 * x + 2, 2)) + 1) / 2,

    inBack: x => c3 * x * x * x - c1 * x * x,
    outBack: x => 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2),
    inOutBack: x => x < 0.5
      ? (Math.pow(2 * x, 2) * ((c2 + 1) * 2 * x - c2)) / 2
      : (Math.pow(2 * x - 2, 2) * ((c2 + 1) * (x * 2 - 2) + c2) + 2) / 2,

    inElastic: x => x === 0 ? 0 : x === 1 ? 1 : -Math.pow(2, 10 * x - 10) * Math.sin((x * 10 - 10.75) * c4),
    outElastic: x => x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1,
    inOutElastic: x => x === 0 ? 0 : x === 1 ? 1 : x < 0.5
      ? -(Math.pow(2, 20 * x - 10) * Math.sin((20 * x - 11.125) * c5)) / 2
      : (Math.pow(2, -20 * x + 10) * Math.sin((20 * x - 11.125) * c5)) / 2 + 1,

    inBounce: x => 1 - outBounce(1 - x),
    outBounce,
    inOutBounce: x => x < 0.5 ? (1 - outBounce(1 - 2 * x)) / 2 : (1 + outBounce(2 * x - 1)) / 2,
  };

  /** cubic-bezier(x1,y1,x2,y2) como en CSS: Newton-Raphson con respaldo por bisección. */
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t;
    const sy = t => ((ay * t + by) * t + cy) * t;
    const dx = t => (3 * ax * t + 2 * bx) * t + cx;
    function solve(x) {
      let t = x;
      for (let i = 0; i < 8; i++) {
        const err = sx(t) - x;
        if (Math.abs(err) < 1e-6) return t;
        const d = dx(t);
        if (Math.abs(d) < 1e-6) break;
        t -= err / d;
      }
      let lo = 0, hi = 1; t = x;
      for (let i = 0; i < 40; i++) {
        const v = sx(t);
        if (Math.abs(v - x) < 1e-6) break;
        if (x > v) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return t;
    }
    return x => (x <= 0 ? 0 : x >= 1 ? 1 : sy(solve(x)));
  }

  /** steps(n): escalera de n peldaños. */
  function steps(n) {
    n = Math.max(1, Math.round(n));
    return x => (x >= 1 ? 1 : Math.floor(x * n) / n);
  }

  const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);

  /**
   * Convierte una especificación textual en función de easing:
   *   "outElastic" · "bezier(.17,.67,.83,.67)" · "steps(5)" · "x^3" (ecuación en x)
   */
  function resolve(spec) {
    spec = String(spec || 'linear').trim();
    if (!spec) return E.linear;
    if (E[spec]) return E[spec];
    let m = /^(?:bezier|cubic-bezier)\s*\(([^)]*)\)$/i.exec(spec);
    if (m) {
      const a = m[1].split(',').map(Number);
      if (a.length !== 4 || a.some(v => !isFinite(v))) throw new Error('bezier() necesita 4 números');
      return cubicBezier(a[0], a[1], a[2], a[3]);
    }
    m = /^steps\s*\(\s*([\d.]+)\s*\)$/i.exec(spec);
    if (m) return steps(+m[1]);
    // Easing por ecuación: usa el compilador del módulo 1 con variable x
    if (AX.compile) {
      const c = AX.compile(spec, ['x']);
      return c.fn;
    }
    throw new Error(`Easing desconocido "${spec}"`);
  }

  const names = Object.keys(E);
  const families = ['Quad', 'Cubic', 'Quart', 'Quint', 'Sine', 'Expo', 'Circ', 'Back', 'Elastic', 'Bounce'];

  AX.Easing = { E, names, families, resolve, cubicBezier, steps, clamp01 };
})(globalThis.AX = globalThis.AX || {});
