// ============================================================
// app.js — Bootstrap: wire modules, game loop
// Hulk 3D Desktop Pet
// ============================================================

import {
  initThreeJS, renderFrame, getDeltaTime,
  scene, camera, renderer,
} from './three-renderer.js';

import { loadModel, updateMixer, hasAnimations, modelGroup } from './model-loader.js';

import { ActionController } from './action-controller.js';

import { InteractionManager } from './interaction-manager.js';

// ============================================================
// Boot
// ============================================================
async function boot() {
  console.log('╔══════════════════════════════════════╗');
  console.log('║   💪 Hulk Desktop Pet               ║');
  console.log('║   Three.js 3D Edition               ║');
  console.log('╚══════════════════════════════════════╝');

  // ── 1. Init renderer ──
  initThreeJS();

  // ── 2. Load model ──
  console.log('[app] Loading Hulk model...');
  const result = await loadModel(scene);

  if (!result.success) {
    const msg = result.error || 'Unknown error';
    console.error('[app] ❌ Load failed:', msg);
    document.body.innerHTML = `<div style="color:#ff4444;padding:30px;font-family:sans-serif;">
      <h2>模型加载失败</h2>
      <p>${msg}</p>
      <p>请确认文件存在于: <code>assets/models/hulk.glb</code></p>
    </div>`;
    return;
  }

  console.log('[app] Model loaded. hasAnimations =', hasAnimations);
  if (!hasAnimations) {
    console.warn('[app] ℹ️ 模型无内置动画 → 使用程序化动画');
  }

  // ── 3. Action controller ──
  const actionCtrl = new ActionController();

  // ── 4. Interaction manager ──
  const interaction = new InteractionManager(
    renderer.domElement, camera, modelGroup, actionCtrl,
  );

  // ── 5. Game loop ──
  console.log('[app] 🎬 Starting game loop...');

  function gameLoop(_ts) {
    const dt = getDeltaTime();

    try {
      // ── Interaction (modes, mouse-follow, Ctrl+rotate) ──
      interaction.update(dt);

      // ── Animation mixer (built-in clips) ──
      updateMixer(dt);

      // ── Action controller ──
      const actions = actionCtrl.update(dt);

      // ── Apply all transforms ──
      _applyTransforms(actions, interaction);

      // ── Render ──
      renderFrame();

    } catch (e) {
      console.error('[gameLoop] Error:', e.message, e.stack);
    }

    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
  console.log('[app] ✅ Hulk desktop pet is alive!');
}

// ==========================================================
// Apply transforms to modelGroup
//
// Rotation order:
//   X = mouse-follow + action + ctrl-rotate
//   Y = mouse-follow + action + ctrl-rotate
//   Z = action only (no mouse/ctrl on Z)
//
// Scale: ALWAYS uniform via setScalar
//
// Position: action offsets only
// ==========================================================
function _applyTransforms(actions, interaction) {
  if (!modelGroup) return;

  // ── Position ──
  modelGroup.position.set(
    (actions.posX || 0),
    (actions.posY || 0),
    (actions.posZ || 0),
  );

  // ── Rotation (additive layers) ──
  modelGroup.rotation.set(
    interaction.followRotX
      + (actions.rotX || 0)
      + interaction.ctrlRotX,

    interaction.followRotY
      + (actions.rotY || 0)
      + interaction.ctrlRotY,

    (actions.rotZ || 0),
    'YXZ',  // Yaw→Pitch→Roll order for natural 360° rotation
  );

  // ── Scale — ALWAYS uniform ──
  const s = 1 + (actions.uniformScale || 0);
  modelGroup.scale.setScalar(s);
}

// ==========================================================
// Wait for DOM
// ==========================================================
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
