// ============================================================
// interaction-manager.js — Mouse input for Hulk desktop pet
//
// Mode machine:
//   mouse-follow  — default: model looks at cursor (smooth lerp)
//   window-drag   — left button, no Ctrl: drag moves window
//   model-rotate  — left button + Ctrl: drag rotates model
//   action-playing — action controller active, then back to follow
//
// ★ Ctrl key is the gate: Ctrl+drag=rotate, no-Ctrl+drag=move window
// ============================================================

import * as THREE from 'three';
import { CTRL_ROTATE, MOUSE_FOLLOW } from './config.js';
import { meshZones } from './model-loader.js';

export class InteractionManager {
  constructor(rendererEl, camera, modelGroup, actionController) {
    this._dom = rendererEl;
    this._camera = camera;
    this._model = modelGroup;
    this._actionCtrl = actionController;

    // ── Raycaster ──
    this._raycaster = new THREE.Raycaster();
    this._raycaster.far = 20;
    this._mouseNDC = new THREE.Vector2();

    // ── Current mode ──
    this._mode = 'mouse-follow';
    // Modes: 'mouse-follow' | 'window-drag' | 'model-rotate' | 'action-playing'

    // ── Pointer state ──
    this._isPointerDown = false;
    this._isDragging = false;
    this._dragPrevScreenX = 0;
    this._dragPrevScreenY = 0;
    this._pointerDownScreenX = 0;
    this._pointerDownScreenY = 0;
    this._pointerDownTime = 0;
    this._totalDragDist = 0;
    this._dragThreshold = 3;

    // ── Mouse position (normalised -1..1) ──
    this._mouseX = 0;
    this._mouseY = 0;

    // ── Ctrl+rotate cumulative rotation ──
    this.ctrlRotY = 0;      // Y-axis (360° horizontal)
    this.ctrlRotX = 0;      // X-axis pitch (clamped ±20°)

    // ── Mouse-follow smoothed rotation ──
    this.followRotY = 0;
    this.followRotX = 0;

    // ── Last click (for double-click detection) ──
    this._lastClickTime = 0;

    // ── Bind ──
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onContextMenu = this._onContextMenu.bind(this);
    this._onMouseLeave = this._onMouseLeave.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);

    // ── Attach ──
    this._dom.addEventListener('mousedown', this._onMouseDown);
    this._dom.addEventListener('mousemove', this._onMouseMove);
    this._dom.addEventListener('mouseup', this._onMouseUp);
    this._dom.addEventListener('contextmenu', this._onContextMenu);
    this._dom.addEventListener('mouseleave', this._onMouseLeave);
    // We track Ctrl via key events so we don't miss it
    window.addEventListener('keydown', this._onKeyDown, true);
    window.addEventListener('keyup', this._onKeyUp, true);

    this._ctrlHeld = false;

    console.log('[interaction] OK. Ctrl+drag=rotate | drag=move window | idle=mouse-follow');
    console.log('[interaction] mode =', this._mode);
  }

  // ==========================================================
  // Per-frame update
  // ==========================================================
  update(_dt) {
    // ── Determine mode for logging ──
    const prevMode = this._mode;

    if (this._actionCtrl.isPlaying) {
      this._mode = 'action-playing';
    } else if (this._isDragging) {
      if (this._ctrlHeld) {
        this._mode = 'model-rotate';
      } else {
        this._mode = 'window-drag';
      }
    } else {
      this._mode = 'mouse-follow';
    }

    if (this._mode !== prevMode) {
      console.log('[interaction] mode =', this._mode);
    }

    // ── Mouse-follow smoothing ──
    if (!this._isDragging) {
      const tgtY = this._mouseX * MOUSE_FOLLOW.maxY;
      const tgtX = -this._mouseY * MOUSE_FOLLOW.maxX;
      this.followRotY += (tgtY - this.followRotY) * MOUSE_FOLLOW.lerpSpeed;
      this.followRotX += (tgtX - this.followRotX) * MOUSE_FOLLOW.lerpSpeed;
    }

    // ── Clamp ctrl pitch ──
    this.ctrlRotX = Math.max(-CTRL_ROTATE.maxPitch, Math.min(CTRL_ROTATE.maxPitch, this.ctrlRotX));
  }

  // ==========================================================
  // Hit test
  // ==========================================================
  _hitTest(event) {
    if (!this._model) return null;

    const rect = this._dom.getBoundingClientRect();
    this._mouseNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this._mouseNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this._raycaster.setFromCamera(this._mouseNDC, this._camera);

    const meshes = [];
    this._model.traverse(c => { if (c.isMesh) meshes.push(c); });

    const hits = this._raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;

    const obj = hits[0].object;
    let zone = 'other';
    if (meshZones.head.some(m => m === obj)) zone = 'head';
    else if (meshZones.chest.some(m => m === obj)) zone = 'chest';
    else if (meshZones.arms.some(m => m === obj)) zone = 'arms';
    else if (meshZones.legs.some(m => m === obj)) zone = 'legs';

    return { zone, meshName: obj.name };
  }

  // ==========================================================
  // Event: pointer down
  // ==========================================================
  _onMouseDown(e) {
    this._isPointerDown = true;
    this._isDragging = false;
    this._dragPrevScreenX = e.screenX;
    this._dragPrevScreenY = e.screenY;
    this._pointerDownScreenX = e.screenX;
    this._pointerDownScreenY = e.screenY;
    this._pointerDownTime = Date.now();
    this._totalDragDist = 0;

    // Always prevent default so the canvas captures the event
    e.preventDefault();
    e.stopPropagation();
  }

  // ==========================================================
  // Event: pointer move
  // ==========================================================
  _onMouseMove(e) {
    // Track mouse for look-at
    const rect = this._dom.getBoundingClientRect();
    this._mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this._mouseY = Math.max(-1, Math.min(1,
      ((e.clientY - rect.top) / rect.height) * 2 - 1
    ));

    if (!this._isPointerDown) return;

    // Distance from pointer-down
    this._totalDragDist = Math.hypot(
      e.screenX - this._pointerDownScreenX,
      e.screenY - this._pointerDownScreenY,
    );

    // Threshold
    if (this._totalDragDist > this._dragThreshold && !this._isDragging) {
      this._isDragging = true;
    }

    if (!this._isDragging) return;

    // Delta
    const dx = e.screenX - this._dragPrevScreenX;
    const dy = e.screenY - this._dragPrevScreenY;
    this._dragPrevScreenX = e.screenX;
    this._dragPrevScreenY = e.screenY;

    if (e.ctrlKey || e.metaKey) {
      // ── Model rotate (Ctrl held) ──
      this.ctrlRotY += dx * CTRL_ROTATE.sensitivityX;
      this.ctrlRotX += dy * CTRL_ROTATE.sensitivityY;
    } else {
      // ── Window move ──
      if (window.electronAPI && window.electronAPI.moveWindow) {
        window.electronAPI.moveWindow(dx, dy);
      }
    }
  }

  // ==========================================================
  // Event: pointer up
  // ==========================================================
  _onMouseUp(e) {
    if (!this._isPointerDown) return;

    const elapsed = Date.now() - this._pointerDownTime;

    if (!this._isDragging && this._totalDragDist < this._dragThreshold && elapsed < 400) {
      // It was a click — trigger action
      const hit = this._hitTest(e);
      if (hit) {
        this._handleClick(e, hit.zone);
      }
    }

    this._isPointerDown = false;
    this._isDragging = false;
  }

  // ==========================================================
  // Click handler with double-click detection
  // ==========================================================
  _handleClick(e, zone) {
    const now = Date.now();

    if (now - this._lastClickTime < 350) {
      // Double-click → reset rotation to front
      console.log('[interaction] 🔄 Double-click → reset rotation to front');
      this.ctrlRotY = 0;
      this.ctrlRotX = 0;
      this._lastClickTime = 0;
      return;
    }

    this._lastClickTime = now;
    console.log(`[interaction] 👆 Click zone="${zone}"`);
    this._actionCtrl.triggerReaction(zone);
  }

  // ==========================================================
  // Right-click → quit menu
  // ==========================================================
  _onContextMenu(e) {
    e.preventDefault();
    if (window.electronAPI && window.electronAPI.showContextMenu) {
      window.electronAPI.showContextMenu();
    }
  }

  // ==========================================================
  // Mouse leave
  // ==========================================================
  _onMouseLeave() {
    this._mouseX = 0;
    this._mouseY = 0;
  }

  // ==========================================================
  // Keyboard: track Ctrl
  // ==========================================================
  _onKeyDown(e) {
    if (e.key === 'Control') this._ctrlHeld = true;
  }
  _onKeyUp(e) {
    if (e.key === 'Control') this._ctrlHeld = false;
  }

  dispose() {
    this._dom.removeEventListener('mousedown', this._onMouseDown);
    this._dom.removeEventListener('mousemove', this._onMouseMove);
    this._dom.removeEventListener('mouseup', this._onMouseUp);
    this._dom.removeEventListener('contextmenu', this._onContextMenu);
    this._dom.removeEventListener('mouseleave', this._onMouseLeave);
    window.removeEventListener('keydown', this._onKeyDown, true);
    window.removeEventListener('keyup', this._onKeyUp, true);
  }
}
