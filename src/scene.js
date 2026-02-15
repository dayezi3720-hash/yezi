import * as THREE from 'three';

export function createScene(scene) {
  const textureLoader = new THREE.TextureLoader();

  // Materials
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x2a2a2a,
    roughness: 0.9,
    metalness: 0.1,
  });

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x3a3a3a,
    roughness: 0.85,
    metalness: 0.05,
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1a,
    roughness: 0.95,
    metalness: 0.0,
  });

  const darkWallMat = new THREE.MeshStandardMaterial({
    color: 0x222222,
    roughness: 0.9,
    metalness: 0.1,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x555555,
    roughness: 0.3,
    metalness: 0.8,
  });

  const warningMat = new THREE.MeshStandardMaterial({
    color: 0x886600,
    roughness: 0.7,
    metalness: 0.2,
  });

  const redMat = new THREE.MeshStandardMaterial({
    color: 0x880000,
    roughness: 0.7,
    metalness: 0.2,
  });

  // Facility layout: a network of corridors and rooms
  const layout = {
    corridors: [
      // Main corridor (Z axis)
      { pos: [0, 0, 0], size: [4, 3.2, 30] },
      // Cross corridor
      { pos: [0, 0, -8], size: [24, 3.2, 4] },
      // Side corridor left
      { pos: [-10, 0, -18], size: [4, 3.2, 16] },
      // Side corridor right
      { pos: [10, 0, -18], size: [4, 3.2, 16] },
      // Back corridor
      { pos: [0, 0, -26], size: [24, 3.2, 4] },
      // Small connector
      { pos: [0, 0, -18], size: [4, 3.2, 4] },
    ],
    rooms: [
      // Containment cells
      { pos: [-6, 0, -14], size: [6, 3.2, 6], name: 'SCP-173 CONTAINMENT' },
      { pos: [6, 0, -14], size: [6, 3.2, 6], name: 'SCP-087 ACCESS' },
      // Large room
      { pos: [0, 0, 10], size: [8, 4, 8], name: 'MONITORING STATION' },
      // Storage
      { pos: [-6, 0, -22], size: [5, 3.2, 5], name: 'STORAGE B3-07' },
      { pos: [6, 0, -22], size: [5, 3.2, 5], name: 'ARMORY' },
    ]
  };

  const colliders = [];

  function createRoom(pos, size, mat) {
    const [x, y, z] = pos;
    const [w, h, d] = size;

    // Floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(x, y, z);
    floor.receiveShadow = true;
    scene.add(floor);

    // Ceiling
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(x, y + h, z);
    scene.add(ceiling);

    // Walls - only add walls that aren't openings
    const wallDefs = [
      { p: [x, y + h / 2, z - d / 2], r: [0, 0, 0], s: [w, h, 0.15] },       // back
      { p: [x, y + h / 2, z + d / 2], r: [0, Math.PI, 0], s: [w, h, 0.15] },  // front
      { p: [x - w / 2, y + h / 2, z], r: [0, Math.PI / 2, 0], s: [d, h, 0.15] }, // left
      { p: [x + w / 2, y + h / 2, z], r: [0, -Math.PI / 2, 0], s: [d, h, 0.15] }, // right
    ];

    wallDefs.forEach(def => {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(def.s[0], def.s[1], def.s[2]),
        mat || wallMat
      );
      wall.position.set(...def.p);
      wall.rotation.set(...def.r);
      wall.castShadow = true;
      wall.receiveShadow = true;
      scene.add(wall);

      // Add as collider
      const box = new THREE.Box3().setFromObject(wall);
      colliders.push(box);
    });
  }

  // Build corridors
  layout.corridors.forEach(c => createRoom(c.pos, c.size));

  // Build rooms
  layout.rooms.forEach(r => createRoom(r.pos, r.size, darkWallMat));

  // Add details - pipes on ceiling
  function addPipe(x1, y, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.sqrt(dx * dx + dz * dz);
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, length, 6),
      metalMat
    );
    pipe.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    pipe.rotation.z = Math.PI / 2;
    pipe.rotation.y = Math.atan2(dz, dx);
    scene.add(pipe);
  }

  // Ceiling pipes along main corridor
  for (let z = -14; z <= 14; z += 7) {
    addPipe(-1.5, 2.9, z, 1.5, z);
  }

  // Add warning stripes on floor
  function addWarningStripe(x, z, rotation) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 0.3),
      warningMat
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.rotation.z = rotation || 0;
    stripe.position.set(x, 0.01, z);
    scene.add(stripe);
  }

  // Containment warning stripes
  addWarningStripe(-6, -11, 0);
  addWarningStripe(6, -11, 0);
  addWarningStripe(0, -6, Math.PI / 2);

  // Add containment signs (simple text planes)
  layout.rooms.forEach(room => {
    if (room.name) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#ff6600';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, 504, 120);
      ctx.fillStyle = '#ff6600';
      ctx.font = 'bold 28px Courier New';
      ctx.textAlign = 'center';
      ctx.fillText(room.name, 256, 55);
      ctx.fillStyle = '#888';
      ctx.font = '18px Courier New';
      ctx.fillText('AUTHORIZED PERSONNEL ONLY', 256, 90);

      const tex = new THREE.CanvasTexture(canvas);
      const signMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xff6600,
        emissiveIntensity: 0.1,
      });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), signMat);
      sign.position.set(room.pos[0], 2.5, room.pos[2] + room.size[2] / 2 + 0.08);
      scene.add(sign);
    }
  });

  // Props: desks, chairs, equipment
  function addDesk(x, y, z) {
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.05, 0.6),
      metalMat
    );
    desk.position.set(x, y + 0.75, z);
    desk.castShadow = true;
    scene.add(desk);

    // Legs
    for (let dx of [-0.55, 0.55]) {
      for (let dz of [-0.25, 0.25]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.75, 0.04),
          metalMat
        );
        leg.position.set(x + dx, y + 0.375, z + dz);
        scene.add(leg);
      }
    }
  }

  function addMonitor(x, y, z) {
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.35, 0.03),
      new THREE.MeshStandardMaterial({
        color: 0x001100,
        emissive: 0x002200,
        emissiveIntensity: 0.5,
      })
    );
    screen.position.set(x, y + 0.95, z);
    screen.userData.scannable = true;
    screen.userData.scanName = 'TERMINAL - STATUS: OFFLINE';
    scene.add(screen);
  }

  // Monitoring station furniture
  addDesk(0, 0, 11);
  addDesk(-2, 0, 11);
  addDesk(2, 0, 11);
  addMonitor(0, 0, 11);
  addMonitor(-2, 0, 11);
  addMonitor(2, 0, 11);

  // Storage crates
  function addCrate(x, y, z, size) {
    const s = size || 0.6;
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(s, s, s),
      new THREE.MeshStandardMaterial({
        color: 0x3d3020,
        roughness: 0.95,
      })
    );
    crate.position.set(x, y + s / 2, z);
    crate.castShadow = true;
    crate.receiveShadow = true;
    crate.userData.scannable = true;
    crate.userData.scanName = 'CARGO CRATE - CONTENTS: [REDACTED]';
    scene.add(crate);

    const box = new THREE.Box3().setFromObject(crate);
    colliders.push(box);
  }

  addCrate(-7, 0, -22, 0.8);
  addCrate(-6, 0, -23.5, 0.6);
  addCrate(-5.5, 0, -21, 0.7);
  addCrate(-7, 0.8, -22, 0.5);

  // Containment objects
  // SCP-173 representation (peanut-like statue)
  const scp173Group = new THREE.Group();
  const bodyGeo = new THREE.CylinderGeometry(0.25, 0.35, 1.2, 8);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x8B7355, roughness: 0.9 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.8;
  scp173Group.add(body);

  const headGeo = new THREE.SphereGeometry(0.2, 8, 8);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.y = 1.55;
  scp173Group.add(head);

  // Paint marks
  const paintGeo = new THREE.SphereGeometry(0.06, 6, 6);
  const greenPaint = new THREE.MeshStandardMaterial({ color: 0x00aa00, emissive: 0x003300 });
  const redPaint = new THREE.MeshStandardMaterial({ color: 0xaa0000, emissive: 0x330000 });

  for (let i = 0; i < 5; i++) {
    const paint = new THREE.Mesh(paintGeo, i % 2 === 0 ? greenPaint : redPaint);
    paint.position.set(
      Math.sin(i * 1.3) * 0.28,
      0.5 + i * 0.2,
      Math.cos(i * 1.3) * 0.28
    );
    scp173Group.add(paint);
  }

  scp173Group.position.set(-6, 0, -14);
  scp173Group.userData.scannable = true;
  scp173Group.userData.scanName = 'SCP-173 - CLASS: EUCLID - STATUS: CONTAINED';
  scp173Group.userData.isSCP = true;
  scene.add(scp173Group);

  // SCP-087 stairwell entrance (dark hole in the floor)
  const stairwell = new THREE.Mesh(
    new THREE.BoxGeometry(2, 0.1, 2),
    new THREE.MeshStandardMaterial({
      color: 0x000000,
      emissive: 0x000000,
    })
  );
  stairwell.position.set(6, 0.01, -14);
  stairwell.userData.scannable = true;
  stairwell.userData.scanName = 'SCP-087 ENTRANCE - CLASS: EUCLID - DO NOT DESCEND';
  stairwell.userData.isSCP = true;
  scene.add(stairwell);

  // Metal door frames
  function addDoorFrame(x, z, rotY) {
    const frame = new THREE.Group();
    const pillarGeo = new THREE.BoxGeometry(0.15, 2.8, 0.15);
    const topGeo = new THREE.BoxGeometry(1.4, 0.15, 0.15);

    const left = new THREE.Mesh(pillarGeo, metalMat);
    left.position.set(-0.6, 1.4, 0);
    frame.add(left);

    const right = new THREE.Mesh(pillarGeo, metalMat);
    right.position.set(0.6, 1.4, 0);
    frame.add(right);

    const top = new THREE.Mesh(topGeo, metalMat);
    top.position.set(0, 2.8, 0);
    frame.add(top);

    frame.position.set(x, 0, z);
    frame.rotation.y = rotY || 0;
    scene.add(frame);
  }

  // Door frames at room entrances
  addDoorFrame(-6, -11, 0);
  addDoorFrame(6, -11, 0);
  addDoorFrame(0, 6, 0);

  // Blood stain (creepy detail)
  const bloodStain = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 16),
    new THREE.MeshStandardMaterial({
      color: 0x330000,
      roughness: 1.0,
      transparent: true,
      opacity: 0.7,
    })
  );
  bloodStain.rotation.x = -Math.PI / 2;
  bloodStain.position.set(2, 0.01, -3);
  scene.add(bloodStain);

  // Paper on floor
  for (let i = 0; i < 8; i++) {
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.28),
      new THREE.MeshStandardMaterial({
        color: 0xccbbaa,
        roughness: 1.0,
        side: THREE.DoubleSide,
      })
    );
    paper.rotation.x = -Math.PI / 2 + (Math.random() - 0.5) * 0.3;
    paper.rotation.z = Math.random() * Math.PI;
    paper.position.set(
      (Math.random() - 0.5) * 3,
      0.01,
      8 + Math.random() * 4
    );
    paper.userData.scannable = true;
    paper.userData.scanName = 'DOCUMENT - CLEARANCE LEVEL: [REDACTED]';
    scene.add(paper);
  }

  return { colliders };
}
