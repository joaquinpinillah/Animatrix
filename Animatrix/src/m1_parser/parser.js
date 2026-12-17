/* ═══════════════════════════════════════════════════════════════
   MÓDULO 1 · Parser y compilador — Parser Pratt → AST
   Precedencias (de menor a mayor):
     ?:  ||  &&  == !=  < > <= >=  + -  * / % (e implícita)  unario  ^
   La potencia es asociativa a la derecha y liga más que el signo:
     -x^2 = -(x^2)     2^-1 = 0.5     2x^2 = 2·(x²)     3sin(t) = 3·sin(t)
   Nodos: num · var · bin · un · call · cond
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';
  const { ParseError, tokenize } = AX;

  const BIN = {
    '||': [2, 'L'], '&&': [3, 'L'],
    '==': [4, 'L'], '!=': [4, 'L'],
    '<': [5, 'L'], '>': [5, 'L'], '<=': [5, 'L'], '>=': [5, 'L'],
    '+': [6, 'L'], '-': [6, 'L'],
    '*': [7, 'L'], '/': [7, 'L'], '%': [7, 'L'],
    '^': [9, 'R'],
  };
  const PREC_TERNARY = 1, PREC_MUL = 7, PREC_UNARY = 8;

  function parse(src) {
    src = String(src);
    const toks = tokenize(src);
    if (!toks.length) throw new ParseError(AX.t('err.empty'), 0, 1);
    let p = 0;
    const peek = () => toks[p];
    const next = () => toks[p++];
    const isOp = (t, v) => t && t.type === 'op' && t.value === v;

    function expect(v) {
      const t = next();
      if (!isOp(t, v)) {
        throw new ParseError(AX.t('err.expected', { v }), t ? t.pos : src.length, t ? t.len : 1);
      }
      return t;
    }

    function parseExpr(minPrec) {
      let left = parsePrefix();
      for (;;) {
        const t = peek();
        if (!t) break;

        if (isOp(t, '?')) {
          if (PREC_TERNARY < minPrec) break;
          next();
          const a = parseExpr(0);
          expect(':');
          const b = parseExpr(PREC_TERNARY);
          left = { type: 'cond', c: left, a, b };
          continue;
        }

        if (t.type === 'op' && BIN[t.value]) {
          const [prec, assoc] = BIN[t.value];
          if (prec < minPrec) break;
          next();
          const right = parseExpr(assoc === 'L' ? prec + 1 : prec);
          left = { type: 'bin', op: t.value, a: left, b: right };
          continue;
        }

        // Multiplicación implícita: 2x · 3sin(t) · (a+b)(a-b) · x y
        if (t.type === 'num' || t.type === 'ident' || isOp(t, '(')) {
          if (PREC_MUL < minPrec) break;
          const right = parseExpr(PREC_UNARY);
          left = { type: 'bin', op: '*', a: left, b: right };
          continue;
        }
        break;
      }
      return left;
    }

    function parsePrefix() {
      const t = next();
      if (!t) throw new ParseError(AX.t('err.incomplete'), src.length, 1);

      if (t.type === 'num') return { type: 'num', value: t.value };

      if (t.type === 'ident') {
        if (isOp(peek(), '(') && AX.MathLib.isFunction(t.value)) {
          next();
          const args = [];
          if (!isOp(peek(), ')')) {
            args.push(parseExpr(0));
            while (isOp(peek(), ',')) { next(); args.push(parseExpr(0)); }
          }
          expect(')');
          return { type: 'call', name: t.value, args, pos: t.pos, len: t.len };
        }
        return { type: 'var', name: t.value, pos: t.pos, len: t.len };
      }

      if (isOp(t, '(')) {
        const e = parseExpr(0);
        expect(')');
        return e;
      }
      if (isOp(t, '-') || isOp(t, '!')) {
        return { type: 'un', op: t.value, a: parseExpr(PREC_UNARY) };
      }
      if (isOp(t, '+')) return parseExpr(PREC_UNARY);

      throw new ParseError(AX.t('err.unexpected', { v: t.value }), t.pos, t.len);
    }

    const ast = parseExpr(0);
    if (p < toks.length) {
      const t = toks[p];
      throw new ParseError(AX.t('err.unexpected', { v: t.value }), t.pos, t.len);
    }
    return ast;
  }

  // ── Impresión del AST con paréntesis mínimos (re-parseable) ──
  const PREC = { '||': 2, '&&': 3, '==': 4, '!=': 4, '<': 5, '>': 5, '<=': 5, '>=': 5, '+': 6, '-': 6, '*': 7, '/': 7, '%': 7, '^': 9 };
  function fmtNum(v) {
    if (Number.isInteger(v)) return String(v);
    const s = String(+v.toPrecision(6));
    return s;
  }
  function print(node, parentPrec = 0, side = '') {
    let s, prec;
    switch (node.type) {
      case 'num':
        s = fmtNum(node.value); prec = node.value < 0 ? PREC_UNARY : 10; break;
      case 'var':
        s = node.name; prec = 10; break;
      case 'call':
        s = `${node.name}(${node.args.map(a => print(a)).join(', ')})`; prec = 10; break;
      case 'un':
        s = node.op + print(node.a, PREC_UNARY); prec = PREC_UNARY; break;
      case 'cond':
        s = `${print(node.c, 2)} ? ${print(node.a)} : ${print(node.b, 1)}`; prec = 1; break;
      case 'bin': {
        prec = PREC[node.op];
        const right = node.op === '^' ? prec : prec + 1;
        const left = node.op === '^' ? prec + 1 : prec;
        const A = print(node.a, left), B = print(node.b, right);
        if (node.op === '*' && node.a.type === 'num' && node.a.value >= 0 && (node.b.type === 'var' || node.b.type === 'call')) s = A + B;
        else if (node.op === '^') s = `${A}^${B}`;
        else s = `${A} ${node.op} ${B}`;
        break;
      }
    }
    return prec < parentPrec ? `(${s})` : s;
  }

  AX.parse = parse;
  AX.printAST = n => print(n);
})(globalThis.AX = globalThis.AX || {});
