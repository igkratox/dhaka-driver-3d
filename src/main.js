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

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7dd3fc);
scene.fog = new THREE.Fog(0xbae6fd, 90, 260);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 400);

// Lights
const hemiLight = new THREE.HemisphereLight(0xfef9c3, 0x334155, 0.85);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
dirLight.position.set(80, 120, 60);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 10;
dirLight.shadow.camera.far = 320;
const d = 140;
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

// --- Main Loop ---
updateTakaHUD();
syncPlayerVisual();
spawnNewMission();

const clock = new THREE.Clock();
let walkPhase = 0;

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

  const mag = Math.hypot(mx, mz);
  if (mag > 0.08) {
    const nx = mx / Math.max(mag, 1);
    const nz = mz / Math.max(mag, 1);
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
    playerRoot.rotation.y += diff * Math.min(1, dt * 10);

    // Simple leg swing animation in piggyback mode
    if (state.activeVehicle === 'piggyback') {
      walkPhase += dt * (isBoosting ? 16 : 11);
      const l = piggyMesh.getObjectByName('leftLeg');
      const r = piggyMesh.getObjectByName('rightLeg');
      if (l && r) {
        l.rotation.x = Math.sin(walkPhase) * 0.6;
        r.rotation.x = -Math.sin(walkPhase) * 0.6;
      }
    }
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

  // Point compass arrow toward objective (in world space relative to player)
  const worldAngle = Math.atan2(
    targetSpot.x - playerRoot.position.x,
    targetSpot.z - playerRoot.position.z
  );
  compassArrow.rotation.y = worldAngle - playerRoot.rotation.y;

  // Pulse beacon
  beaconRing.scale.setScalar(1 + Math.sin(clock.elapsedTime * 5) * 0.12);

  if (distToTarget < 4.5) {
    if (!mission.carrying) startDropoff();
    else completeMission();
  }

  // Smooth 3rd-person follow camera
  const camOffset = new THREE.Vector3(0, 14, 22);
  const desiredCamPos = playerRoot.position.clone().add(camOffset);
  camera.position.lerp(desiredCamPos, Math.min(1, dt * 6));
  camera.lookAt(playerRoot.position.x, playerRoot.position.y + 1.5, playerRoot.position.z);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
