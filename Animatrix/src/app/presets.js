/* Escenas de ejemplo: cada una es sólo una ecuación (y, a veces, un ajuste). Nombres en ES/EN. */
(function (AX) {
  'use strict';

  AX.Presets = [
    { id: 'flor', names: { es: 'Flor', en: 'Flower' }, eq: 'r = 2.6 + 1.1sin(5θ + 2t)' },
    { id: 'ondas', names: { es: 'Ondas', en: 'Waves' }, eq: 'sin(3r - 4t) > 0.6' },
    { id: 'lissajous', names: { es: 'Lissajous', en: 'Lissajous' }, eq: 'x = 4.2sin(3u + t); y = 4sin(2u)' },
    { id: 'latido', names: { es: 'Latido', en: 'Heartbeat' }, eq: 'x = (1 + 0.12(1 - outElastic(fract(t)))) 16sin(u)^3 / 4.6; y = (1 + 0.12(1 - outElastic(fract(t)))) (13cos(u) - 5cos(2u) - 2cos(3u) - cos(4u)) / 4.6 + 0.3', color: '#ff2d55' },
    { id: 'tunel', names: { es: 'Túnel', en: 'Tunnel' }, eq: 'fract(2log(r) - t) < 0.3', trail: 0.2 },
    { id: 'espiral', names: { es: 'Espiral', en: 'Spiral' }, eq: 'sin(3a + 2r - 3t) > 0.7' },
    { id: 'senal', names: { es: 'Señal', en: 'Signal' }, eq: 'y = 2sin(x - 2t) + 0.8sin(2.3x + t)', color: '#00e5ff' },
    { id: 'rosa', names: { es: 'Rosa elástica', en: 'Elastic rose' }, eq: 'r = 3.8cos(4θ) outBack(pingpong(t/2))', color: '#c77dff' },
    { id: 'plasma', names: { es: 'Plasma', en: 'Plasma' }, eq: '(sin(x + t) + sin(1.3y - t) + sin(2r - 2t))/3 + 0.35', rain: 0.25 },
    { id: 'topografia', names: { es: 'Topografía', en: 'Topography' }, eq: 'abs(fbm(0.4x, 0.4y + 0.4t, 0.15t)) < 0.05', color: '#ffb000', trail: 0.5 },
    { id: 'galaxia', names: { es: 'Galaxia', en: 'Galaxy' }, eq: 'sin(2a - 1.5r + t) exp(-r/3) > 0.25' },
    { id: 'radar', names: { es: 'Radar del ratón', en: 'Mouse radar' }, eq: 'abs(hypot(x - mx, y - my) - 1.2 - 0.4sin(4t)) < 0.15; abs(hypot(x - mx, y - my) - 2.6 - 0.4sin(4t - 1)) < 0.12', trail: 0.6 },
  ];

  /** Nombre de la escena en el idioma actual. */
  AX.presetName = p => (p.names && (p.names[AX.i18n ? AX.i18n.lang : 'es'] || p.names.es)) || p.name || '';

  /** Escena completa (con ajustes por defecto) a partir de una escena de ejemplo. */
  AX.presetScene = (p, keep) => Object.assign({}, AX.Scene.DEFAULTS, keep || {}, p, { name: AX.presetName(p), preset: p.id, names: undefined });
})(globalThis.AX = globalThis.AX || {});
