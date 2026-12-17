/* ═══════════════════════════════════════════════════════════════
   MÓDULO 4 · Renderizador y exportador — Escena
   Una escena es un objeto JSON pequeño: la ecuación y el aspecto.
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  const DEFAULTS = {
    name: 'Sin título',
    eq: 'r = 2.5 + cos(5θ + t)',
    color: '#00ff66',   // color de las cifras
    density: 44,        // filas de cifras en pantalla
    rain: 0.45,         // lluvia binaria 0…1
    trail: 0.35,        // estela de la figura 0…1
    base: 0.14,         // brillo de los ceros de fondo 0…0.5
    thick: 1,           // grosor de las curvas, en celdas
    speed: 1,           // velocidad del tiempo
    duration: 10,       // duración del vídeo exportado (s)
  };

  const COLORS = [
    ['#00ff66', 'Matrix'], ['#00e5ff', 'Cian'], ['#ffb000', 'Ámbar'],
    ['#ff2d55', 'Rojo'], ['#c77dff', 'Violeta'], ['#f2f2f2', 'Blanco'],
  ];

  const normalize = s => Object.assign({}, DEFAULTS, s || {});
  const clone = s => JSON.parse(JSON.stringify(s));

  AX.Scene = { DEFAULTS, COLORS, normalize, clone };
})(globalThis.AX = globalThis.AX || {});
