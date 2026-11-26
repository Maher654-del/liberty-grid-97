import * as THREE from 'three';
import { AnimalKind, BirdSpecies } from '../game/types';

export interface BirdRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  tail: THREE.Mesh;
}

export interface AirlinerRig {
  root: THREE.Group;
  cabinWindowMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
}

export interface HelicopterRig {
  root: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  searchPivot: THREE.Group;
  searchBeam: THREE.Mesh;
  searchMat: THREE.MeshBasicMaterial;
  navMat: THREE.MeshStandardMaterial;
}

export interface AnimalRig {
  kind: AnimalKind;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  neckGroup?: THREE.Group;
  trunkGroup?: THREE.Group;
  leftEar?: THREE.Mesh;
  rightEar?: THREE.Mesh;
  tailGroup?: THREE.Group;
  legs: THREE.Group[]; // [FL, FR, RL, RR]
  snakeSegments?: THREE.Group[];
  saddleOffset?: THREE.Vector3;
}

const _cachedTextures = new Map<string, THREE.CanvasTexture>();

function getPatternTexture(kind: 'ZEBRA' | 'TIGER' | 'GIRAFFE' | 'COW', baseHex: string): THREE.CanvasTexture {
  const key = `${kind}_${baseHex}`;
  const hit = _cachedTextures.get(key);
  if (hit) return hit;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'ZEBRA') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#111827';
    for (let x = 0; x < size; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 7, 0);
      ctx.lineTo(x + 3, size * 0.5);
      ctx.lineTo(x + 9, size);
      ctx.lineTo(x + 2, size);
      ctx.lineTo(x - 3, size * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'TIGER') {
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#18181b';
    for (let x = 4; x < size; x += 15) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 6, 0);
      ctx.lineTo(x + 2, size * 0.45);
      ctx.lineTo(x + 7, size);
      ctx.lineTo(x + 1, size);
      ctx.lineTo(x - 2, size * 0.45);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'GIRAFFE') {
    ctx.fillStyle = '#f5d076';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#7c2d12';
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const px = c * 22 + ((r % 2) * 10) + 4;
        const py = r * 22 + 4;
        ctx.beginPath();
        ctx.roundRect(px, py, 14, 14, 4);
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = baseHex === '#18181b' ? '#18181b' : '#78350f';
    const patches = [
      [24, 30, 26, 22],
      [88, 22, 22, 28],
      [64, 86, 30, 24],
      [18, 98, 20, 18],
    ];
    for (const [px, py, rx, ry] of patches) {
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  _cachedTextures.set(key, tex);
  return tex;
}

const MAT_DARK_EYE = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.15, metalness: 0.2 });
const MAT_WHITE = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
const MAT_HORN = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.4 });
const MAT_HOOF = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.75 });
const MAT_SADDLE_LEATHER = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.65 });

export function createBirdRig(species: BirdSpecies): BirdRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const scale = species === 'EAGLE' ? 1.85 : species === 'SEAGULL' ? 1.15 : 0.78;
  bodyGroup.scale.setScalar(scale);

  const bodyCol = species === 'PIGEON' ? 0x64748b : species === 'SEAGULL' ? 0xf1f5f9 : 0x451a03;
  const wingCol = species === 'PIGEON' ? 0x475569 : species === 'SEAGULL' ? 0xcbd5e1 : 0x271203;
  const headCol = species === 'EAGLE' ? 0xfafaf9 : species === 'PIGEON' ? 0x334155 : 0xf8fafc;

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.78 });
  const wingMat = new THREE.MeshStandardMaterial({ color: wingCol, roughness: 0.82 });
  const headMat = new THREE.MeshStandardMaterial({ color: headCol, roughness: 0.72 });
  const beakMat = new THREE.MeshStandardMaterial({ color: species === 'EAGLE' ? 0xfacc15 : 0xf59e0b, roughness: 0.45 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 4, 8), bodyMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.16, 0);
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), headMat);
  head.position.set(0, 0.23, 0.18);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.10, 6), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.22, 0.28);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.18), wingMat);
  tail.position.set(0, 0.17, -0.22);
  tail.rotation.x = 0.2;

  const leftWing = new THREE.Group();
  leftWing.position.set(0.08, 0.20, 0.02);
  const lwMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.18), wingMat);
  lwMesh.position.set(0.18, 0, -0.02);
  leftWing.add(lwMesh);

  const rightWing = new THREE.Group();
  rightWing.position.set(-0.08, 0.20, 0.02);
  const rwMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.18), wingMat);
  rwMesh.position.set(-0.18, 0, -0.02);
  rightWing.add(rwMesh);

  bodyGroup.add(torso, head, beak, tail, leftWing, rightWing);
  return { root, bodyGroup, leftWing, rightWing, tail };
}

export function updateBirdRig(rig: BirdRig, isPerched: boolean, wingPhase: number, timeSec: number) {
  if (isPerched) {
    rig.leftWing.rotation.z = -1.15;
    rig.rightWing.rotation.z = 1.15;
    rig.bodyGroup.rotation.x = -0.25;
    rig.bodyGroup.position.y = Math.sin(timeSec * 3.2 + wingPhase) * 0.015;
  } else {
    const flap = Math.sin(wingPhase) * 0.72;
    rig.leftWing.rotation.z = flap;
    rig.rightWing.rotation.z = -flap;
    rig.bodyGroup.rotation.x = 0.05;
    rig.bodyGroup.position.y = Math.sin(wingPhase) * 0.06;
  }
}

export function createAirlinerRig(colorHex = '#0284c7'): AirlinerRig {
  const root = new THREE.Group();
  const fuseMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.18, clearcoat: 0.9 });
  const liveryMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.35 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
  const cabinWindowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde047,
    emissiveIntensity: 0.2,
    roughness: 0.15,
  });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 });

  // Fuselage + Nose + Tailcone
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 13.5, 16), fuseMat);
  fuse.rotation.x = Math.PI / 2;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), fuseMat);
  nose.scale.set(1, 0.95, 1.8);
  nose.position.set(0, -0.05, 6.75);
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.8, 14), fuseMat);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.set(0, 0.15, -8.6);

  const bellyStripe = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.35, 13.2), liveryMat);
  bellyStripe.position.set(0, -0.35, 0);
  const windowStrip = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.24, 11.4), cabinWindowMat);
  windowStrip.position.set(0, 0.22, 0.4);
  const cockpitGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.46, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.5 })
  );
  cockpitGlass.position.set(0, 0.42, 7.1);

  // Swept Main Wings + Dual Twin Jet Turbines
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.22, 2.6), metalMat);
    wing.position.set(side * 4.6, -0.35, 0.4);
    wing.rotation.y = side * -0.34;
    wing.rotation.z = side * 0.06;

    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 2.2, 12), liveryMat);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(side * 3.6, -0.82, 1.1);

    const wingBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), beaconMat);
    wingBeacon.position.set(side * 8.6, 0.05, -0.8);
    root.add(wing, eng, wingBeacon);
  }

  // Swept Vertical Tailfin & Horizontal Stabilizer
  const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.4, 2.4), liveryMat);
  vTail.position.set(0, 2.1, -7.2);
  vTail.rotation.x = -0.38;
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 1.4), metalMat);
  hTail.position.set(0, 0.45, -7.8);

  root.add(fuse, nose, tailCone, bellyStripe, windowStrip, cockpitGlass, vTail, hTail);
  return { root, cabinWindowMat, beaconMat };
}

export function createHelicopterRig(): HelicopterRig {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.24, metalness: 0.65, clearcoat: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.28 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.55,
  });
  const navMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.6 });

  const cabin = new THREE.Mesh(new THREE.SphereGeometry(1.18, 16, 12), bodyMat);
  cabin.scale.set(0.95, 0.88, 1.58);
  cabin.position.set(0, 0.85, 0.2);

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.06, 14, 10), glassMat);
  canopy.scale.set(0.92, 0.78, 1.15);
  canopy.position.set(0, 0.96, 0.95);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.16, 2.4), accentMat);
  stripe.position.set(0, 0.72, 0.0);

  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.30, 3.8, 10), bodyMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 1.05, -2.55);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.55), accentMat);
  tailFin.position.set(0, 1.42, -4.25);

  // Skids
  for (const side of [-1, 1]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 8), metalMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(side * 0.82, 0.06, 0.25);
    const strutF = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 6), metalMat);
    strutF.position.set(side * 0.75, 0.34, 0.95);
    strutF.rotation.z = side * 0.25;
    const strutR = strutF.clone();
    strutR.position.z = -0.45;
    root.add(skid, strutF, strutR);
  }

  // Main Rotor
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.02, 0.1);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.38, 10), metalMat);
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 0.24), bodyMat);
  b1.position.y = 0.14;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 7.2), bodyMat);
  b2.position.y = 0.14;
  mainRotor.add(hub, b1, b2);

  // Tail Rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.22, 1.32, -4.35);
  const tb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.25, 0.14), accentMat);
  tailRotor.add(tb);

  // Night Searchlight + Translucent Cone Beam
  const searchPivot = new THREE.Group();
  searchPivot.position.set(0, 0.25, 1.55);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.28, 10), metalMat);
  const searchMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const searchBeam = new THREE.Mesh(new THREE.ConeGeometry(5.6, 36, 14, 1, true), searchMat);
  searchBeam.position.set(0, -18, 0);
  searchPivot.add(pod, searchBeam);

  const navLight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), navMat);
  navLight.position.set(0, 1.92, -4.25);

  root.add(cabin, canopy, stripe, tailBoom, tailFin, mainRotor, tailRotor, searchPivot, navLight);
  return { root, mainRotor, tailRotor, searchPivot, searchBeam, searchMat, navMat };
}

function buildQuadrupedBase(opts: {
  bodyColor: string | number;
  bodyMap?: THREE.Texture;
  legColor?: string | number;
  bodyLen: number;
  bodyW: number;
  bodyH: number;
  legH: number;
  legR: number;
  hasHooves?: boolean;
}) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bodyMat = opts.bodyMap
    ? new THREE.MeshStandardMaterial({ map: opts.bodyMap, roughness: 0.78 })
    : new THREE.MeshStandardMaterial({ color: opts.bodyColor, roughness: 0.78 });
  const legMat = opts.bodyMap
    ? bodyMat
    : new THREE.MeshStandardMaterial({ color: opts.legColor ?? opts.bodyColor, roughness: 0.80 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(opts.bodyW * 0.5, opts.bodyLen, 6, 12), bodyMat);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(1.0, 1.0, opts.bodyH / opts.bodyW);
  torso.position.set(0, opts.legH + opts.bodyH * 0.22, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const legs: THREE.Group[] = [];
  const legGeo = new THREE.CylinderGeometry(opts.legR, opts.legR * 0.78, opts.legH, 8);
  const footGeo = new THREE.CylinderGeometry(opts.legR * 0.9, opts.legR * 0.95, 0.08, 8);
  const lx = opts.bodyW * 0.36;
  const lz = opts.bodyLen * 0.44;
  const coords: Array<[number, number]> = [
    [lx, lz],
    [-lx, lz],
    [lx, -lz],
    [-lx, -lz],
  ];
  for (const [x, z] of coords) {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, opts.legH, z);
    const legMesh = new THREE.Mesh(legGeo, legMat);
    legMesh.position.y = -opts.legH * 0.5;
    legMesh.castShadow = true;
    legPivot.add(legMesh);
    if (opts.hasHooves) {
      const hoof = new THREE.Mesh(footGeo, MAT_HOOF);
      hoof.position.y = -opts.legH + 0.04;
      legPivot.add(hoof);
    }
    bodyGroup.add(legPivot);
    legs.push(legPivot);
  }

  return { root, bodyGroup, bodyMat, legMat, legs };
}

export function createAnimalRig(kind: AnimalKind, colorHex: string): AnimalRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();

  if (kind === 'SNAKE') {
    const scaleMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.15 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.5 });
    const snakeSegments: THREE.Group[] = [];
    root.add(bodyGroup);

    const headSeg = new THREE.Group();
    const hMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), scaleMat);
    hMesh.scale.set(1.15, 0.65, 1.45);
    hMesh.position.y = 0.09;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), MAT_DARK_EYE);
    eyeL.position.set(0.08, 0.13, 0.09);
    const eyeR = eyeL.clone();
    eyeR.position.x = -0.08;
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, 0.14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tongue.position.set(0, 0.08, 0.24);
    headSeg.add(hMesh, eyeL, eyeR, tongue);
    bodyGroup.add(headSeg);
    snakeSegments.push(headSeg);

    for (let s = 1; s < 8; s++) {
      const seg = new THREE.Group();
      const r = 0.11 - s * 0.011;
      const sm = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.03, r), 8, 8), s % 2 === 0 ? scaleMat : bellyMat);
      sm.scale.set(1, 0.72, 1.5);
      sm.position.y = r * 0.72;
      seg.position.set(0, 0, -s * 0.22);
      seg.add(sm);
      bodyGroup.add(seg);
      snakeSegments.push(seg);
    }
    return { kind, root, bodyGroup, headGroup, legs: [], snakeSegments };
  }

  if (kind === 'ELEPHANT') {
    const base = buildQuadrupedBase({
      bodyColor: colorHex,
      bodyLen: 1.85,
      bodyW: 1.38,
      bodyH: 1.38,
      legH: 1.15,
      legR: 0.26,
      hasHooves: false,
    });
    const elBodyMat = base.bodyMat;
    headGroup.position.set(0, 1.82, 1.38);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.64, 14, 12), elBodyMat);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    const earGeo = new THREE.BoxGeometry(0.08, 0.85, 0.65);
    const leftEar = new THREE.Mesh(earGeo, elBodyMat);
    leftEar.position.set(0.62, 0.06, -0.05);
    leftEar.rotation.y = 0.35;
    const rightEar = new THREE.Mesh(earGeo, elBodyMat);
    rightEar.position.set(-0.62, 0.06, -0.05);
    rightEar.rotation.y = -0.35;
    headGroup.add(leftEar, rightEar);

    // Ivory Tusks
    for (const side of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.68, 8), MAT_HORN);
      tusk.position.set(side * 0.28, -0.22, 0.56);
      tusk.rotation.x = Math.PI * 0.42;
      headGroup.add(tusk);
    }

    // Articulated Curved Trunk
    const trunkGroup = new THREE.Group();
    trunkGroup.position.set(0, -0.10, 0.52);
    const tUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.85, 10), elBodyMat);
    tUpper.position.set(0, -0.35, 0.15);
    tUpper.rotation.x = -0.35;
    const tTip = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.06, 0.55, 10), elBodyMat);
    tTip.position.set(0, -0.82, 0.36);
    tTip.rotation.x = 0.35;
    trunkGroup.add(tUpper, tTip);
    headGroup.add(trunkGroup);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 1.55, -1.52);
    const tMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.72, 6), elBodyMat);
    tMesh.position.y = -0.34;
    tailGroup.add(tMesh);

    base.bodyGroup.add(headGroup, tailGroup);
    return { kind, root: base.root, bodyGroup: base.bodyGroup, headGroup, trunkGroup, leftEar, rightEar, tailGroup, legs: base.legs };
  }

  if (kind === 'GIRAFFE') {
    const tex = getPatternTexture('GIRAFFE', colorHex);
    const base = buildQuadrupedBase({
      bodyColor: colorHex,
      bodyMap: tex,
      bodyLen: 1.05,
      bodyW: 0.74,
      bodyH: 0.78,
      legH: 1.68,
      legR: 0.09,
      hasHooves: true,
    });
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 2.02, 0.65);
    neckGroup.rotation.x = 0.24;
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.95, 10), base.bodyMat);
    neckMesh.position.set(0, 0.92, 0);
    neckMesh.castShadow = true;
    neckGroup.add(neckMesh);

    headGroup.position.set(0, 1.88, 0.14);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.48), base.bodyMat);
    headGroup.add(skull);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.20, 6), MAT_HORN);
      horn.position.set(side * 0.09, 0.20, -0.05);
      headGroup.add(horn);
    }
    neckGroup.add(headGroup);
    base.bodyGroup.add(neckGroup);
    return { kind, root: base.root, bodyGroup: base.bodyGroup, headGroup, neckGroup, legs: base.legs };
  }

  if (kind === 'MONKEY') {
    const base = buildQuadrupedBase({
      bodyColor: colorHex,
      bodyLen: 0.42,
      bodyW: 0.30,
      bodyH: 0.32,
      legH: 0.36,
      legR: 0.055,
      hasHooves: false,
    });
    const faceMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.75 });
    headGroup.position.set(0, 0.66, 0.28);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), base.bodyMat);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), faceMat);
    muzzle.position.set(0, -0.03, 0.11);
    const earL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), faceMat);
    earL.scale.set(0.4, 1, 1);
    earL.position.set(0.16, 0.02, 0);
    const earR = earL.clone();
    earR.position.x = -0.16;
    headGroup.add(skull, muzzle, earL, earR);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.46, -0.28);
    const tailSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.65, 6), base.bodyMat);
    tailSeg.position.set(0, 0.25, -0.18);
    tailSeg.rotation.x = -0.75;
    tailGroup.add(tailSeg);

    base.bodyGroup.add(headGroup, tailGroup);
    return { kind, root: base.root, bodyGroup: base.bodyGroup, headGroup, tailGroup, legs: base.legs };
  }

  if (kind === 'LION' || kind === 'TIGER') {
    const isTiger = kind === 'TIGER';
    const tex = isTiger ? getPatternTexture('TIGER', colorHex) : undefined;
    const base = buildQuadrupedBase({
      bodyColor: colorHex,
      bodyMap: tex,
      bodyLen: 1.05,
      bodyW: 0.60,
      bodyH: 0.62,
      legH: 0.64,
      legR: 0.095,
      hasHooves: false,
    });
    headGroup.position.set(0, 0.96, 0.72);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), base.bodyMat);
    skull.castShadow = true;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), isTiger ? MAT_WHITE : base.bodyMat);
    snout.position.set(0, -0.05, 0.22);
    headGroup.add(skull, snout);

    if (!isTiger) {
      // Lion thick dark-amber Mane
      const maneMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.92 });
      const mane = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), maneMat);
      mane.scale.set(1.05, 1.08, 0.85);
      mane.position.set(0, 0.02, -0.06);
      headGroup.add(mane);
    }

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.88, -0.76);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.75, 6), base.bodyMat);
    tail.position.set(0, -0.18, -0.25);
    tail.rotation.x = 0.85;
    tailGroup.add(tail);

    base.bodyGroup.add(headGroup, tailGroup);
    return { kind, root: base.root, bodyGroup: base.bodyGroup, headGroup, tailGroup, legs: base.legs };
  }

  if (kind === 'BEAR') {
    const base = buildQuadrupedBase({
      bodyColor: colorHex,
      bodyLen: 1.02,
      bodyW: 0.82,
      bodyH: 0.84,
      legH: 0.56,
      legR: 0.14,
      hasHooves: false,
    });
    headGroup.position.set(0, 1.02, 0.75);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 10), base.bodyMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.24), base.bodyMat);
    snout.position.set(0, -0.05, 0.24);
    const earL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), base.bodyMat);
    earL.position.set(0.20, 0.22, -0.02);
    const earR = earL.clone();
    earR.position.x = -0.20;
    headGroup.add(skull, snout, earL, earR);
    base.bodyGroup.add(headGroup);
    return { kind, root: base.root, bodyGroup: base.bodyGroup, headGroup, legs: base.legs };
  }

  if (kind === 'HORSE' || kind === 'ZEBRA') {
    const isZebra = kind === 'ZEBRA';
    const tex = isZebra ? getPatternTexture('ZEBRA', colorHex) : undefined;
    const base = buildQuadrupedBase({
      bodyColor: colorHex,
      bodyMap: tex,
      bodyLen: 1.18,
      bodyW: 0.62,
      bodyH: 0.68,
      legH: 0.96,
      legR: 0.085,
      hasHooves: true,
    });
    const maneMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 1.24, 0.66);
    neckGroup.rotation.x = 0.45;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.76, 10), base.bodyMat);
    neck.position.y = 0.34;
    const maneStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.12), maneMat);
    maneStrip.position.set(0, 0.34, -0.18);
    neckGroup.add(neck, maneStrip);

    headGroup.position.set(0, 0.66, 0.06);
    headGroup.rotation.x = 0.45;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.56), base.bodyMat);
    skull.position.z = 0.18;
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), base.bodyMat);
    earL.position.set(0.09, 0.16, -0.02);
    const earR = earL.clone();
    earR.position.x = -0.09;
    headGroup.add(skull, earL, earR);
    neckGroup.add(headGroup);

    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 1.22, -0.82);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.78, 8), maneMat);
    tail.position.set(0, -0.35, -0.10);
    tail.rotation.x = 0.25;
    tailGroup.add(tail);

    if (!isZebra) {
      // Leather riding saddle on Horse back
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.54), MAT_SADDLE_LEATHER);
      saddle.position.set(0, 1.46, 0.04);
      const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.12), MAT_SADDLE_LEATHER);
      pommel.position.set(0, 1.54, 0.26);
      base.bodyGroup.add(saddle, pommel);
    }

    base.bodyGroup.add(neckGroup, tailGroup);
    return {
      kind,
      root: base.root,
      bodyGroup: base.bodyGroup,
      headGroup,
      neckGroup,
      tailGroup,
      legs: base.legs,
      saddleOffset: isZebra ? undefined : new THREE.Vector3(0, 1.48, 0.04),
    };
  }

  if (kind === 'COW' || kind === 'GOAT') {
    const isCow = kind === 'COW';
    const tex = isCow ? getPatternTexture('COW', colorHex) : undefined;
    const base = buildQuadrupedBase({
      bodyColor: colorHex,
      bodyMap: tex,
      bodyLen: isCow ? 1.05 : 0.56,
      bodyW: isCow ? 0.70 : 0.34,
      bodyH: isCow ? 0.72 : 0.38,
      legH: isCow ? 0.74 : 0.44,
      legR: isCow ? 0.095 : 0.05,
      hasHooves: true,
    });
    headGroup.position.set(0, isCow ? 1.10 : 0.72, isCow ? 0.76 : 0.40);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(isCow ? 0.30 : 0.18, isCow ? 0.28 : 0.18, isCow ? 0.44 : 0.30), base.bodyMat);
    headGroup.add(skull);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(isCow ? 0.04 : 0.025, isCow ? 0.24 : 0.20, 6), MAT_HORN);
      horn.position.set(side * (isCow ? 0.14 : 0.07), isCow ? 0.14 : 0.12, -0.05);
      horn.rotation.z = -side * 0.55;
      headGroup.add(horn);
    }
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, isCow ? 1.02 : 0.64, isCow ? -0.76 : -0.40);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, isCow ? 0.58 : 0.18, 6), base.bodyMat);
    tail.position.y = isCow ? -0.25 : 0.04;
    tail.rotation.x = isCow ? 0.18 : -0.8;
    tailGroup.add(tail);
    base.bodyGroup.add(headGroup, tailGroup);
    return { kind, root: base.root, bodyGroup: base.bodyGroup, headGroup, tailGroup, legs: base.legs };
  }

  // DOG & CAT (City Street / Pet Animals)
  const isDog = kind === 'DOG';
  const base = buildQuadrupedBase({
    bodyColor: colorHex,
    bodyLen: isDog ? 0.46 : 0.32,
    bodyW: isDog ? 0.26 : 0.18,
    bodyH: isDog ? 0.26 : 0.20,
    legH: isDog ? 0.30 : 0.20,
    legR: isDog ? 0.045 : 0.032,
    hasHooves: false,
  });
  headGroup.position.set(0, isDog ? 0.48 : 0.34, isDog ? 0.34 : 0.22);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(isDog ? 0.14 : 0.11, 10, 8), base.bodyMat);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(isDog ? 0.11 : 0.07, isDog ? 0.09 : 0.06, isDog ? 0.16 : 0.08), base.bodyMat);
  snout.position.set(0, -0.03, isDog ? 0.13 : 0.09);
  headGroup.add(skull, snout);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(
      isDog ? new THREE.BoxGeometry(0.05, 0.12, 0.07) : new THREE.ConeGeometry(0.04, 0.09, 4),
      base.bodyMat
    );
    ear.position.set(side * (isDog ? 0.12 : 0.07), isDog ? 0.06 : 0.12, -0.01);
    headGroup.add(ear);
  }
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, isDog ? 0.42 : 0.28, isDog ? -0.32 : -0.22);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.014, isDog ? 0.28 : 0.32, 6), base.bodyMat);
  tail.position.set(0, 0.10, -0.10);
  tail.rotation.x = isDog ? -0.85 : -0.35;
  tailGroup.add(tail);

  if (isDog) {
    // Red collar on city dogs
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.022, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    collar.position.set(0, 0.44, 0.22);
    collar.rotation.x = 0.25;
    base.bodyGroup.add(collar);
  }

  base.bodyGroup.add(headGroup, tailGroup);
  return { kind, root: base.root, bodyGroup: base.bodyGroup, headGroup, tailGroup, legs: base.legs };
}

export function updateAnimalRig(
  rig: AnimalRig,
  opts: {
    timeSec: number;
    walkCycle: number;
    isMoving: boolean;
    speedNorm: number;
    state: string;
    phase: number;
  }
) {
  if (rig.kind === 'SNAKE' && rig.snakeSegments) {
    const amp = opts.isMoving ? 0.16 : 0.06;
    const freq = opts.isMoving ? 5.2 : 2.1;
    for (let i = 0; i < rig.snakeSegments.length; i++) {
      rig.snakeSegments[i].position.x = Math.sin(opts.timeSec * freq - i * 0.72 + opts.phase) * amp;
    }
    return;
  }

  const swingAmp = opts.isMoving ? (0.35 + opts.speedNorm * 0.42) : 0;
  const c = opts.walkCycle;
  if (rig.legs.length === 4) {
    // Diagonal quadruped trot / gallop
    rig.legs[0].rotation.x = Math.sin(c) * swingAmp;
    rig.legs[3].rotation.x = Math.sin(c) * swingAmp;
    rig.legs[1].rotation.x = -Math.sin(c) * swingAmp;
    rig.legs[2].rotation.x = -Math.sin(c) * swingAmp;
  }

  const hopY = rig.kind === 'MONKEY' && opts.isMoving ? Math.abs(Math.sin(c * 1.5)) * 0.28 : opts.isMoving ? Math.abs(Math.sin(c)) * 0.04 : 0;
  rig.bodyGroup.position.y = hopY;

  if (rig.trunkGroup) {
    rig.trunkGroup.rotation.x = Math.sin(opts.timeSec * 1.8 + opts.phase) * 0.22 - (opts.state === 'FEEDING' ? 0.35 : 0);
  }
  if (rig.leftEar && rig.rightEar && rig.kind === 'ELEPHANT') {
    const flap = Math.sin(opts.timeSec * 2.4 + opts.phase) * 0.18;
    rig.leftEar.rotation.y = 0.35 + flap;
    rig.rightEar.rotation.y = -0.35 - flap;
  }
  if (rig.tailGroup) {
    const wagRate = rig.kind === 'DOG' ? (opts.state === 'FOLLOWING' ? 12 : 6) : 2.5;
    rig.tailGroup.rotation.y = Math.sin(opts.timeSec * wagRate + opts.phase) * (rig.kind === 'DOG' ? 0.45 : 0.18);
  }
  if (rig.neckGroup && rig.kind === 'GIRAFFE') {
    const eat = Math.sin(opts.timeSec * 1.1 + opts.phase) * 0.12;
    rig.neckGroup.rotation.x = 0.22 + eat;
  } else {
    rig.headGroup.rotation.y = Math.sin(opts.timeSec * 0.9 + opts.phase) * 0.18;
  }
}
