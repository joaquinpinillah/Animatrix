/* ═══════════════════════════════════════════════════════════════
   Idiomas (ES / EN). Lo usan el motor (mensajes de error) y las páginas.
   En el HTML:  data-i18n="clave"            → textContent
                data-i18n-html="clave"       → innerHTML (textos con marcado propio)
                data-i18n-title / -placeholder / -aria
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  const DICT = {
    es: {
      // ── Motor (módulo 1) ──
      'err.invalidName': 'Nombre inválido "{n}"',
      'err.unknownVar': 'Variable desconocida "{n}"',
      'err.hintParen': ' (¿falta "(" tras {n}?)',
      'err.arity': '{f}() espera {want} argumento(s), recibió {k}',
      'err.atLeast': 'al menos {lo}',
      'err.between': 'entre {lo} y {hi}',
      'err.badChar': 'Carácter no reconocido "{c}"',
      'err.empty': 'Expresión vacía',
      'err.expected': 'Se esperaba "{v}"',
      'err.incomplete': 'La expresión está incompleta',
      'err.unexpected': 'Símbolo inesperado "{v}"',
      'err.writeEq': 'Escribe una ecuación',
      'err.xNeedsY': 'Tras "x = …" escribe "; y = …" (curva paramétrica en u)',
      'err.unknownLhs': '"{l} =" no se reconoce: usa y =, r =, x = …; y = …, o una expresión de x e y',
      'err.column': 'columna',

      // ── Comunes ──
      'lang.other': 'EN',
      'nav.create': 'Crear',
      'nav.gallery': 'Galería',
      'nav.wallpaper': 'Fondo de pantalla',
      'nav.home': 'Inicio',

      // ── Inicio ──
      'home.eyebrow': 'ecuaciones → 0 y 1',
      'home.title': 'Tu ecuación favorita,<br>viva en código binario.',
      'home.lead': 'Escribe cualquier fórmula y mírala animarse en una lluvia de ceros y unos. Después conviértela en el fondo de pantalla de tu Mac.',
      'home.cta': 'Crear mi animación',
      'home.cta2': 'Usar como fondo de pantalla',
      'home.tryLabel': 'Escribe una ecuación',
      'home.tryGo': 'Abrir en el editor',
      'home.tryHint': 'Escribe aquí tu propia ecuación (por ejemplo <code>y = sin(x - t)</code>) y pulsa <b>Enter</b> para abrirla en el editor.',
      'home.galleryTitle': 'Galería',
      'home.gallerySub': 'Haz clic en una para abrirla en el editor y hacerla tuya.',
      'home.wpTitle': 'Fondo de pantalla animado en tu Mac',
      'home.wpLead': 'macOS no admite fondos animados por sí solo. <b>Plash</b>, una app gratuita, muestra cualquier página web como fondo de escritorio: ahí entra Animatrix.',
      'home.wp1': 'Instala <a href="https://sindresorhus.com/plash" target="_blank" rel="noopener">Plash</a> (gratis, Mac App Store).',
      'home.wp2': 'En el editor pulsa <b>Fondo de pantalla</b> y copia el enlace.',
      'home.wp3': 'En el menú de Plash elige <b>Add Website…</b>, pega el enlace y listo.',
      'home.wpTip1': 'Consejo: elige <b>30 fps</b> para ahorrar batería; se ve igual de fluido como fondo.',
      'home.wpTip2': '¿Prefieres una imagen fija? En el editor exporta una <b>imagen</b> con el tamaño <b>Mi pantalla</b> y elígela en Ajustes del Sistema → Fondo de pantalla.',
      'home.wpOther': '¿No usas Mac? En el editor exporta un <b>vídeo</b> o una <b>imagen</b> y úsalo como fondo en Windows, en el móvil o donde quieras.',
      'home.wpCta': 'Crear mi fondo',
      'home.footer': 'Animatrix · hecho con matemáticas. Sin cuentas y sin rastreo: todo se guarda en tu navegador.',

      // ── Editor ──
      'app.prev': 'Escena anterior (←)',
      'app.next': 'Escena siguiente (→)',
      'app.play': 'Pausa / reproducir (espacio)',
      'app.eq': 'Ecuación',
      'app.settings': 'Ajustes',
      'app.export': 'Exportar',
      'app.wallpaper': 'Fondo de pantalla',
      'app.help': 'Cómo escribir ecuaciones',
      'set.lang': 'Idioma',
      'set.density': 'Densidad',
      'set.rain': 'Lluvia',
      'set.trail': 'Estela',
      'set.base': 'Ceros',
      'set.thick': 'Grosor',
      'set.speed': 'Velocidad',
      'exp.size': 'Tamaño',
      'exp.myScreen': 'Mi pantalla',
      'exp.vertical': 'vertical',
      'exp.square': 'cuadrado',
      'exp.seconds': 'Segundos',
      'exp.image': 'Imagen',
      'exp.video': 'Vídeo',
      'exp.link': 'Enlace',
      'exp.cancel': 'Cancelar',
      'wp.title': 'Fondo de pantalla para Mac',
      'wp.fps': 'Fluidez',
      'wp.fps60': '60 fps · máxima',
      'wp.fps30': '30 fps · ahorra batería',
      'wp.fps15': '15 fps · mínima',
      'wp.copy': 'Copiar enlace',
      'wp.test': 'Probar',
      'wp.how': 'Pégalo en <a href="https://sindresorhus.com/plash" target="_blank" rel="noopener">Plash</a> → <b>Add Website…</b> &nbsp;·&nbsp; <a href="index.html#wallpaper">guía completa</a>',
      'help.body': `<p><b>y =</b> f(x) &nbsp;<code>y = sin(x - t)</code></p>
        <p><b>r =</b> f(θ) &nbsp;<code>r = 2 + cos(5θ + t)</code></p>
        <p><b>x =</b> …<b>; y =</b> … &nbsp;<code>x = 4sin(3u); y = 4sin(2u + t)</code></p>
        <p><b>campo</b> de x, y, r, a &nbsp;<code>sin(3r - 4t) &gt; 0.6</code></p>
        <p class="dim">t tiempo · mx, my ratón · varias ecuaciones con <b>;</b><br>
        sin cos abs sqrt exp noise fbm fract pingpong… y easings: outElastic(t), inOutCubic(t)…</p>
        <p class="dim">espacio pausa · ← → escenas · F pantalla completa · H ocultar · <a href="index.html">inicio</a></p>`,
      'toast.imageSaved': 'Imagen guardada',
      'toast.videoReady': 'Vídeo listo',
      'toast.cancelled': 'Exportación cancelada',
      'toast.noVideo': 'Este navegador no permite grabar vídeo',
      'toast.exportFail': 'No se pudo exportar: ',
      'toast.linkCopied': 'Enlace copiado',
      'toast.linkInBar': 'Enlace en la barra de direcciones',
      'toast.wpCopied': 'Enlace copiado: pégalo en Plash',
      'toast.badLink': 'El enlace está dañado; se abrió una escena de ejemplo',
    },
    en: {
      'err.invalidName': 'Invalid name "{n}"',
      'err.unknownVar': 'Unknown variable "{n}"',
      'err.hintParen': ' (missing "(" after {n}?)',
      'err.arity': '{f}() expects {want} argument(s), got {k}',
      'err.atLeast': 'at least {lo}',
      'err.between': 'between {lo} and {hi}',
      'err.badChar': 'Unrecognized character "{c}"',
      'err.empty': 'Empty expression',
      'err.expected': 'Expected "{v}"',
      'err.incomplete': 'The expression is incomplete',
      'err.unexpected': 'Unexpected symbol "{v}"',
      'err.writeEq': 'Type an equation',
      'err.xNeedsY': 'After "x = …" write "; y = …" (parametric curve in u)',
      'err.unknownLhs': '"{l} =" is not recognized: use y =, r =, x = …; y = …, or an expression in x and y',
      'err.column': 'column',

      'lang.other': 'ES',
      'nav.create': 'Create',
      'nav.gallery': 'Gallery',
      'nav.wallpaper': 'Wallpaper',
      'nav.home': 'Home',

      'home.eyebrow': 'equations → 0s and 1s',
      'home.title': 'Your favorite equation,<br>alive in binary.',
      'home.lead': 'Type any formula and watch it come alive in a rain of zeros and ones. Then make it your Mac’s wallpaper.',
      'home.cta': 'Create my animation',
      'home.cta2': 'Use as wallpaper',
      'home.tryLabel': 'Type an equation',
      'home.tryGo': 'Open in the editor',
      'home.tryHint': 'Type your own equation here (for example <code>y = sin(x - t)</code>) and press <b>Enter</b> to open it in the editor.',
      'home.galleryTitle': 'Gallery',
      'home.gallerySub': 'Click one to open it in the editor and make it yours.',
      'home.wpTitle': 'Animated wallpaper on your Mac',
      'home.wpLead': 'macOS can’t play animated wallpapers on its own. <b>Plash</b>, a free app, shows any web page as your desktop background — that’s where Animatrix comes in.',
      'home.wp1': 'Install <a href="https://sindresorhus.com/plash" target="_blank" rel="noopener">Plash</a> (free, Mac App Store).',
      'home.wp2': 'In the editor, press <b>Wallpaper</b> and copy the link.',
      'home.wp3': 'In the Plash menu choose <b>Add Website…</b>, paste the link, done.',
      'home.wpTip1': 'Tip: choose <b>30 fps</b> to save battery; it looks just as smooth as a background.',
      'home.wpTip2': 'Prefer a still image? Export an <b>image</b> at <b>My screen</b> size in the editor and pick it in System Settings → Wallpaper.',
      'home.wpOther': 'Not on a Mac? Export a <b>video</b> or an <b>image</b> in the editor and use it as a background on Windows, your phone or anywhere else.',
      'home.wpCta': 'Create my wallpaper',
      'home.footer': 'Animatrix · made with math. No accounts, no tracking: everything stays in your browser.',

      'app.prev': 'Previous scene (←)',
      'app.next': 'Next scene (→)',
      'app.play': 'Pause / play (space)',
      'app.eq': 'Equation',
      'app.settings': 'Settings',
      'app.export': 'Export',
      'app.wallpaper': 'Wallpaper',
      'app.help': 'How to write equations',
      'set.lang': 'Language',
      'set.density': 'Density',
      'set.rain': 'Rain',
      'set.trail': 'Trail',
      'set.base': 'Zeros',
      'set.thick': 'Thickness',
      'set.speed': 'Speed',
      'exp.size': 'Size',
      'exp.myScreen': 'My screen',
      'exp.vertical': 'vertical',
      'exp.square': 'square',
      'exp.seconds': 'Seconds',
      'exp.image': 'Image',
      'exp.video': 'Video',
      'exp.link': 'Link',
      'exp.cancel': 'Cancel',
      'wp.title': 'Mac wallpaper',
      'wp.fps': 'Smoothness',
      'wp.fps60': '60 fps · max',
      'wp.fps30': '30 fps · saves battery',
      'wp.fps15': '15 fps · minimal',
      'wp.copy': 'Copy link',
      'wp.test': 'Preview',
      'wp.how': 'Paste it in <a href="https://sindresorhus.com/plash" target="_blank" rel="noopener">Plash</a> → <b>Add Website…</b> &nbsp;·&nbsp; <a href="index.html#wallpaper">full guide</a>',
      'help.body': `<p><b>y =</b> f(x) &nbsp;<code>y = sin(x - t)</code></p>
        <p><b>r =</b> f(θ) &nbsp;<code>r = 2 + cos(5θ + t)</code></p>
        <p><b>x =</b> …<b>; y =</b> … &nbsp;<code>x = 4sin(3u); y = 4sin(2u + t)</code></p>
        <p><b>field</b> of x, y, r, a &nbsp;<code>sin(3r - 4t) &gt; 0.6</code></p>
        <p class="dim">t time · mx, my mouse · several equations with <b>;</b><br>
        sin cos abs sqrt exp noise fbm fract pingpong… and easings: outElastic(t), inOutCubic(t)…</p>
        <p class="dim">space pause · ← → scenes · F fullscreen · H hide · <a href="index.html">home</a></p>`,
      'toast.imageSaved': 'Image saved',
      'toast.videoReady': 'Video ready',
      'toast.cancelled': 'Export cancelled',
      'toast.noVideo': 'This browser can’t record video',
      'toast.exportFail': 'Export failed: ',
      'toast.linkCopied': 'Link copied',
      'toast.linkInBar': 'Link is in the address bar',
      'toast.wpCopied': 'Link copied: paste it into Plash',
      'toast.badLink': 'The link is damaged; a sample scene was opened',
    },
  };

  const STORE = 'animatronix.lang'; // clave antigua: se conserva para no perder la preferencia guardada
  function detect() {
    try {
      const saved = globalThis.localStorage && localStorage.getItem(STORE);
      if (saved && DICT[saved]) return saved;
    } catch (e) { /* sin almacenamiento */ }
    const nav = (globalThis.navigator && (navigator.language || '')) || 'es';
    return /^es\b/i.test(nav) ? 'es' : 'en';
  }

  const I18N = {
    lang: detect(),
    dict: DICT,
    t(key, params) {
      const s = (DICT[I18N.lang] && DICT[I18N.lang][key]) ?? DICT.es[key] ?? key;
      return params ? s.replace(/\{(\w+)\}/g, (_, k) => (k in params ? params[k] : '')) : s;
    },
    /** Aplica las traducciones a todo el documento. */
    apply(root) {
      if (typeof document === 'undefined') return;
      root = root || document;
      document.documentElement.lang = I18N.lang;
      for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = I18N.t(el.dataset.i18n);
      for (const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML = I18N.t(el.dataset.i18nHtml);
      for (const el of root.querySelectorAll('[data-i18n-title]')) el.title = I18N.t(el.dataset.i18nTitle);
      for (const el of root.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', I18N.t(el.dataset.i18nAria));
      for (const el of root.querySelectorAll('[data-i18n-placeholder]')) el.placeholder = I18N.t(el.dataset.i18nPlaceholder);
    },
    set(lang) {
      if (!DICT[lang]) return;
      I18N.lang = lang;
      try { localStorage.setItem(STORE, lang); } catch (e) { /* sin almacenamiento */ }
      I18N.apply();
      for (const fn of I18N.listeners) fn(lang);
    },
    toggle() { I18N.set(I18N.lang === 'es' ? 'en' : 'es'); },
    listeners: [],
    onChange(fn) { I18N.listeners.push(fn); },
  };

  AX.i18n = I18N;
  AX.t = I18N.t;
})(globalThis.AX = globalThis.AX || {});
