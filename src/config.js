// ============================================================
// config.js — Central configuration for the Hulk desktop pet
// ============================================================

// ★ MODEL — Change this to load a different model
export const MODEL_PATH = 'assets/models/hulk.glb';

// Model display scale (1.0 = auto-fit, lower = smaller)
// 0.7 = 30% smaller than the auto-fitted size
export const MODEL_SCALE = 0.7;

// ── Window ──
export const WINDOW_WIDTH = 420;
export const WINDOW_HEIGHT = 520;

// ── Camera ──
export const CAMERA = {
  fov: 45,
  near: 0.1,
  far: 100,
  position: [0, 0.2, 4.5],
};

// ── Ctrl+Rotate ──
export const CTRL_ROTATE = {
  sensitivityX: 0.005,  // rad per px horizontal drag
  sensitivityY: 0.003,  // rad per px vertical drag
  maxPitch: 0.349,      // ±20° in radians (20 * PI/180)
};

// ── Mouse Follow ──
export const MOUSE_FOLLOW = {
  maxY: 0.436,       // ±25° in radians
  maxX: 0.175,       // ±10° in radians
  lerpSpeed: 0.06,   // per-frame smoothing
};

// ── Actions ──
export const ACTIONS = {
  cooldownMin: 6,
  cooldownMax: 15,
};

// ── Region-based click ──
export const CLICK_REGIONS = {
  headKeywords: ['head', 'face', 'eye', 'mouth', 'jaw', 'skull', 'nose', 'ear'],
  chestKeywords: ['chest', 'torso', 'body', 'rib', 'abs', 'pec', 'spine'],
  armKeywords: ['arm', 'hand', 'finger', 'shoulder', 'elbow', 'wrist', 'forearm', 'bicep', 'tricep', 'fist'],
  legKeywords: ['leg', 'foot', 'thigh', 'knee', 'calf', 'shin', 'ankle', 'toe'],
};
