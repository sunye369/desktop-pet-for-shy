// ============================================================
// three-renderer.js — Three.js scene, camera, renderer, lights
// ============================================================

import * as THREE from 'three';
import { WINDOW_WIDTH, WINDOW_HEIGHT, CAMERA } from './config.js';

export let renderer, scene, camera;

let _clock;

// ==========================================================
// Initialize
// ==========================================================
export function initThreeJS() {
  // ── Renderer (transparent background) ──
  renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(WINDOW_WIDTH, WINDOW_HEIGHT);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  document.body.appendChild(renderer.domElement);

  // ── Scene ──
  scene = new THREE.Scene();

  // ── Camera ──
  camera = new THREE.PerspectiveCamera(
    CAMERA.fov,
    WINDOW_WIDTH / WINDOW_HEIGHT,
    CAMERA.near,
    CAMERA.far,
  );
  camera.position.set(...CAMERA.position);
  camera.lookAt(0, 0, 0);

  // ── Clock ──
  _clock = new THREE.Clock();

  // ── Lighting (bright, even — Hulk needs to be clearly visible) ──
  _setupLights();

  // ── Resize handler ──
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });

  console.log('[three-renderer] Initialized. Canvas:', WINDOW_WIDTH, 'x', WINDOW_HEIGHT);
}

// ==========================================================
// Per-frame helpers
// ==========================================================
export function getDeltaTime() {
  let dt = _clock.getDelta();
  if (dt > 0.1) dt = 0.1;
  if (dt <= 0) dt = 0.016;
  return dt;
}

export function getElapsedTime() {
  return _clock.getElapsedTime();
}

export function renderFrame() {
  renderer.render(scene, camera);
}

// ==========================================================
// Lighting — bright 3-point + hemisphere
// ==========================================================
function _setupLights() {
  // Hemisphere — sky/ground gradient for natural fill
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8);
  scene.add(hemi);

  // Ambient — ensures no pure black
  const ambient = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambient);

  // Key light — main directional from upper-front-right
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(5, 6, 7);
  key.castShadow = true;
  key.shadow.mapSize.width = 1024;
  key.shadow.mapSize.height = 1024;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 30;
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.bias = -0.0003;
  scene.add(key);

  // Fill light — from left, warm tint
  const fill = new THREE.DirectionalLight(0xffeedd, 0.7);
  fill.position.set(-4, 3, 3);
  scene.add(fill);

  // Rim light — from behind, greenish hint for Hulk
  const rim = new THREE.DirectionalLight(0xccffcc, 0.4);
  rim.position.set(0, 3, -4);
  scene.add(rim);

  console.log('[three-renderer] Lighting: hemisphere + ambient + 3 directional');
}
