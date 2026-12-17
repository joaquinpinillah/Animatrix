/* ═══════════════════════════════════════════════════════════════
   MÓDULO 1 · Parser y compilador — Compilador AST → JavaScript
   1) Plegado de constantes   2) Resolución de nombres
   3) Generación de código JS nativo (sin eval de texto del usuario:
      sólo se emiten identificadores validados y literales numéricos).
   Prioridad de nombres: variables del sistema > parámetros > constantes.
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';
  const { ParseError } = AX;
  const { F, ARITY, CONSTS } = AX.MathLib;
  const SAFE = /^[A-Za-z_][A-Za-z0-9_]*$/;

  const lit = v => '(' + String(v) + ')';
  const truthy = s => `(${s}!==0)`;

  function gen(node, ctx) {
    switch (node.type) {
      case 'num':
        return lit(node.value);

      case 'var': {
        const n = node.name;
        if (!SAFE.test(n)) throw new ParseError(AX.t('err.invalidName', { n }), node.pos, node.len);
        ctx.used.add(n);
        if (ctx.vars.has(n)) return 'v_' + n;
        if (ctx.params.has(n)) return `P[${JSON.stringify(n)}]`;
        if (n in CONSTS) return lit(CONSTS[n]);
        const hint = AX.MathLib.isFunction(n) ? AX.t('err.hintParen', { n }) : '';
        throw new ParseError(AX.t('err.unknownVar', { n }) + hint, node.pos, node.len);
      }

      case 'un': {
        const a = gen(node.a, ctx);
        return node.op === '-' ? `(-${a})` : `(${a}===0?1:0)`;
      }

      case 'cond':
        return `(${truthy(gen(node.c, ctx))}?${gen(node.a, ctx)}:${gen(node.b, ctx)})`;

      case 'bin': {
        const a = gen(node.a, ctx), b = gen(node.b, ctx);
        switch (node.op) {
          case '+': case '-': case '*': case '/': return `(${a}${node.op}${b})`;
          case '^': return `Math.pow(${a},${b})`;
          case '%': return `F.mod(${a},${b})`;
          case '<': case '>': case '<=': case '>=': return `(${a}${node.op}${b}?1:0)`;
          case '==': return `(${a}===${b}?1:0)`;
          case '!=': return `(${a}!==${b}?1:0)`;
          case '&&': return `(${truthy(a)}&&${truthy(b)}?1:0)`;
          case '||': return `(${truthy(a)}||${truthy(b)}?1:0)`;
        }
        throw new ParseError(`Operador desconocido ${node.op}`);
      }

      case 'call': {
        const [lo, hi] = ARITY[node.name] || [0, -1];
        const k = node.args.length;
        if (k < lo || k > hi) {
          const want = lo === hi ? `${lo}` : hi > 8 ? AX.t('err.atLeast', { lo }) : AX.t('err.between', { lo, hi });
          throw new ParseError(AX.t('err.arity', { f: node.name, want, k }), node.pos, node.len);
        }
        if (node.name === 'if') {
          return `(${truthy(gen(node.args[0], ctx))}?${gen(node.args[1], ctx)}:${gen(node.args[2], ctx)})`;
        }
        ctx.used.add(node.name + '()');
        return `F.${node.name}(${node.args.map(a => gen(a, ctx)).join(',')})`;
      }
    }
    throw new ParseError('Nodo desconocido');
  }

  // ── Plegado de constantes: subárboles sin variables se evalúan una vez ──
  function fold(node, scope) {
    scope = scope || { vars: new Set(), params: new Set() };
    if (node.type === 'num') return node;
    if (node.type === 'var') {
      const n = node.name;
      if (!scope.vars.has(n) && !scope.params.has(n) && n in CONSTS) return { type: 'num', value: CONSTS[n] };
      return node;
    }
    const isNum = n => n.type === 'num';
    const f = n => fold(n, scope);
    let out;
    if (node.type === 'un') out = { ...node, a: f(node.a) };
    else if (node.type === 'bin') out = { ...node, a: f(node.a), b: f(node.b) };
    else if (node.type === 'cond') out = { ...node, c: f(node.c), a: f(node.a), b: f(node.b) };
    else if (node.type === 'call') out = { ...node, args: node.args.map(f) };
    const allNum = out.type === 'un' ? isNum(out.a) : out.type === 'bin' ? isNum(out.a) && isNum(out.b)
      : out.type === 'cond' ? isNum(out.c) && isNum(out.a) && isNum(out.b) : out.args.every(isNum);
    if (allNum) {
      const ctx = { vars: new Set(), params: new Set(), used: new Set() };
      const v = new Function('F', '"use strict";return ' + gen(out, ctx))(F);
      if (typeof v === 'number' && isFinite(v)) return { type: 'num', value: v };
    }
    return out;
  }

  /**
   * compile(fuente, variables, { P, params })
   *   variables: nombres que serán argumentos posicionales de la función.
   *   P: objeto vivo con valores de parámetros (se lee en cada llamada).
   *   params: nombres de parámetros válidos.
   * Devuelve { fn, ast, src, vars, used, code }.
   */
  function compile(src, vars = [], opts = {}) {
    const ast = AX.parse(src);
    const ctx = { vars: new Set(vars), params: new Set(opts.params || []), used: new Set() };
    const folded = fold(ast, ctx);
    const code = gen(folded, ctx);
    for (const v of vars) if (!SAFE.test(v)) throw new Error('Variable de sistema inválida ' + v);
    const args = vars.map(v => 'v_' + v).join(',');
    const factory = new Function('F', 'P', `"use strict";return function(${args}){return ${code};};`);
    const fn = factory(F, opts.P || Object.create(null));
    return { fn, ast, folded, src, vars, used: ctx.used, code };
  }

  /** Igual que compile, pero no lanza: devuelve { ok, error, ... } */
  function tryCompile(src, vars, opts) {
    try {
      return Object.assign({ ok: true }, compile(src, vars, opts));
    } catch (e) {
      return { ok: false, error: e, message: e.message, pos: e.pos, len: e.len };
    }
  }

  AX.compile = compile;
  AX.tryCompile = tryCompile;
  AX.foldAST = fold;
})(globalThis.AX = globalThis.AX || {});
