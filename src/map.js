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

// --- Procedural Real-World Canvas Textures ---
function makeGrassTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3f5e24';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const v = Math.random();
    ctx.fillStyle = v > 0.65 ? '#4c6f2c' : v > 0.3 ? '#35501d' : '#58502e';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTexture(horizontal) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#26292e';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const g = 30 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${g},${g + 2},${g + 4})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  // Subtle tire wear tracks
  ctx.fillStyle = 'rgba(15,17,20,0.22)';
  if (horizontal) {
    ctx.fillRect(0, 52, 256, 28);
    ctx.fillRect(0, 176, 256, 28);
    // White edge lines
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 8, 256, 5);
    ctx.fillRect(0, 243, 256, 5);
    // Dashed yellow center line
    ctx.fillStyle = '#facc15';
    ctx.fillRect(16, 125, 96, 6);
    ctx.fillRect(144, 125, 96, 6);
  } else {
    ctx.fillRect(52, 0, 28, 256);
    ctx.fillRect(176, 0, 28, 256);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(8, 0, 5, 256);
    ctx.fillRect(243, 0, 5, 256);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(125, 16, 6, 96);
    ctx.fillRect(125, 144, 6, 96);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#6b7280';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 128; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFacadeTexture(baseHex, winHex, accentHex, cols = 4, rows = 6) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 384);

  // Subtle concrete/plaster grain
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(Math.random() * 256, Math.random() * 384, 2, 2);
  }

  // Floor bands
  const floorH = 320 / rows;
  for (let r = 0; r < rows; r++) {
    const fy = r * floorH;
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, fy + floorH - 5, 256, 4);

    const cellW = 256 / cols;
    for (let col = 0; col < cols; col++) {
      const wx = col * cellW + 10;
      const wy = fy + 10;
      const ww = cellW - 20;
      const wh = floorH - 20;
      // Window frame
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      // Window glass (some warmly lit)
      const lit = ((r * 7 + col * 13) % 5) === 0;
      ctx.fillStyle = lit ? '#fde68a' : winHex;
      ctx.fillRect(wx, wy, ww, wh);
      // Glass reflection streak
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(wx + 2, wy + 2, ww * 0.35, wh - 4);
    }
  }

  // Ground-floor shop shutter / storefront band
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 324, 256, 60);
  ctx.fillStyle = '#475569';
  for (let sx = 12; sx < 244; sx += 58) {
    ctx.fillRect(sx, 334, 44, 48);
    ctx.fillStyle = '#1e293b';
    for (let ly = 338; ly < 380; ly += 6) ctx.fillRect(sx + 2, ly, 40, 2);
    ctx.fillStyle = '#475569';
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildDhakaMap(scene) {
  const colliders = [];

  // Realistic textured ground
  const groundGeo = new THREE.PlaneGeometry(540, 540);
  const groundMat = new THREE.MeshStandardMaterial({
    map: makeGrassTexture(),
    roughness: 0.95,
    metalness: 0.0
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const swTex = makeSidewalkTexture();
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.88, metalness: 0.02 });
  const roadTexH = makeAsphaltTexture(true);
  const roadTexV = makeAsphaltTexture(false);
  const crossMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });

  function addRoad(x, z, w, l, horizontal = true) {
    // Raised concrete sidewalk
    const swTexLocal = swTex.clone();
    swTexLocal.needsUpdate = true;
    swTexLocal.repeat.set(Math.max(1, (w + 5) / 8), Math.max(1, (l + 5) / 8));
    const sw = new THREE.Mesh(
      new THREE.BoxGeometry(w + 5, 0.18, l + 5),
      new THREE.MeshStandardMaterial({ map: swTexLocal, roughness: 0.88 })
    );
    sw.position.set(x, 0.09, z);
    sw.receiveShadow = true;
    scene.add(sw);

    // Textured asphalt
    const rTex = (horizontal ? roadTexH : roadTexV).clone();
    rTex.needsUpdate = true;
    rTex.repeat.set(horizontal ? Math.max(1, w / 18) : 1, horizontal ? 1 : Math.max(1, l / 18));
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.22, l),
      new THREE.MeshStandardMaterial({ map: rTex, roughness: 0.85, metalness: 0.04 })
    );
    road.position.set(x, 0.11, z);
    road.receiveShadow = true;
    scene.add(road);
  }

  function addCrosswalk(x, z, horizontal = true) {
    for (let i = -3; i <= 3; i++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(horizontal ? 1.1 : 4.2, 0.23, horizontal ? 4.2 : 1.1),
        crossMat
      );
      stripe.position.set(horizontal ? x + i * 2.1 : x, 0.12, horizontal ? z : z + i * 2.1);
      scene.add(stripe);
    }
  }

  // Main Dhaka Roads
  addRoad(-10, 65, 340, 18, true);   // Manik Mia Ave -> Farmgate
  addRoad(0, -60, 320, 18, true);    // Bijoy Sarani East-West
  addRoad(40, -20, 18, 320, false);  // Rokeya Sarani / Bijoy Sarani North-South
  addRoad(115, 20, 18, 320, false);  // Farmgate -> Kazi Nazrul Islam Ave
  addRoad(-155, 0, 16, 300, false);  // Mirpur Road / Lake Road
  addRoad(-10, 145, 320, 14, true);  // Indira / Green Road south

  // Zebra Crosswalks at key intersections
  addCrosswalk(40, 54, true);
  addCrosswalk(40, 76, true);
  addCrosswalk(115, 54, true);
  addCrosswalk(115, 76, true);
  addCrosswalk(-10, 65, false);

  // Streetlights along Manik Mia Ave & Bijoy Sarani
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  function addStreetlight(x, z, rotY = 0) {
    const sg = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.2, 8), poleMat);
    pole.position.y = 3.1;
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.5), poleMat);
    arm.position.set(0, 6.1, 0.65);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.6), bulbMat);
    lamp.position.set(0, 6.02, 1.3);
    sg.add(pole, arm, lamp);
    sg.position.set(x, 0.18, z);
    sg.rotation.y = rotY;
    scene.add(sg);
  }
  for (let lx = -140; lx <= 140; lx += 32) {
    addStreetlight(lx, 54.5, 0);
    addStreetlight(lx, 75.5, Math.PI);
  }

  // --- ICONIC LANDMARK 1: Jatiya Sangsad Bhaban ---
  buildSangsadBhaban(scene, colliders, -85, -5);

  // Crescent Lake (realistic reflective water)
  const lakeMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.15, metalness: 0.45 });
  const lake = new THREE.Mesh(new THREE.BoxGeometry(95, 0.16, 22), lakeMat);
  lake.position.set(-85, 0.08, -42);
  scene.add(lake);

  // --- ICONIC LANDMARK 2: Bijoy Sarani Mor Roundabout & Fountain ---
  buildBijoySaraniMor(scene, colliders, 40, -60);

  // --- ICONIC LANDMARK 3: Metro Rail (MRT-6) Viaduct & Pillars ---
  buildMetroRail(scene, colliders);

  // --- REAL-WORLD TEXTURED DHAKA BUILDINGS ---
  const blockZones = [
    { x1: -135, x2: 15, z1: -150, z2: -85 },
    { x1: 62, x2: 95, z1: -150, z2: -85 },
    { x1: 138, x2: 180, z1: -150, z2: -85 },
    { x1: 62, x2: 95, z1: -35, z2: 42 },
    { x1: 138, x2: 180, z1: -35, z2: 42 },
    { x1: -135, x2: 18, z1: 88, z2: 124 },
    { x1: 62, x2: 95, z1: 88, z2: 124 },
    { x1: 138, x2: 180, z1: 88, z2: 124 }
  ];

  const facadeMats = [
    new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#cbd5e1', '#38bdf8', '#94a3b8', 4, 6), roughness: 0.72 }),
    new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#b45309', '#64748b', '#78350f', 4, 5), roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#e7e5e4', '#475569', '#a8a29e', 5, 7), roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#475569', '#0284c7', '#1e293b', 5, 8), roughness: 0.35, metalness: 0.45 }),
    new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#fef3c7', '#64748b', '#d97706', 4, 5), roughness: 0.82 })
  ];
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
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
        const w = 13 + rand() * 5.5;
        const d = 13 + rand() * 5.5;
        const h = 13 + rand() * 24;
        const wallMat = facadeMats[Math.floor(rand() * facadeMats.length)];

        const bMesh = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          [wallMat, wallMat, roofMat, roofMat, wallMat, wallMat]
        );
        bMesh.position.set(bx + w / 2, h / 2, bz + d / 2);
        bMesh.castShadow = true;
        bMesh.receiveShadow = true;
        scene.add(bMesh);

        // Rooftop parapet rim
        const parapet = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.3, 0.7, d + 0.3),
          roofMat
        );
        parapet.position.set(bx + w / 2, h + 0.35, bz + d / 2);
        scene.add(parapet);

        // Dhaka rooftop black water tank
        if (rand() > 0.3) {
          const tank = new THREE.Mesh(
            new THREE.CylinderGeometry(1.0, 1.0, 2.0, 10),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
          );
          tank.position.set(bx + w / 2 + 1.5, h + 1.35, bz + d / 2);
          scene.add(tank);
        }

        // Ground-floor shop signboard & awning
        const sCol = signColors[Math.floor(rand() * signColors.length)];
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.72, 1.2, 0.3),
          new THREE.MeshStandardMaterial({ color: sCol, roughness: 0.5 })
        );
        sign.position.set(bx + w / 2, 3.6, bz + d + 0.2);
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
    addTree(scene, tx, 51.5);
    addTree(scene, tx, 78.5);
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
    new THREE.CylinderGeometry(0.28, 0.45, 3.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 })
  );
  trunk.position.set(x, 1.7, z);
  trunk.castShadow = true;
  scene.add(trunk);

  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 });
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(2.0, 9, 8), leafMat1);
  c1.position.set(x, 4.3, z);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 7), leafMat2);
  c2.position.set(x + 1.0, 3.8, z + 0.6);
  c2.castShadow = true;
  const c3 = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 7), leafMat2);
  c3.position.set(x - 0.9, 3.9, z - 0.7);
  c3.castShadow = true;
  scene.add(c1, c2, c3);
}
