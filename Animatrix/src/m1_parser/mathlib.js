/* ═══════════════════════════════════════════════════════════════
   MÓDULO 1 · Parser y compilador — Biblioteca matemática
   Todas las funciones invocables desde una ecuación. Cada entrada
   declara su aridad y una descripción (para el panel de referencia).
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  const TAU = Math.PI * 2;
  const fract = x => x - Math.floor(x);
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

  // ── Ruido de valor 3D con interpolación quíntica (determinista) ──
  function hash3(x, y, z) {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  }
  const quint = t => t * t * t * (t * (t * 6 - 15) + 10);
  function noise(x, y = 0, z = 0) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = quint(xf), v = quint(yf), w = quint(zf);
    const L = (a, b, t) => a + (b - a) * t;
    const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
    const x00 = L(c(0, 0, 0), c(1, 0, 0), u), x10 = L(c(0, 1, 0), c(1, 1, 0), u);
    const x01 = L(c(0, 0, 1), c(1, 0, 1), u), x11 = L(c(0, 1, 1), c(1, 1, 1), u);
    return L(L(x00, x10, v), L(x01, x11, v), w) * 2 - 1;
  }
  function fbm(x, y = 0, z = 0, oct = 4) {
    let s = 0, a = 0.5, f = 1, norm = 0;
    oct = clamp(Math.round(oct), 1, 8);
    for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f, z * f); norm += a; a *= 0.5; f *= 2.03; }
    return s / norm;
  }
  const rand = (x, y = 0) => fract(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453);

  // name: [fn, minArgs, maxArgs, descripción]
  const DEFS = {
    sin: [Math.sin, 1, 1, 'Seno'], cos: [Math.cos, 1, 1, 'Coseno'], tan: [Math.tan, 1, 1, 'Tangente'],
    asin: [Math.asin, 1, 1, 'Arco seno'], acos: [Math.acos, 1, 1, 'Arco coseno'], atan: [Math.atan, 1, 1, 'Arco tangente'],
    atan2: [Math.atan2, 2, 2, 'atan2(y, x): ángulo del punto'],
    sinh: [Math.sinh, 1, 1, 'Seno hiperbólico'], cosh: [Math.cosh, 1, 1, 'Coseno hiperbólico'], tanh: [Math.tanh, 1, 1, 'Tangente hiperbólica'],
    exp: [Math.exp, 1, 1, 'eˣ'], log: [Math.log, 1, 1, 'Logaritmo natural'], ln: [Math.log, 1, 1, 'Logaritmo natural'],
    log2: [Math.log2, 1, 1, 'Logaritmo base 2'], log10: [Math.log10, 1, 1, 'Logaritmo base 10'],
    sqrt: [Math.sqrt, 1, 1, 'Raíz cuadrada'], cbrt: [Math.cbrt, 1, 1, 'Raíz cúbica'], sq: [x => x * x, 1, 1, 'Cuadrado x²'],
    pow: [Math.pow, 2, 2, 'pow(a, b) = aᵇ'], hypot: [Math.hypot, 1, 8, 'Norma euclídea √(a²+b²+…)'],
    abs: [Math.abs, 1, 1, 'Valor absoluto'], sign: [Math.sign, 1, 1, 'Signo (−1, 0, 1)'],
    floor: [Math.floor, 1, 1, 'Redondeo hacia abajo'], ceil: [Math.ceil, 1, 1, 'Redondeo hacia arriba'], round: [Math.round, 1, 1, 'Redondeo'],
    fract: [fract, 1, 1, 'Parte fraccionaria'], mod: [(a, b) => a - b * Math.floor(a / b), 2, 2, 'Módulo positivo'],
    min: [Math.min, 1, 16, 'Mínimo'], max: [Math.max, 1, 16, 'Máximo'],
    clamp: [clamp, 1, 3, 'clamp(x, a=0, b=1)'],
    lerp: [(a, b, t) => a + (b - a) * t, 3, 3, 'lerp(a, b, t): interpolación lineal'],
    mix: [(a, b, t) => a + (b - a) * t, 3, 3, 'Alias de lerp'],
    map: [(x, a, b, c, d) => c + ((x - a) / (b - a)) * (d - c), 5, 5, 'map(x, a, b, c, d): reescala [a,b]→[c,d]'],
    step: [(e, x) => (x >= e ? 1 : 0), 2, 2, 'step(borde, x)'],
    smoothstep: [(a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, 3, 3, 'smoothstep(a, b, x)'],
    tri: [x => (2 / Math.PI) * Math.asin(Math.sin(x)), 1, 1, 'Onda triangular (periodo 2π)'],
    saw: [x => 2 * fract(x / TAU + 0.5) - 1, 1, 1, 'Onda diente de sierra (periodo 2π)'],
    square: [x => (Math.sin(x) >= 0 ? 1 : -1), 1, 1, 'Onda cuadrada (periodo 2π)'],
    pulse: [(x, d = 0.5) => (fract(x / TAU) < d ? 1 : 0), 1, 2, 'pulse(x, ciclo=0.5)'],
    pingpong: [x => 1 - Math.abs(fract(x / 2) * 2 - 1), 1, 1, 'Va y vuelve 0→1→0 (periodo 2)'],
    gauss: [(x, s = 1) => Math.exp(-(x * x) / (2 * s * s)), 1, 2, 'Campana de Gauss'],
    sinc: [x => (x === 0 ? 1 : Math.sin(x) / x), 1, 1, 'sin(x)/x'],
    sigmoid: [x => 1 / (1 + Math.exp(-x)), 1, 1, 'Sigmoide logística'],
    osc: [(x, f = 6, d = 3) => Math.exp(-d * x) * Math.cos(f * x), 1, 3, 'osc(x, frec, amort): oscilación amortiguada'],
    spring: [(x, f = 12, d = 5) => (x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(f * x)), 1, 3, 'spring(x, frec, amort): resorte 0→1'],
    deg: [x => (x * 180) / Math.PI, 1, 1, 'Radianes → grados'],
    rad: [x => (x * Math.PI) / 180, 1, 1, 'Grados → radianes'],
    noise: [noise, 1, 3, 'Ruido suave noise(x, y, z) ∈ [−1, 1]'],
    fbm: [fbm, 1, 4, 'Ruido fractal fbm(x, y, z, octavas)'],
    rand: [rand, 1, 2, 'Pseudoaleatorio determinista ∈ [0, 1)'],
    if: [null, 3, 3, 'if(cond, a, b): condicional perezoso'],
  };

  const F = Object.create(null);
  const ARITY = Object.create(null);
  const DOCS = [];
  for (const [name, [fn, lo, hi, doc]] of Object.entries(DEFS)) {
    if (fn) F[name] = fn;
    ARITY[name] = [lo, hi];
    DOCS.push({ name, doc, group: 'Matemáticas' });
  }

  // Easings como funciones de ecuación: outElastic(x), inOutCubic(x)…
  if (AX.Easing) {
    for (const name of AX.Easing.names) {
      const e = AX.Easing.E[name];
      F[name] = x => e(x < 0 ? 0 : x > 1 ? 1 : x);
      ARITY[name] = [1, 1];
      DOCS.push({ name, doc: 'Easing, entrada recortada a [0,1]', group: 'Easing' });
    }
  }

  const CONSTS = { pi: Math.PI, tau: TAU, e: Math.E, phi: (1 + Math.sqrt(5)) / 2 };

  AX.MathLib = { F, ARITY, DOCS, CONSTS, noise, fbm, rand, isFunction: n => n in ARITY };
})(globalThis.AX = globalThis.AX || {});
