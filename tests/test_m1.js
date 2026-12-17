const AX = globalThis.AX;
let pass=0, fail=0;
function eq(name, got, want, tol=1e-9){ const ok = typeof want==='number' ? Math.abs(got-want)<=tol || (isNaN(got)&&isNaN(want)) : got===want; if(ok) pass++; else { fail++; print('FAIL '+name+': got '+got+' want '+want); } }
const ev = (s, vars={}, P={}) => { const c=AX.compile(s, Object.keys(vars), {P, params:Object.keys(P)}); return c.fn(...Object.values(vars)); };
eq('prec', ev('1+2*3'), 7);
eq('pow right', ev('2^3^2'), 512);
eq('neg pow', ev('-2^2'), -4);
eq('pow neg', ev('2^-1'), 0.5);
eq('implicit 2x', ev('2x',{x:3}), 6);
eq('implicit 2x^2', ev('2x^2',{x:3}), 18);
eq('implicit 3sin', ev('3sin(pi/2)'), 3);
eq('implicit parens', ev('(1+1)(2+3)'), 10);
eq('implicit -2x', ev('-2x',{x:3}), -6);
eq('greek', ev('2π'), 2*Math.PI);
eq('theta', ev('θ*2',{theta:1}), 2);
eq('super', ev('x²+x³',{x:2}), 12);
eq('ternary', ev('x>1 ? 10 : 20',{x:2}), 10);
eq('ternary nested', ev('x>5 ? 1 : x>1 ? 2 : 3',{x:2}), 2);
eq('if', ev('if(x<0, -1, 1)',{x:-3}), -1);
eq('mod', ev('-1 % 3'), 2);
eq('param', ev('a*x',{x:2},{a:5}), 10);
eq('const e', ev('e'), Math.E);
eq('easing fn', ev('outQuad(0.5)'), 0.75);
eq('easing clamp', ev('inQuad(2)'), 1);
eq('sin^2', ev('sin(x)^2+cos(x)^2',{x:0.7}), 1);
eq('1e-3', ev('1e-3*2'), 0.002);
eq('2exp', ev('2exp(0)'), 2);
eq('logic', ev('1 && 0 || 1'), 1);
eq('not', ev('!0'), 1);
eq('noise range', Math.abs(ev('noise(1.3,2.7,0.5)'))<=1, true);
eq('fold', AX.compile('2*pi+1').folded.type, 'num');
const errs = ['sin(', '2+', 'foo', 'sin(1,2)', 'x $ 2', ')'];
for (const s of errs){ const r=AX.tryCompile(s,['x']); eq('error '+s, r.ok, false); }
AX.i18n.lang='es'; eq('err msg', AX.tryCompile('sin + 1',['x']).message.includes('falta'), true); AX.i18n.lang='en'; eq('err msg en', AX.tryCompile('sin + 1',['x']).message.includes('missing'), true); AX.i18n.lang='es';
eq('err pos', AX.tryCompile('x + yy',['x']).pos, 4);
// print roundtrip
for (const s of ['-(x+1)^2','2^-x','a-(b-c)','x/(y*z)','(-x)^2','x>1?2:3','-x^2']) {
  const p = AX.printAST(AX.parse(s));
  const vars={x:1.7,y:0.4,z:2.2,a:1,b:2,c:3};
  eq('roundtrip '+s+' → '+p, ev(p,vars), ev(s,vars));
}
// easing
const E=AX.Easing;
for (const n of E.names) { eq(n+'(0)', E.E[n](0), 0, 1e-6); eq(n+'(1)', E.E[n](1), 1, 1e-6); }
eq('bezier ease mid', Math.abs(E.resolve('bezier(.25,.1,.25,1)')(0.5)-0.8024)<0.01, true);
eq('steps', E.resolve('steps(4)')(0.6), 0.5);
eq('custom ease', E.resolve('x^2')(0.5), 0.25);
print(`m1: ${pass} ok, ${fail} fallos`);
