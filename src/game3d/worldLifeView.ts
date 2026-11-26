import * as THREE from 'three';
import { getCoastalTerrainHeight, TILE_SIZE, WORLD_SIZE } from '../game/cityGen';
import { GameEngine } from '../game/engine';
import {
  AirlinerRig,
  AnimalRig,
  BirdRig,
  createAirlinerRig,
  createAnimalRig,
  createBirdRig,
  createHelicopterRig,
  HelicopterRig,
  updateAnimalRig,
  updateBirdRig,
} from './animalModels';

const SCALE_3D = 0.08;
const _dummy = new THREE.Object3D();
const _v3Tmp = new THREE.Vector3();

export interface WorldLifeSystem {
  update: (
    engine: GameEngine,
    dt: number,
    camX: number,
    camZ: number,
    isNight: boolean,
    lampPositions: Array<{ x: number; z: number }>
  ) => void;
  getHorseRig: (animalId: string) => AnimalRig | undefined;
}

function makeSignTexture(text: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowPoolTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
  grad.addColorStop(0.5, 'rgba(245, 158, 11, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWorldLifeView(
  parent: THREE.Group,
  engine: GameEngine,
  isSoftwareGl: boolean,
  lampPositions: Array<{ x: number; z: number }>
): WorldLifeSystem {
  const lifeGroup = new THREE.Group();
  parent.add(lifeGroup);
  const castShadow = !isSoftwareGl;

  // ==================== 1. APEX ISLAND AIRPORT (Runway, Tower, Terminal, Parked Planes) ====================
  const ap = engine.map.airport;
  const rwX1 = ap.runwayX1 * SCALE_3D;
  const rwX2 = ap.runwayX2 * SCALE_3D;
  const rwZ = ap.runwayY * SCALE_3D;
  const rwLen = rwX2 - rwX1;
  const rwMidX = (rwX1 + rwX2) * 0.5;
  const rwBaseY = Math.max(0.12, getCoastalTerrainHeight(engine.map, (ap.runwayX1 + ap.runwayX2) * 0.5, ap.runwayY));

  const runwayMat = new THREE.MeshStandardMaterial({ color: 0x1e2128, roughness: 0.88, metalness: 0.05 });
  const runwayDeck = new THREE.Mesh(new THREE.BoxGeometry(rwLen, 0.16, 15.5), runwayMat);
  runwayDeck.position.set(rwMidX, rwBaseY + 0.04, rwZ);
  runwayDeck.receiveShadow = true;
  lifeGroup.add(runwayDeck);

  // Apron Taxiway Pad
  const termX = ap.terminalX * SCALE_3D;
  const termZ = ap.terminalY * SCALE_3D;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(46, 0.14, 15), runwayMat);
  apron.position.set(termX + 12, rwBaseY + 0.03, termZ - 5.5);
  apron.receiveShadow = true;
  lifeGroup.add(apron);

  // Crisp White Runway Centerline & Threshold Stripes
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
  const yellowPaintMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  for (let x = rwX1 + 8; x <= rwX2 - 8; x += 6.4) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 0.42), whitePaintMat);
    dash.position.set(x, rwBaseY + 0.13, rwZ);
    lifeGroup.add(dash);
  }
  for (const endX of [rwX1 + 2.8, rwX2 - 2.8]) {
    for (let zOff = -5.6; zOff <= 5.6; zOff += 1.6) {
      const thBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 0.68), whitePaintMat);
      thBar.position.set(endX, rwBaseY + 0.13, rwZ + zOff);
      lifeGroup.add(thBar);
    }
  }
  // Taxiway yellow centerline
  const taxiStripe = new THREE.Mesh(new THREE.BoxGeometry(36, 0.02, 0.30), yellowPaintMat);
  taxiStripe.position.set(termX + 10, rwBaseY + 0.11, termZ - 6.5);
  lifeGroup.add(taxiStripe);

  // Runway Edge Lights (glow bright at night)
  const rwEdgeBulbMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.4,
  });
  for (let x = rwX1 + 2; x <= rwX2 - 2; x += 7.5) {
    for (const side of [-1, 1]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), rwEdgeBulbMat);
      bulb.position.set(x, rwBaseY + 0.28, rwZ + side * 7.9);
      lifeGroup.add(bulb);
    }
  }

  // Airport Terminal, Hangar & Air Traffic Control Tower
  const termMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.65, metalness: 0.15 });
  const termGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.25, transparent: true, opacity: 0.62 });
  const terminal = new THREE.Mesh(new THREE.BoxGeometry(18, 4.6, 8.5), termMat);
  terminal.position.set(termX, rwBaseY + 2.3, termZ + 1.8);
  terminal.castShadow = castShadow;
  const termWin = new THREE.Mesh(new THREE.BoxGeometry(16.8, 2.1, 8.7), termGlassMat);
  termWin.position.set(termX, rwBaseY + 2.4, termZ + 1.8);
  const airportSign = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 1.3, 0.3),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('APEX AIRPORT', '#0f172a', '#38bdf8') })
  );
  airportSign.position.set(termX, rwBaseY + 5.2, termZ - 2.3);
  lifeGroup.add(terminal, termWin, airportSign);

  // Hangar beside Terminal
  const hangarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.52, metalness: 0.48 });
  const hangarBody = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 13.5, 16, 1, false, 0, Math.PI), hangarMat);
  hangarBody.rotation.z = Math.PI / 2;
  hangarBody.rotation.y = Math.PI / 2;
  hangarBody.position.set(termX + 22, rwBaseY + 0.1, termZ + 1.6);
  hangarBody.castShadow = castShadow;
  lifeGroup.add(hangarBody);

  // Control Tower + Spinning Radar Dish
  const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 13.5, 10), termMat);
  towerShaft.position.set(termX - 13, rwBaseY + 6.75, termZ + 1.4);
  towerShaft.castShadow = castShadow;
  const towerCab = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.9, 2.4, 8), termGlassMat);
  towerCab.position.set(termX - 13, rwBaseY + 14.3, termZ + 1.4);
  const towerRoof = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.4, 8), hangarMat);
  towerRoof.position.set(termX - 13, rwBaseY + 15.6, termZ + 1.4);
  const radarDish = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 0.18), whitePaintMat);
  radarDish.position.set(termX - 13, rwBaseY + 16.4, termZ + 1.4);
  lifeGroup.add(towerShaft, towerCab, towerRoof, radarDish);

  // 2 Static Parked Airliners on Airport Apron
  const parked1 = createAirlinerRig('#0284c7');
  parked1.root.position.set(termX + 4, rwBaseY + 1.35, termZ - 6.0);
  parked1.root.scale.setScalar(0.75);
  parked1.root.rotation.y = -0.35;
  const parked2 = createAirlinerRig('#dc2626');
  parked2.root.position.set(termX + 20, rwBaseY + 1.35, termZ - 5.5);
  parked2.root.scale.setScalar(0.75);
  parked2.root.rotation.y = 0.25;
  lifeGroup.add(parked1.root, parked2.root);

  // ==================== 2. CENTRAL PARK ZOO (Gate, Ticket Counter, Paths, 7 Enclosures) ====================
  const zoo = engine.map.zooArea;
  const zooBaseY = Math.max(0.14, getCoastalTerrainHeight(engine.map, zoo.gateX, zoo.gateY));
  const zooWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const zooStoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.88 });
  const zooIronMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.72, roughness: 0.38 });
  const zooPathMat = new THREE.MeshStandardMaterial({ color: 0xc2b29b, roughness: 0.94 });
  const zooGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xa5f3fc,
    roughness: 0.05,
    metalness: 0.1,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Central Walking Promenades inside Zoo
  const zooSpanZ = Math.abs(zoo.southCenterY - zoo.northCenterY) * SCALE_3D + 14;
  const zooMainPath = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.06, zooSpanZ), zooPathMat);
  zooMainPath.position.set(
    zoo.gateX * SCALE_3D,
    zooBaseY + 0.04,
    ((zoo.northCenterY + zoo.southCenterY) * 0.5) * SCALE_3D
  );
  zooMainPath.receiveShadow = true;
  lifeGroup.add(zooMainPath);

  // Zoo Entrance Gate Arch + Ticket Counter
  const gx = zoo.gateX * SCALE_3D;
  const gz = zoo.gateY * SCALE_3D;
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.1), zooStoneMat);
    pillar.position.set(gx + side * 3.8, zooBaseY + 2.2, gz);
    pillar.castShadow = castShadow;
    lifeGroup.add(pillar);
  }
  const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.25, 1.2), zooWoodMat);
  gateLintel.position.set(gx, zooBaseY + 4.4, gz);
  const zooBanner = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 1.05, 1.28),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('LIBERTY ZOO', '#14532d', '#fde047') })
  );
  zooBanner.position.set(gx, zooBaseY + 4.4, gz);
  lifeGroup.add(gateLintel, zooBanner);

  // Ticket Counter Booth right beside Gate
  const ticketBooth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.6, 2.2), zooWoodMat);
  ticketBooth.position.set(gx + 5.8, zooBaseY + 1.3, gz + 0.6);
  ticketBooth.castShadow = castShadow;
  const ticketRoof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.1, 4), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 }));
  ticketRoof.rotation.y = Math.PI / 4;
  ticketRoof.position.set(gx + 5.8, zooBaseY + 3.1, gz + 0.6);
  const ticketSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.5, 0.1),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('TICKETS $5', '#facc15', '#18181b') })
  );
  ticketSign.position.set(gx + 5.8, zooBaseY + 2.35, gz - 0.55);
  lifeGroup.add(ticketBooth, ticketRoof, ticketSign);

  // 7 Zoo Enclosures (Fences / Iron Bars / Glass Snake Terrarium + Interior Props)
  for (const enc of engine.map.zooEnclosures) {
    const ex = (enc.x1 + enc.x2) * 0.5 * SCALE_3D;
    const ez = (enc.y1 + enc.y2) * 0.5 * SCALE_3D;
    const ew = (enc.x2 - enc.x1) * SCALE_3D;
    const ed = (enc.y2 - enc.y1) * SCALE_3D;
    const ey = Math.max(0.14, getCoastalTerrainHeight(engine.map, (enc.x1 + enc.x2) * 0.5, (enc.y1 + enc.y2) * 0.5));

    // Dirt / sand floor inside enclosure
    const floorMat = new THREE.MeshStandardMaterial({
      color: enc.isGlass ? 0xb45309 : enc.id === 'zoo_bear' ? 0x6b7280 : 0x856a46,
      roughness: 0.95,
    });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(ew, 0.08, ed), floorMat);
    floor.position.set(ex, ey + 0.04, ez);
    floor.receiveShadow = true;
    lifeGroup.add(floor);

    if (enc.isGlass) {
      // Snake House Glass Terrarium + Heat Lamps + Desert Rocks
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(ew + 0.2, 0.75, ed + 0.2), zooStoneMat);
      plinth.position.set(ex, ey + 0.38, ez);
      const glassBox = new THREE.Mesh(new THREE.BoxGeometry(ew, 2.3, ed), zooGlassMat);
      glassBox.position.set(ex, ey + 1.85, ez);
      const capRoof = new THREE.Mesh(new THREE.BoxGeometry(ew + 0.3, 0.25, ed + 0.3), zooIronMat);
      capRoof.position.set(ex, ey + 3.05, ez);
      const heatBulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.8 })
      );
      heatBulb.position.set(ex, ey + 2.75, ez);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), zooStoneMat);
      rock.position.set(ex - ew * 0.22, ey + 0.55, ez);
      lifeGroup.add(plinth, glassBox, capRoof, heatBulb, rock);
    } else {
      // Perimeter wooden posts & top/mid iron rails
      const fenceH = enc.id === 'zoo_lion' || enc.id === 'zoo_tiger' ? 2.1 : 1.35;
      const railMat = enc.id === 'zoo_lion' || enc.id === 'zoo_tiger' ? zooIronMat : zooWoodMat;
      const corners: Array<[number, number, number, number]> = [
        [ex, ez - ed * 0.5, ew, 0.14],
        [ex, ez + ed * 0.5, ew, 0.14],
        [ex - ew * 0.5, ez, 0.14, ed],
        [ex + ew * 0.5, ez, 0.14, ed],
      ];
      for (const [rx, rz, rw, rd] of corners) {
        const railTop = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.12, rd), railMat);
        railTop.position.set(rx, ey + fenceH, rz);
        const railMid = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.10, rd), railMat);
        railMid.position.set(rx, ey + fenceH * 0.52, rz);
        lifeGroup.add(railTop, railMid);
      }
      // Corner & mid fence posts
      for (const sx of [-0.5, 0, 0.5]) {
        for (const sz of [-0.5, 0, 0.5]) {
          if (sx === 0 && sz === 0) continue;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.20, fenceH + 0.25, 0.20), zooWoodMat);
          post.position.set(ex + sx * ew, ey + (fenceH + 0.25) * 0.5, ez + sz * ed);
          post.castShadow = castShadow;
          lifeGroup.add(post);
        }
      }

      // Specific Habitat Props
      if (enc.id === 'zoo_monkey') {
        for (const ox of [-1.8, 1.8]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.6, 8), zooWoodMat);
          pole.position.set(ex + ox, ey + 1.8, ez);
          const perch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.7), zooWoodMat);
          perch.position.set(ex + ox, ey + 2.4, ez);
          lifeGroup.add(pole, perch);
        }
      } else if (enc.id === 'zoo_zebra_giraffe') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 4.4, 8), zooWoodMat);
        trunk.position.set(ex + ew * 0.2, ey + 2.2, ez - ed * 0.15);
        const canopy = new THREE.Mesh(
          new THREE.CylinderGeometry(2.6, 1.2, 0.85, 10),
          new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.88 })
        );
        canopy.position.set(ex + ew * 0.2, ey + 4.4, ez - ed * 0.15);
        lifeGroup.add(trunk, canopy);
      } else if (enc.id === 'zoo_bear') {
        const cave = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), zooStoneMat);
        cave.scale.set(1.2, 0.9, 1.1);
        cave.position.set(ex - ew * 0.2, ey + 0.9, ez);
        const pool = new THREE.Mesh(
          new THREE.CylinderGeometry(1.6, 1.6, 0.08, 12),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2 })
        );
        pool.position.set(ex + ew * 0.22, ey + 0.09, ez);
        lifeGroup.add(cave, pool);
      }
    }

    // Feed sign at enclosure feedX/feedY
    const fx = enc.feedX * SCALE_3D;
    const fz = enc.feedY * SCALE_3D;
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6), zooWoodMat);
    signPost.position.set(fx, ey + 0.75, fz);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.56, 0.12),
      new THREE.MeshBasicMaterial({ map: makeSignTexture(enc.name.toUpperCase(), '#1c1917', '#fef08a') })
    );
    signBoard.position.set(fx, ey + 1.55, fz);
    lifeGroup.add(signPost, signBoard);
  }

  // ==================== 3. CENTRAL PARK CRICKET PITCH & EMERALD ISLAND VILLAGE ====================
  const cpX = 7.6 * TILE_SIZE * SCALE_3D;
  const cpZ = 7.6 * TILE_SIZE * SCALE_3D;
  const cpY = Math.max(0.14, getCoastalTerrainHeight(engine.map, 7.6 * TILE_SIZE, 7.6 * TILE_SIZE));
  const parkPitch = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.04, 7.2),
    new THREE.MeshStandardMaterial({ color: 0xc2a878, roughness: 0.92 })
  );
  parkPitch.position.set(cpX, cpY + 0.06, cpZ);
  lifeGroup.add(parkPitch);
  for (const wz of [-3.1, 3.1]) {
    for (const sx of [-0.14, 0, 0.14]) {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 6), yellowPaintMat);
      stump.position.set(cpX + sx, cpY + 0.36, cpZ + wz);
      lifeGroup.add(stump);
    }
  }

  // Emerald Island Village Cottages, Pasture Fences & Hay Bales
  const vil = engine.map.villageArea;
  const vx = vil.centerX * SCALE_3D;
  const vz = vil.centerY * SCALE_3D;
  const vy = Math.max(0.14, getCoastalTerrainHeight(engine.map, vil.centerX, vil.centerY));
  const cottageWallMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.86 });
  const cottageRoofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78 });
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.94 });

  const cottages: Array<[number, number, number]> = [
    [-7.8, -5.5, 0.2],
    [8.2, -5.2, -0.3],
    [-8.0, 6.2, 0.1],
    [8.0, 6.4, -0.2],
  ];
  for (const [ox, oz, ry] of cottages) {
    const cg = new THREE.Group();
    cg.position.set(vx + ox, vy, vz + oz);
    cg.rotation.y = ry;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 3.6), cottageWallMat);
    walls.position.y = 1.4;
    walls.castShadow = castShadow;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.0, 4), cottageRoofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.7;
    roof.castShadow = castShadow;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.8, 0.1), zooWoodMat);
    door.position.set(0, 0.9, 1.82);
    cg.add(walls, roof, door);
    lifeGroup.add(cg);
  }
  for (const [hx, hz] of [
    [-2.5, 4.2],
    [-1.4, 4.6],
    [3.1, -3.8],
  ]) {
    const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 10), hayMat);
    hay.rotation.z = Math.PI / 2;
    hay.position.set(vx + hx, vy + 0.55, vz + hz);
    hay.castShadow = castShadow;
    lifeGroup.add(hay);
  }

  // ==================== 4. MOVING WHITE 3D CLOUDS ====================
  const CLOUD_COUNT = 18;
  const cloudCenters: Array<{ x: number; y: number; z: number; speed: number; scale: number }> = [];
  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.88,
  });
  const cloudInst = new THREE.InstancedMesh(puffGeo, cloudMat, CLOUD_COUNT * 4);
  cloudInst.frustumCulled = false;
  lifeGroup.add(cloudInst);

  const worldM = WORLD_SIZE * SCALE_3D;
  for (let i = 0; i < CLOUD_COUNT; i++) {
    cloudCenters.push({
      x: ((i * 83) % 420) - 40,
      y: 64 + (i % 5) * 3.2,
      z: ((i * 137) % 420) - 40,
      speed: 1.6 + (i % 4) * 0.55,
      scale: 4.5 + (i % 3) * 2.2,
    });
  }

  // ==================== 5. RAIN STREAKS, NIGHT LAMP POOLS & CONTRAIL PUFFS ====================
  const RAIN_COUNT = 320;
  const rainGeo = new THREE.BoxGeometry(0.025, 1.35, 0.025);
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.45 });
  const rainInst = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
  rainInst.frustumCulled = false;
  rainInst.visible = false;
  lifeGroup.add(rainInst);
  const rainOffsets = Array.from({ length: RAIN_COUNT }, (_, i) => ({
    dx: (((i * 73) % 100) / 100 - 0.5) * 44,
    y: (i * 1.3) % 28,
    dz: (((i * 151) % 100) / 100 - 0.5) * 44,
    spd: 24 + (i % 5) * 3.5,
  }));

  const CONTRAIL_MAX = 48;
  const contrailMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.48 });
  const contrailInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.75, 6, 6), contrailMat, CONTRAIL_MAX);
  contrailInst.frustumCulled = false;
  lifeGroup.add(contrailInst);
  const contrails: Array<{ x: number; y: number; z: number; life: number }> = [];
  let contrailEmitAccum = 0;

  // Night Streetlight Glow Pools on Asphalt & Zoo/Airport
  const nightPools: Array<{ x: number; z: number }> = [...lampPositions];
  nightPools.push({ x: gx, z: gz }, { x: termX, z: termZ - 2 }, { x: vx, z: vz });
  const poolMat = new THREE.MeshBasicMaterial({
    map: makeGlowPoolTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const poolInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(7.2, 7.2).rotateX(-Math.PI / 2), poolMat, nightPools.length);
  poolInst.frustumCulled = false;
  nightPools.forEach((p, idx) => {
    const py = Math.max(0.14, getCoastalTerrainHeight(engine.map, p.x / SCALE_3D, p.z / SCALE_3D));
    _dummy.position.set(p.x, py + 0.08, p.z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    poolInst.setMatrixAt(idx, _dummy.matrix);
  });
  poolInst.instanceMatrix.needsUpdate = true;
  poolInst.visible = false;
  lifeGroup.add(poolInst);

  // ==================== 6. UNDERWATER FISH INSTANCED MESH (36 FISH) ====================
  const fishGeo = new THREE.ConeGeometry(0.14, 0.55, 6);
  fishGeo.rotateX(Math.PI / 2);
  const fishMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.25 });
  const fishInst = new THREE.InstancedMesh(fishGeo, fishMat, 48);
  fishInst.frustumCulled = false;
  lifeGroup.add(fishInst);
  const fishColors = [new THREE.Color('#f59e0b'), new THREE.Color('#38bdf8'), new THREE.Color('#fb7185'), new THREE.Color('#34d399')];
  for (let i = 0; i < 48; i++) {
    fishInst.setColorAt(i, fishColors[i % fishColors.length]);
  }
  if (fishInst.instanceColor) fishInst.instanceColor.needsUpdate = true;

  // ==================== 7. SKY AIRLINERS, HELICOPTER, BIRDS, ANIMALS & NPC PETS ====================
  const airlinerRigs: AirlinerRig[] = [];
  const heliRig: HelicopterRig = createHelicopterRig();
  lifeGroup.add(heliRig.root);

  const birdRigs = new Map<string, BirdRig>();
  const animalRigs = new Map<string, AnimalRig>();
  const npcPetRigs = new Map<string, { rig: AnimalRig; leash?: THREE.Line }>();
  const leashMat = new THREE.LineBasicMaterial({ color: 0xd97706 });

  const update: WorldLifeSystem['update'] = (eng, dt, camX, camZ, isNight, _lamps) => {
    void _lamps;
    const t = eng.timeSec;

    // Spin Airport Tower Radar
    radarDish.rotation.y += dt * 1.4;
    rwEdgeBulbMat.emissiveIntensity = isNight ? 2.2 : 0.25;
    poolInst.visible = isNight;

    // 1. Drifting White Clouds (darken subtly during rain/night)
    const rainFrac = eng.weather.intensity;
    if (isNight) cloudMat.color.setHex(0x334155);
    else if (rainFrac > 0.2) cloudMat.color.setHex(0x94a3b8);
    else cloudMat.color.setHex(0xffffff);

    let cIdx = 0;
    for (let i = 0; i < CLOUD_COUNT; i++) {
      const cl = cloudCenters[i];
      cl.x += cl.speed * dt;
      if (cl.x > worldM + 80) cl.x = -80;
      const puffOffsets: Array<[number, number, number, number]> = [
        [0, 0, 0, 1.0],
        [cl.scale * 0.72, -0.3, 0.4, 0.76],
        [-cl.scale * 0.68, -0.25, -0.35, 0.72],
        [0.15, 0.55, -0.1, 0.68],
      ];
      for (const [ox, oy, oz, ps] of puffOffsets) {
        _dummy.position.set(cl.x + ox, cl.y + oy, cl.z + oz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(cl.scale * ps * 1.45, cl.scale * ps * 0.58, cl.scale * ps * 1.15);
        _dummy.updateMatrix();
        cloudInst.setMatrixAt(cIdx++, _dummy.matrix);
      }
    }
    cloudInst.instanceMatrix.needsUpdate = true;

    // 2. Rain Streaks around Camera
    if (rainFrac > 0.04) {
      rainInst.visible = true;
      rainMat.opacity = 0.42 * rainFrac;
      for (let i = 0; i < RAIN_COUNT; i++) {
        const ro = rainOffsets[i];
        ro.y -= ro.spd * dt;
        if (ro.y < 0) ro.y += 28;
        _dummy.position.set(camX + ro.dx, ro.y, camZ + ro.dz);
        _dummy.rotation.set(0, 0, 0.08);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        rainInst.setMatrixAt(i, _dummy.matrix);
      }
      rainInst.instanceMatrix.needsUpdate = true;
    } else {
      rainInst.visible = false;
    }

    // 3. 2 High-Altitude Passenger Airliners + Contrail Smoke Trail
    while (airlinerRigs.length < eng.skyPlanes.length) {
      const rig = createAirlinerRig(airlinerRigs.length % 2 === 0 ? '#0284c7' : '#dc2626');
      lifeGroup.add(rig.root);
      airlinerRigs.push(rig);
    }
    contrailEmitAccum += dt;
    const emitContrail = contrailEmitAccum >= 0.22;
    if (emitContrail) contrailEmitAccum = 0;

    for (let i = 0; i < eng.skyPlanes.length; i++) {
      const sp = eng.skyPlanes[i];
      const rig = airlinerRigs[i];
      const sx = sp.x * SCALE_3D;
      const sz = sp.y * SCALE_3D;
      rig.root.position.set(sx, sp.z, sz);
      rig.root.rotation.y = Math.PI / 2 - sp.angle;
      rig.cabinWindowMat.emissiveIntensity = isNight ? 1.8 : 0.2;
      rig.beaconMat.emissiveIntensity = Math.floor(t * 4) % 2 === 0 ? 2.2 : 0.2;

      if (emitContrail) {
        if (contrails.length >= CONTRAIL_MAX) contrails.shift();
        contrails.push({
          x: sx - Math.cos(sp.angle) * 8.5,
          y: sp.z,
          z: sz - Math.sin(sp.angle) * 8.5,
          life: 1.0,
        });
      }
    }
    for (let i = contrails.length - 1; i >= 0; i--) {
      contrails[i].life -= dt * 0.22;
      if (contrails[i].life <= 0) contrails.splice(i, 1);
    }
    contrailInst.count = contrails.length;
    for (let i = 0; i < contrails.length; i++) {
      const c = contrails[i];
      const s = 0.7 + (1 - c.life) * 2.4;
      _dummy.position.set(c.x, c.y, c.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      contrailInst.setMatrixAt(i, _dummy.matrix);
    }
    contrailInst.instanceMatrix.needsUpdate = true;

    // 4. Low-Altitude City Patrol Helicopter + Night Searchlight
    const h = eng.helicopter;
    heliRig.root.position.set(h.x * SCALE_3D, h.z, h.y * SCALE_3D);
    heliRig.root.rotation.y = Math.PI / 2 - h.angle;
    heliRig.root.rotation.x = 0.08;
    heliRig.mainRotor.rotation.y = h.rotorPhase;
    heliRig.tailRotor.rotation.x = h.rotorPhase * 1.4;
    heliRig.searchBeam.visible = isNight;
    heliRig.searchPivot.rotation.z = Math.sin(h.searchAngle) * 0.35;
    heliRig.searchPivot.rotation.x = Math.cos(h.searchAngle * 0.7) * 0.25;
    heliRig.navMat.emissiveIntensity = Math.floor(t * 6) % 2 === 0 ? 2.2 : 0.2;

    // 5. 42 Birds (Flocking, Perching, Startle-Fleeing)
    for (const b of eng.birds) {
      let rig = birdRigs.get(b.id);
      if (!rig) {
        rig = createBirdRig(b.species);
        lifeGroup.add(rig.root);
        birdRigs.set(b.id, rig);
      }
      const distSq = (b.x - eng.player.x) ** 2 + (b.y - eng.player.y) ** 2;
      if (distSq > 1600 * 1600) {
        rig.root.visible = false;
        continue;
      }
      rig.root.visible = true;
      rig.root.position.set(b.x * SCALE_3D, b.z, b.y * SCALE_3D);
      rig.root.rotation.y = Math.PI / 2 - b.angle;
      updateBirdRig(rig, b.state === 'PERCHED', b.wingPhase, t);
    }

    // 6. Zoo, Stray Dogs/Cats, Horses & Emerald Village Cows/Goats
    const liveAnimalIds = new Set<string>();
    for (const a of eng.animals) {
      liveAnimalIds.add(a.id);
      let rig = animalRigs.get(a.id);
      if (!rig) {
        rig = createAnimalRig(a.kind, a.color);
        lifeGroup.add(rig.root);
        animalRigs.set(a.id, rig);
      }
      const distSq = (a.x - eng.player.x) ** 2 + (a.y - eng.player.y) ** 2;
      if (distSq > 1550 * 1550) {
        rig.root.visible = false;
        continue;
      }
      rig.root.visible = true;
      const ay = Math.max(0.04, getCoastalTerrainHeight(eng.map, a.x, a.y)) + a.z;
      rig.root.position.set(a.x * SCALE_3D, ay, a.y * SCALE_3D);
      rig.root.rotation.y = Math.PI / 2 - a.angle;
      const spd = Math.abs(a.speed);
      updateAnimalRig(rig, {
        timeSec: t,
        walkCycle: a.walkPhase,
        isMoving: spd > 6,
        speedNorm: Math.min(1, spd / 160),
        state: a.fedTimer > 0 ? 'FEEDING' : a.followingPlayer ? 'FOLLOWING' : spd > 6 ? 'WALKING' : 'IDLE',
        phase: a.id.charCodeAt(a.id.length - 1) * 0.7,
      });
    }
    if (animalRigs.size > liveAnimalIds.size + 4) {
      for (const [id, rig] of animalRigs.entries()) {
        if (!liveAnimalIds.has(id)) {
          lifeGroup.remove(rig.root);
          animalRigs.delete(id);
        }
      }
    }

    // 7. Underwater Fish (visible when swimming or near coast)
    const fishCount = Math.min(48, eng.fish.length);
    fishInst.count = fishCount;
    for (let i = 0; i < fishCount; i++) {
      const f = eng.fish[i];
      _dummy.position.set(f.x * SCALE_3D, f.z, f.y * SCALE_3D);
      _dummy.rotation.set(0, Math.PI / 2 - f.angle + Math.sin(t * 7 + f.phase) * 0.14, 0);
      _dummy.scale.setScalar(f.scale);
      _dummy.updateMatrix();
      fishInst.setMatrixAt(i, _dummy.matrix);
    }
    fishInst.instanceMatrix.needsUpdate = true;

    // 8. NPC Pets (Dogs on Leash & Cats Held in Arms)
    for (const c of eng.citizens) {
      if (!c.petKind) continue;
      let entry = npcPetRigs.get(c.id);
      if (!entry) {
        const pRig = createAnimalRig(c.petKind === 'DOG_LEASH' ? 'DOG' : 'CAT', c.petColor || '#92400e');
        pRig.root.scale.setScalar(c.petKind === 'DOG_LEASH' ? 0.85 : 0.78);
        lifeGroup.add(pRig.root);
        let leash: THREE.Line | undefined;
        if (c.petKind === 'DOG_LEASH') {
          const lineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0, 1),
          ]);
          leash = new THREE.Line(lineGeo, leashMat);
          leash.frustumCulled = false;
          lifeGroup.add(leash);
        }
        entry = { rig: pRig, leash };
        npcPetRigs.set(c.id, entry);
      }

      const distSq = (c.x - eng.player.x) ** 2 + (c.y - eng.player.y) ** 2;
      if (!c.alive || distSq > 1400 * 1400) {
        entry.rig.root.visible = false;
        if (entry.leash) entry.leash.visible = false;
        continue;
      }
      entry.rig.root.visible = true;
      const cy = Math.max(-0.08, getCoastalTerrainHeight(eng.map, c.x, c.y));
      const cx3 = c.x * SCALE_3D;
      const cz3 = c.y * SCALE_3D;

      if (c.petKind === 'CAT_HELD') {
        // Nestled against citizen chest/forearms
        const fx = Math.cos(c.angle);
        const fz = Math.sin(c.angle);
        entry.rig.root.position.set(cx3 + fx * 0.24, cy + 1.04, cz3 + fz * 0.24);
        entry.rig.root.rotation.y = Math.PI / 2 - (c.angle + Math.PI * 0.5);
        updateAnimalRig(entry.rig, { timeSec: t, walkCycle: 0, isMoving: false, speedNorm: 0, state: 'IDLE', phase: 0.4 });
      } else {
        // Dog trotting on leash slightly ahead-right of owner
        const sideX = -Math.sin(c.angle);
        const sideZ = Math.cos(c.angle);
        const dx3 = cx3 + Math.cos(c.angle) * 0.55 + sideX * 0.58;
        const dz3 = cz3 + Math.sin(c.angle) * 0.55 + sideZ * 0.58;
        const dy = Math.max(-0.08, getCoastalTerrainHeight(eng.map, dx3 / SCALE_3D, dz3 / SCALE_3D));
        entry.rig.root.position.set(dx3, dy, dz3);
        entry.rig.root.rotation.y = Math.PI / 2 - c.angle;
        const cSpd = Math.hypot(c.vx, c.vy);
        updateAnimalRig(entry.rig, {
          timeSec: t,
          walkCycle: c.walkCycle * 1.35,
          isMoving: cSpd > 6,
          speedNorm: Math.min(1, cSpd / 110),
          state: 'WALKING',
          phase: 1.2,
        });
        if (entry.leash) {
          entry.leash.visible = true;
          const posAttr = entry.leash.geometry.getAttribute('position') as THREE.BufferAttribute;
          _v3Tmp.set(cx3 + sideX * 0.22, cy + 0.92, cz3 + sideZ * 0.22);
          posAttr.setXYZ(0, _v3Tmp.x, _v3Tmp.y, _v3Tmp.z);
          posAttr.setXYZ(1, dx3, dy + 0.38, dz3);
          posAttr.needsUpdate = true;
        }
      }
    }
  };

  return {
    update,
    getHorseRig: (animalId: string) => animalRigs.get(animalId),
  };
}
