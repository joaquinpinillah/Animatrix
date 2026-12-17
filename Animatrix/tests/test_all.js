const AX = globalThis.AX;
let pass=0, fail=0;
function ok(name, cond, extra=''){ if(cond) pass++; else { fail++; print('FAIL '+name+' '+extra); } }
// Programa: clasificación por lado izquierdo
const kinds = s => AX.compileProgram(s).items.map(i=>i.kind).join(',');
ok('cartesian', kinds('y = sin(x - t)')==='cartesian');
ok('polar θ', kinds('r = 2 + cos(5θ + t)')==='polar');
ok('polar a', kinds('r = 2 + cos(5a)')==='polar');
ok('parametric', kinds('x = cos(u); y = sin(2u + t)')==='parametric');
ok('field bare', kinds('sin(3r - 4t) > 0.6')==='field');
ok('field ==', kinds('x == y')==='field');
ok('multi', kinds('y = x; r = 2\nsin(x)')==='cartesian,polar,field');
ok('x sin y', !AX.compileProgram('x = cos(u)').ok);
ok('unknown lhs', !AX.compileProgram('q = 3').ok);
ok('empty', !AX.compileProgram('  ').ok);
const e = AX.compileProgram('y = sin(x) + foo');
ok('error pos', e.errors[0].pos === 13, JSON.stringify(e.errors));
ok('semicolon in parens ok', AX.compileProgram('max(1; 2)').ok === false);
// Clock
const c = new AX.Clock({duration:2}); c.tick(1.5); c.tick(1); ok('clock wrap', Math.abs(c.time-0.5)<1e-9);
// Viewport
const vp = new AX.Viewport().set({w:800,h:600,cx:1,cy:-2,zoom:1.7,rot:0.6});
const s = vp.toScreen(3.3,0.4), w = vp.toWorld(s[0],s[1]);
ok('viewport roundtrip', Math.abs(w[0]-3.3)<1e-9 && Math.abs(w[1]-0.4)<1e-9);
// Rejilla
const g = new AX.CellGrid().resize(1920, 1080, 40);
ok('grid rows', g.rows===40 && g.cols===Math.floor(1920/(27*0.62)), g.cols);
const ci = g.cellOf(0,0), cc = ci % g.cols, cr = (ci-cc)/g.cols;
ok('center cell', Math.abs(cc - g.cols/2) <= 1 && Math.abs(cr - 20) <= 1, cc+','+cr);
ok('cell world coords', Math.abs(g.X[ci]) < 0.2 && Math.abs(g.Y[ci]) < 0.2);
// Rasterizado continuo: una línea horizontal debe encender todas las columnas
const buf = new Float32Array(g.size); g.stamp(buf, [-100, 100], [0, 0], 1);
let on=0; for (let c2=0;c2<g.cols;c2++) on += buf[cr*g.cols+c2]; ok('stamp continuous', on===g.cols, on+'/'+g.cols);
// Renderizador (sin canvas: sólo step)
for (const p of AX.Presets) {
  const R = new AX.MatrixRenderer(null);
  R.setSettings(Object.assign({}, AX.Scene.DEFAULTS, p));
  R.w = 1920; R.h = 1080;
  const gr = R.grid.resize(1920,1080,R.settings.density);
  R.F = new Float32Array(gr.size); R.now = new Float32Array(gr.size); R.rainB = new Float32Array(gr.size); R.bits = new Uint8Array(gr.size);
  R.drops = Array.from({length: gr.cols}, () => R.newDrop(true));
  const prog = R.setEquation(p.eq);
  ok(AX.presetName(p)+' compiles', prog.ok, JSON.stringify(prog.errors));
  const t0 = Date.now();
  let lit = 0, frames = 20;
  for (let f=0; f<frames; f++) { R.step(f/10, 0.1); }
  for (let i=0;i<gr.size;i++) if (R.F[i] >= 0.5) lit++;
  const ms = (Date.now()-t0)/frames;
  ok(AX.presetName(p)+' draws', lit > 20 && lit < gr.size*0.9, 'lit '+lit+'/'+gr.size);
  let rain=0; for (let i=0;i<gr.size;i++) if (R.rainB[i]>0) rain++;
  ok(AX.presetName(p)+' rain', rain > 0);
  print(`  ${AX.presetName(p).padEnd(16)} unos=${String(lit).padStart(5)}/${gr.size}  lluvia=${rain}  ${ms.toFixed(1)}ms/paso`);
}
// Idiomas
AX.i18n.lang = 'en'; ok('i18n en', AX.compileProgram('q = 1').errors[0].message.includes('not recognized')); ok('preset en', AX.presetName(AX.Presets[0]) === 'Flower');
AX.i18n.lang = 'es'; ok('i18n es', AX.compileProgram('q = 1').errors[0].message.includes('no se reconoce')); ok('preset es', AX.presetName(AX.Presets[0]) === 'Flor');
ok('presetScene', AX.presetScene(AX.Presets[3]).color === '#ff2d55' && AX.presetScene(AX.Presets[3]).preset === 'latido');
print(`total: ${pass} ok, ${fail} fallos`);
