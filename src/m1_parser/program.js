/* ═══════════════════════════════════════════════════════════════
   MÓDULO 1 · Parser y compilador — Programa
   Una sola línea de texto puede contener varias ecuaciones separadas
   por ";". El tipo de dibujo se deduce del lado izquierdo:

     y = f(x, t)                 curva cartesiana
     r = f(θ, t)                 curva polar   (θ también se escribe a)
     x = f(u, t); y = g(u, t)    curva paramétrica (u de 0 a 2π)
     f(x, y, r, a, t)            campo: brillo de cada celda (0…1)
                                 r = distancia al centro, a = ángulo

   En todas: t = tiempo, mx / my = ratón.
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  /** Separa por ";" o salto de línea fuera de paréntesis. Devuelve [{src, start}]. */
  function splitStatements(text) {
    const out = [];
    let depth = 0, start = 0;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      if (i === text.length || ((c === ';' || c === '\n') && depth <= 0)) {
        const raw = text.slice(start, i);
        if (raw.trim()) out.push({ src: raw, start });
        start = i + 1;
      }
    }
    return out;
  }

  const LHS = /^(\s*)([A-Za-zθ]+)\s*=(?!=)/;
  const PARAMS = ['mx', 'my'];

  /**
   * compileProgram(texto, P) → { ok, items, errors }
   *   items: [{ kind: 'field'|'cartesian'|'polar'|'parametric', fn | fx, fy }]
   *   errors: [{ message, pos }]  (pos = columna en el texto completo)
   */
  function compileProgram(text, P) {
    text = String(text || '');
    const items = [], errors = [];
    const opts = { P: P || Object.create(null), params: PARAMS };
    const stmts = splitStatements(text);
    if (!stmts.length) errors.push({ message: AX.t('err.writeEq'), pos: 0 });

    const compile = (st, rhsOffset, vars) => {
      try {
        return AX.compile(st.src.slice(rhsOffset), vars, opts).fn;
      } catch (e) {
        errors.push({ message: e.message, pos: st.start + rhsOffset + (e.pos || 0) });
        return null;
      }
    };

    for (let j = 0; j < stmts.length; j++) {
      const st = stmts[j];
      const m = LHS.exec(st.src);
      const lhs = m ? (m[2] === 'θ' ? 'theta' : m[2]) : null;
      const off = m ? m[0].length : 0;

      if (!lhs || lhs === 'z' || lhs === 'f' || lhs === 'v') {
        const fn = compile(st, off, ['x', 'y', 'r', 'a', 't']);
        if (fn) items.push({ kind: 'field', fn });
      } else if (lhs === 'y') {
        const fn = compile(st, off, ['x', 't']);
        if (fn) items.push({ kind: 'cartesian', fn });
      } else if (lhs === 'r') {
        const fn = compile(st, off, ['theta', 'a', 't']);
        if (fn) items.push({ kind: 'polar', fn: (th, t) => fn(th, th, t) });
      } else if (lhs === 'x') {
        const nx = stmts[j + 1];
        const my = nx && LHS.exec(nx.src);
        if (!my || my[2] !== 'y') {
          errors.push({ message: AX.t('err.xNeedsY'), pos: st.start });
          continue;
        }
        const fx = compile(st, off, ['u', 't']);
        const fy = compile(nx, my[0].length, ['u', 't']);
        if (fx && fy) items.push({ kind: 'parametric', fx, fy });
        j++;
      } else {
        errors.push({ message: AX.t('err.unknownLhs', { l: m[2] }), pos: st.start + m[1].length });
      }
    }
    return { ok: errors.length === 0, items, errors };
  }

  AX.compileProgram = compileProgram;
  AX.splitStatements = splitStatements;
})(globalThis.AX = globalThis.AX || {});
