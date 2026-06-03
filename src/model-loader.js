// ============================================================
// model-loader.js — Load GLB model via GLTFLoader
// Detects animations, bones, mesh structure.
// Tags meshes by body region for click hit-testing.
// ============================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  MODEL_PATH, MODEL_SCALE, CLICK_REGIONS,
} from './config.js';

// Public references
export let modelGroup = null;       // root group (what gets rotated)
export let animationMixer = null;
export let animationClips = [];
export let hasAnimations = false;
export let modelInfo = {};

// Mesh region tagging for click detection
// { head: Mesh[], chest: Mesh[], arms: Mesh[], legs: Mesh[], other: Mesh[] }
export let meshZones = { head: [], chest: [], arms: [], legs: [], other: [] };

// ==========================================================
// Load the model
// Returns: { success, hasAnimations, clipCount, meshCount, error? }
// ==========================================================
export async function loadModel(scene) {
  console.log('[model-loader] Path:', MODEL_PATH);
  console.log('[model-loader] Scale:', (MODEL_SCALE * 100).toFixed(0) + '%');

  return new Promise((resolve) => {
    const loader = new GLTFLoader();

    loader.load(
      MODEL_PATH,
      (gltf) => {
        console.log('[model-loader] ✅ Model loaded');

        const clips = gltf.animations || [];
        hasAnimations = clips.length > 0;
        animationClips = clips;

        // ── Count structure ──
        let meshCount = 0, boneCount = 0;
        gltf.scene.traverse((c) => {
          if (c.isMesh) meshCount++;
          if (c.isBone) boneCount++;
        });

        modelInfo = {
          meshCount,
          boneCount,
          clipCount: clips.length,
          clipNames: clips.map(c => c.name),
        };

        console.log('[model-loader] ── Info ──');
        console.log('  Meshes:', meshCount, ' | Bones:', boneCount, ' | Clips:', clips.length);
        if (clips.length > 0) {
          clips.forEach((c, i) => console.log(`  [${i}] "${c.name}" ${c.duration.toFixed(1)}s`));
        } else {
          console.warn('[model-loader] ⚠️ No built-in animations → programmatic mode');
        }

        // ── Build model group ──
        modelGroup = new THREE.Group();
        modelGroup.name = 'characterRoot';

        const loaded = gltf.scene;

        // Compute bounding box
        const bbox = new THREE.Box3().setFromObject(loaded);
        const size = new THREE.Vector3(); bbox.getSize(size);
        const center = new THREE.Vector3(); bbox.getCenter(center);
        console.log('[model-loader] BBox size:', size.x.toFixed(2), size.y.toFixed(2), size.z.toFixed(2));

        // Auto-scale: fit ~3.2 units tall, then apply MODEL_SCALE multiplier
        const DESIRED_HEIGHT = 3.2;
        const baseScale = DESIRED_HEIGHT / size.y;
        const finalScale = baseScale * MODEL_SCALE;
        loaded.scale.set(finalScale, finalScale, finalScale);
        console.log('[model-loader] Auto-fit:', baseScale.toFixed(3), '×', MODEL_SCALE, '=', finalScale.toFixed(3));

        // Center at origin
        loaded.position.set(
          -center.x * finalScale,
          -center.y * finalScale + 0.05,
          -center.z * finalScale,
        );

        // Enable shadows on all meshes
        loaded.traverse((c) => {
          if (c.isMesh) {
            c.castShadow = true;
            c.receiveShadow = true;
            if (c.material && c.material.color) c.material.needsUpdate = true;
          }
        });

        modelGroup.add(loaded);
        scene.add(modelGroup);

        // ── Tag mesh zones for region-based clicks ──
        _tagMeshZones();

        // ── AnimationMixer ──
        animationMixer = new THREE.AnimationMixer(modelGroup);
        if (hasAnimations) {
          clips.forEach(c => animationMixer.clipAction(c).play());
        }

        console.log('[model-loader] Ready. hasAnimations =', hasAnimations);
        resolve({ success: true, hasAnimations, clipCount: clips.length, meshCount, boneCount });
      },
      (p) => {
        if (p.total > 0) {
          const pct = Math.round((p.loaded / p.total) * 100);
          if (pct % 25 === 0) console.log(`[model-loader] ${pct}%...`);
        }
      },
      (err) => {
        const msg = err.message || String(err);
        console.error('[model-loader] ❌ Load failed:', msg);
        resolve({ success: false, error: msg });
      },
    );
  });
}

// ==========================================================
// Update animation mixer
// ==========================================================
export function updateMixer(dt) {
  if (animationMixer) animationMixer.update(dt);
}

// ==========================================================
// Tag mesh zones by name keywords
// ==========================================================
function _tagMeshZones() {
  meshZones = { head: [], chest: [], arms: [], legs: [], other: [] };
  if (!modelGroup) return;

  const allMeshes = [];
  modelGroup.traverse(c => { if (c.isMesh) allMeshes.push(c); });

  for (const mesh of allMeshes) {
    const name = (mesh.name || '').toLowerCase();
    let tagged = false;

    for (const kw of CLICK_REGIONS.headKeywords) {
      if (name.includes(kw)) { meshZones.head.push(mesh); tagged = true; break; }
    }
    if (!tagged) {
      for (const kw of CLICK_REGIONS.chestKeywords) {
        if (name.includes(kw)) { meshZones.chest.push(mesh); tagged = true; break; }
      }
    }
    if (!tagged) {
      for (const kw of CLICK_REGIONS.armKeywords) {
        if (name.includes(kw)) { meshZones.arms.push(mesh); tagged = true; break; }
      }
    }
    if (!tagged) {
      for (const kw of CLICK_REGIONS.legKeywords) {
        if (name.includes(kw)) { meshZones.legs.push(mesh); tagged = true; break; }
      }
    }
    if (!tagged) {
      meshZones.other.push(mesh);
    }
  }

  const counts = {
    head: meshZones.head.length,
    chest: meshZones.chest.length,
    arms: meshZones.arms.length,
    legs: meshZones.legs.length,
    other: meshZones.other.length,
  };
  console.log('[model-loader] Mesh zones:', JSON.stringify(counts));
}
