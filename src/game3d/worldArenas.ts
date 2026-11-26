import * as THREE from 'three';
import { getCoastalTerrainHeight } from '../game/cityGen';
import { GameEngine } from '../game/engine';
import { createHumanRig, HumanRig, updateHumanAnimation } from './humanModel';

const SCALE_3D = 0.08;

export interface WorldArenasSystem {
  update: (engine: GameEngine, dt: number) => void;
}

function buildClosedTrackRibbon(
  points2d: Array<{ x: number; y: number }>,
  halfWidthMeters: number,
  yAt: (wx: number, wy: number) => number,
  yOffset: number
): THREE.BufferGeometry {
  const curvePts = points2d.map((p) => new THREE.Vector3(p.x * SCALE_3D, 0, p.y * SCALE_3D));
  const curve = new THREE.CatmullRomCurve3(curvePts, true, 'catmullrom', 0.5);
  const segs = 128;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPointAt(t % 1);
    const tan = curve.getTangentAt(t % 1).normalize();
    const nx = -tan.z;
    const nz = tan.x;

    const lx = pt.x + nx * halfWidthMeters;
    const lz = pt.z + nz * halfWidthMeters;
    const rx = pt.x - nx * halfWidthMeters;
    const rz = pt.z - nz * halfWidthMeters;

    const ly = Math.max(0.06, yAt(lx / SCALE_3D, lz / SCALE_3D)) + yOffset;
    const ry = Math.max(0.06, yAt(rx / SCALE_3D, rz / SCALE_3D)) + yOffset;

    positions.push(lx, ly, lz, rx, ry, rz);
    uvs.push(0, t * 18, 1, t * 18);

    if (i < segs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createWorldArenas(
  parent: THREE.Group,
  engine: GameEngine,
  isSoftwareGl: boolean
): WorldArenasSystem {
  const arenasGroup = new THREE.Group();
  parent.add(arenasGroup);

  const castShadow = !isSoftwareGl;

  // ==================== 1. 6 LONG CABLE-STAYED & SUSPENSION BRIDGES ====================
  const bridgeAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.86, metalness: 0.05 });
  const bridgeConcreteMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.82 });
  const bridgeSteelRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.55 });
  const bridgeSteelDarkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.68 });
  const bridgeStripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const bridgeCableMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.35, metalness: 0.78 });

  for (let bIdx = 0; bIdx < engine.map.bridges.length; bIdx++) {
    const b = engine.map.bridges[bIdx];
    const isEW = b.orientation === 'EW';
    const x1 = b.x1 * SCALE_3D;
    const z1 = b.y1 * SCALE_3D;
    const x2 = b.x2 * SCALE_3D;
    const z2 = b.y2 * SCALE_3D;
    const spanLen = isEW ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const deckW = b.width * SCALE_3D;
    const segs = Math.max(14, Math.round(spanLen / 3.4));
    const segLen = spanLen / segs;
    const isRedSuspension = bIdx === 2 || bIdx === 3;
    const towerMat = isRedSuspension ? bridgeSteelRedMat : bridgeSteelDarkMat;

    const bGrp = new THREE.Group();
    arenasGroup.add(bGrp);

    // Arched bridge deck segments matching getCoastalTerrainHeight() exactly
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const tm = (t0 + t1) * 0.5;
      const y0 = 0.1 + Math.sin(t0 * Math.PI) * 3.8;
      const y1 = 0.1 + Math.sin(t1 * Math.PI) * 3.8;
      const ym = 0.1 + Math.sin(tm * Math.PI) * 3.8;
      const slope = Math.atan2(y1 - y0, segLen);
      const pieceLen = Math.hypot(segLen, y1 - y0) + 0.12;

      const segDeck = new THREE.Mesh(
        new THREE.BoxGeometry(isEW ? pieceLen : deckW, 0.36, isEW ? deckW : pieceLen),
        bridgeAsphaltMat
      );
      const px = isEW ? THREE.MathUtils.lerp(x1, x2, tm) : x1;
      const pz = isEW ? z1 : THREE.MathUtils.lerp(z1, z2, tm);
      segDeck.position.set(px, ym - 0.18, pz);
      if (isEW) segDeck.rotation.z = slope;
      else segDeck.rotation.x = -slope;
      segDeck.receiveShadow = true;
      segDeck.castShadow = castShadow;
      bGrp.add(segDeck);

      // Yellow double center line on every other segment
      if (i % 2 === 0) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(isEW ? pieceLen * 0.72 : 0.18, 0.03, isEW ? 0.18 : pieceLen * 0.72),
          bridgeStripeMat
        );
        stripe.position.set(px, ym + 0.02, pz);
        if (isEW) stripe.rotation.z = slope;
        else stripe.rotation.x = -slope;
        bGrp.add(stripe);
      }

      // Guardrails along both edges
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(isEW ? pieceLen : 0.24, 0.72, isEW ? 0.24 : pieceLen),
          bridgeConcreteMat
        );
        rail.position.set(
          px + (isEW ? 0 : side * (deckW * 0.48)),
          ym + 0.34,
          pz + (isEW ? side * (deckW * 0.48) : 0)
        );
        if (isEW) rail.rotation.z = slope;
        else rail.rotation.x = -slope;
        bGrp.add(rail);
      }
    }

    // Sea Piers & Suspension Towers at t = 0.26 and t = 0.74
    const towerTs = spanLen > 75 ? [0.22, 0.5, 0.78] : [0.28, 0.72];
    const towerTops: THREE.Vector3[] = [];
    for (const tt of towerTs) {
      const tx = isEW ? THREE.MathUtils.lerp(x1, x2, tt) : x1;
      const tz = isEW ? z1 : THREE.MathUtils.lerp(z1, z2, tt);
      const deckY = 0.1 + Math.sin(tt * Math.PI) * 3.8;
      const towerH = isRedSuspension ? 13.5 : 11.2;

      // Underwater concrete footing
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(isEW ? 2.4 : deckW * 0.96, deckY + 3.2, isEW ? deckW * 0.96 : 2.4),
        bridgeConcreteMat
      );
      pier.position.set(tx, (deckY - 3.2) * 0.5, tz);
      bGrp.add(pier);

      // Twin side pylons + overhead crossbeam
      for (const side of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, towerH, 0.95), towerMat);
        col.position.set(
          tx + (isEW ? 0 : side * (deckW * 0.47)),
          deckY + towerH * 0.5 - 0.2,
          tz + (isEW ? side * (deckW * 0.47) : 0)
        );
        col.castShadow = castShadow;
        bGrp.add(col);
      }
      const cross = new THREE.Mesh(
        new THREE.BoxGeometry(isEW ? 0.95 : deckW * 0.98, 1.0, isEW ? deckW * 0.98 : 0.95),
        towerMat
      );
      cross.position.set(tx, deckY + towerH - 1.1, tz);
      bGrp.add(cross);
      towerTops.push(new THREE.Vector3(tx, deckY + towerH - 0.5, tz));
    }

    // Suspension Catenary Cables along left & right sides
    for (const side of [-1, 1]) {
      const offX = isEW ? 0 : side * (deckW * 0.47);
      const offZ = isEW ? side * (deckW * 0.47) : 0;
      const cablePts: THREE.Vector3[] = [new THREE.Vector3(x1 + offX, 0.9, z1 + offZ)];
      for (let ti = 0; ti < towerTops.length; ti++) {
        const tp = towerTops[ti];
        cablePts.push(new THREE.Vector3(tp.x + offX, tp.y, tp.z + offZ));
        if (ti < towerTops.length - 1) {
          const nextTp = towerTops[ti + 1];
          const midT = (towerTs[ti] + towerTs[ti + 1]) * 0.5;
          const midDeckY = 0.1 + Math.sin(midT * Math.PI) * 3.8;
          cablePts.push(
            new THREE.Vector3(
              (tp.x + nextTp.x) * 0.5 + offX,
              midDeckY + 3.2,
              (tp.z + nextTp.z) * 0.5 + offZ
            )
          );
        }
      }
      cablePts.push(new THREE.Vector3(x2 + offX, 0.9, z2 + offZ));
      const cableCurve = new THREE.CatmullRomCurve3(cablePts);
      const cableMesh = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 32, 0.11, 6, false), bridgeCableMat);
      bGrp.add(cableMesh);
    }
  }

  // ==================== 2. APEX CRICKET STADIUM (DYNAMIC PLAYABLE PITCH) ====================
  const ca = engine.map.cricketArena;
  const cx3 = ca.centerX * SCALE_3D;
  const cz3 = ca.centerY * SCALE_3D;
  const rad3 = ca.radius * SCALE_3D; // ~22.4m

  const cricketGroup = new THREE.Group();
  cricketGroup.position.set(cx3, 0.14, cz3);
  arenasGroup.add(cricketGroup);

  // Lush Cricket Outfield Turf
  const outfield = new THREE.Mesh(
    new THREE.CircleGeometry(rad3 + 1.8, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88 })
  );
  outfield.position.y = 0.02;
  outfield.receiveShadow = true;
  cricketGroup.add(outfield);

  // 30-yard inner fielding circle & boundary rope
  const innerCircle = new THREE.Mesh(
    new THREE.RingGeometry(rad3 * 0.52, rad3 * 0.54, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide })
  );
  innerCircle.position.y = 0.05;
  const boundaryRope = new THREE.Mesh(
    new THREE.TorusGeometry(rad3, 0.16, 8, 48).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  boundaryRope.position.y = 0.12;
  cricketGroup.add(innerCircle, boundaryRope);

  // 22-yard Rolled Clay Batting Pitch
  const pitchLen3 = ca.pitchHalfLen * 2 * SCALE_3D; // ~14.08m
  const pitchStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.06, pitchLen3 + 2.2),
    new THREE.MeshStandardMaterial({ color: 0xc2a375, roughness: 0.92 })
  );
  pitchStrip.position.y = 0.04;
  pitchStrip.receiveShadow = true;
  cricketGroup.add(pitchStrip);

  // Crease white lines
  const creaseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const endSign of [-1, 1]) {
    const pz = endSign * (ca.pitchHalfLen * SCALE_3D);
    const popCrease = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.02, 0.08), creaseMat);
    popCrease.position.set(0, 0.08, pz - endSign * 0.9);
    const bowlCrease = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.02, 0.06), creaseMat);
    bowlCrease.position.set(0, 0.08, pz);
    cricketGroup.add(popCrease, bowlCrease);

    // 3 Wooden Stumps + 2 Bails
    const stumpMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 });
    for (const sx of [-0.12, 0, 0.12]) {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 8), stumpMat);
      stump.position.set(sx, 0.38, pz);
      stump.castShadow = castShadow;
      cricketGroup.add(stump);
    }
    const bail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.03), stumpMat);
    bail.position.set(0, 0.75, pz);
    cricketGroup.add(bail);
  }

  // Tiered Spectator Bleachers & 4 Tall Stadium Floodlight Towers
  const standLower = new THREE.Mesh(
    new THREE.CylinderGeometry(rad3 + 5.8, rad3 + 2.6, 4.4, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75, side: THREE.DoubleSide })
  );
  standLower.position.y = 2.2;
  const standRim = new THREE.Mesh(
    new THREE.TorusGeometry(rad3 + 5.6, 0.65, 8, 36).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.35 })
  );
  standRim.position.y = 4.5;
  cricketGroup.add(standLower, standRim);

  const towerPoleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 });
  const floodPanelMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.5,
  });
  for (let ti = 0; ti < 4; ti++) {
    const ang = (ti / 4) * Math.PI * 2 + Math.PI / 4;
    const tx = Math.cos(ang) * (rad3 + 6.4);
    const tz = Math.sin(ang) * (rad3 + 6.4);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 13.5, 8), towerPoleMat);
    pole.position.set(tx, 6.75, tz);
    const bank = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 0.45), floodPanelMat);
    bank.position.set(tx, 13.6, tz);
    bank.lookAt(cx3, 0.14, cz3);
    cricketGroup.add(pole, bank);
  }

  // Dynamic Cricket Bowler, Ball, Willow Bat & Shot Aim Guide
  const bowlerRig: HumanRig = createHumanRig({
    shirtColor: '#f8fafc',
    jacketColor: '#f8fafc',
    pantsColor: '#e2e8f0',
    skinColor: '#c98f69',
    hairColor: '#18181b',
    hairStyle: 1,
    outfitStyle: 'VEST',
    isMale: true,
    heightScale: 1.02,
  });
  bowlerRig.root.visible = false;
  arenasGroup.add(bowlerRig.root);

  const cricketBallMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.32, metalness: 0.12 })
  );
  cricketBallMesh.castShadow = castShadow;
  cricketBallMesh.visible = false;
  arenasGroup.add(cricketBallMesh);

  const cricketBallShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 12).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 })
  );
  cricketBallShadow.visible = false;
  arenasGroup.add(cricketBallShadow);

  const batsmanBat = new THREE.Group();
  const batBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.72, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xe6c796, roughness: 0.6 })
  );
  batBlade.position.y = 0.45;
  const batHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 })
  );
  batHandle.position.y = 0.05;
  batsmanBat.add(batBlade, batHandle);
  batsmanBat.visible = false;
  arenasGroup.add(batsmanBat);

  const cricketAimLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.04, 6.5),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.65 })
  );
  cricketAimLine.visible = false;
  arenasGroup.add(cricketAimLine);

  // ==================== 3. EMERALD LINKS GOLF COURSE ====================
  const gc = engine.map.golfCourse;
  const golfGroup = new THREE.Group();
  arenasGroup.add(golfGroup);

  const teeX3 = gc.teeX * SCALE_3D;
  const teeZ3 = gc.teeY * SCALE_3D;
  const cupX3 = gc.cupX * SCALE_3D;
  const cupZ3 = gc.cupY * SCALE_3D;

  // Sculpted Fairway Strip connecting Tee to Cup
  const fwLen = Math.hypot(cupX3 - teeX3, cupZ3 - teeZ3);
  const fwAngle = Math.atan2(cupZ3 - teeZ3, cupX3 - teeX3);
  const fairway = new THREE.Mesh(
    new THREE.PlaneGeometry(fwLen + 14, 15).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 })
  );
  fairway.position.set((teeX3 + cupX3) * 0.5, 0.24, (teeZ3 + cupZ3) * 0.5);
  fairway.rotation.y = -fwAngle;
  fairway.receiveShadow = true;
  golfGroup.add(fairway);

  // Smooth Putting Green + Sunken Cup + Tall Flagstick + Pennant
  const greenY = getCoastalTerrainHeight(engine.map, gc.cupX, gc.cupY);
  const puttingGreen = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 32).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 })
  );
  puttingGreen.position.set(cupX3, greenY + 0.04, cupZ3);
  puttingGreen.receiveShadow = true;

  const cupMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16),
    new THREE.MeshBasicMaterial({ color: 0x09090b })
  );
  cupMesh.position.set(cupX3, greenY + 0.05, cupZ3);

  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 3.6, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
  );
  flagPole.position.set(cupX3, greenY + 1.8, cupZ3);

  const flagPennant = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.52, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.35 })
  );
  flagPennant.position.set(cupX3 + 0.48, greenY + 3.25, cupZ3);
  golfGroup.add(puttingGreen, cupMesh, flagPole, flagPennant);

  // Tee-Off Box Markers
  const teeY = getCoastalTerrainHeight(engine.map, gc.teeX, gc.teeY);
  for (const side of [-1, 1]) {
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    marker.position.set(teeX3 - Math.sin(fwAngle) * side * 1.6, teeY + 0.22, teeZ3 + Math.cos(fwAngle) * side * 1.6);
    golfGroup.add(marker);
  }

  // Sand Bunkers + Reflective Water Hazard Pond
  const bunkerMat = new THREE.MeshStandardMaterial({ color: 0xe7d2a7, roughness: 0.94 });
  for (const bk of gc.bunkers) {
    const by = getCoastalTerrainHeight(engine.map, bk.x, bk.y);
    const bkMesh = new THREE.Mesh(new THREE.CircleGeometry(bk.r * SCALE_3D, 24).rotateX(-Math.PI / 2), bunkerMat);
    bkMesh.position.set(bk.x * SCALE_3D, by + 0.04, bk.y * SCALE_3D);
    golfGroup.add(bkMesh);
  }
  const pondMesh = new THREE.Mesh(
    new THREE.CircleGeometry(gc.pondR * SCALE_3D, 32).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.14, metalness: 0.45, transparent: true, opacity: 0.88 })
  );
  pondMesh.position.set(gc.pondX * SCALE_3D, -0.05, gc.pondY * SCALE_3D);
  golfGroup.add(pondMesh);

  // Dynamic Golf Ball + Shadow + Aim Ray + Cup Halo
  const golfBallMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 })
  );
  golfBallMesh.castShadow = castShadow;
  golfBallMesh.visible = false;
  arenasGroup.add(golfBallMesh);

  const golfBallShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.15, 10).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42 })
  );
  golfBallShadow.visible = false;
  arenasGroup.add(golfBallShadow);

  const golfAimRay = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.04, 8.5),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
  );
  golfAimRay.visible = false;
  arenasGroup.add(golfAimRay);

  const golfCupHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.07, 8, 24).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75 })
  );
  golfCupHalo.position.set(cupX3, greenY + 0.15, cupZ3);
  golfCupHalo.visible = false;
  arenasGroup.add(golfCupHalo);

  // ==================== 4. APEX GRAND PRIX ASPHALT RACETRACK ====================
  const gpGeo = buildClosedTrackRibbon(
    engine.map.asphaltTrackLoop,
    4.9,
    (wx, wy) => getCoastalTerrainHeight(engine.map, wx, wy),
    0.06
  );
  const gpMesh = new THREE.Mesh(gpGeo, new THREE.MeshStandardMaterial({ color: 0x1e2025, roughness: 0.84, metalness: 0.06 }));
  gpMesh.receiveShadow = true;
  arenasGroup.add(gpMesh);

  // Red & White FIA Apex Kerbs + Start/Finish Gantry Arch
  const gpKerbs: THREE.Matrix4[] = [];
  const gpKerbColors: THREE.Color[] = [];
  const dummy = new THREE.Object3D();
  const loopA = engine.map.asphaltTrackLoop;
  for (let i = 0; i < loopA.length; i++) {
    const p = loopA[i];
    const next = loopA[(i + 1) % loopA.length];
    const ang = Math.atan2(next.y - p.y, next.x - p.x);
    for (const side of [-1, 1]) {
      const kx = p.x * SCALE_3D - Math.sin(ang) * side * 5.05;
      const kz = p.y * SCALE_3D + Math.cos(ang) * side * 5.05;
      dummy.position.set(kx, 0.20, kz);
      dummy.rotation.set(0, -ang, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      gpKerbs.push(dummy.matrix.clone());
      gpKerbColors.push(new THREE.Color(i % 2 === 0 ? '#ef4444' : '#f8fafc'));
    }
  }
  const kerbIm = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.6, 0.12, 0.45),
    new THREE.MeshStandardMaterial({ roughness: 0.65 }),
    gpKerbs.length
  );
  gpKerbs.forEach((m, i) => {
    kerbIm.setMatrixAt(i, m);
    kerbIm.setColorAt(i, gpKerbColors[i]);
  });
  kerbIm.instanceMatrix.needsUpdate = true;
  if (kerbIm.instanceColor) kerbIm.instanceColor.needsUpdate = true;
  kerbIm.computeBoundingSphere();
  arenasGroup.add(kerbIm);

  // Start / Finish Gantry at point 0
  const sf0 = loopA[0];
  const sf1 = loopA[1];
  const sfAng = Math.atan2(sf1.y - sf0.y, sf1.x - sf0.x);
  const gantry = new THREE.Group();
  gantry.position.set(sf0.x * SCALE_3D, 0.14, sf0.y * SCALE_3D);
  gantry.rotation.y = Math.PI / 2 - sfAng;
  for (const sx of [-5.2, 5.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), bridgeSteelDarkMat);
    post.position.set(sx, 2.6, 0);
    gantry.add(post);
  }
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 1.15, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.6 })
  );
  banner.position.set(0, 4.9, 0);
  gantry.add(banner);
  arenasGroup.add(gantry);

  // ==================== 5. OUTLAW OFF-ROAD RALLY TRACK ====================
  const orGeo = buildClosedTrackRibbon(
    engine.map.offroadTrackLoop,
    5.4,
    (wx, wy) => getCoastalTerrainHeight(engine.map, wx, wy),
    0.05
  );
  const orMesh = new THREE.Mesh(orGeo, new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.96 }));
  orMesh.receiveShadow = true;
  arenasGroup.add(orMesh);

  // Checkpoint Pylons & Wooden Rally Start Arch
  const loopO = engine.map.offroadTrackLoop;
  const rallyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.45 });
  for (let i = 0; i < loopO.length; i += 2) {
    const p = loopO[i];
    const next = loopO[(i + 1) % loopO.length];
    const ang = Math.atan2(next.y - p.y, next.x - p.x);
    for (const side of [-1, 1]) {
      const px = p.x * SCALE_3D - Math.sin(ang) * side * 5.6;
      const pz = p.y * SCALE_3D + Math.cos(ang) * side * 5.6;
      const py = getCoastalTerrainHeight(engine.map, px / SCALE_3D, pz / SCALE_3D);
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.5, 8), rallyMat);
      pylon.position.set(px, py + 0.75, pz);
      arenasGroup.add(pylon);
    }
  }
  const o0 = loopO[0];
  const o1 = loopO[1];
  const oAng = Math.atan2(o1.y - o0.y, o1.x - o0.x);
  const oArch = new THREE.Group();
  oArch.position.set(o0.x * SCALE_3D, getCoastalTerrainHeight(engine.map, o0.x, o0.y), o0.y * SCALE_3D);
  oArch.rotation.y = Math.PI / 2 - oAng;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  for (const sx of [-5.8, 5.8]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 4.8, 8), woodMat);
    p.position.set(sx, 2.4, 0);
    oArch.add(p);
  }
  const oSign = new THREE.Mesh(new THREE.BoxGeometry(12.0, 1.0, 0.35), rallyMat);
  oSign.position.set(0, 4.5, 0);
  oArch.add(oSign);
  arenasGroup.add(oArch);

  // ==================== 6. HERO SUPERPOWER VFX POOL (BEAMS, MJOLNIR, SHOCKWAVES) ====================
  const beamPool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  const beamGeo = new THREE.CylinderGeometry(0.08, 0.11, 1, 8);
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(beamGeo, mat);
    mesh.visible = false;
    arenasGroup.add(mesh);
    beamPool.push({ mesh, mat });
  }

  const shockPool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  const shockGeo = new THREE.TorusGeometry(1, 0.08, 8, 28).rotateX(Math.PI / 2);
  for (let i = 0; i < 10; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    const mesh = new THREE.Mesh(shockGeo, mat);
    mesh.visible = false;
    arenasGroup.add(mesh);
    shockPool.push({ mesh, mat });
  }

  const throwPool: Array<{ group: THREE.Group; mat: THREE.MeshStandardMaterial }> = [];
  for (let i = 0; i < 4; i++) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.8,
      metalness: 0.85,
      roughness: 0.2,
    });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.28), mat);
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.56, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
    );
    handle.position.y = -0.34;
    grp.add(head, handle);
    grp.visible = false;
    arenasGroup.add(grp);
    throwPool.push({ group: grp, mat });
  }

  const _up = new THREE.Vector3(0, 1, 0);
  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _dir = new THREE.Vector3();

  return {
    update(eng: GameEngine, _dt: number) {
      // A. Update Cricket Stadium Live Gameplay Visuals
      const cr = eng.cricket;
      if (cr && cr.active) {
        bowlerRig.root.visible = true;
        bowlerRig.root.position.set(cr.bowlerX * SCALE_3D, 0.16, cr.bowlerY * SCALE_3D);
        bowlerRig.root.rotation.y = 0; // facing South (+Z) toward batsman
        updateHumanAnimation(bowlerRig, {
          timeSec: eng.timeSec,
          walkCycle: eng.timeSec * 8,
          isMoving: cr.phase === 'BOWLING',
          sprinting: cr.phase === 'BOWLING',
          aiming: false,
          weapon: 'FISTS',
          phaseOffset: 0.2,
        });

        cricketBallMesh.visible = true;
        cricketBallShadow.visible = true;
        const bx = cr.ballX * SCALE_3D;
        const bz = cr.ballY * SCALE_3D;
        cricketBallMesh.position.set(bx, 0.18 + cr.ballZ, bz);
        cricketBallShadow.position.set(bx, 0.19, bz);

        batsmanBat.visible = true;
        const swingT = cr.swingTimer > 0 ? Math.sin((cr.swingTimer / 0.38) * Math.PI) : 0;
        batsmanBat.position.set(cr.batsmanX * SCALE_3D + 0.34, 1.02, cr.batsmanY * SCALE_3D - 0.15);
        batsmanBat.rotation.set(0.35 - swingT * 1.75, cr.aimAngle, -0.25 + swingT * 0.4);

        cricketAimLine.visible = cr.phase === 'READY' || cr.phase === 'BOWLING';
        if (cricketAimLine.visible) {
          const rayA = -Math.PI / 2 + cr.aimAngle;
          cricketAimLine.position.set(
            cr.batsmanX * SCALE_3D + Math.cos(rayA) * 3.2,
            0.22,
            cr.batsmanY * SCALE_3D + Math.sin(rayA) * 3.2
          );
          cricketAimLine.rotation.y = Math.PI / 2 - rayA;
        }
      } else {
        bowlerRig.root.visible = false;
        cricketBallMesh.visible = false;
        cricketBallShadow.visible = false;
        batsmanBat.visible = false;
        cricketAimLine.visible = false;
      }

      // B. Update Emerald Golf Course Live Gameplay Visuals
      const gf = eng.golf;
      if (gf && gf.active) {
        const gx = gf.ballX * SCALE_3D;
        const gz = gf.ballY * SCALE_3D;
        const groundG = Math.max(0.02, getCoastalTerrainHeight(eng.map, gf.ballX, gf.ballY));
        golfBallMesh.visible = true;
        golfBallShadow.visible = true;
        golfBallMesh.position.set(gx, groundG + 0.12 + gf.ballZ, gz);
        golfBallShadow.position.set(gx, groundG + 0.05, gz);

        golfAimRay.visible = gf.phase === 'AIMING' || gf.phase === 'SWING_POWER';
        if (golfAimRay.visible) {
          golfAimRay.position.set(
            gx + Math.cos(gf.aimAngle) * 4.2,
            groundG + 0.15,
            gz + Math.sin(gf.aimAngle) * 4.2
          );
          golfAimRay.rotation.y = Math.PI / 2 - gf.aimAngle;
        }
        golfCupHalo.visible = true;
        const haloPulse = 1 + Math.sin(eng.timeSec * 4) * 0.15;
        golfCupHalo.scale.set(haloPulse, 1, haloPulse);
      } else {
        golfBallMesh.visible = false;
        golfBallShadow.visible = false;
        golfAimRay.visible = false;
        golfCupHalo.visible = false;
      }

      // C. Sync Power Beams & Sky Lightning
      for (let i = 0; i < beamPool.length; i++) {
        const entry = beamPool[i];
        const b = eng.powerBeams[i];
        if (!b) {
          entry.mesh.visible = false;
          continue;
        }
        entry.mesh.visible = true;
        _pA.set(b.x1 * SCALE_3D, b.z1, b.y1 * SCALE_3D);
        _pB.set(b.x2 * SCALE_3D, b.z2, b.y2 * SCALE_3D);
        _dir.subVectors(_pB, _pA);
        const len = Math.max(0.1, _dir.length());
        entry.mesh.position.copy(_pA).addScaledVector(_dir, 0.5);
        entry.mesh.quaternion.setFromUnitVectors(_up, _dir.normalize());
        const thick = b.kind === 'LIGHTNING' ? 2.4 : 1.15;
        entry.mesh.scale.set(thick, len, thick);
        entry.mat.color.set(b.color);
        entry.mat.opacity = Math.max(0, b.life / Math.max(0.01, b.maxLife));
      }

      // D. Sync Expanding Shockwaves
      for (let i = 0; i < shockPool.length; i++) {
        const entry = shockPool[i];
        const sw = eng.shockwaves[i];
        if (!sw) {
          entry.mesh.visible = false;
          continue;
        }
        entry.mesh.visible = true;
        const r3 = Math.max(0.4, sw.radius * SCALE_3D);
        entry.mesh.position.set(sw.x * SCALE_3D, sw.z + 0.18, sw.y * SCALE_3D);
        entry.mesh.scale.set(r3, 1, r3);
        entry.mat.color.set(sw.color);
        entry.mat.opacity = Math.max(0, (sw.life / Math.max(0.01, sw.maxLife)) * 0.9);
      }

      // E. Sync Flying Mjolnir / Shield Throws
      for (let i = 0; i < throwPool.length; i++) {
        const entry = throwPool[i];
        const ht = eng.hammerThrows[i];
        if (!ht) {
          entry.group.visible = false;
          continue;
        }
        entry.group.visible = true;
        entry.group.position.set(ht.x * SCALE_3D, ht.z, ht.y * SCALE_3D);
        entry.group.rotation.y = eng.timeSec * 22;
        entry.group.rotation.x = eng.timeSec * 14;
        entry.mat.color.set(ht.color);
      }
    },
  };
}
