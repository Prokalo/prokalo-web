'use client';
import { useEffect, useRef } from 'react';
import { onPulse } from '../lib/ledger-pulse.js';

// An ordered-dither field: a slow ridge of light in Prokalo's palette that answers each ledger event with a pulse.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const CELL = 4; // CSS px per dither pixel

function hash(x) { x = Math.sin(x * 127.1) * 43758.5453; return x - Math.floor(x); }
function noise1(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; }
function ridge(x, t) {
  return 0.55 * noise1(x * 1.6 + t * 0.05) + 0.28 * noise1(x * 4.1 - t * 0.08 + 7) + 0.17 * noise1(x * 9.3 + t * 0.11 + 19);
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export default function SignalField({ className }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d', { alpha: true });
    const reduced = false; // the site animates for every visitor, whatever their motion setting
    let w = 0, h = 0, img = null, raf = 0, alive = true, last = 0, palette = [];
    const pulses = [];

    const readPalette = () => {
      const cs = getComputedStyle(canvas);
      palette = ['--teal', '--emerald', '--lime'].map((v) => hex((cs.getPropertyValue(v).trim() || '#00BFA5').padEnd(7, '0')));
    };
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width / CELL)); h = Math.max(1, Math.round(r.height / CELL));
      canvas.width = w; canvas.height = h;
      img = ctx.createImageData(w, h);
      readPalette();
      draw(performance.now());
    };

    const draw = (now) => {
      if (!img) return;
      const t = now / 1000, d = img.data;
      for (let i = pulses.length - 1; i >= 0; i--) if (now - pulses[i].start > 2600) pulses.splice(i, 1);
      for (let x = 0; x < w; x++) {
        const nx = x / w;
        const crest = h * (0.5 + 0.34 * ridge(nx * 2.2, reduced ? 0 : t)); // ridge height in dither rows
        for (let y = 0; y < h; y++) {
          const k = (y * w + x) * 4;
          const below = (y - crest) / (h - crest + 1);
          let v = 0;
          if (below > 0) v = 0.62 - below * 0.75; // brightest at the crest, thinning downward
          else v = Math.max(0, 0.2 + below * 5) * 0.3; // a faint haze above
          // A pulse is a ring of light moving out from where the event happened.
          for (const p of pulses) {
            const age = (now - p.start) / 1000;
            const dist = Math.hypot(x - p.x * w, (y - p.y * h) * 1.6);
            const ring = dist - age * 70;
            v += Math.exp(-(ring * ring) / 40) * Math.max(0, 1 - age / 2.6) * p.strength;
          }
          const lit = v > BAYER[(y & 3) * 4 + (x & 3)];
          if (!lit) { d[k + 3] = 0; continue; }
          const band = below > 0 ? (below < 0.08 ? 2 : below < 0.35 ? 1 : 0) : 1;
          const c = palette[band] || [0, 191, 165];
          d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2];
          d[k + 3] = Math.min(255, 70 + v * 150);
        }
      }
      ctx.putImageData(img, 0, 0);
    };

    const loop = (now) => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return; // ~30 fps is plenty for a dither field
      last = now;
      draw(now);
    };

    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const themeObserver = new MutationObserver(() => { readPalette(); draw(performance.now()); });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const off = onPulse(({ x = 0.7, y = 0.6, strength = 0.7 } = {}) => {
      const r = canvas.getBoundingClientRect();
      // x and y arrive as page coordinates; turn them into fractions of the field.
      pulses.push({ x: (x - r.left) / r.width, y: (y - r.top) / r.height, strength, start: performance.now() });
      if (pulses.length > 6) pulses.shift();
      if (reduced) draw(performance.now());
    });
    if (!reduced) raf = requestAnimationFrame(loop);
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); themeObserver.disconnect(); off(); };
  }, []);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
