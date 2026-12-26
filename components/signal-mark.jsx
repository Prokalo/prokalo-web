'use client';
import { useEffect, useRef } from 'react';

// The Prokalo bolt drawn in the same ordered-dither pixels as the signal field.
// A pixel outline with an empty inside, held still so the run console is the one thing moving in the hero.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const CELL = 4;
const BOLT = 'M291 84H578C640 84 682 127 682 189C682 253 637 301 576 301H445L571 188H339L278 301H415L161 552L246 370H125L291 84Z';
const BOX = { x: 125, y: 84, w: 557, h: 468 };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);

export default function SignalMark({ className, cx = 0.5, cy = 0.5, size = 0.9 }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d', { alpha: true });
    let w = 0, h = 0, img = null, palette = [];
    let shape = null, x0 = 0, x1 = 1, y0 = 0, y1 = 1;

    const readPalette = () => {
      const cs = getComputedStyle(canvas);
      palette = ['--teal', '--emerald', '--lime'].map((v) => hex((cs.getPropertyValue(v).trim() || '#00BFA5').padEnd(7, '0')));
    };
    const rasterize = () => {
      // Fit the bolt inside size × the field, centred on (cx, cy), then sample it into dither cells.
      // Below 900px the hero stacks, so the bolt moves up behind the headline instead of hiding behind the console.
      const narrow = w * CELL < 900;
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
      draw();
    };

    const draw = () => {
      if (!img || !shape) return;
      const d = img.data, span = Math.max(1, x1 - x0);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, k = i * 4, s = shape[i];
        if (!s) { d[k + 3] = 0; continue; }
        if (s !== 2) { d[k + 3] = 0; continue; } // outline only, the inside stays empty
        const v = 0.72; // denser than before, so the outline reads on its own
        if (v <= BAYER[(y & 3) * 4 + (x & 3)]) { d[k + 3] = 0; continue; }
        const g = Math.min(1, Math.max(0, (x - x0) / span));
        const c = palette.length ? (g < 0.5 ? mix(palette[0], palette[1], g * 2) : mix(palette[1], palette[2], (g - 0.5) * 2)) : [0, 191, 165];
        d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2];
        d[k + 3] = Math.min(255, 60 + v * 170);
      }
      ctx.putImageData(img, 0, 0);
    };

    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const themeObserver = new MutationObserver(() => { readPalette(); draw(); });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { ro.disconnect(); themeObserver.disconnect(); };
  }, [cx, cy, size]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
