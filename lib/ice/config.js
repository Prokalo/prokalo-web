// Ice-cave scroll scene (uberdesigner "alpha-project" look, in Prokalo's brand).
export const FRAME_COUNT = 120;
const ASSET_BASE = process.env.NEXT_PUBLIC_ICE_ASSETS || 'https://assets.uberdesigner.ai/alpha-project';
const pad = (i) => String(i).padStart(3, '0');
export const frameUrl = (i) => `${ASSET_BASE}/cave-${pad(i)}.jpg`;
export const depthUrl = (i) => `${ASSET_BASE}/depth-${pad(i)}.webp`;

export const SCROLL_SMOOTHING = 0.09; // per 60 fps frame
export const DEPTH_STRENGTH = { x: 0.0144, y: 0.0108 };
export const POINTER_SMOOTHING = 0.055;
export const CURSOR_SMOOTHING = 0.2;
export const TIMING = { // in scroll progress 0…1
  hero: { exit: [0.16, 0.28] },
  mid: { enter: [0.38, 0.46], exit: [0.58, 0.68] },
  cards: { enter: [0.76, 0.84] },
  final: { enter: [0.82, 0.9] },
};
export const ENTER_RISE = 24, EXIT_LIFT = -16; // design px
export const MIN_LOADER_MS = 1500, LOADER_TIMEOUT_MS = 8000, BURN_MS = 1150, INTRO_AT_MS = 760;

// Colour grade that turns the blue ice towards Prokalo teal.
export const GRADE = { hue: -0.58, saturation: 1, exposure: 0.8, strength: 1 };

// Burn preloader: Obsidian screen, teal rim.
export const BURN = { base: [8, 12, 11], rim: [0, 191, 165] };

// Where the frames' sample sculpture sits, so the Prokalo mark can cover it.
// [frame, centre x, centre y (top-down), width] as fractions of the 1920×1080 image.
export const MARK_TRACK = [
  [0, 0.499, 0.574, 0.036],
  [20, 0.5, 0.579, 0.042],
  [60, 0.501, 0.553, 0.064],
  [75, 0.501, 0.526, 0.103],
  [90, 0.501, 0.496, 0.1625],
  [98, 0.501, 0.483, 0.191],
  [110, 0.497, 0.472, 0.215],
  [119, 0.502, 0.473, 0.24],
];
export const MARK_SPIN = [99, 116]; // the sculpture turns between these frames
export const MARK_DEPTH = [0.12, 0.55]; // depth-map value at the sculpture, first → last frame
