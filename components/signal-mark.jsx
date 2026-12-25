'use client';
import { useEffect, useRef } from 'react';
import { onPulse } from '../lib/ledger-pulse.js';

// The Prokalo bolt drawn in the same ordered-dither pixels as the signal field.
// A bright pixel outline, a faint fill, a slow light sweep, and a flare each time the run console logs an event.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const CELL = 4;
const BOLT = 'M291 84H578C640 84 682 127 682 189C682 253 637 301 576 301H445L571 188H339L278 301H415L161 552L246 370H125L291 84Z';
const BOX = { x: 125, y: 84, w: 557, h: 468 };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);

export default function SignalMark({ className, cx = 0.5, cy = 0.5, size = 0.9, stack = true }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d', { alpha: true });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, img = null, raf = 0, alive = true, last = 0, palette = [];
    let shape = null, x0 = 0, x1 = 1, y0 = 0, y1 = 1;
    const pulses = [];

    const readPalette = () => {
      const cs = getComputedStyle(canvas);
      palette = ['--teal', '--emerald', '--lime'].map((v) => hex((cs.getPropertyValue(v).trim() || '#00BFA5').padEnd(7, '0')));
    };
    const rasterize = () => {
      // Fit the bolt inside size × the field, centred on (cx, cy), then sample it into dither cells.
      // Below 900px the hero stacks, so the bolt moves up behind the headline instead of hiding behind the console.
      const narrow = stack && w * CELL < 900;
      const s = narrow ? Math.min((w * 0.86) / BOX.w, (h * 0.5) / BOX.h) : Math.min((h * size) / BOX.h, (w * size) / BOX.w);
      const mx = narrow ? w * 0.56 : w * cx;
      const my = narrow ? (BOX.h * s) / 2 + 56 / CELL : h * cy;
      x0 = mx - (BOX.w * s) / 2; x1 = mx + (BOX.w * s) / 2; y0 = my - (BOX.h * s) / 2; y1 = my + (BOX.h * s) / 2;
      const off = document.createElement('canvas'); off.width = w; off.height = h;
      const o = off.getContext('2d');
      o.setTransform(s, 0, 0, s, x0 - BOX.x * s, y0 - BOX.y * s);
      o.fill(new Path2D(BOLT));
      const a = o.getImageData(0, 0, w, h).data;
      const inside = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) inside[i] = a[i * 4 + 3] > 127 ? 1 : 0;
      shape = new Uint8Array(w * h); // 0 outside, 1 fill, 2 outline
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!inside[i]) continue;
        let edge = false;
        for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || !inside[ny * w + nx]) { edge = true; break; }
        }
        shape[i] = edge ? 2 : 1;
      }
    };
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width / CELL)); h = Math.max(1, Math.round(r.height / CELL));
      canvas.width = w; canvas.height = h;
      img = ctx.createImageData(w, h);
      readPalette(); rasterize();
      draw(performance.now());
    };

    const draw = (now) => {
      if (!img || !shape) return;
      const t = reduced ? 0 : now / 1000, d = img.data;
      for (let i = pulses.length - 1; i >= 0; i--) if (now - pulses[i].start > 2600) pulses.splice(i, 1);
      let flare = 0;
      for (const p of pulses) flare += Math.exp(-((now - p.start) / 1000) * 2.4) * p.strength * 0.18;
      const span = Math.max(1, x1 - x0), tall = Math.max(1, y1 - y0);
      const sweepAt = ((t * 0.16) % 1.6) - 0.3; // a diagonal sweep crosses the mark every 10 s
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, k = i * 4, s = shape[i];
        if (!s) { d[k + 3] = 0; continue; }
        const u = (x - x0) / span, vv = (y - y0) / tall;
        const diag = u * 0.7 + vv * 0.3 - sweepAt;
        const sweep = reduced ? 0 : Math.exp(-(diag * diag) / 0.004) * 0.32;
        let v = s === 2 ? 0.46 : 0.05;
        v += (sweep + flare) * (s === 2 ? 1 : 0.55);
        for (const p of pulses) {
          const age = (now - p.start) / 1000;
          const ring = Math.hypot(x - p.x * w, (y - p.y * h) * 1.6) - age * 70;
          v += Math.exp(-(ring * ring) / 50) * Math.max(0, 1 - age / 2.6) * p.strength * (s === 2 ? 0.7 : 0.4);
        }
        if (v <= BAYER[(y & 3) * 4 + (x & 3)]) { d[k + 3] = 0; continue; }
        const g = Math.min(1, Math.max(0, u));
        const c = palette.length ? (g < 0.5 ? mix(palette[0], palette[1], g * 2) : mix(palette[1], palette[2], (g - 0.5) * 2)) : [0, 191, 165];
        d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2];
        d[k + 3] = Math.min(255, 60 + v * 170);
      }
      ctx.putImageData(img, 0, 0);
    };

    const loop = (now) => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return;
      last = now;
      draw(now);
    };

    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const themeObserver = new MutationObserver(() => { readPalette(); draw(performance.now()); });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const off = onPulse(({ x = 0.7, y = 0.6, strength = 0.7 } = {}) => {
      const r = canvas.getBoundingClientRect();
      pulses.push({ x: (x - r.left) / r.width, y: (y - r.top) / r.height, strength, start: performance.now() });
      if (pulses.length > 6) pulses.shift();
      if (reduced) draw(performance.now());
    });
    if (!reduced) raf = requestAnimationFrame(loop);
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); themeObserver.disconnect(); off(); };
  }, [cx, cy, size, stack]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
