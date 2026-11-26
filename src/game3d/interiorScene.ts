import * as THREE from 'three';
import { ActiveInterior } from '../game/types';
import { createHumanRig, HumanRig, updateHumanAnimation } from './humanModel';

export interface InteriorVisuals {
  root: THREE.Group;
  martGroup: THREE.Group;
  houseGroup: THREE.Group;
  pubGroup: THREE.Group;
  cashierRig: HumanRig;
  update: (interior: ActiveInterior, timeSec: number, nearSpotId: string | null) => void;
}

function makeCheckeredFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const even = ((x + y) / step) % 2 === 0;
      ctx.fillStyle = even ? '#646b75' : '#2b313a';
      ctx.fillRect(x, y, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 6);
  return tex;
}

function makeWoodFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9a6842';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#8c5a36' : '#a8724a';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = '#5c381f';
    ctx.fillRect(0, y + 30, 256, 2);
    const offset = (y / 32) % 2 === 0 ? 64 : 128;
    ctx.fillRect(offset, y, 2, 32);
    ctx.fillRect((offset + 128) % 256, y, 2, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

export function createInteriorVisuals(scene: THREE.Scene, isSoftwareGl: boolean): InteriorVisuals {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  // Grounded natural interior illumination (independent of exterior day/night)
  const roomAmbient = new THREE.HemisphereLight(0xfde68a, 0x334155, 0.95);
  const roomMainLight = new THREE.PointLight(0xffedd5, 32, 28, 1.4);
  roomMainLight.position.set(0, 4.1, 0);
  const roomAccentLight = new THREE.PointLight(0x93c5fd, 14, 18, 1.5);
  roomAccentLight.position.set(0, 3.2, -3.5);
  root.add(roomAmbient, roomMainLight, roomAccentLight);

  const martGroup = new THREE.Group();
  const houseGroup = new THREE.Group();
  const pubGroup = new THREE.Group();
  root.add(martGroup, houseGroup, pubGroup);

  const wallMatMart = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
  const wallMatHouse = new THREE.MeshStandardMaterial({ color: 0x7c6d5a, roughness: 0.82 });
  const wallMatPub = new THREE.MeshStandardMaterial({ color: 0x161224, roughness: 0.65, metalness: 0.22 });
  const trimDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.68 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x78828e, roughness: 0.34, metalness: 0.76 });

  const buildShell = (target: THREE.Group, floorTex: THREE.CanvasTexture, wallMat: THREE.Material, accentHex: number) => {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 12).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 })
    );
    floor.receiveShadow = !isSoftwareGl;
    target.add(floor);

    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 12).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.90 })
    );
    ceil.position.y = 4.5;
    target.add(ceil);

    // Back, Left, Right walls + Front wall with wide Exit Doorway
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 4.5, 0.25), wallMat);
    backWall.position.set(0, 2.25, -6.0);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.5, 12), wallMat);
    leftWall.position.set(-7.0, 2.25, 0);
    const rightWall = leftWall.clone();
    rightWall.position.x = 7.0;

    const frontWallL = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.5, 0.25), wallMat);
    frontWallL.position.set(-4.2, 2.25, 6.0);
    const frontWallR = frontWallL.clone();
    frontWallR.position.x = 4.2;
    const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 0.25), wallMat);
    doorHeader.position.set(0, 3.75, 6.0);

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.0, 0.14), trimDark);
    doorFrame.position.set(0, 1.5, 5.95);
    const glassDoor = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 2.8, 0.06),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, roughness: 0.08 })
    );
    glassDoor.position.set(0, 1.45, 5.98);
    const exitSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.36, 0.12),
      new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 1.5 })
    );
    exitSign.position.set(0, 3.25, 5.82);

    // Baseboard accent strip
    const accentBand = new THREE.Mesh(
      new THREE.BoxGeometry(13.8, 0.18, 0.06),
      new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.35 })
    );
    accentBand.position.set(0, 3.85, -5.85);

    target.add(backWall, leftWall, rightWall, frontWallL, frontWallR, doorHeader, doorFrame, glassDoor, exitSign, accentBand);
  };

  // ==================== 1. OPEN 24/7 CONVENIENCE MART ====================
  buildShell(martGroup, makeCheckeredFloorTexture(), wallMatMart, 0x22c55e);

  // Stocked Shelves Helper
  const itemColors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xf97316, 0xa855f7];
  const addShelfUnit = (px: number, pz: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(px, 0, pz);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 3.2), trimDark);
    frame.position.y = 0.95;
    g.add(frame);
    for (let tier = 0; tier < 3; tier++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 3.15), metalMat);
      plank.position.y = 0.48 + tier * 0.52;
      g.add(plank);
      for (let slot = 0; slot < 6; slot++) {
        const zOff = -1.25 + slot * 0.5;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.32, 0.32),
          new THREE.MeshStandardMaterial({ color: itemColors[(tier + slot) % itemColors.length], roughness: 0.45 })
        );
        box.position.set(0.36, 0.68 + tier * 0.52, zOff);
        const boxB = box.clone();
        boxB.position.x = -0.36;
        g.add(box, boxB);
      }
    }
    martGroup.add(g);
  };

  addShelfUnit(0.7, -0.4);
  addShelfUnit(3.1, -0.4);

  // Checkout Counter + Register + Standing Cashier NPC
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 3.4), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 }));
  counterBase.position.set(-3.8, 0.525, 0.2);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 3.55), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.36 }));
  counterTop.position.set(-3.8, 1.08, 0.2);
  const register = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.52), trimDark);
  register.position.set(-3.7, 1.32, 0.25);
  const regScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.24, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2 })
  );
  regScreen.position.set(-3.46, 1.48, 0.25);
  regScreen.rotation.y = Math.PI / 2;
  martGroup.add(counterBase, counterTop, register, regScreen);

  const cashierRig = createHumanRig({
    shirtColor: '#e2e8f0',
    jacketColor: '#059669',
    pantsColor: '#1e293b',
    skinColor: '#d9a47e',
    hairColor: '#241811',
    hairStyle: 1,
    outfitStyle: 'VEST',
    heightScale: 1.0,
    isMale: true,
  });
  cashierRig.root.position.set(-4.95, 0, 0.25);
  cashierRig.root.rotation.y = Math.PI / 2;
  martGroup.add(cashierRig.root);

  // Glowing Beverage Cooler & Medkit Cabinet along back wall
  const cooler = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 0.9), trimDark);
  cooler.position.set(-2.2, 1.25, -5.35);
  const coolerGlow = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 2.0, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.95 })
  );
  coolerGlow.position.set(-2.2, 1.3, -4.88);
  const medCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.08), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.7 }));
  medCrossV.position.set(-2.2, 2.85, -5.35);
  const medCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.08), medCrossV.material);
  medCrossH.position.set(-2.2, 2.85, -5.35);
  martGroup.add(cooler, coolerGlow, medCrossV, medCrossH);

  // Kevlar Armor Display Rack (back right)
  const armorStand = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 0.9), trimDark);
  armorStand.position.set(2.4, 1.1, -5.35);
  const armorVestVis = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.0, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5, roughness: 0.35 })
  );
  armorVestVis.position.set(2.4, 1.45, -4.85);
  martGroup.add(armorStand, armorVestVis);

  // Ammo Counter (right wall)
  const ammoCase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 2.8), trimDark);
  ammoCase.position.set(6.15, 0.7, -0.5);
  const ammoTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.35, 2.65),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55, transparent: true, opacity: 0.78 })
  );
  ammoTop.position.set(6.15, 1.56, -0.5);
  martGroup.add(ammoCase, ammoTop);

  // ==================== 2. PLAYER'S MAIN SAFEHOUSE ====================
  buildShell(houseGroup, makeWoodFloorTexture(), wallMatHouse, 0x38bdf8);

  // Cozy Living Room Area Rug + Sofa + Coffee Table + TV Console
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.04, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.92 })
  );
  rug.position.set(2.2, 0.02, 1.6);
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 1.15), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.78 }));
  sofaBase.position.set(2.4, 0.28, 2.5);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 0.28), sofaBase.material);
  sofaBack.position.set(2.4, 0.65, 2.95);
  const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.9), woodMat);
  coffeeTable.position.set(2.4, 0.21, 1.1);
  const tvStand = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.6), trimDark);
  tvStand.position.set(2.4, 0.275, -0.45);
  const tvScreen = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 1.05, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75, roughness: 0.15 })
  );
  tvScreen.position.set(2.4, 1.12, -0.45);
  houseGroup.add(rug, sofaBase, sofaBack, coffeeTable, tvStand, tvScreen);

  // Kitchenette & Free Snack/Ammo Stash (back-left)
  const kitchenCounter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, 1.15), woodMat);
  kitchenCounter.position.set(-4.1, 0.525, -5.2);
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.35, 1.1), metalMat);
  fridge.position.set(-6.15, 1.175, -5.15);
  const stashBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.34, 0.48),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x15803d, emissiveIntensity: 0.35 })
  );
  stashBox.position.set(-3.6, 1.22, -5.1);
  houseGroup.add(kitchenCounter, fridge, stashBox);

  // Master Bed (back-right)
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 3.1), woodMat);
  bedFrame.position.set(4.6, 0.225, -4.1);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.38, 2.9), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 }));
  mattress.position.set(4.6, 0.56, -4.1);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.40, 2.0), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.82 }));
  blanket.position.set(4.6, 0.57, -3.65);
  const pillowL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.5), mattress.material);
  pillowL.position.set(4.0, 0.82, -5.1);
  const pillowR = pillowL.clone();
  pillowR.position.x = 5.2;
  houseGroup.add(bedFrame, mattress, blanket, pillowL, pillowR);

  // Wardrobe Closet (left wall)
  const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.55, 2.6), woodMat);
  wardrobe.position.set(-6.2, 1.275, 0.8);
  const mirrorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 1.8, 0.85),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, metalness: 0.9, roughness: 0.08 })
  );
  mirrorPanel.position.set(-5.63, 1.35, 0.8);
  houseGroup.add(wardrobe, mirrorPanel);

  // ==================== 3. 21+ NEON PUB & NIGHTCLUB LOUNGE ====================
  buildShell(pubGroup, makeCheckeredFloorTexture(), wallMatPub, 0xec4899);

  // Neon ceiling light bars (magenta / cyan / violet)
  const pubNeonColors = [0xec4899, 0x22d3ee, 0xa855f7];
  for (let i = 0; i < 3; i++) {
    const c = pubNeonColors[i];
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.12, 0.18),
      new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.8 })
    );
    bar.position.set(0, 4.35, -3.5 + i * 3.0);
    pubGroup.add(bar);
  }

  // Cocktail Bar Counter + Glowing Top + Backlit Bottle Rack + Bartender Rig (left side)
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.08, 4.6), new THREE.MeshStandardMaterial({ color: 0x271336, roughness: 0.42 }));
  barBase.position.set(-4.3, 0.54, 0.1);
  const barTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.10, 4.75),
    new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d, emissiveIntensity: 0.65, roughness: 0.15 })
  );
  barTop.position.set(-4.3, 1.12, 0.1);
  const bottleShelf = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 4.4), trimDark);
  bottleShelf.position.set(-6.45, 1.5, 0.1);
  const bottleGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.7, 4.1),
    new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9 })
  );
  bottleGlow.position.set(-6.2, 1.5, 0.1);
  pubGroup.add(barBase, barTop, bottleShelf, bottleGlow);

  for (let s = 0; s < 4; s++) {
    const stoolStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 0.72, 10), metalMat);
    stoolStem.position.set(-3.15, 0.36, -1.4 + s * 1.0);
    const stoolPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.10, 12),
      new THREE.MeshStandardMaterial({ color: 0x9d174d, roughness: 0.5 })
    );
    stoolPad.position.set(-3.15, 0.75, -1.4 + s * 1.0);
    pubGroup.add(stoolStem, stoolPad);
  }

  const bartenderRig = createHumanRig({
    shirtColor: '#f8fafc',
    jacketColor: '#18181b',
    pantsColor: '#0f172a',
    skinColor: '#cfa07a',
    hairColor: '#1c1917',
    hairStyle: 1,
    outfitStyle: 'VEST',
    heightScale: 1.02,
    isMale: true,
  });
  bartenderRig.root.position.set(-5.35, 0, 0.1);
  bartenderRig.root.rotation.y = Math.PI / 2;
  pubGroup.add(bartenderRig.root);

  // Illuminated Checkerboard Dance Floor + DJ Booth (back center)
  const danceTiles: Array<{ mat: THREE.MeshStandardMaterial; phase: number }> = [];
  for (let gx = -2; gx <= 1; gx++) {
    for (let gz = -2; gz <= 1; gz++) {
      const hueColor = pubNeonColors[(Math.abs(gx + gz)) % pubNeonColors.length];
      const tMat = new THREE.MeshStandardMaterial({
        color: hueColor,
        emissive: hueColor,
        emissiveIntensity: 0.75,
        roughness: 0.25,
      });
      const tile = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.04, 0.86), tMat);
      tile.position.set(0.4 + gx * 0.92, 0.02, 1.2 + gz * 0.92);
      pubGroup.add(tile);
      danceTiles.push({ mat: tMat, phase: gx * 0.7 + gz * 1.1 });
    }
  }

  const djStage = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 1.4), trimDark);
  djStage.position.set(0.0, 0.225, -4.8);
  const djDesk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.95, 0.8), trimDark);
  djDesk.position.set(0.0, 0.92, -4.4);
  const djFrontPanel = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.72, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 1.25 })
  );
  djFrontPanel.position.set(0.0, 0.92, -3.98);
  const djDeckL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14), MAT_NEON_DECK());
  djDeckL.position.set(-0.52, 1.42, -4.4);
  const djDeckR = djDeckL.clone();
  djDeckR.position.x = 0.52;
  pubGroup.add(djStage, djDesk, djFrontPanel, djDeckL, djDeckR);

  function MAT_NEON_DECK() {
    return new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.0 });
  }

  const djRig = createHumanRig({
    shirtColor: '#ec4899',
    jacketColor: '#312e81',
    pantsColor: '#0f172a',
    skinColor: '#d9a47e',
    hairColor: '#fde047',
    hairStyle: 2,
    outfitStyle: 'JACKET',
    heightScale: 0.98,
    isMale: false,
  });
  djRig.root.position.set(0.0, 0.45, -5.05);
  djRig.root.rotation.y = 0;
  pubGroup.add(djRig.root);

  // Velvet VIP Lounge Booths + Table (right wall)
  const vipCouchMat = new THREE.MeshStandardMaterial({ color: 0x701a75, roughness: 0.68 });
  const vipBoothBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 3.6), vipCouchMat);
  vipBoothBack.position.set(6.55, 0.525, -0.4);
  const vipBoothSeat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 3.6), vipCouchMat);
  vipBoothSeat.position.set(6.0, 0.24, -0.4);
  const vipTable = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.08, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.65 })
  );
  vipTable.position.set(4.95, 0.72, -0.4);
  const vipTableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 0.72, 10), metalMat);
  vipTableLeg.position.set(4.95, 0.36, -0.4);
  const vipBottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.34, 10),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.6 })
  );
  vipBottle.position.set(4.95, 0.93, -0.4);
  pubGroup.add(vipBoothBack, vipBoothSeat, vipTable, vipTableLeg, vipBottle);

  // ==================== 4. INTERACTIVE SPOT FLOOR RINGS ====================
  const spotRings = new Map<string, { ring: THREE.Mesh; mat: THREE.MeshBasicMaterial }>();
  const ringGeo = new THREE.RingGeometry(0.48, 0.66, 24).rotateX(-Math.PI / 2);

  const ensureSpotRing = (spotId: string, colorHex: number) => {
    let entry = spotRings.get(spotId);
    if (!entry) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });
      const ring = new THREE.Mesh(ringGeo, mat);
      root.add(ring);
      entry = { ring, mat };
      spotRings.set(spotId, entry);
    }
    return entry;
  };

  return {
    root,
    martGroup,
    houseGroup,
    pubGroup,
    cashierRig,
    update(interior: ActiveInterior, timeSec: number, nearSpotId: string | null) {
      martGroup.visible = interior.kind === 'MART';
      houseGroup.visible = interior.kind === 'HOUSE';
      pubGroup.visible = interior.kind === 'PUB';

      if (interior.kind === 'MART') {
        roomMainLight.color.set(0xffedd5);
        roomAccentLight.color.set(0x93c5fd);
        updateHumanAnimation(cashierRig, {
          timeSec,
          walkCycle: 0,
          isMoving: false,
          sprinting: false,
          aiming: false,
          weapon: 'FISTS',
          phaseOffset: 0.5,
        });
      } else if (interior.kind === 'PUB') {
        roomMainLight.color.set(0xf5d0fe);
        roomAccentLight.color.set(0xec4899);
        for (const t of danceTiles) {
          t.mat.emissiveIntensity = 0.45 + 0.65 * Math.max(0, Math.sin(timeSec * 4.5 + t.phase));
        }
        updateHumanAnimation(bartenderRig, {
          timeSec,
          walkCycle: 0,
          isMoving: false,
          sprinting: false,
          aiming: false,
          weapon: 'FISTS',
          routine: 'CHATTING',
          phaseOffset: 1.2,
        });
        updateHumanAnimation(djRig, {
          timeSec,
          walkCycle: timeSec * 4.0,
          isMoving: true,
          sprinting: false,
          aiming: false,
          weapon: 'FISTS',
          phaseOffset: 0.2,
        });
      } else {
        roomMainLight.color.set(0xffedd5);
        roomAccentLight.color.set(0x93c5fd);
      }

      const activeIds = new Set<string>();
      for (const s of interior.spots) {
        activeIds.add(s.id);
        const col =
          s.kind === 'EXIT_DOOR'
            ? 0xfacc15
            : s.kind === 'MART_ROB'
              ? 0xef4444
              : s.kind === 'PUB_DRINK' || s.kind === 'PUB_VIP' || s.kind === 'PUB_DJ_DANCE'
                ? 0xec4899
                : s.kind === 'HOUSE_BED' || s.kind === 'HOUSE_WARDROBE'
                  ? 0x38bdf8
                  : 0x22c55e;
        const entry = ensureSpotRing(s.id, col);
        entry.ring.visible = true;
        entry.ring.position.set(s.x, 0.04, s.z);
        const active = nearSpotId === s.id;
        const pulse = active ? 1.18 + Math.sin(timeSec * 8) * 0.12 : 0.92 + Math.sin(timeSec * 3 + s.x) * 0.06;
        entry.ring.scale.setScalar(pulse);
        entry.mat.opacity = active ? 0.95 : 0.55;
      }
      for (const [id, entry] of spotRings.entries()) {
        if (!activeIds.has(id)) entry.ring.visible = false;
      }
    },
  };
}
