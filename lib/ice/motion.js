import { ENTER_RISE, EXIT_LIFT } from './config.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (t) => t * t * (3 - 2 * t);
export const invLerp = (a, b, v) => clamp((v - a) / (b - a || 1));
/** Frame-rate independent smoothing factor for a per-60fps-frame factor f. */
export const damp = (f, dt) => 1 - Math.pow(1 - f, clamp(dt, 0, 100) / 16.67);

export function stateStyle(progress, { enter, exit }) {
  let opacity = 1, y = 0;
  if (enter && progress < enter[1]) {
    const t = smoothstep(invLerp(enter[0], enter[1], progress));
    opacity = t; y = lerp(ENTER_RISE, 0, t);
  } else if (exit && progress > exit[0]) {
    const t = smoothstep(invLerp(exit[0], exit[1], progress));
    opacity = 1 - t; y = lerp(0, EXIT_LIFT, t);
  }
  return { opacity, y, visible: opacity > 0.002 };
}

/** Interpolate the sculpture track at a fractional frame. */
export function trackAt(track, frame) {
  if (frame <= track[0][0]) return track[0].slice(1);
  for (let i = 1; i < track.length; i++) {
    const [f1, ...b] = track[i];
    if (frame <= f1) {
      const [f0, ...a] = track[i - 1];
      const t = (frame - f0) / (f1 - f0);
      return a.map((v, k) => lerp(v, b[k], t));
    }
  }
  return track[track.length - 1].slice(1);
}
