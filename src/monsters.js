import * as THREE from 'three';

// SCP Monster definitions
const SCP_DATA = [
  {
    id: 'SCP-096',
    name: 'SCP-096 - THE SHY GUY',
    classification: 'EUCLID',
    description: 'DO NOT LOOK AT ITS FACE',
    color: 0xddccbb,
    emissive: 0x110000,
    behavior: 'stalker', // Follows player slowly, speeds up if looked at
    spawnPos: [10, 0, -20],
  },
  {
    id: 'SCP-939',
    name: 'SCP-939 - WITH MANY VOICES',
    classification: 'KETER',
    description: 'MIMICS HUMAN SPEECH',
    color: 0x882222,
    emissive: 0x220000,
    behavior: 'patrol', // Patrols corridors
    spawnPos: [-10, 0, -15],
  },
  {
    id: 'SCP-106',
    name: 'SCP-106 - THE OLD MAN',
    classification: 'KETER',
    description: 'PHASING THROUGH WALLS DETECTED',
    color: 0x222211,
    emissive: 0x111100,
    behavior: 'phaser', // Teleports occasionally
    spawnPos: [0, 0, -25],
  },
];

export function createMonsters(scene) {
  const monsters = [];

  SCP_DATA.forEach(data => {
    const monster = createMonster(scene, data);
    monsters.push(monster);
  });

  function update(delta, elapsed, playerPos) {
    monsters.forEach(m => {
      m.update(delta, elapsed, playerPos);
    });
  }

  function getMonsters() {
    return monsters;
  }

  return { update, getMonsters };
}

function createMonster(scene, data) {
  const group = new THREE.Group();

  // Humanoid body
  const bodyMat = new THREE.MeshStandardMaterial({
    color: data.color,
    roughness: 0.9,
    metalness: 0.0,
    emissive: data.emissive,
    emissiveIntensity: 0.3,
  });

  // Torso
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.8, 0.3),
    bodyMat
  );
  torso.position.y = 1.2;
  torso.castShadow = true;
  group.add(torso);

  // Head
  const headMat = bodyMat.clone();
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    headMat
  );
  head.position.y = 1.75;
  head.castShadow = true;
  group.add(head);

  // Eyes (glowing)
  const eyeMat = new THREE.MeshBasicMaterial({
    color: data.id === 'SCP-096' ? 0xff0000 : (data.id === 'SCP-939' ? 0xffaa00 : 0x44ff44),
  });
  const eyeGeo = new THREE.SphereGeometry(0.03, 6, 6);

  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.06, 1.78, 0.15);
  group.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.06, 1.78, 0.15);
  group.add(rightEye);

  // Arms
  for (let side of [-1, 1]) {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.7, 0.12),
      bodyMat
    );
    arm.position.set(side * 0.35, 1.0, 0);
    arm.castShadow = true;
    group.add(arm);

    // Hands / claws for SCP-096
    if (data.id === 'SCP-096') {
      const claw = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.3, 0.08),
        bodyMat
      );
      claw.position.set(side * 0.35, 0.5, 0);
      group.add(claw);
    }
  }

  // Legs
  for (let side of [-1, 1]) {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.8, 0.15),
      bodyMat
    );
    leg.position.set(side * 0.15, 0.4, 0);
    leg.castShadow = true;
    group.add(leg);
  }

  // SCP-106 special: dark dripping effect
  if (data.id === 'SCP-106') {
    const corrosion = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 12),
      new THREE.MeshBasicMaterial({
        color: 0x111100,
        transparent: true,
        opacity: 0.6,
      })
    );
    corrosion.rotation.x = -Math.PI / 2;
    corrosion.position.y = 0.01;
    group.add(corrosion);
  }

  // SCP-939 special: wider jaw
  if (data.id === 'SCP-939') {
    const jaw = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.05, 0.15),
      new THREE.MeshStandardMaterial({ color: 0x660000 })
    );
    jaw.position.set(0, 1.65, 0.12);
    group.add(jaw);
  }

  // Setup
  group.position.set(...data.spawnPos);
  group.userData.scannable = true;
  group.userData.scanName = `${data.id} - CLASS: ${data.classification} - ${data.description}`;
  group.userData.isSCP = true;
  group.userData.monsterData = data;
  scene.add(group);

  // Point light for eerie glow
  const glow = new THREE.PointLight(
    data.id === 'SCP-096' ? 0xff0000 : (data.id === 'SCP-939' ? 0xffaa00 : 0x44ff44),
    0.3, 4, 2
  );
  glow.position.y = 1.7;
  group.add(glow);

  // Behavior state
  const state = {
    velocity: new THREE.Vector3(),
    targetPos: new THREE.Vector3(...data.spawnPos),
    patrolIndex: 0,
    phaseTimer: 0,
    aggroRange: 15,
    moveSpeed: 1.0,
    isAggro: false,
    lookingAtPlayer: false,
    idleTimer: 0,
    bobOffset: Math.random() * Math.PI * 2,
  };

  // Patrol paths
  const patrolPaths = {
    'SCP-096': [
      new THREE.Vector3(10, 0, -20),
      new THREE.Vector3(10, 0, -12),
      new THREE.Vector3(6, 0, -8),
      new THREE.Vector3(10, 0, -12),
    ],
    'SCP-939': [
      new THREE.Vector3(-10, 0, -15),
      new THREE.Vector3(-10, 0, -24),
      new THREE.Vector3(-5, 0, -26),
      new THREE.Vector3(5, 0, -26),
      new THREE.Vector3(10, 0, -24),
      new THREE.Vector3(10, 0, -15),
      new THREE.Vector3(5, 0, -8),
      new THREE.Vector3(-5, 0, -8),
    ],
    'SCP-106': [
      new THREE.Vector3(0, 0, -25),
      new THREE.Vector3(0, 0, -18),
      new THREE.Vector3(-5, 0, -8),
      new THREE.Vector3(5, 0, -8),
    ],
  };

  function update(delta, elapsed, playerPos) {
    const distToPlayer = group.position.distanceTo(playerPos);

    // Idle bob
    group.position.y = Math.sin(elapsed * 1.5 + state.bobOffset) * 0.05;

    // Behavior based on type
    switch (data.behavior) {
      case 'stalker':
        updateStalker(delta, elapsed, playerPos, distToPlayer);
        break;
      case 'patrol':
        updatePatrol(delta, elapsed, playerPos, distToPlayer);
        break;
      case 'phaser':
        updatePhaser(delta, elapsed, playerPos, distToPlayer);
        break;
    }

    // Look at player when close
    if (distToPlayer < state.aggroRange) {
      const lookTarget = new THREE.Vector3(playerPos.x, group.position.y, playerPos.z);
      group.lookAt(lookTarget);
    }

    // Eye glow intensifies when close
    glow.intensity = THREE.MathUtils.lerp(0.1, 1.0, 1 - Math.min(distToPlayer / state.aggroRange, 1));

    // Head twitch
    if (Math.random() < 0.01) {
      head.rotation.z = (Math.random() - 0.5) * 0.3;
      setTimeout(() => { head.rotation.z = 0; }, 200);
    }
  }

  function updateStalker(delta, elapsed, playerPos, dist) {
    // SCP-096: Slowly approaches, freezes if player looks away
    const speed = dist < 8 ? 2.5 : 0.8;

    if (dist < state.aggroRange && dist > 2) {
      const dir = new THREE.Vector3()
        .subVectors(playerPos, group.position)
        .normalize();
      dir.y = 0;
      group.position.addScaledVector(dir, speed * delta);
    } else if (dist >= state.aggroRange) {
      // Patrol
      moveToTarget(delta, patrolPaths['SCP-096'], 0.6);
    }

    // Arm raise when close
    if (dist < 6) {
      group.children.forEach(child => {
        if (child.position.x !== 0 && child.position.y > 0.8 && child.position.y < 1.2) {
          child.rotation.x = -Math.PI / 3;
        }
      });
    }
  }

  function updatePatrol(delta, elapsed, playerPos, dist) {
    // SCP-939: Patrols, chases if player is close
    if (dist < 6) {
      // Chase
      const dir = new THREE.Vector3()
        .subVectors(playerPos, group.position)
        .normalize();
      dir.y = 0;
      group.position.addScaledVector(dir, 2.0 * delta);
    } else {
      moveToTarget(delta, patrolPaths['SCP-939'], 1.2);
    }
  }

  function updatePhaser(delta, elapsed, playerPos, dist) {
    // SCP-106: Patrol + occasional teleport
    state.phaseTimer += delta;

    if (state.phaseTimer > 8 + Math.random() * 5) {
      state.phaseTimer = 0;
      // "Phase" to a random position near patrol path
      const randomPath = patrolPaths['SCP-106'];
      const randomTarget = randomPath[Math.floor(Math.random() * randomPath.length)];
      group.position.x = randomTarget.x + (Math.random() - 0.5) * 4;
      group.position.z = randomTarget.z + (Math.random() - 0.5) * 4;

      // Brief visibility flicker
      group.visible = false;
      setTimeout(() => { group.visible = true; }, 300);
    }

    moveToTarget(delta, patrolPaths['SCP-106'], 0.5);
  }

  function moveToTarget(delta, path, speed) {
    if (!path || path.length === 0) return;

    const target = path[state.patrolIndex];
    const dir = new THREE.Vector3().subVectors(target, group.position);
    dir.y = 0;
    const dist = dir.length();

    if (dist < 1) {
      state.patrolIndex = (state.patrolIndex + 1) % path.length;
    } else {
      dir.normalize();
      group.position.addScaledVector(dir, speed * delta);
    }
  }

  return {
    mesh: group,
    data,
    update,
  };
}
