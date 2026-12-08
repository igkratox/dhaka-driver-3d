import * as THREE from 'three';

export const VEHICLES = [
  {
    id: 'piggyback',
    name: 'Piggyback (On Foot)',
    desc: 'Carry passengers on your back. Free, slow speed.',
    speed: 14,
    boostSpeed: 20,
    fareMultiplier: 1.0,
    rentCost: 0,
    buyCost: 0
  },
  {
    id: 'rickshaw',
    name: 'Bangla Rickshaw',
    desc: 'Colorful 3-wheel cycle rickshaw! Rent takes 20% fare or buy your own.',
    speed: 24,
    boostSpeed: 32,
    fareMultiplier: 1.5,
    rentCost: 80,
    buyCost: 350
  },
  {
    id: 'cng',
    name: 'Dhaka Green CNG',
    desc: 'Fast green auto-rickshaw! Zip through Bijoy Sarani traffic.',
    speed: 38,
    boostSpeed: 50,
    fareMultiplier: 2.2,
    rentCost: 0,
    buyCost: 1200
  }
];

export function createPersonMesh(shirtColor = 0x2563eb, pantsColor = 0x1e293b) {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc98a5b, roughness: 0.68, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.82, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.88, metalness: 0.02 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55, metalness: 0.1 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'bodyGroup';
  g.add(bodyGroup);

  // Helper for articulated leg (pivot at hip y = 0.88)
  function makeLeg(xOffset, name) {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.88, 0);
    legPivot.name = name;

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.32, 6, 10), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.34, 6, 10), pantsMat);
    shin.position.y = -0.58;
    shin.castShadow = true;
    legPivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.3), shoeMat);
    shoe.position.set(0, -0.82, 0.05);
    shoe.castShadow = true;
    legPivot.add(shoe);

    return legPivot;
  }

  // Helper for articulated arm (pivot at shoulder y = 1.44)
  function makeArm(xOffset, name) {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.44, 0);
    armPivot.name = name;

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.18, 6, 10), shirtMat);
    sleeve.position.y = -0.13;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 6, 10), skinMat);
    forearm.position.y = -0.38;
    forearm.castShadow = true;
    armPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), skinMat);
    hand.position.y = -0.56;
    armPivot.add(hand);

    return armPivot;
  }

  bodyGroup.add(makeLeg(-0.14, 'leftLeg'));
  bodyGroup.add(makeLeg(0.14, 'rightLeg'));
  bodyGroup.add(makeArm(-0.31, 'leftArm'));
  bodyGroup.add(makeArm(0.31, 'rightArm'));

  // Pelvis / Belt
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.16, 12), pantsMat);
  pelvis.position.y = 0.9;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  // Torso (tapered realistic chest/waist)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.21, 0.56, 12), shirtMat);
  torso.scale.set(1.05, 1, 0.68);
  torso.position.y = 1.24;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Shoulders cap
  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 6, 10), shirtMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.y = 1.47;
  shoulders.castShadow = true;
  bodyGroup.add(shoulders);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 10), skinMat);
  neck.position.y = 1.58;
  bodyGroup.add(neck);

  // Head (sculpted sphere)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), skinMat);
  head.scale.set(0.92, 1.06, 0.96);
  head.position.y = 1.78;
  head.castShadow = true;
  bodyGroup.add(head);

  // Hair cap
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.198, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.scale.set(0.95, 1.05, 0.98);
  hair.position.set(0, 1.8, -0.015);
  hair.rotation.x = -0.15;
  bodyGroup.add(hair);

  // Facial details (eyes + nose)
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
  eyeL.position.set(-0.065, 1.8, 0.165);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.065;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.76, 0.19);
  bodyGroup.add(eyeL, eyeR, nose);

  return g;
}

export function createRickshawMesh() {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const wheelMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const hoodRed = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
  const trimYellow = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const seatGreen = new THREE.MeshLambertMaterial({ color: 0x16a34a });

  function addWheel(x, y, z) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    w.castShadow = true;
    g.add(w);
  }

  // 3 wheels (front + 2 rear)
  addWheel(0, 0.55, 1.35);
  addWheel(-0.85, 0.55, -0.85);
  addWheel(0.85, 0.55, -0.85);

  // Chassis bar
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.15, 2.2), frameMat);
  chassis.position.set(0, 0.65, -0.2);
  g.add(chassis);

  // Passenger seat box
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.65, 1.1), seatGreen);
  seatBase.position.set(0, 1.0, -0.75);
  seatBase.castShadow = true;
  g.add(seatBase);

  // Colorful Bangladeshi Rickshaw Hood
  const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 0.18), hoodRed);
  hoodBack.position.set(0, 1.85, -1.25);
  hoodBack.castShadow = true;
  g.add(hoodBack);

  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.18, 1.15), trimYellow);
  hoodTop.position.set(0, 2.48, -0.75);
  hoodTop.castShadow = true;
  g.add(hoodTop);

  // Handlebar
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 6), frameMat);
  stem.position.set(0, 1.15, 1.25);
  g.add(stem);

  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), frameMat);
  bar.position.set(0, 1.68, 1.25);
  g.add(bar);

  // Driver sitting on rickshaw
  const driver = createPersonMesh(0x0ea5e9, 0x334155);
  driver.scale.set(0.85, 0.85, 0.85);
  driver.position.set(0, 0.55, 0.45);
  g.add(driver);

  return g;
}

export function createCNGMesh() {
  const g = new THREE.Group();
  const cngGreen = new THREE.MeshLambertMaterial({ color: 0x16a34a });
  const roofYellow = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.7 });

  function addWheel(x, y, z) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 12), darkMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    g.add(w);
  }

  addWheel(0, 0.42, 1.35);
  addWheel(-0.9, 0.42, -0.9);
  addWheel(0.9, 0.42, -0.9);

  // Lower body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.85, 2.8), cngGreen);
  body.position.set(0, 0.85, 0);
  body.castShadow = true;
  g.add(body);

  // Yellow Dhaka CNG roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.2, 2.3), roofYellow);
  roof.position.set(0, 2.15, -0.2);
  roof.castShadow = true;
  g.add(roof);

  // Cabin pillars & windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 0.12), glassMat);
  windshield.position.set(0, 1.65, 1.15);
  windshield.rotation.x = -0.22;
  g.add(windshield);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.95, 0.16), cngGreen);
  backWall.position.set(0, 1.65, -1.3);
  g.add(backWall);

  return g;
}

// Simple Web Audio API SFX (no external audio files needed)
let audioCtx = null;
function ensureAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) audioCtx = new AudioContext();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

export function playHorn(mode) {
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;

  if (mode === 'rickshaw') {
    // Classic "Tring-Tring" rickshaw bell
    [0, 0.12].forEach((offset) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1650, now + offset);
      gain.gain.setValueAtTime(0.18, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.12);
    });
  } else if (mode === 'cng') {
    // Classic "Peep-Peep" CNG horn
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } else {
    // Piggyback "Oi! Side den!" whistle/chirp
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.linearRampToValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }
}

export function playCashSound() {
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  [523, 659, 784].forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.06);
    gain.gain.setValueAtTime(0.15, now + idx * 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.14);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now + idx * 0.06);
    osc.stop(now + idx * 0.06 + 0.15);
  });
}
