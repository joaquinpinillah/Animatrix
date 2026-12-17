/* ═══════════════════════════════════════════════════════════════
   MÓDULO 3 · Motor de tiempo y easing — Reloj
   Modos de bucle: loop (vuelve a 0) · pingpong (ida y vuelta)
                   once (se detiene al final) · infinite (t crece sin fin)
   ═══════════════════════════════════════════════════════════════ */
(function (AX) {
  'use strict';

  class Clock {
    constructor(o = {}) {
      this.time = 0;
      this.duration = o.duration || 8;
      this.speed = o.speed || 1;
      this.loop = o.loop || 'loop';
      this.playing = o.playing !== false;
      this.dir = 1;
      this.listeners = new Set();
    }
    get progress() {
      const d = this.duration;
      return this.loop === 'infinite' ? (this.time / d) % 1 : Math.min(1, Math.max(0, this.time / d));
    }
    /** Avanza dtReal segundos reales. Devuelve el delta de tiempo de animación aplicado. */
    tick(dtReal) {
      if (!this.playing) return 0;
      const before = this.time, d = this.duration;
      let t = this.time + dtReal * this.speed * this.dir;
      switch (this.loop) {
        case 'loop':
          if (t >= d) t = t % d;
          if (t < 0) t = d + (t % d);
          break;
        case 'pingpong':
          if (t >= d) { t = d - (t - d); this.dir = -1; }
          if (t <= 0) { t = -t; this.dir = 1; }
          break;
        case 'once':
          if (t >= d) { t = d; this.playing = false; this.emit('end'); }
          if (t < 0) t = 0;
          break;
        case 'infinite':
          break;
      }
      this.time = t;
      const delta = t - before;
      // Un salto de bucle no es un paso de simulación hacia atrás: lo reportamos como avance normal
      return Math.abs(delta) > d * 0.5 ? dtReal * this.speed : delta;
    }
    seek(t) { this.time = Math.max(0, this.loop === 'infinite' ? t : Math.min(this.duration, t)); this.emit('seek'); }
    play() { if (this.loop === 'once' && this.time >= this.duration) this.time = 0; this.playing = true; this.emit('play'); }
    pause() { this.playing = false; this.emit('pause'); }
    toggle() { this.playing ? this.pause() : this.play(); }
    restart() { this.time = 0; this.dir = 1; this.emit('seek'); }
    on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
    emit(ev) { for (const fn of this.listeners) fn(ev, this); }
  }

  AX.Clock = Clock;
})(globalThis.AX = globalThis.AX || {});
