// ============================================================
// action-controller.js — Hulk-themed random action state machine
//
// ★ ALL scale changes are UNIFORM (setScalar). No per-axis stretch.
// ============================================================

import { ACTIONS } from './config.js';

// ── HULK action definitions ──
const ACTION_DEFS = [
  // ── Common ──
  {
    name: 'idle_sway',
    zones: ['any'],
    weight: 14,
    duration: 3.5, blendIn: 0.5, hold: 2.0, blendOut: 0.5,
    motion: (t) => {
      const s = Math.sin(t * 2.5) * 0.04;
      return { rotZ: s };
    },
    desc: '身体轻微摇摆',
  },
  {
    name: 'look_left',
    zones: ['head'],
    weight: 10,
    duration: 3.5, blendIn: 0.4, hold: 1.5, blendOut: 0.4,
    target: { rotY: 0.3 },
    desc: '向左观察',
  },
  {
    name: 'look_right',
    zones: ['head'],
    weight: 10,
    duration: 3.5, blendIn: 0.4, hold: 1.5, blendOut: 0.4,
    target: { rotY: -0.3 },
    desc: '向右观察',
  },

  // ── Medium ──
  {
    name: 'head_nod',
    zones: ['head'],
    weight: 8,
    duration: 2.5, blendIn: 0.2, hold: 0.6, blendOut: 0.25,
    motion: (t) => {
      const nod = Math.sin(t / 0.8 * Math.PI * 2) * Math.exp(-t / 0.7) * 0.06;
      return { rotX: nod };
    },
    desc: '点头',
  },
  {
    name: 'head_roar',
    zones: ['head'],
    weight: 5,
    duration: 3.0, blendIn: 0.3, hold: 1.5, blendOut: 0.35,
    target: { rotX: -0.12, posY: 0.07 },
    motion: (t) => {
      if (t > 0.6 && t < 1.8) {
        return { rotZ: Math.sin(t * 20) * 0.025 * Math.exp(-(t - 0.6) * 1.2) };
      }
      return {};
    },
    desc: '怒吼',
  },

  // ── Chest ──
  {
    name: 'chest_pound',
    zones: ['chest'],
    weight: 7,
    duration: 2.8, blendIn: 0.2, hold: 1.0, blendOut: 0.3,
    motion: (t) => {
      const phase = t / 0.9;
      const pulse = Math.sin(phase * Math.PI * 2.2) * Math.exp(-phase * 0.7) * 0.04;
      return { uniformScale: pulse };
    },
    desc: '捶胸',
  },
  {
    name: 'muscle_flex',
    zones: ['chest', 'arms'],
    weight: 5,
    duration: 3.2, blendIn: 0.35, hold: 1.8, blendOut: 0.4,
    target: { uniformScale: 0.05, rotX: 0.05, posY: 0.05 },
    desc: '肌肉展示',
  },

  // ── Arms ──
  {
    name: 'arm_raise',
    zones: ['arms'],
    weight: 6,
    duration: 2.8, blendIn: 0.3, hold: 1.2, blendOut: 0.3,
    target: { rotZ: 0.07, posY: 0.04 },
    desc: '抬手',
  },
  {
    name: 'punch_right',
    zones: ['arms'],
    weight: 5,
    duration: 2.5, blendIn: 0.15, hold: 0.5, blendOut: 0.3,
    motion: (t) => {
      if (t < 0.35) {
        const e = t / 0.35;
        return { rotY: -0.08 * e, rotZ: 0.12 * e };
      } else if (t < 0.7) {
        const e = (t - 0.35) / 0.35;
        return { rotY: -0.08 + 0.16 * e, rotZ: 0.12 - 0.06 * e };
      } else {
        const e = Math.min(1, (t - 0.7) / 0.3);
        return { rotY: 0.08 * (1 - e), rotZ: 0.06 * (1 - e) };
      }
    },
    desc: '挥拳',
  },
  {
    name: 'battle_stance',
    zones: ['arms', 'chest'],
    weight: 4,
    duration: 3.5, blendIn: 0.35, hold: 2.0, blendOut: 0.45,
    target: { rotY: 0.15, rotX: 0.05, rotZ: -0.04, uniformScale: 0.04, posY: 0.04 },
    desc: '战斗姿势',
  },

  // ── Body / Legs ──
  {
    name: 'defense_stance',
    zones: ['chest', 'legs'],
    weight: 4,
    duration: 3.0, blendIn: 0.3, hold: 1.8, blendOut: 0.35,
    target: { uniformScale: -0.04, posY: -0.1, rotX: 0.06 },
    desc: '防御姿态',
  },
  {
    name: 'stomp',
    zones: ['legs'],
    weight: 5,
    duration: 2.2, blendIn: 0.1, hold: 0.2, blendOut: 0.35,
    motion: (t) => {
      if (t < 0.25) {
        const e = t / 0.25;
        return { posY: -0.12 * e, uniformScale: -0.04 * e };
      } else if (t < 0.45) {
        const e = (t - 0.25) / 0.2;
        return { posY: -0.12 + 0.18 * Math.sin(e * Math.PI), uniformScale: -0.04 + 0.06 * e };
      } else {
        const e = Math.min(1, (t - 0.45) / 0.3);
        return { posY: 0.06 * (1 - e), uniformScale: 0.02 * (1 - e) };
      }
    },
    desc: '跺脚',
  },
  {
    name: 'step_back',
    zones: ['legs', 'chest'],
    weight: 4,
    duration: 3.0, blendIn: 0.3, hold: 1.5, blendOut: 0.35,
    target: { rotX: 0.06, posY: -0.08, uniformScale: -0.04 },
    desc: '后退一步',
  },
];

// ── Build weighted pool ──
let _actionPool = [];
function _buildPool() {
  _actionPool = [];
  for (const def of ACTION_DEFS) {
    for (let i = 0; i < def.weight; i++) _actionPool.push(def);
  }
}
_buildPool();
const _totalWeight = ACTION_DEFS.reduce((s, d) => s + d.weight, 0);

// ── Utilities ──
function _lerp(a, b, t) { return a + (b - a) * t; }
function _easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
const ZERO = { posX: 0, posY: 0, posZ: 0, rotX: 0, rotY: 0, rotZ: 0, uniformScale: 0 };

// ==========================================================
// ActionController class
// ==========================================================
export class ActionController {
  constructor() {
    this._elapsed = 0;
    this._idleTimer = 0;
    this._nextActionTime = _randRange(ACTIONS.cooldownMin, ACTIONS.cooldownMax);

    this._currentAction = null;
    this._actionTimer = 0;
    this._actionPhase = 'idle';   // idle | blendIn | hold | blendOut

    // Output: position offsets, rotation offsets, uniform scale offset
    this._output = {
      posX: 0, posY: 0, posZ: 0,
      rotX: 0, rotY: 0, rotZ: 0,
      uniformScale: 0,
    };
    this._rawOffset = { ...ZERO };

    // Whether an action is currently playing
    this.isPlaying = false;
    this.lastActionName = 'none';
  }

  // ==========================================================
  // Main update — returns transform offsets
  // ==========================================================
  update(dt) {
    this._elapsed += dt;

    if (this._currentAction) {
      this.isPlaying = true;
      this._updateAction(dt);
    } else {
      this.isPlaying = false;
      this._updateIdleCooldown(dt);
    }

    const idle = this._computeIdle();
    const offset = this._computeActionOffset(dt);
    this._output = _merge(idle, offset);
    return { ...this._output };
  }

  // ==========================================================
  // Trigger a reaction from click, optionally zone-specific
  // ==========================================================
  triggerReaction(zone = 'any') {
    const candidates = ACTION_DEFS.filter(d =>
      d.zones.includes(zone) || d.zones.includes('any'),
    );
    if (candidates.length === 0) return this.triggerReaction('any');

    const action = candidates[Math.floor(Math.random() * candidates.length)];
    console.log(`[action] 🖱️ Click (${zone}) → "${action.name}" — ${action.desc}`);
    this._startAction(action);
  }

  // ==========================================================
  // Internal
  // ==========================================================
  _updateIdleCooldown(dt) {
    this._idleTimer += dt;
    if (this._idleTimer >= this._nextActionTime) {
      this._idleTimer = 0;
      this._nextActionTime = _randRange(ACTIONS.cooldownMin, ACTIONS.cooldownMax);
      this._pickRandomAction();
    }
  }

  _pickRandomAction() {
    const idx = Math.floor(Math.random() * _actionPool.length);
    const action = _actionPool[idx];
    console.log(`[action] 🎲 Random → "${action.name}" — ${action.desc} (weight ${action.weight}/${_totalWeight})`);
    this._startAction(action);
  }

  _startAction(action) {
    this._currentAction = action;
    this._actionTimer = 0;
    this._actionPhase = 'blendIn';
    this.lastActionName = action.name;
  }

  _updateAction(dt) {
    const a = this._currentAction;
    this._actionTimer += dt;

    let phaseDuration;
    switch (this._actionPhase) {
      case 'blendIn':  phaseDuration = a.blendIn;  break;
      case 'hold':     phaseDuration = a.hold;     break;
      case 'blendOut': phaseDuration = a.blendOut; break;
      default:         phaseDuration = 0;
    }

    if (this._actionTimer >= phaseDuration) {
      this._actionTimer = 0;
      if (this._actionPhase === 'blendIn') this._actionPhase = 'hold';
      else if (this._actionPhase === 'hold') this._actionPhase = 'blendOut';
      else {
        this._currentAction = null;
        this._actionPhase = 'idle';
        this._idleTimer = 0;
        this._nextActionTime = _randRange(ACTIONS.cooldownMin, ACTIONS.cooldownMax);
      }
    }
  }

  // ==========================================================
  // Idle base: breathing (uniform scale), float, sway
  // ==========================================================
  _computeIdle() {
    const e = this._elapsed;
    return {
      posX: 0,
      posY: Math.sin(e * 1.3) * 0.05,
      posZ: 0,
      rotX: 0,
      rotY: 0,
      rotZ: Math.sin(e * 1.1 + 0.7) * 0.02,
      uniformScale: Math.sin(e * 1.8) * 0.012,
    };
  }

  // ==========================================================
  // Action offset with smooth blend
  // ==========================================================
  _computeActionOffset(dt) {
    const a = this._currentAction;

    if (!a) {
      // Drift toward zero
      this._rawOffset = _lerpObj(this._rawOffset, ZERO, 0.12);
      return { ...this._rawOffset };
    }

    // Desired offset
    let desired;
    if (a.motion) {
      desired = { ...ZERO, ...a.motion(this._actionTimer) };
    } else if (a.target) {
      desired = { ...ZERO, ...a.target };
    } else {
      desired = { ...ZERO };
    }

    // Blend factor
    let factor;
    switch (this._actionPhase) {
      case 'blendIn':  factor = this._actionTimer / a.blendIn;  break;
      case 'hold':     factor = 1;                              break;
      case 'blendOut': factor = 1 - this._actionTimer / a.blendOut; break;
      default:         factor = 0;
    }
    factor = _easeInOutCubic(Math.max(0, Math.min(1, factor)));

    const scaled = {};
    for (const k of Object.keys(desired)) {
      scaled[k] = (desired[k] || 0) * factor;
    }

    const speed = a.motion ? 0.22 : 0.14;
    this._rawOffset = _lerpObj(this._rawOffset, scaled, speed);

    return { ...this._rawOffset };
  }
}

// ── Helpers ──
function _randRange(min, max) { return min + Math.random() * (max - min); }

function _lerpObj(cur, tgt, speed) {
  const r = {};
  for (const k of Object.keys(tgt)) {
    r[k] = _lerp(cur[k] || 0, tgt[k] || 0, speed);
  }
  return r;
}

function _merge(base, off) {
  const r = { ...base };
  for (const k of Object.keys(off)) {
    if (typeof off[k] === 'number') r[k] = (r[k] || 0) + off[k];
    else r[k] = off[k];
  }
  return r;
}
