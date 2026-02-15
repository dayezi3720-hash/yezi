import * as THREE from 'three';
import { createScene } from './scene.js';
import { createPlayer } from './player.js';
import { createPostProcessing } from './postprocessing.js';
import { createScanner } from './scanner.js';
import { createMonsters } from './monsters.js';
import { createHUD } from './hud.js';
import { createLighting } from './lighting.js';

const clock = new THREE.Clock();
let isLocked = false;

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.6;
document.body.appendChild(renderer.domElement);

// Scene & Camera
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050505);
scene.fog = new THREE.FogExp2(0x000000, 0.035);

const camera = new THREE.PerspectiveCamera(80, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.6, 0);

// Build the world
const facility = createScene(scene);
createLighting(scene);
const player = createPlayer(camera, renderer.domElement, scene);
const postProcessing = createPostProcessing(renderer, scene, camera);
const scanner = createScanner(scene, camera);
const monsters = createMonsters(scene);
const hud = createHUD();

// Blocker / Pointer Lock
const blocker = document.getElementById('blocker');
const hudEl = document.getElementById('hud');

blocker.addEventListener('click', () => {
  player.controls.lock();
});

player.controls.addEventListener('lock', () => {
  blocker.style.display = 'none';
  hudEl.style.display = 'block';
  isLocked = true;
});

player.controls.addEventListener('unlock', () => {
  blocker.style.display = 'flex';
  hudEl.style.display = 'none';
  isLocked = false;
});

// Mouse events for scanner
renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button === 0 && isLocked) {
    scanner.startScan();
  }
});

renderer.domElement.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    scanner.stopScan();
  }
});

// Key events
document.addEventListener('keydown', (e) => {
  if (!isLocked) return;
  if (e.code === 'KeyF') player.toggleFlashlight();
  if (e.code === 'KeyE') player.interact();
});

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  postProcessing.resize();
});

// Game loop
function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  if (isLocked) {
    player.update(delta);
    monsters.update(delta, elapsed, player.getPosition());
    scanner.update(delta, monsters.getMonsters());
    hud.update(elapsed, scanner.isScanning());
    postProcessing.update(elapsed, scanner.isScanning());
    postProcessing.render();
  }
}

animate();
