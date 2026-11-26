import * as THREE from 'three';
import { Building } from '../game/types';
import { CityTextures } from './textures';

const MAT_STEEL = new THREE.MeshStandardMaterial({ color: 0x2a3441, metalness: 0.72, roughness: 0.32 });
const MAT_DARK_TRIM = new THREE.MeshStandardMaterial({ color: 0x16171b, metalness: 0.45, roughness: 0.52 });
const MAT_CONCRETE = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
const MAT_STONE = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78, metalness: 0.08 });
const MAT_RED_LACQUER = new THREE.MeshStandardMaterial({ color: 0x8b1a1a, roughness: 0.48, metalness: 0.1 });
const MAT_GOLD_TRIM = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.78, roughness: 0.28 });
const MAT_AWNING_STRIP = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 });
const MAT_AWNING_CREAM = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.85 });
const MAT_HVAC = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.65, metalness: 0.45 });
const MAT_GLASS_LOBBY = new THREE.MeshPhysicalMaterial({
  color: 0x4b8bb8,
  roughness: 0.08,
  metalness: 0.22,
  clearcoat: 0.95,
  transparent: true,
  opacity: 0.56,
});

export interface BuildingMaterials {
  facades: Record<Building['district'] | 'ART_DECO' | 'HOSPITAL', THREE.MeshStandardMaterial>;
  helipadMat: THREE.MeshBasicMaterial;
}

export function createBuildingMaterials(textures: CityTextures): BuildingMaterials {
  return {
    facades: {
      DOWNTOWN: new THREE.MeshStandardMaterial({ map: textures.facades.DOWNTOWN, roughness: 0.35, metalness: 0.4 }),
      CHINATOWN: new THREE.MeshStandardMaterial({ map: textures.facades.CHINATOWN, roughness: 0.65, metalness: 0.1 }),
      HARBOR: new THREE.MeshStandardMaterial({ map: textures.facades.HARBOR, roughness: 0.62, metalness: 0.38 }),
      MIDTOWN: new THREE.MeshStandardMaterial({ map: textures.facades.MIDTOWN, roughness: 0.76, metalness: 0.05 }),
      CENTRAL_PARK: new THREE.MeshStandardMaterial({ map: textures.facades.CENTRAL_PARK, roughness: 0.72 }),
      SUNSET_BEACH: new THREE.MeshStandardMaterial({ map: textures.facades.SUNSET_BEACH, roughness: 0.72 }),
      LIBERTY_HILLS: new THREE.MeshStandardMaterial({ map: textures.facades.LIBERTY_HILLS, roughness: 0.74 }),
      APEX_ISLAND: new THREE.MeshStandardMaterial({ map: textures.facades.DOWNTOWN, roughness: 0.28, metalness: 0.52 }),
      EMERALD_ISLAND: new THREE.MeshStandardMaterial({ map: textures.facades.SUNSET_BEACH, roughness: 0.62, metalness: 0.12 }),
      OUTLAW_ISLAND: new THREE.MeshStandardMaterial({ map: textures.facades.HARBOR, roughness: 0.72, metalness: 0.28 }),
      ART_DECO: new THREE.MeshStandardMaterial({ map: textures.facades.ART_DECO, roughness: 0.58, metalness: 0.16 }),
      HOSPITAL: new THREE.MeshStandardMaterial({ map: textures.facades.HOSPITAL, roughness: 0.42, metalness: 0.22 }),
    },
    helipadMat: new THREE.MeshBasicMaterial({ color: 0xeab308 }),
  };
}

export function createBuildingMesh(
  b: Building,
  scale3D: number,
  mats: BuildingMaterials,
  castShadow: boolean
): THREE.Group {
  const grp = new THREE.Group();
  const bw = b.w * scale3D;
  const bd = b.h * scale3D;
  const bh = b.height * 0.16;
  const bx = (b.x + b.w / 2) * scale3D;
  const bz = (b.y + b.h / 2) * scale3D;
  grp.position.set(bx, 0.14, bz);

  const shape = b.shape || 'BLOCK';
  const roofMat = new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.78 });
  const wallMat =
    b.style === 'ART_DECO_BANK'
      ? mats.facades.ART_DECO
      : b.style === 'HOSPITAL_CIVIC'
        ? mats.facades.HOSPITAL
        : mats.facades[b.district];

  const makeBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    yCenter: number,
    z: number,
    wMat: THREE.Material,
    rMat: THREE.Material = roofMat
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [wMat, wMat, rMat, rMat, wMat, wMat]);
    m.position.set(x, yCenter, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    return m;
  };

  const addRoofHvac = (rx: number, ry: number, rz: number, scale = 1) => {
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.1 * scale, 0.55 * scale, 0.85 * scale), MAT_HVAC);
    hvac.position.set(rx, ry + 0.275 * scale, rz);
    hvac.castShadow = castShadow;
    grp.add(hvac);
  };

  let topRoofY = bh;

  if (shape === 'OCTAGON') {
    const podiumH = Math.min(3.2, bh * 0.18);
    const towerH = bh - podiumH;
    const rad = Math.min(bw, bd) * 0.44;
    grp.add(makeBox(bw * 0.96, podiumH, bd * 0.96, 0, podiumH / 2, 0, MAT_STONE, MAT_CONCRETE));
    const oct = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.88, rad, towerH, 8),
      [wallMat, roofMat, MAT_DARK_TRIM]
    );
    oct.position.y = podiumH + towerH / 2;
    oct.castShadow = castShadow;
    oct.receiveShadow = true;
    grp.add(oct);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.42, rad * 0.78, 1.4, 8), MAT_STEEL);
    crown.position.y = bh + 0.7;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 3.6, 8), MAT_STEEL);
    spire.position.y = bh + 3.1;
    grp.add(crown, spire);
  } else if (shape === 'TWIN_TOWER') {
    const podiumH = Math.min(3.4, bh * 0.20);
    const tH = bh - podiumH;
    const t2H = tH * 0.86;
    grp.add(makeBox(bw, podiumH, bd, 0, podiumH / 2, 0, MAT_GLASS_LOBBY, MAT_STEEL));
    grp.add(makeBox(bw * 0.40, tH, bd * 0.78, -bw * 0.26, podiumH + tH / 2, 0, wallMat));
    grp.add(makeBox(bw * 0.40, t2H, bd * 0.78, bw * 0.26, podiumH + t2H / 2, 0, wallMat));
    // Elevated glass skybridge connecting twin shafts
    const bridgeY = podiumH + t2H * 0.62;
    grp.add(makeBox(bw * 0.20, 1.45, bd * 0.34, 0, bridgeY, 0, MAT_GLASS_LOBBY, MAT_STEEL));
    addRoofHvac(-bw * 0.26, bh, 0, 0.9);
  } else if (shape === 'U_COURTYARD') {
    const wingW = bw * 0.30;
    const backD = bd * 0.36;
    const sideH = bh * 0.86;
    grp.add(makeBox(bw, bh, backD, 0, bh / 2, -bd * 0.30, wallMat));
    grp.add(makeBox(wingW, sideH, bd * 0.68, -bw * 0.35, sideH / 2, bd * 0.14, wallMat));
    grp.add(makeBox(wingW, sideH, bd * 0.68, bw * 0.35, sideH / 2, bd * 0.14, wallMat));
    // Courtyard entry gate canopy
    grp.add(makeBox(bw * 0.38, 0.32, 1.3, 0, 2.4, bd * 0.20, MAT_STEEL, MAT_STEEL));
    addRoofHvac(0, bh, -bd * 0.30, 1.0);
  } else if (shape === 'L_WING') {
    const mainH = bh;
    const wingH = Math.max(2.6, bh * 0.62);
    grp.add(makeBox(bw * 0.56, mainH, bd * 0.92, -bw * 0.20, mainH / 2, 0, wallMat));
    grp.add(makeBox(bw * 0.48, wingH, bd * 0.48, bw * 0.24, wingH / 2, -bd * 0.20, wallMat));
    const parapet = makeBox(bw * 0.58, 0.36, bd * 0.94, -bw * 0.20, mainH + 0.18, 0, MAT_DARK_TRIM, roofMat);
    grp.add(parapet);
    addRoofHvac(-bw * 0.20, mainH, 0.2, 0.85);
  } else if (shape === 'T_CROSS') {
    const frontH = Math.max(2.8, bh * 0.48);
    grp.add(makeBox(bw * 0.96, frontH, bd * 0.42, 0, frontH / 2, bd * 0.26, wallMat));
    grp.add(makeBox(bw * 0.48, bh, bd * 0.92, 0, bh / 2, -bd * 0.04, wallMat));
    addRoofHvac(0, bh, -bd * 0.15, 0.9);
  } else if (shape === 'STEPPED') {
    const t1 = bh * 0.34;
    const t2 = bh * 0.30;
    const t3 = bh * 0.22;
    const t4 = bh * 0.14;
    grp.add(makeBox(bw * 0.96, t1, bd * 0.96, 0, t1 / 2, 0, wallMat, MAT_STONE));
    grp.add(makeBox(bw * 0.78, t2, bd * 0.78, 0, t1 + t2 / 2, 0, wallMat, MAT_STONE));
    grp.add(makeBox(bw * 0.58, t3, bd * 0.58, 0, t1 + t2 + t3 / 2, 0, wallMat, MAT_DARK_TRIM));
    grp.add(makeBox(bw * 0.38, t4, bd * 0.38, 0, t1 + t2 + t3 + t4 / 2, 0, wallMat, MAT_GOLD_TRIM));
  } else if (shape === 'STRIP_LOW') {
    const bodyH = Math.min(5.4, Math.max(2.6, bh));
    topRoofY = bodyH;
    grp.add(makeBox(bw * 0.96, bodyH, bd * 0.90, 0, bodyH / 2, 0, wallMat));
    grp.add(makeBox(bw * 0.98, 0.44, bd * 0.94, 0, bodyH + 0.22, 0, MAT_DARK_TRIM, roofMat));
    // Full-width storefront canopy & glass bays on street sides
    const frontFaceZ = bd * 0.45 + 0.12;
    const shopGlass = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.84, Math.min(2.1, bodyH * 0.65), 0.12), MAT_GLASS_LOBBY);
    shopGlass.position.set(0, Math.min(1.05, bodyH * 0.34), frontFaceZ);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.90, 0.22, 1.35), MAT_AWNING_STRIP);
    awning.position.set(0, Math.min(2.35, bodyH * 0.72), frontFaceZ + 0.45);
    awning.rotation.x = 0.22;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.90, 0.14, 0.22), MAT_AWNING_CREAM);
    trim.position.set(0, Math.min(2.12, bodyH * 0.64), frontFaceZ + 1.05);
    grp.add(shopGlass, awning, trim);
    addRoofHvac(-bw * 0.22, bodyH + 0.44, 0, 0.8);
    addRoofHvac(bw * 0.24, bodyH + 0.44, 0, 0.7);
  } else if (b.style === 'CHINATOWN_PAGODA') {
    const tier1H = bh * 0.52;
    const tier2H = bh * 0.34;
    grp.add(makeBox(bw * 0.90, tier1H, bd * 0.90, 0, tier1H / 2, 0, wallMat));
    const eave1 = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.72, 1.6, 4), MAT_RED_LACQUER);
    eave1.rotation.y = Math.PI / 4;
    eave1.position.y = tier1H + 0.65;
    eave1.castShadow = castShadow;
    grp.add(eave1);

    grp.add(makeBox(bw * 0.64, tier2H, bd * 0.64, 0, tier1H + tier2H / 2, 0, wallMat));
    const eave2 = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.52, 1.9, 4), MAT_RED_LACQUER);
    eave2.rotation.y = Math.PI / 4;
    eave2.position.y = tier1H + tier2H + 0.9;
    eave2.castShadow = castShadow;
    grp.add(eave2);

    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xea580c,
      emissiveIntensity: 1.0,
    });
    for (let lx = -1; lx <= 1; lx++) {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), lanternMat);
      lantern.scale.set(1, 1.25, 1);
      lantern.position.set(lx * bw * 0.28, 2.75, bd * 0.47);
      grp.add(lantern);
    }
  } else if (b.style === 'HARBOR_WAREHOUSE') {
    const wallH = Math.min(6.4, Math.max(2.8, bh * 0.8));
    topRoofY = wallH;
    grp.add(makeBox(bw * 0.96, wallH, bd * 0.94, 0, wallH / 2, 0, wallMat));
    const gable = new THREE.Mesh(new THREE.CylinderGeometry(bd * 0.48, bd * 0.48, bw * 0.96, 3), roofMat);
    gable.rotation.z = Math.PI / 2;
    gable.rotation.x = Math.PI / 6;
    gable.scale.set(0.62, 1, 1);
    gable.position.y = wallH + bd * 0.13;
    gable.castShadow = castShadow;
    grp.add(gable);

    for (let dx = -1; dx <= 1; dx += 2) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.34, Math.min(2.6, wallH * 0.72), 0.2), MAT_STEEL);
      bay.position.set(dx * bw * 0.24, Math.min(1.3, wallH * 0.36), bd * 0.47);
      grp.add(bay);
    }
    for (let sx = -1; sx <= 1; sx += 2) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 2.2, 8), MAT_DARK_TRIM);
      stack.position.set(sx * bw * 0.26, wallH + 1.2, -bd * 0.22);
      grp.add(stack);
    }
  } else {
    // Varied residential/commercial BLOCK with cornice, bay projection & rooftop water tower
    grp.add(makeBox(bw * 0.92, bh, bd * 0.90, 0, bh / 2, 0, wallMat));
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.98, 0.45, bd * 0.96), MAT_STONE);
    cornice.position.y = bh - 0.1;
    grp.add(cornice);

    const bay = makeBox(bw * 0.34, bh * 0.82, 0.62, 0, bh * 0.48, bd * 0.46, wallMat);
    const stoop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.62, 1.15), MAT_STONE);
    stoop.position.set(0, 0.31, bd * 0.48);
    grp.add(bay, stoop);

    if (bh > 6.5) {
      const wtLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.72, 1.1, 4), MAT_STEEL);
      wtLegs.position.set(bw * 0.22, bh + 0.55, -bd * 0.16);
      const wtTank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 1.32, 10),
        new THREE.MeshStandardMaterial({ color: 0x6b3a1b, roughness: 0.85 })
      );
      wtTank.position.set(bw * 0.22, bh + 1.75, -bd * 0.16);
      const wtCone = new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.52, 10), MAT_DARK_TRIM);
      wtCone.position.set(bw * 0.22, bh + 2.66, -bd * 0.16);
      grp.add(wtLegs, wtTank, wtCone);
    } else {
      addRoofHvac(0, bh, 0, 0.75);
    }
  }

  // Optional Hospital Cross on Civic Medical Buildings
  if (b.style === 'HOSPITAL_CIVIC') {
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 1.5, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xdc2626, emissiveIntensity: 0.85 })
    );
    crossV.position.set(0, Math.min(4.2, bh * 0.6), bd * 0.45);
    const crossH = crossV.clone();
    crossH.scale.set(3.2, 0.28, 1);
    grp.add(crossV, crossH);
  }

  // Optional Helipad & Neon Sign
  if (b.hasHelipad) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.3, 24).rotateX(-Math.PI / 2), mats.helipadMat);
    ring.position.set(0, topRoofY + 0.08, 0);
    grp.add(ring);
  }
  if (b.neonSign) {
    const neonBar = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.48, 0.44, 0.22),
      new THREE.MeshStandardMaterial({
        color: b.accentColor,
        emissive: b.accentColor,
        emissiveIntensity: 0.75,
      })
    );
    neonBar.position.set(0, Math.min(3.6, topRoofY * 0.65), bd * 0.47 + 0.14);
    grp.add(neonBar);
  }

  return grp;
}

export function createCoastalProps(scene: THREE.Scene, isSoftwareGl: boolean): { beaconBeam: THREE.Mesh } {
  // 1. Offshore Coastal Lighthouse at Southeast Island (col 24.8, row 15.2 -> 317.4m, 194.5m)
  const lx = 24.8 * 12.8;
  const lz = 15.2 * 12.8;
  const lh = new THREE.Group();
  lh.position.set(lx, 1.1, lz);

  const towerBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.9, 10.5, 14),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
  );
  towerBase.position.y = 5.25;
  towerBase.castShadow = !isSoftwareGl;

  const redBand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.68, 3.2, 14),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
  );
  redBand.position.y = 5.4;

  const lanternRoom = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 1.6, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.8 })
  );
  lanternRoom.position.y = 11.2;

  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.4, 12), MAT_DARK_TRIM);
  cap.position.y = 12.6;

  // Rotating lighthouse light cone
  const beaconBeam = new THREE.Mesh(
    new THREE.ConeGeometry(5.5, 28, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  beaconBeam.rotation.z = Math.PI / 2;
  beaconBeam.position.set(14, 11.2, 0);
  const beamPivot = new THREE.Group();
  beamPivot.add(beaconBeam);

  lh.add(towerBase, redBand, lanternRoom, cap, beamPivot);
  scene.add(lh);

  return { beaconBeam: beamPivot as unknown as THREE.Mesh };
}
