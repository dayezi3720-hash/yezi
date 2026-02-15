import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export function createPlayer(camera, domElement, scene) {
  const controls = new PointerLockControls(camera, domElement);

  const velocity = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const keys = { forward: false, backward: false, left: false, right: false, sprint: false };

  const WALK_SPEED = 4.0;
  const SPRINT_SPEED = 7.0;
  const FRICTION = 8.0;
  const HEIGHT = 1.6;
  const PLAYER_RADIUS = 0.3;

  // Head bob
  let bobTime = 0;
  let bobAmount = 0;
  const BOB_SPEED = 10;
  const BOB_AMOUNT = 0.03;
  const BOB_SPRINT_AMOUNT = 0.06;

  // Camera sway (bodycam effect)
  let swayTime = 0;

  // Flashlight
  const flashlight = new THREE.SpotLight(0xffeedd, 2, 15, Math.PI / 6, 0.5, 2);
  flashlight.castShadow = true;
  flashlight.shadow.mapSize.width = 512;
  flashlight.shadow.mapSize.height = 512;
  let flashlightOn = true;
  camera.add(flashlight);
  flashlight.position.set(0.2, -0.1, 0);
  flashlight.target.position.set(0, 0, -1);
  camera.add(flashlight.target);
  scene.add(camera);

  // Breathing effect
  let breathTime = 0;

  // Footstep sound simulation (visual shake)
  let stepTime = 0;

  // Input handlers
  document.addEventListener('keydown', (e) => {
    switch (e.code) {
      case 'KeyW': keys.forward = true; break;
      case 'KeyS': keys.backward = true; break;
      case 'KeyA': keys.left = true; break;
      case 'KeyD': keys.right = true; break;
      case 'ShiftLeft':
      case 'ShiftRight': keys.sprint = true; break;
    }
  });

  document.addEventListener('keyup', (e) => {
    switch (e.code) {
      case 'KeyW': keys.forward = false; break;
      case 'KeyS': keys.backward = false; break;
      case 'KeyA': keys.left = false; break;
      case 'KeyD': keys.right = false; break;
      case 'ShiftLeft':
      case 'ShiftRight': keys.sprint = false; break;
    }
  });

  function update(delta) {
    const speed = keys.sprint ? SPRINT_SPEED : WALK_SPEED;

    // Movement direction
    direction.set(0, 0, 0);
    if (keys.forward) direction.z -= 1;
    if (keys.backward) direction.z += 1;
    if (keys.left) direction.x -= 1;
    if (keys.right) direction.x += 1;
    direction.normalize();

    // Apply movement relative to camera
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const move = new THREE.Vector3();
    move.addScaledVector(forward, -direction.z * speed * delta);
    move.addScaledVector(right, direction.x * speed * delta);

    // Apply velocity with friction
    velocity.add(move);
    velocity.multiplyScalar(Math.max(0, 1 - FRICTION * delta));

    // Update position
    camera.position.x += velocity.x * delta;
    camera.position.z += velocity.z * delta;

    // Simple boundary check (keep player in facility)
    camera.position.x = Math.max(-13, Math.min(13, camera.position.x));
    camera.position.z = Math.max(-28, Math.min(15, camera.position.z));

    // Head bob
    const isMoving = direction.length() > 0;
    if (isMoving) {
      bobTime += delta * BOB_SPEED * (keys.sprint ? 1.3 : 1.0);
      const targetBob = keys.sprint ? BOB_SPRINT_AMOUNT : BOB_AMOUNT;
      bobAmount = THREE.MathUtils.lerp(bobAmount, targetBob, delta * 5);
    } else {
      bobAmount = THREE.MathUtils.lerp(bobAmount, 0, delta * 5);
    }

    // Breathing
    breathTime += delta * 1.5;

    // Camera sway (bodycam wobble)
    swayTime += delta;

    // Combine all camera effects
    const breathOffset = Math.sin(breathTime) * 0.003;
    const bobOffset = Math.sin(bobTime) * bobAmount;
    const swayX = Math.sin(swayTime * 0.7) * 0.001;
    const swayZ = Math.cos(swayTime * 0.5) * 0.0008;

    camera.position.y = HEIGHT + bobOffset + breathOffset;
    camera.rotation.z = swayX + Math.sin(bobTime * 0.5) * bobAmount * 0.3;
    camera.rotation.x += swayZ;

    // Step impact
    if (isMoving) {
      stepTime += delta * (keys.sprint ? 8 : 5);
      if (Math.sin(stepTime) > 0.95 && Math.sin(stepTime - delta * 5) <= 0.95) {
        // Footstep "impact" - subtle camera shake
        camera.rotation.x += (Math.random() - 0.5) * 0.005;
      }
    }
  }

  function toggleFlashlight() {
    flashlightOn = !flashlightOn;
    flashlight.intensity = flashlightOn ? 2 : 0;
  }

  function interact() {
    // Raycast for interactive objects
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    raycaster.far = 3;

    const intersects = raycaster.intersectObjects(scene.children, true);
    for (const hit of intersects) {
      if (hit.object.userData.interactive) {
        // Trigger interaction
        console.log('Interact with:', hit.object.userData.interactName);
      }
    }
  }

  function getPosition() {
    return camera.position.clone();
  }

  return { controls, update, toggleFlashlight, interact, getPosition };
}
