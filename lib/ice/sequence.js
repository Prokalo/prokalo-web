import { FRAME_COUNT, frameUrl, depthUrl } from './config.js';

// Frames stay loaded for the life of the page, so coming back to the home page is instant.
const shared = { frames: new Array(FRAME_COUNT).fill(null), state: new Array(FRAME_COUNT).fill(0), promises: [] };

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

export class Sequence {
  constructor() { this.destroyed = false; this.timer = 0; }

  load(i) {
    if (shared.state[i]) return shared.promises[i];
    shared.state[i] = 1;
    const p = Promise.all([loadImage(frameUrl(i)), loadImage(depthUrl(i))]).then(
      ([color, depth]) => { shared.frames[i] = { color, depth, index: i }; shared.state[i] = 2; },
      (err) => { shared.state[i] = 3; console.warn(err.message); },
    );
    shared.promises[i] = p;
    return p;
  }

  /** Resolves once frame 0 has loaded or failed; the rest keep loading in batches. */
  start() {
    return this.load(0).then(() => {
      if (this.destroyed) return;
      const first = [];
      for (let i = 1; i <= 8 && i < FRAME_COUNT; i++) first.push(this.load(i));
      Promise.allSettled(first).then(() => this.batch(9));
    });
  }

  batch(from) {
    if (this.destroyed || from >= FRAME_COUNT) return;
    const ps = [];
    for (let i = from; i < Math.min(from + 4, FRAME_COUNT); i++) ps.push(this.load(i));
    Promise.allSettled(ps).then(() => { if (!this.destroyed) this.timer = setTimeout(() => this.batch(from + 4), 20); });
  }

  request(i) { if (!shared.state[i]) this.load(i); }

  get firstReady() { return shared.state[0] >= 2; }

  nearest(i) {
    const f = shared.frames;
    if (f[i]) return f[i];
    for (let d = 1; d < FRAME_COUNT; d++) {
      if (i - d >= 0 && f[i - d]) return f[i - d];
      if (i + d < FRAME_COUNT && f[i + d]) return f[i + d];
    }
    return null;
  }

  destroy() { this.destroyed = true; clearTimeout(this.timer); }
}
