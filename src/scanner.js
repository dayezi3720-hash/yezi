import * as THREE from 'three';

export function createScanner(scene, camera) {
  let scanning = false;
  let scanProgress = 0;
  const SCAN_SPEED = 0.8;
  const SCAN_RANGE = 20;

  const raycaster = new THREE.Raycaster();
  raycaster.far = SCAN_RANGE;

  // Highlight material for scanned objects
  const highlightMat = new THREE.MeshBasicMaterial({
    color: 0x00ff41,
    transparent: true,
    opacity: 0.3,
    wireframe: true,
  });

  // Store original materials
  const originalMaterials = new Map();
  let highlightedObjects = [];
  let lastScanResult = null;

  // Scanner grid projection (visual effect in 3D)
  const gridGroup = new THREE.Group();
  gridGroup.visible = false;
  scene.add(gridGroup);

  // Create scan grid geometry
  const gridMat = new THREE.LineBasicMaterial({
    color: 0x00ff41,
    transparent: true,
    opacity: 0.5,
  });

  // Grid lines
  const gridSize = 8;
  const gridDivisions = 16;
  const gridPoints = [];
  for (let i = 0; i <= gridDivisions; i++) {
    const t = (i / gridDivisions - 0.5) * gridSize;
    // Horizontal
    gridPoints.push(new THREE.Vector3(-gridSize / 2, t, 0));
    gridPoints.push(new THREE.Vector3(gridSize / 2, t, 0));
    // Vertical
    gridPoints.push(new THREE.Vector3(t, -gridSize / 2, 0));
    gridPoints.push(new THREE.Vector3(t, gridSize / 2, 0));
  }
  const gridGeo = new THREE.BufferGeometry().setFromPoints(gridPoints);
  const gridLines = new THREE.LineSegments(gridGeo, gridMat);
  gridGroup.add(gridLines);

  // Scanner particles
  const particleCount = 50;
  const particleGeo = new THREE.BufferGeometry();
  const particlePositions = new Float32Array(particleCount * 3);
  const particleSizes = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 6;
    particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 6;
    particlePositions[i * 3 + 2] = 0;
    particleSizes[i] = Math.random() * 3 + 1;
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  particleGeo.setAttribute('size', new THREE.BufferAttribute(particleSizes, 1));

  const particleMat = new THREE.PointsMaterial({
    color: 0x00ff41,
    size: 0.05,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  gridGroup.add(particles);

  function startScan() {
    scanning = true;
    scanProgress = 0;
    gridGroup.visible = true;

    const scanInfo = document.getElementById('scanInfo');
    if (scanInfo) scanInfo.classList.add('active');
  }

  function stopScan() {
    scanning = false;
    gridGroup.visible = false;

    // Clear highlights after a delay
    setTimeout(() => {
      clearHighlights();
    }, 2000);

    const scanInfo = document.getElementById('scanInfo');
    if (scanInfo) scanInfo.classList.remove('active');
  }

  function clearHighlights() {
    highlightedObjects.forEach(obj => {
      if (originalMaterials.has(obj)) {
        obj.material = originalMaterials.get(obj);
        originalMaterials.delete(obj);
      }
    });
    highlightedObjects = [];

    // Fade out scan result
    const scanResult = document.getElementById('scanResult');
    if (scanResult) {
      scanResult.classList.remove('active');
    }
  }

  function update(delta, monsters) {
    if (!scanning) return;

    scanProgress += delta * SCAN_SPEED;

    // Position grid in front of camera
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    gridGroup.position.copy(camera.position).addScaledVector(dir, 5 + scanProgress * 3);
    gridGroup.quaternion.copy(camera.quaternion);

    // Animate particles
    const positions = particleGeo.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3 + 2] = Math.sin(scanProgress * 5 + i) * 0.5;
    }
    particleGeo.attributes.position.needsUpdate = true;

    // Pulsate grid opacity
    gridMat.opacity = 0.3 + Math.sin(scanProgress * 8) * 0.2;
    particleMat.opacity = 0.4 + Math.sin(scanProgress * 6) * 0.2;

    // Raycast for scannable objects
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const allObjects = [...scene.children];

    // Also check monster objects
    if (monsters) {
      monsters.forEach(m => {
        if (m.mesh) allObjects.push(m.mesh);
      });
    }

    const intersects = raycaster.intersectObjects(allObjects, true);
    for (const hit of intersects) {
      let target = hit.object;
      // Walk up to find scannable parent
      while (target && !target.userData.scannable) {
        target = target.parent;
      }

      if (target && target.userData.scannable) {
        // Highlight the object
        if (target.isMesh && !originalMaterials.has(target)) {
          originalMaterials.set(target, target.material);
          target.material = highlightMat.clone();
          highlightedObjects.push(target);
        }

        // Show scan result
        if (target.userData.scanName && target.userData.scanName !== lastScanResult) {
          lastScanResult = target.userData.scanName;
          const scanResult = document.getElementById('scanResult');
          if (scanResult) {
            scanResult.textContent = target.userData.scanName;
            scanResult.classList.add('active');

            // Flash warning for SCP objects
            if (target.userData.isSCP) {
              const warningFlash = document.getElementById('warningFlash');
              if (warningFlash) {
                warningFlash.classList.add('active');
                setTimeout(() => warningFlash.classList.remove('active'), 500);
              }
            }
          }
        }
        break;
      }
    }
  }

  return {
    startScan,
    stopScan,
    update,
    isScanning: () => scanning,
  };
}
