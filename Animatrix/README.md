# Animatronix

**ES** · Tu ecuación favorita, viva en código binario. Escribe una fórmula, mírala animarse
en una lluvia de 0 y 1 estilo Matrix y úsala como fondo de pantalla animado en tu Mac.

**EN** · Your favorite equation, alive in binary. Type a formula, watch it animate in a
Matrix-style rain of 0s and 1s, and use it as an animated wallpaper on your Mac.

## Páginas

| Archivo | Qué es |
|---|---|
| `index.html` | Portada: fondo vivo, galería de escenas y guía para el fondo de pantalla |
| `app.html` | Editor: una línea de ecuación y una barra mínima |
| `wallpaper.html` | La animación sola, sin interfaz, para usarla como fondo con [Plash](https://sindresorhus.com/plash) |

Las escenas viajan dentro del enlace (`#s=…`), así que no hay cuentas, servidor ni base de
datos: lo que crea cada usuario se guarda en su propio navegador.

`wallpaper.html?fps=30#s=…` limita los fotogramas por segundo (15, 30 o 60) para ahorrar batería.

## Fondo de pantalla animado en Mac

1. Instala [Plash](https://sindresorhus.com/plash) (gratis, Mac App Store).
2. En el editor pulsa **▣ Fondo de pantalla** y copia el enlace.
3. En el menú de Plash elige **Add Website…** y pega el enlace.

> El enlace tiene que ser público (por ejemplo de GitHub Pages): Plash no puede abrir
> archivos `file://` de otra carpeta de forma fiable.

## Cómo se escribe

| Escribes | Se dibuja |
|---|---|
| `y = sin(x - t)` | una curva y = f(x) |
| `r = 2 + cos(5θ + t)` | una curva polar |
| `x = 4sin(3u + t); y = 4sin(2u)` | una curva paramétrica |
| `sin(3r - 4t) > 0.6` | un campo: cada celda según x, y, r (distancia), a (ángulo) |

`t` = tiempo · `mx`, `my` = ratón · varias ecuaciones con `;` · easings como funciones: `outElastic(fract(t))`.

## Arquitectura: 4 módulos

```
src/
├── i18n.js           idiomas ES/EN (lo usan el motor y las páginas)
├── m1_parser/        1 · Parser y compilador de ecuaciones
├── m2_coordenadas/   2 · Sistema de coordenadas (mundo ↔ pantalla ↔ celdas)
├── m3_tiempo/        3 · Motor de tiempo y easing
├── m4_render/        4 · Renderizador binario y exportador (PNG, vídeo, enlaces)
└── app/              portada (landing.js), editor (editor.js), fondo (wallpaper.js), escenas
```

Sitio estático sin dependencias ni compilación: se publica tal cual en GitHub Pages.

## Pruebas

```sh
sh tests/run.sh
```
