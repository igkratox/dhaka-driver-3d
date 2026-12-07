import * as THREE from 'three';

export const MAP_BOUNDS = 220;

export const LANDMARKS = [
  { name: 'Jatiya Sangsad Bhaban', x: -85, z: 0, radius: 55 },
  { name: 'Manik Mia Avenue', x: -50, z: 65, radius: 45 },
  { name: 'Bijoy Sarani Mor', x: 40, z: -60, radius: 42 },
  { name: 'Farmgate Metro', x: 115, z: 65, radius: 45 },
  { name: 'Crescent Lake', x: -85, z: -65, radius: 38 }
];

// Spawn/dropoff spots along real Dhaka roads
export const PICKUP_SPOTS = [
  { name: 'Sangsad Plaza Gate', x: -85, z: 48 },
  { name: 'Manik Mia Ave West', x: -145, z: 65 },
  { name: 'Bijoy Sarani Mor', x: 18, z: -60 },
  { name: 'Bijoy Sarani East', x: 70, z: -60 },
  { name: 'Farmgate Overbridge', x: 115, z: 65 },
  { name: 'Rokeya Sarani North', x: 40, z: -140 },
  { name: 'Khamar Bari Mor', x: -10, z: 65 },
  { name: 'Indira Road', x: 115, z: 125 },
  { name: 'Lake Road', x: -155, z: -20 }
];

export function getNearestLandmark(x, z) {
  let closest = 'Dhaka Streets';
  let bestDist = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < lm.radius && d < bestDist) {
      bestDist = d;
      closest = lm.name;
    }
  }
  return closest;
}

export function buildDhakaMap(scene) {
  const colliders = [];

  // Ground
  const groundGeo = new THREE.PlaneGeometry(520, 520);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x3f6212 }); // Dhaka park green base
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Road network helper
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });

  function addRoad(x, z, w, l, horizontal = true) {
    // Sidewalk base
    const sw = new THREE.Mesh(new THREE.BoxGeometry(w + 4, 0.14, l + 4), sidewalkMat);
    sw.position.set(x, 0.07, z);
    sw.receiveShadow = true;
    scene.add(sw);

    // Asphalt
    const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, l), roadMat);
    road.position.set(x, 0.09, z);
    road.receiveShadow = true;
    scene.add(road);

    // Dashed center line
    const count = Math.floor((horizontal ? w : l) / 14);
    for (let i = 0; i < count; i++) {
      const offset = -((horizontal ? w : l) / 2) + 7 + i * 14;
      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(horizontal ? 6 : 0.45, 0.2, horizontal ? 0.45 : 6),
        lineMat
      );
      dash.position.set(horizontal ? x + offset : x, 0.11, horizontal ? z : z + offset);
      scene.add(dash);
    }
  }

  // Main Dhaka Roads
  addRoad(-10, 65, 340, 18, true);   // Manik Mia Ave -> Farmgate
  addRoad(0, -60, 320, 18, true);    // Bijoy Sarani East-West
  addRoad(40, -20, 18, 320, false);  // Rokeya Sarani / Bijoy Sarani North-South
  addRoad(115, 20, 18, 320, false);  // Farmgate -> Kazi Nazrul Islam Ave
  addRoad(-155, 0, 16, 300, false);  // Mirpur Road / Lake Road
  addRoad(-10, 145, 320, 14, true);  // Indira / Green Road south

  // --- ICONIC LANDMARK 1: Jatiya Sangsad Bhaban ---
  buildSangsadBhaban(scene, colliders, -85, -5);

  // Crescent Lake (in front/north of Sangsad Bhaban)
  const lakeMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
  const lake = new THREE.Mesh(new THREE.BoxGeometry(95, 0.16, 22), lakeMat);
  lake.position.set(-85, 0.08, -42);
  scene.add(lake);

  // --- ICONIC LANDMARK 2: Bijoy Sarani Mor Roundabout & Fountain ---
  buildBijoySaraniMor(scene, colliders, 40, -60);

  // --- ICONIC LANDMARK 3: Metro Rail (MRT-6) Viaduct & Pillars ---
  buildMetroRail(scene, colliders);

  // --- PROCEDURAL DHAKA BUILDINGS (Generic blocks with Dhaka vibe) ---
  const blockZones = [
    // North of Bijoy Sarani
    { x1: -135, x2: 15, z1: -150, z2: -85 },
    { x1: 62, x2: 95, z1: -150, z2: -85 },
    { x1: 138, x2: 180, z1: -150, z2: -85 },
    // Middle-East (between Bijoy Sarani & Farmgate)
    { x1: 62, x2: 95, z1: -35, z2: 42 },
    { x1: 138, x2: 180, z1: -35, z2: 42 },
    // South of Manik Mia Ave / Farmgate
    { x1: -135, x2: 18, z1: 88, z2: 124 },
    { x1: 62, x2: 95, z1: 88, z2: 124 },
    { x1: 138, x2: 180, z1: 88, z2: 124 }
  ];

  const buildingColors = [0xd97706, 0xe2e8f0, 0xfca5a5, 0xbae6fd, 0xfde68a, 0xcbd5e1, 0xb45309];
  const signColors = [0xef4444, 0x16a34a, 0x2563eb, 0xf59e0b, 0xdb2777];

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (const zone of blockZones) {
    for (let bx = zone.x1; bx < zone.x2; bx += 22) {
      for (let bz = zone.z1; bz < zone.z2; bz += 22) {
        if (rand() < 0.18) {
          addTree(scene, bx + 6, bz + 6);
          continue;
        }
        const w = 12 + rand() * 6;
        const d = 12 + rand() * 6;
        const h = 10 + rand() * 24;
        const color = buildingColors[Math.floor(rand() * buildingColors.length)];

        const bMesh = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshLambertMaterial({ color })
        );
        bMesh.position.set(bx + w / 2, h / 2, bz + d / 2);
        bMesh.castShadow = true;
        bMesh.receiveShadow = true;
        scene.add(bMesh);

        // Dhaka rooftop black water tank
        if (rand() > 0.35) {
          const tank = new THREE.Mesh(
            new THREE.CylinderGeometry(1.1, 1.1, 2.2, 8),
            new THREE.MeshLambertMaterial({ color: 0x0f172a })
          );
          tank.position.set(bx + w / 2 + 1.5, h + 1.1, bz + d / 2);
          scene.add(tank);
        }

        // Colorful ground-floor shop signboard (Dhaka vibe)
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.75, 1.6, 0.4),
          new THREE.MeshBasicMaterial({ color: signColors[Math.floor(rand() * signColors.length)] })
        );
        sign.position.set(bx + w / 2, 3.2, bz + d + 0.25);
        scene.add(sign);

        colliders.push({
          minX: bx,
          maxX: bx + w,
          minZ: bz,
          maxZ: bz + d
        });
      }
    }
  }

  // Roadside trees along Manik Mia Ave
  for (let tx = -135; tx <= 15; tx += 22) {
    addTree(scene, tx, 52);
    addTree(scene, tx, 78);
  }

  return colliders;
}

function buildSangsadBhaban(scene, colliders, cx, cz) {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const darkCutoutMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const plazaMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

  // Stepped Plaza
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(68, 1.4, 52), plazaMat);
  plaza.position.set(0, 0.7, 0);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Central Tall Octagonal/Cylindrical Core
  const core = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 24, 8), concreteMat);
  core.position.set(0, 12.5, 0);
  core.castShadow = true;
  group.add(core);

  // 4 Surrounding Brutalist Tower Blocks (signature Sangsad silhouette)
  const offsets = [
    [-16, -12], [16, -12], [-16, 12], [16, 12],
    [0, -17], [0, 17], [-20, 0], [20, 0]
  ];
  for (const [ox, oz] of offsets) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(11, 17, 11), concreteMat);
    tower.position.set(ox, 9, oz);
    tower.castShadow = true;
    group.add(tower);

    // Iconic circular / geometric cutout accent
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 11.4, 12), darkCutoutMat);
    hole.rotation.x = Math.PI / 2;
    hole.position.set(ox, 11, oz);
    group.add(hole);
  }

  group.position.set(cx, 0, cz);
  scene.add(group);

  colliders.push({
    minX: cx - 32,
    maxX: cx + 32,
    minZ: cz - 24,
    maxZ: cz + 24
  });
}

function buildBijoySaraniMor(scene, colliders, cx, cz) {
  const group = new THREE.Group();

  // Roundabout green island
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 11.5, 0.6, 20),
    new THREE.MeshLambertMaterial({ color: 0x16a34a })
  );
  island.position.y = 0.3;
  group.add(island);

  // Fountain pool
  const pool = new THREE.Mesh(
    new THREE.CylinderGeometry(6.5, 7, 1.1, 16),
    new THREE.MeshLambertMaterial({ color: 0x0ea5e9 })
  );
  pool.position.y = 0.7;
  group.add(pool);

  // Monument spire (Bijoy Sarani Fountain centerpiece)
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 10, 6),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  spire.position.y = 6;
  spire.castShadow = true;
  group.add(spire);

  group.position.set(cx, 0, cz);
  scene.add(group);

  colliders.push({
    minX: cx - 10,
    maxX: cx + 10,
    minZ: cz - 10,
    maxZ: cz + 10
  });
}

function buildMetroRail(scene, colliders) {
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const beamMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const accentMat = new THREE.MeshLambertMaterial({ color: 0x16a34a });

  // Elevated track along x = 115 (Farmgate line)
  const track = new THREE.Mesh(new THREE.BoxGeometry(7, 1.8, 320), beamMat);
  track.position.set(115, 11.5, 20);
  track.castShadow = true;
  scene.add(track);

  // Farmgate Metro Station roof
  const station = new THREE.Mesh(new THREE.BoxGeometry(12, 3.2, 34), accentMat);
  station.position.set(115, 13.5, 35);
  scene.add(station);

  // Pillars
  for (let pz = -130; pz <= 160; pz += 26) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 11, 2.2), pillarMat);
    pillar.position.set(115, 5.5, pz);
    pillar.castShadow = true;
    scene.add(pillar);

    colliders.push({
      minX: 113.8,
      maxX: 116.2,
      minZ: pz - 1.2,
      maxZ: pz + 1.2
    });
  }
}

function addTree(scene, x, z) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.55, 3.2, 6),
    new THREE.MeshLambertMaterial({ color: 0x78350f })
  );
  trunk.position.set(x, 1.6, z);
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.DodecahedronGeometry(2.4),
    new THREE.MeshLambertMaterial({ color: 0x15803d })
  );
  leaves.position.set(x, 4.4, z);
  leaves.castShadow = true;
  scene.add(leaves);
}
