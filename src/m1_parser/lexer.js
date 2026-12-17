/* ═══════════════════════════════════════════════════════════════
   MÓDULO 1 · Parser y compilador — Analizador léxico
   Convierte texto en tokens. Acepta notación matemática "humana":
   π θ τ φ · × ÷ − ² ³ y multiplicación implícita (la resuelve el parser).
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  class ParseError extends Error {
    constructor(msg, pos = 0, len = 1) {
      super(msg);
      this.name = 'ParseError';
      this.pos = pos;
      this.len = len;
    }
  }

  const GREEK = { 'π': 'pi', 'τ': 'tau', 'θ': 'theta', 'φ': 'phi', 'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'ω': 'omega', 'λ': 'lambda', 'σ': 'sigma' };
  const SYMBOLS = { '·': '*', '×': '*', '÷': '/', '−': '-', '**': '^' };
  const TWO = ['<=', '>=', '==', '!=', '&&', '||', '**'];
  const ONE = '+-*/^%(),<>!?:';
  const SUPER = { '²': 2, '³': 3 };

  function tokenize(src) {
    const toks = [];
    const n = src.length;
    let i = 0;
    while (i < n) {
      const c = src[i];
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; continue; }

      // Números: 12  3.5  .5  1e-3
      if ((c >= '0' && c <= '9') || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        const m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(i));
        toks.push({ type: 'num', value: parseFloat(m[0]), pos: i, len: m[0].length });
        i += m[0].length;
        continue;
      }

      // Identificadores (latinos o griegos)
      if (/[A-Za-z_]/.test(c)) {
        const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
        toks.push({ type: 'ident', value: m[0], pos: i, len: m[0].length });
        i += m[0].length;
        continue;
      }
      if (GREEK[c]) { toks.push({ type: 'ident', value: GREEK[c], pos: i, len: 1 }); i++; continue; }

      // Superíndices ² ³ → ^2 ^3
      if (SUPER[c]) {
        toks.push({ type: 'op', value: '^', pos: i, len: 1 });
        toks.push({ type: 'num', value: SUPER[c], pos: i, len: 1 });
        i++;
        continue;
      }

      const two = src.substr(i, 2);
      if (TWO.includes(two)) {
        toks.push({ type: 'op', value: SYMBOLS[two] || two, pos: i, len: 2 });
        i += 2;
        continue;
      }
      if (SYMBOLS[c]) { toks.push({ type: 'op', value: SYMBOLS[c], pos: i, len: 1 }); i++; continue; }
      if (ONE.includes(c)) { toks.push({ type: 'op', value: c, pos: i, len: 1 }); i++; continue; }

      throw new ParseError(AX.t('err.badChar', { c }), i, 1);
    }
    return toks;
  }

  AX.ParseError = ParseError;
  AX.tokenize = tokenize;
})(globalThis.AX = globalThis.AX || {});
