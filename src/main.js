import * as THREE from 'three';
import { buildDhakaMap, PICKUP_SPOTS, MAP_BOUNDS, getNearestLandmark } from './map.js';
import {
  VEHICLES,
  createPersonMesh,
  createRickshawMesh,
  createCNGMesh,
  playHorn,
  playCashSound
} from './vehicles.js';

// --- Persistent State ---
const SAVE_KEY = 'dhaka_hustle_ep1_v1';
const state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {
    taka: 0,
    activeVehicle: 'piggyback',
    rentedRickshaw: false,
    owned: ['piggyback']
  };
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (_) {}
}

// --- Scene & Renderer ---
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0xcbe7f5, 95, 290);

// Realistic gradient sky dome
(() => {
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 16; skyCanvas.height = 256;
  const sctx = skyCanvas.getContext('2d');
  const grad = sctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#1d6fa5');
  grad.addColorStop(0.42, '#5cb3e8');
  grad.addColorStop(0.55, '#cce8f7');
  grad.addColorStop(0.65, '#fef3c7');
  grad.addColorStop(1.0, '#334155');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 16, 256);
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(360, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false })
  );
  scene.add(skyDome);
})();

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 450);

// Lights (warm tropical Dhaka afternoon sun + sky fill)
const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3f4d36, 0.9);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff5dc, 1.35);
dirLight.position.set(85, 115, 65);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.bias = -0.0005;
dirLight.shadow.camera.near = 10;
dirLight.shadow.camera.far = 320;
const d = 145;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);

// Build Dhaka Map
const colliders = buildDhakaMap(scene);

// --- Player Setup ---
const playerRoot = new THREE.Group();
playerRoot.position.set(-85, 0, 56); // Start in front of Sangsad Bhaban
scene.add(playerRoot);

const piggyMesh = createPersonMesh(0xea580c, 0x1e293b);
const rickshawMesh = createRickshawMesh();
const cngMesh = createCNGMesh();
playerRoot.add(piggyMesh, rickshawMesh, cngMesh);

const carriedPassenger = createPersonMesh(0xfacc15, 0x0f172a);
carriedPassenger.scale.set(0.85, 0.85, 0.85);
carriedPassenger.visible = false;
playerRoot.add(carriedPassenger);

// Floating objective compass arrow above player
const arrowGeo = new THREE.ConeGeometry(0.45, 1.2, 6);
arrowGeo.rotateX(Math.PI / 2);
const compassArrow = new THREE.Mesh(
  arrowGeo,
  new THREE.MeshBasicMaterial({ color: 0xfacc15 })
);
compassArrow.position.y = 3.6;
playerRoot.add(compassArrow);

function syncPlayerVisual() {
  piggyMesh.visible = state.activeVehicle === 'piggyback';
  rickshawMesh.visible = state.activeVehicle === 'rickshaw';
  cngMesh.visible = state.activeVehicle === 'cng';

  if (state.activeVehicle === 'piggyback') {
    carriedPassenger.position.set(0, 0.85, -0.45);
  } else if (state.activeVehicle === 'rickshaw') {
    carriedPassenger.position.set(0, 0.8, -0.75);
  } else {
    carriedPassenger.position.set(0, 0.65, -0.55);
  }

  const v = VEHICLES.find((x) => x.id === state.activeVehicle);
  const rentTag = state.activeVehicle === 'rickshaw' && !state.owned.includes('rickshaw') ? ' (Rented)' : '';
  document.getElementById('mode-display').textContent = `Mode: ${v.name}${rentTag}`;
}

// --- Passenger Mission System ---
let mission = {
  carrying: false,
  pickupSpot: null,
  dropoffSpot: null
};

const beaconGroup = new THREE.Group();
const beaconRing = new THREE.Mesh(
  new THREE.RingGeometry(2.2, 3.0, 24),
  new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
);
beaconRing.rotation.x = -Math.PI / 2;
beaconRing.position.y = 0.25;
beaconGroup.add(beaconRing);

const beaconPillar = new THREE.Mesh(
  new THREE.CylinderGeometry(0.6, 0.6, 18, 12, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
);
beaconPillar.position.y = 9;
beaconGroup.add(beaconPillar);

const waitingNpc = createPersonMesh(0xfacc15, 0x0f172a);
beaconGroup.add(waitingNpc);
scene.add(beaconGroup);

function spawnNewMission() {
  const pIdx = Math.floor(Math.random() * PICKUP_SPOTS.length);
  let dIdx = Math.floor(Math.random() * PICKUP_SPOTS.length);
  while (dIdx === pIdx) dIdx = Math.floor(Math.random() * PICKUP_SPOTS.length);

  mission.carrying = false;
  mission.pickupSpot = PICKUP_SPOTS[pIdx];
  mission.dropoffSpot = PICKUP_SPOTS[dIdx];

  carriedPassenger.visible = false;
  waitingNpc.visible = true;
  beaconGroup.position.set(mission.pickupSpot.x, 0, mission.pickupSpot.z);
  beaconRing.material.color.setHex(0xfacc15);
  beaconPillar.material.color.setHex(0xfacc15);
  compassArrow.material.color.setHex(0xfacc15);

  document.getElementById('mission-text').textContent = `Pick up at ${mission.pickupSpot.name}`;
}

function startDropoff() {
  mission.carrying = true;
  carriedPassenger.visible = true;
  waitingNpc.visible = false;
  beaconGroup.position.set(mission.dropoffSpot.x, 0, mission.dropoffSpot.z);
  beaconRing.material.color.setHex(0x4ade80);
  beaconPillar.material.color.setHex(0x4ade80);
  compassArrow.material.color.setHex(0x4ade80);

  document.getElementById('mission-text').textContent = `Drop off at ${mission.dropoffSpot.name}`;
  showToast('Passenger Picked Up!');
}

function completeMission() {
  const dist = Math.hypot(
    mission.dropoffSpot.x - mission.pickupSpot.x,
    mission.dropoffSpot.z - mission.pickupSpot.z
  );
  const v = VEHICLES.find((x) => x.id === state.activeVehicle);
  let earned = Math.round((25 + dist * 0.45) * v.fareMultiplier);

  let note = '';
  if (state.activeVehicle === 'rickshaw' && !state.owned.includes('rickshaw')) {
    const rentCut = Math.round(earned * 0.2);
    earned -= rentCut;
    note = ` (-৳${rentCut} rent)`;
  }

  state.taka += earned;
  saveState();
  updateTakaHUD();
  playCashSound();
  showToast(`+৳ ${earned}${note}`);
  spawnNewMission();
}

// --- Ambient Dhaka Traffic ---
const traffic = [];
function spawnTraffic() {
  const lanes = [
    { axis: 'x', pos: 61, dir: 1, min: -150, max: 140 },
    { axis: 'x', pos: 69, dir: -1, min: -150, max: 140 },
    { axis: 'x', pos: -64, dir: 1, min: -140, max: 140 },
    { axis: 'z', pos: 36, dir: 1, min: -150, max: 140 }
  ];
  lanes.forEach((lane, i) => {
    const isCNG = i % 2 === 0;
    const mesh = isCNG ? createCNGMesh() : createRickshawMesh();
    const startOffset = -100 + i * 55;
    if (lane.axis === 'x') {
      mesh.position.set(startOffset, 0, lane.pos);
      mesh.rotation.y = lane.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      mesh.position.set(lane.pos, 0, startOffset);
      mesh.rotation.y = lane.dir > 0 ? 0 : Math.PI;
    }
    scene.add(mesh);
    traffic.push({ mesh, lane, speed: isCNG ? 18 : 11 });
  });
}
spawnTraffic();

// --- Controls (Touch Joystick + Keyboard) ---
const input = { x: 0, y: 0, boost: false };
const keys = {};

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space') playHorn(state.activeVehicle);
});
window.addEventListener('keyup', (e) => (keys[e.code] = false));

const joyZone = document.getElementById('joystick-zone');
const joyBase = document.getElementById('joystick-base');
const joyKnob = document.getElementById('joystick-knob');
let joyTouchId = null;

function updateJoystick(clientX, clientY) {
  const rect = joyBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width / 2 - 10;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  input.x = dx / maxR;
  input.y = dy / maxR;
}

function resetJoystick() {
  joyTouchId = null;
  joyKnob.style.transform = 'translate(-50%, -50%)';
  input.x = 0;
  input.y = 0;
}

joyZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const t = e.changedTouches[0];
  joyTouchId = t.identifier;
  updateJoystick(t.clientX, t.clientY);
});

joyZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) updateJoystick(t.clientX, t.clientY);
  }
});

joyZone.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) resetJoystick();
  }
});

const boostBtn = document.getElementById('btn-boost');
boostBtn.addEventListener('touchstart', (e) => { e.preventDefault(); input.boost = true; });
boostBtn.addEventListener('touchend', () => { input.boost = false; });
boostBtn.addEventListener('mousedown', () => { input.boost = true; });
boostBtn.addEventListener('mouseup', () => { input.boost = false; });

document.getElementById('btn-horn').addEventListener('click', () => playHorn(state.activeVehicle));

// --- Garage Modal UI ---
const garageModal = document.getElementById('garage-modal');
document.getElementById('btn-garage').addEventListener('click', () => {
  renderGarage();
  garageModal.classList.remove('hidden');
});
document.getElementById('btn-close-garage').addEventListener('click', () => {
  garageModal.classList.add('hidden');
});

function renderGarage() {
  const list = document.getElementById('vehicle-list');
  list.innerHTML = '';

  VEHICLES.forEach((v) => {
    const isOwned = state.owned.includes(v.id);
    const isActive = state.activeVehicle === v.id;
    const isRented = v.id === 'rickshaw' && state.rentedRickshaw && !isOwned;

    const card = document.createElement('div');
    card.className = `vehicle-card ${isActive ? 'active' : ''}`;

    const info = document.createElement('div');
    info.className = 'vehicle-info';
    info.innerHTML = `<h3>${v.name}</h3><p>${v.desc}</p>`;
    card.appendChild(info);

    const btnWrap = document.createElement('div');
    btnWrap.style.display = 'flex';
    btnWrap.style.flexDirection = 'column';
    btnWrap.style.gap = '6px';

    if (isActive) {
      const btn = document.createElement('button');
      btn.className = 'v-btn equip';
      btn.textContent = 'Active';
      btn.disabled = true;
      btnWrap.appendChild(btn);
    } else if (isOwned || isRented) {
      const btn = document.createElement('button');
      btn.className = 'v-btn equip';
      btn.textContent = 'Drive';
      btn.onclick = () => {
        state.activeVehicle = v.id;
        saveState();
        syncPlayerVisual();
        renderGarage();
      };
      btnWrap.appendChild(btn);
    }

    if (!isOwned && v.rentCost > 0 && !isRented) {
      const rBtn = document.createElement('button');
      rBtn.className = 'v-btn rent';
      rBtn.textContent = `Rent ৳${v.rentCost}`;
      rBtn.disabled = state.taka < v.rentCost;
      rBtn.onclick = () => {
        state.taka -= v.rentCost;
        state.rentedRickshaw = true;
        state.activeVehicle = v.id;
        saveState();
        updateTakaHUD();
        syncPlayerVisual();
        renderGarage();
      };
      btnWrap.appendChild(rBtn);
    }

    if (!isOwned && v.buyCost > 0) {
      const bBtn = document.createElement('button');
      bBtn.className = 'v-btn';
      bBtn.textContent = `Buy ৳${v.buyCost}`;
      bBtn.disabled = state.taka < v.buyCost;
      bBtn.onclick = () => {
        state.taka -= v.buyCost;
        state.owned.push(v.id);
        state.activeVehicle = v.id;
        saveState();
        updateTakaHUD();
        syncPlayerVisual();
        playCashSound();
        renderGarage();
      };
      btnWrap.appendChild(bBtn);
    }

    card.appendChild(btnWrap);
    list.appendChild(card);
  });
}

// --- HUD Helpers ---
function updateTakaHUD() {
  document.getElementById('taka-display').textContent = `৳ ${state.taka}`;
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 1800);
}

// --- Collision Helper ---
function resolvesCollision(nx, nz, radius = 1.2) {
  let x = Math.max(-MAP_BOUNDS, Math.min(MAP_BOUNDS, nx));
  let z = Math.max(-MAP_BOUNDS, Math.min(MAP_BOUNDS, nz));

  for (const c of colliders) {
    if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
      const overlapLeft = (x + radius) - c.minX;
      const overlapRight = c.maxX - (x - radius);
      const overlapTop = (z + radius) - c.minZ;
      const overlapBottom = c.maxZ - (z - radius);
      const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
      if (minOverlap === overlapLeft) x = c.minX - radius;
      else if (minOverlap === overlapRight) x = c.maxX + radius;
      else if (minOverlap === overlapTop) z = c.minZ - radius;
      else z = c.maxZ + radius;
    }
  }
  return { x, z };
}

// --- Landscape Orientation & Start Gate ---
let gameStarted = false;
const startOverlay = document.getElementById('start-overlay');
const rotatePrompt = document.getElementById('rotate-prompt');
const startPrompt = document.getElementById('start-prompt');
const startBtn = document.getElementById('btn-start-game');

function isLandscape() {
  return window.innerWidth >= window.innerHeight;
}

function updateOrientationUI() {
  const land = isLandscape();
  if (!land) {
    startOverlay.classList.remove('hidden');
    rotatePrompt.classList.remove('hidden');
    startPrompt.classList.add('hidden');
  } else if (!gameStarted) {
    startOverlay.classList.remove('hidden');
    rotatePrompt.classList.add('hidden');
    startPrompt.classList.remove('hidden');
  } else {
    startOverlay.classList.add('hidden');
    rotatePrompt.classList.add('hidden');
    startPrompt.classList.add('hidden');
  }
}

startBtn.addEventListener('click', () => {
  if (!isLandscape()) return;
  gameStarted = true;
  updateOrientationUI();
  try {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (_) {}
});

window.addEventListener('orientationchange', () => setTimeout(updateOrientationUI, 120));
updateOrientationUI();

// --- GTA TPP Camera Orbit Controls ---
let camYaw = 0;      // 0 = camera behind +Z looking toward -Z (Sangsad Bhaban)
let camPitch = 0.24; // slight over-the-shoulder angle
let camTouchId = null;
let camLastX = 0;
let camLastY = 0;
let camMouseDown = false;

canvas.addEventListener('touchstart', (e) => {
  if (!gameStarted || camTouchId !== null) return;
  const t = e.changedTouches[0];
  camTouchId = t.identifier;
  camLastX = t.clientX;
  camLastY = t.clientY;
}, { passive: true });

canvas.addEventListener('touchmove', (e) => {
  if (camTouchId === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier === camTouchId) {
      const dx = t.clientX - camLastX;
      const dy = t.clientY - camLastY;
      camLastX = t.clientX;
      camLastY = t.clientY;
      camYaw -= dx * 0.0065;
      camPitch = Math.max(0.06, Math.min(0.85, camPitch + dy * 0.005));
    }
  }
}, { passive: true });

canvas.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === camTouchId) camTouchId = null;
  }
});

canvas.addEventListener('mousedown', (e) => {
  if (!gameStarted) return;
  camMouseDown = true;
  camLastX = e.clientX;
  camLastY = e.clientY;
});
window.addEventListener('mousemove', (e) => {
  if (!camMouseDown) return;
  const dx = e.clientX - camLastX;
  const dy = e.clientY - camLastY;
  camLastX = e.clientX;
  camLastY = e.clientY;
  camYaw -= dx * 0.006;
  camPitch = Math.max(0.06, Math.min(0.85, camPitch + dy * 0.0045));
});
window.addEventListener('mouseup', () => { camMouseDown = false; });

// --- Main Loop ---
updateTakaHUD();
syncPlayerVisual();
spawnNewMission();

const clock = new THREE.Clock();
let walkPhase = 0;
let idlePhase = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // Merge touch + keyboard
  let mx = input.x;
  let mz = input.y;
  if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
  if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) mz += 1;

  const canPlay = gameStarted && isLandscape();
  const mag = canPlay ? Math.hypot(mx, mz) : 0;

  if (mag > 0.08) {
    const rawX = mx / Math.max(mag, 1);
    const rawZ = mz / Math.max(mag, 1);

    // Camera-relative GTA movement
    const sinY = Math.sin(camYaw);
    const cosY = Math.cos(camYaw);
    const nx = rawX * cosY + rawZ * sinY;
    const nz = -rawX * sinY + rawZ * cosY;

    const v = VEHICLES.find((x) => x.id === state.activeVehicle);
    const isBoosting = input.boost || keys['ShiftLeft'];
    const speed = isBoosting ? v.boostSpeed : v.speed;

    const targetX = playerRoot.position.x + nx * speed * dt;
    const targetZ = playerRoot.position.z + nz * speed * dt;
    const resolved = resolvesCollision(targetX, targetZ, 1.3);
    playerRoot.position.x = resolved.x;
    playerRoot.position.z = resolved.z;

    // Smoothly face movement direction
    const targetRot = Math.atan2(nx, nz);
    let diff = targetRot - playerRoot.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    playerRoot.rotation.y += diff * Math.min(1, dt * 11);

    // Articulated human walk/run animation
    if (state.activeVehicle === 'piggyback') {
      walkPhase += dt * (isBoosting ? 16 : 11);
      const swing = Math.sin(walkPhase) * 0.65;
      const lLeg = piggyMesh.getObjectByName('leftLeg');
      const rLeg = piggyMesh.getObjectByName('rightLeg');
      const lArm = piggyMesh.getObjectByName('leftArm');
      const rArm = piggyMesh.getObjectByName('rightArm');
      const body = piggyMesh.getObjectByName('bodyGroup');
      if (lLeg && rLeg) {
        lLeg.rotation.x = swing;
        rLeg.rotation.x = -swing;
      }
      if (lArm && rArm) {
        lArm.rotation.x = -swing * 0.8;
        rArm.rotation.x = swing * 0.8;
      }
      if (body) body.position.y = Math.abs(Math.sin(walkPhase)) * 0.06;
    }
  } else if (state.activeVehicle === 'piggyback') {
    // Gentle idle reset + breathing
    idlePhase += dt * 2.2;
    const lLeg = piggyMesh.getObjectByName('leftLeg');
    const rLeg = piggyMesh.getObjectByName('rightLeg');
    const lArm = piggyMesh.getObjectByName('leftArm');
    const rArm = piggyMesh.getObjectByName('rightArm');
    const body = piggyMesh.getObjectByName('bodyGroup');
    if (lLeg) lLeg.rotation.x *= 0.85;
    if (rLeg) rLeg.rotation.x *= 0.85;
    if (lArm) lArm.rotation.x *= 0.85;
    if (rArm) rArm.rotation.x *= 0.85;
    if (body) body.position.y = Math.sin(idlePhase) * 0.015;
  }

  // Update traffic
  for (const t of traffic) {
    if (t.lane.axis === 'x') {
      t.mesh.position.x += t.lane.dir * t.speed * dt;
      if (t.mesh.position.x > t.lane.max) t.mesh.position.x = t.lane.min;
      if (t.mesh.position.x < t.lane.min) t.mesh.position.x = t.lane.max;
    } else {
      t.mesh.position.z += t.lane.dir * t.speed * dt;
      if (t.mesh.position.z > t.lane.max) t.mesh.position.z = t.lane.min;
      if (t.mesh.position.z < t.lane.min) t.mesh.position.z = t.lane.max;
    }
  }

  // Mission distance & trigger
  const targetSpot = mission.carrying ? mission.dropoffSpot : mission.pickupSpot;
  const distToTarget = Math.hypot(
    playerRoot.position.x - targetSpot.x,
    playerRoot.position.z - targetSpot.z
  );
  document.getElementById('distance-text').textContent = `(${Math.round(distToTarget)}m)`;
  document.getElementById('landmark-display').textContent = `Near: ${getNearestLandmark(
    playerRoot.position.x,
    playerRoot.position.z
  )}`;

  // Point compass arrow toward objective
  const worldAngle = Math.atan2(
    targetSpot.x - playerRoot.position.x,
    targetSpot.z - playerRoot.position.z
  );
  compassArrow.rotation.y = worldAngle - playerRoot.rotation.y;

  // Pulse beacon
  beaconRing.scale.setScalar(1 + Math.sin(clock.elapsedTime * 5) * 0.12);

  if (canPlay && distToTarget < 4.5) {
    if (!mission.carrying) startDropoff();
    else completeMission();
  }

  // GTA-style Third-Person Perspective (TPP) orbit camera
  const camDist = state.activeVehicle === 'piggyback' ? 6.6 : 9.6;
  const lookY = state.activeVehicle === 'piggyback' ? 1.55 : 1.85;
  const horizDist = Math.cos(camPitch) * camDist;
  const vertDist = Math.sin(camPitch) * camDist + 1.3;
  const desiredCamPos = new THREE.Vector3(
    playerRoot.position.x + Math.sin(camYaw) * horizDist,
    playerRoot.position.y + vertDist,
    playerRoot.position.z + Math.cos(camYaw) * horizDist
  );
  camera.position.lerp(desiredCamPos, Math.min(1, dt * 10));
  camera.lookAt(playerRoot.position.x, playerRoot.position.y + lookY, playerRoot.position.z);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateOrientationUI();
});

animate();
