import * as THREE from 'three';

export function createLighting(scene) {
  // Very dim ambient
  const ambient = new THREE.AmbientLight(0x111122, 0.3);
  scene.add(ambient);

  // Flickering corridor lights
  const lights = [];

  function addCeilingLight(x, y, z, color, intensity) {
    const light = new THREE.PointLight(color || 0xffddaa, intensity || 0.8, 8, 2);
    light.position.set(x, y, z);
    light.castShadow = true;
    light.shadow.mapSize.width = 512;
    light.shadow.mapSize.height = 512;
    light.shadow.radius = 4;
    scene.add(light);

    // Light fixture
    const fixture = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.05, 0.15),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: color || 0xffddaa,
        emissiveIntensity: 0.5,
      })
    );
    fixture.position.set(x, y + 0.02, z);
    scene.add(fixture);

    lights.push({
      light,
      baseIntensity: intensity || 0.8,
      flickerSpeed: 0.5 + Math.random() * 2,
      flickerAmount: Math.random() * 0.3,
      offset: Math.random() * Math.PI * 2,
    });

    return light;
  }

  // Main corridor lights
  for (let z = -12; z <= 14; z += 5) {
    addCeilingLight(0, 3.0, z, 0xffddaa, 0.7);
  }

  // Cross corridor lights
  addCeilingLight(-5, 3.0, -8, 0xffddaa, 0.6);
  addCeilingLight(5, 3.0, -8, 0xffddaa, 0.6);

  // Side corridor lights (dimmer)
  for (let z = -12; z >= -24; z -= 6) {
    addCeilingLight(-10, 3.0, z, 0xeeddcc, 0.4);
    addCeilingLight(10, 3.0, z, 0xeeddcc, 0.4);
  }

  // Containment room - red warning light
  addCeilingLight(-6, 3.0, -14, 0xff2200, 0.5);

  // SCP-087 room - very dim blue
  addCeilingLight(6, 3.0, -14, 0x2244ff, 0.3);

  // Monitoring station - green monitors glow
  addCeilingLight(0, 3.5, 10, 0x88ffaa, 0.3);

  // Storage - dim yellow
  addCeilingLight(-6, 3.0, -22, 0xffcc44, 0.3);

  // Armory - bright white
  addCeilingLight(6, 3.0, -22, 0xffffff, 0.5);

  // Emergency lights (red, dim, along corridors)
  const emergencyPositions = [
    [-1.8, 2.5, -2], [1.8, 2.5, 5], [-1.8, 2.5, -15],
    [-11.8, 2.5, -12], [11.8, 2.5, -20],
  ];

  emergencyPositions.forEach(pos => {
    const eLight = new THREE.PointLight(0xff0000, 0.15, 5, 2);
    eLight.position.set(...pos);
    scene.add(eLight);

    const eMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xff0000,
        emissive: 0xff0000,
        emissiveIntensity: 2.0,
      })
    );
    eMesh.position.set(...pos);
    scene.add(eMesh);
  });

  // Update function for flickering
  function update(elapsed) {
    lights.forEach(l => {
      const flicker = Math.sin(elapsed * l.flickerSpeed + l.offset) *
        Math.sin(elapsed * l.flickerSpeed * 3.7 + l.offset * 2) *
        l.flickerAmount;
      l.light.intensity = l.baseIntensity + flicker;

      // Occasional full flicker
      if (Math.random() < 0.001) {
        l.light.intensity = l.baseIntensity * 0.1;
      }
    });
  }

  return { update };
}
