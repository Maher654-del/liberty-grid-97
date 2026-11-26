import * as THREE from 'three';
import { VehicleKind } from '../game/types';

export interface VehicleRig {
  root: THREE.Group;
  tiltGroup: THREE.Group;
  bodyPaintMat: THREE.MeshPhysicalMaterial;
  wheels: THREE.Group[];
  frontWheelSteerPivots: THREE.Group[];
  handleSteerPivot?: THREE.Group;
  crankGroup?: THREE.Group;
  propellerGroup?: THREE.Group;
  brakeLightsMat: THREE.MeshStandardMaterial;
  headLightsMat: THREE.MeshStandardMaterial;
  sirenLeftMat?: THREE.MeshStandardMaterial;
  sirenRightMat?: THREE.MeshStandardMaterial;
  driverSeatOffset: THREE.Vector3;
  currentColor: string;
}

const MAT_TIRE = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.88, metalness: 0.04 });
const MAT_RIM = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.20, metalness: 0.92 });
const MAT_RIM_GOLD = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.24, metalness: 0.88 });
const MAT_HUB_DARK = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55, metalness: 0.6 });
const MAT_GLASS = new THREE.MeshPhysicalMaterial({
  color: 0x7fb4dc,
  roughness: 0.04,
  metalness: 0.14,
  clearcoat: 1.0,
  clearcoatRoughness: 0.03,
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const MAT_TRIM = new THREE.MeshStandardMaterial({ color: 0x16171b, roughness: 0.60, metalness: 0.25 });
const MAT_GRILLE = new THREE.MeshStandardMaterial({ color: 0x0d0e11, roughness: 0.72, metalness: 0.4 });
const MAT_CHROME = new THREE.MeshStandardMaterial({ color: 0xe4e4e7, roughness: 0.14, metalness: 0.96 });
const MAT_INTERIOR_TAN = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.72 });
const MAT_INTERIOR_DARK = new THREE.MeshStandardMaterial({ color: 0x1f2128, roughness: 0.78 });
const MAT_WOOD_CRATE = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.86 });
const MAT_RED_CROSS = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
const MAT_CARBON = new THREE.MeshStandardMaterial({ color: 0x18191e, roughness: 0.34, metalness: 0.45 });
const MAT_WHITE_PAINT = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.12 });
const MAT_YELLOW_ACCENT = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.26, metalness: 0.15 });
const MAT_BUCKET_STEEL = new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.48, metalness: 0.72 });
const MAT_NEON_CYAN = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.9, roughness: 0.2 });
const MAT_NEON_PINK = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 1.8, roughness: 0.2 });
const MAT_NEON_GOLD = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.8, roughness: 0.2 });

function makeTireGeo(widthHalf = 0.115, outerR = 0.365, innerR = 0.21): THREE.LatheGeometry {
  const midR = (outerR + innerR) * 0.56;
  const wallR = outerR - 0.02;
  const pts = [
    new THREE.Vector2(innerR, -widthHalf),
    new THREE.Vector2(midR, -widthHalf * 1.11),
    new THREE.Vector2(wallR, -widthHalf * 1.02),
    new THREE.Vector2(outerR, -widthHalf * 0.65),
    new THREE.Vector2(outerR, widthHalf * 0.65),
    new THREE.Vector2(wallR, widthHalf * 1.02),
    new THREE.Vector2(midR, widthHalf * 1.11),
    new THREE.Vector2(innerR, widthHalf),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.rotateZ(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

const TIRE_GEO = makeTireGeo(0.115, 0.365, 0.21);
const TIRE_BIKE_GEO = makeTireGeo(0.068, 0.33, 0.20);
const TIRE_BICYCLE_GEO = new THREE.TorusGeometry(0.32, 0.026, 10, 28);
TIRE_BICYCLE_GEO.rotateY(Math.PI / 2);
const BICYCLE_RIM_GEO = new THREE.TorusGeometry(0.295, 0.012, 8, 28);
BICYCLE_RIM_GEO.rotateY(Math.PI / 2);
const BICYCLE_SPOKE_GEO = new THREE.CylinderGeometry(0.004, 0.004, 0.58, 4);

const WHEEL_WELL_GEO = new THREE.CylinderGeometry(0.41, 0.41, 0.28, 16, 1, false, 0, Math.PI);
WHEEL_WELL_GEO.rotateZ(Math.PI / 2);
const RIM_RING_GEO = new THREE.TorusGeometry(0.195, 0.022, 8, 18);
RIM_RING_GEO.rotateY(Math.PI / 2);
const RIM_SPOKE_GEO = new THREE.BoxGeometry(0.03, 0.36, 0.042);
const RIM_HUB_GEO = new THREE.CylinderGeometry(0.055, 0.055, 0.22, 12);
RIM_HUB_GEO.rotateZ(Math.PI / 2);

function makeWheel(
  scale = 1,
  style: 'CAR' | 'OFFROAD' | 'SUPERCAR' | 'BIKE' | 'CRUISER' | 'SCOOTER' | 'BICYCLE' = 'CAR'
): { steerPivot: THREE.Group; spinGroup: THREE.Group } {
  const steerPivot = new THREE.Group();
  const spinGroup = new THREE.Group();
  spinGroup.scale.setScalar(scale);

  if (style === 'BICYCLE') {
    const tire = new THREE.Mesh(TIRE_BICYCLE_GEO, MAT_TIRE);
    tire.castShadow = true;
    const rim = new THREE.Mesh(BICYCLE_RIM_GEO, MAT_CHROME);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.08, 10), MAT_CHROME);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(tire, rim, hub);
    for (let s = 0; s < 8; s++) {
      const sp = new THREE.Mesh(BICYCLE_SPOKE_GEO, MAT_CHROME);
      sp.rotation.x = (s / 8) * Math.PI;
      spinGroup.add(sp);
    }
    steerPivot.add(spinGroup);
    return { steerPivot, spinGroup };
  }

  if (style === 'BIKE' || style === 'CRUISER' || style === 'SCOOTER') {
    const tire = new THREE.Mesh(TIRE_BIKE_GEO, MAT_TIRE);
    if (style === 'CRUISER') tire.scale.set(1.35, 1.0, 1.0);
    if (style === 'SCOOTER') tire.scale.set(1.1, 0.68, 0.68);
    tire.castShadow = true;
    const rimMat = style === 'CRUISER' ? MAT_CHROME : MAT_RIM;
    const outerRim = new THREE.Mesh(RIM_RING_GEO, rimMat);
    outerRim.scale.set(0.65, style === 'SCOOTER' ? 0.68 : 0.94, style === 'SCOOTER' ? 0.68 : 0.94);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 10), MAT_HUB_DARK);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(tire, outerRim, hub);
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(RIM_SPOKE_GEO, rimMat);
      sp.scale.set(0.7, style === 'SCOOTER' ? 0.68 : 0.92, 0.75);
      sp.rotation.x = (s / 5) * Math.PI;
      spinGroup.add(sp);
    }
    steerPivot.add(spinGroup);
    return { steerPivot, spinGroup };
  }

  const tire = new THREE.Mesh(TIRE_GEO, MAT_TIRE);
  if (style === 'OFFROAD') tire.scale.set(1.22, 1.08, 1.08);
  tire.castShadow = true;

  const rimMat = style === 'SUPERCAR' ? MAT_RIM_GOLD : MAT_RIM;
  const rotor = new THREE.Mesh(RIM_HUB_GEO, MAT_HUB_DARK);
  const outerRim = new THREE.Mesh(RIM_RING_GEO, rimMat);
  outerRim.position.x = style === 'OFFROAD' ? 0.115 : 0.095;
  const outerRimIn = outerRim.clone();
  outerRimIn.position.x = -outerRim.position.x;
  spinGroup.add(tire, rotor, outerRim, outerRimIn);

  const spokeCount = style === 'SUPERCAR' ? 7 : 5;
  for (let s = 0; s < spokeCount; s++) {
    const spoke = new THREE.Mesh(RIM_SPOKE_GEO, rimMat);
    spoke.rotation.x = (s / spokeCount) * Math.PI;
    spoke.position.x = outerRim.position.x + 0.01;
    spinGroup.add(spoke);
    const spokeIn = spoke.clone();
    spokeIn.position.x = -spoke.position.x;
    spinGroup.add(spokeIn);
  }

  steerPivot.add(spinGroup);
  return { steerPivot, spinGroup };
}

type CarBodyProfile =
  | 'SEDAN'
  | 'HATCHBACK'
  | 'SUV'
  | 'PICKUP'
  | 'SPORTS'
  | 'SUPERCAR'
  | 'MUSCLE'
  | 'LUXURY'
  | 'CONVERTIBLE'
  | 'JEEP'
  | 'VAN'
  | 'BUS'
  | 'FIRETRUCK'
  | 'TRUCK_CAB';

function makeCurvedCarBodyGeo(
  bodyL: number,
  bodyW: number,
  style: CarBodyProfile,
  isSolidRearBoxVan = false
): THREE.BufferGeometry {
  const halfL = bodyL / 2;
  const wzF = style === 'BUS' || style === 'FIRETRUCK' ? bodyL * 0.33 : bodyL * 0.31;
  const wzR = -bodyL * 0.31;
  const archR = style === 'TRUCK_CAB' || style === 'BUS' || style === 'FIRETRUCK' || style === 'JEEP' || style === 'SUV' ? 0.47 : 0.42;
  const groundY = style === 'JEEP' || style === 'SUV' || style === 'PICKUP' ? 0.34 : 0.24;

  const shape = new THREE.Shape();

  if (style === 'BUS') {
    // Extrude lower bus hull up to passenger window beltline (1.36m); greenhouse sits open above
    shape.moveTo(halfL - 0.10, 0.28);
    shape.quadraticCurveTo(halfL + 0.08, 0.72, halfL - 0.04, 1.36);
    shape.lineTo(-halfL + 0.04, 1.36);
    shape.lineTo(-halfL - 0.02, 0.34);
  } else if (style === 'FIRETRUCK') {
    // Open front crew cab below beltline (1.44m) + taller rear equipment/pump locker deck (1.60m)
    shape.moveTo(halfL - 0.08, 0.30);
    shape.quadraticCurveTo(halfL + 0.06, 0.85, halfL - 0.06, 1.44);
    shape.lineTo(halfL - 1.98, 1.44);
    shape.lineTo(halfL - 2.04, 1.60);
    shape.lineTo(-halfL + 0.08, 1.60);
    shape.lineTo(-halfL, 0.34);
  } else if (style === 'VAN') {
    shape.moveTo(halfL - 0.12, 0.26);
    shape.quadraticCurveTo(halfL + 0.06, 0.56, halfL - 0.16, 0.96);
    if (isSolidRearBoxVan) {
      // Solid utility/ambulance rear bay behind cab + open hollow front cockpit
      shape.lineTo(halfL - 1.54, 0.96);
      shape.lineTo(halfL - 1.60, 1.66);
      shape.lineTo(-halfL + 0.22, 1.64);
      shape.quadraticCurveTo(-halfL + 0.02, 1.60, -halfL, 1.32);
    } else {
      // Minivan with full wraparound passenger glass above beltline
      shape.lineTo(-halfL + 0.06, 1.00);
    }
    shape.lineTo(-halfL - 0.03, 0.34);
  } else if (style === 'TRUCK_CAB') {
    // Lower tractor cab up to door beltline (1.08m); windshield & side glass frame sit open above
    shape.moveTo(halfL - 0.08, 0.30);
    shape.quadraticCurveTo(halfL + 0.05, 0.65, halfL - 0.08, 1.04);
    shape.lineTo(halfL - 0.68, 1.08);
    shape.lineTo(halfL - 1.82, 1.08);
    shape.lineTo(halfL - 1.82, 0.34);
  } else if (style === 'PICKUP') {
    // Open lower body + pickup bed wall up to 1.08m; cab greenhouse built above
    shape.moveTo(halfL - 0.10, groundY);
    shape.quadraticCurveTo(halfL + 0.08, 0.64, halfL - 0.06, 1.02);
    shape.quadraticCurveTo(halfL * 0.58, 1.08, halfL * 0.24, 1.08);
    shape.lineTo(-halfL + 0.04, 1.02);
    shape.lineTo(-halfL, groundY);
  } else if (style === 'SUV') {
    shape.moveTo(halfL - 0.10, groundY);
    shape.quadraticCurveTo(halfL + 0.08, 0.68, halfL - 0.08, 1.04);
    shape.quadraticCurveTo(halfL * 0.60, 1.10, halfL * 0.22, 1.12);
    shape.lineTo(-halfL + 0.04, 1.12);
    shape.lineTo(-halfL, 0.86);
    shape.lineTo(-halfL + 0.04, groundY);
  } else if (style === 'HATCHBACK') {
    shape.moveTo(halfL - 0.08, 0.24);
    shape.quadraticCurveTo(halfL + 0.08, 0.48, halfL - 0.06, 0.78);
    shape.quadraticCurveTo(halfL * 0.56, 0.84, halfL * 0.24, 0.86);
    shape.lineTo(-halfL * 0.88, 0.86);
    shape.lineTo(-halfL, 0.54);
    shape.lineTo(-halfL + 0.08, 0.24);
  } else if (style === 'SUPERCAR') {
    // Low Lamborghini-style aggressive wedge nose + carved open cockpit beltline + sculpted rear engine deck
    shape.moveTo(halfL - 0.04, 0.20);
    shape.quadraticCurveTo(halfL + 0.14, 0.34, halfL - 0.10, 0.54);
    shape.lineTo(halfL * 0.28, 0.72);
    shape.lineTo(-halfL * 0.56, 0.72);
    shape.lineTo(-halfL * 0.88, 0.78);
    shape.lineTo(-halfL + 0.02, 0.50);
    shape.lineTo(-halfL + 0.08, 0.20);
  } else if (style === 'CONVERTIBLE') {
    shape.moveTo(halfL - 0.10, 0.24);
    shape.quadraticCurveTo(halfL + 0.08, 0.50, halfL - 0.06, 0.78);
    shape.quadraticCurveTo(halfL * 0.58, 0.84, halfL * 0.20, 0.86);
    shape.lineTo(-halfL * 0.60, 0.84);
    shape.lineTo(-halfL * 0.86, 0.88);
    shape.quadraticCurveTo(-halfL + 0.02, 0.68, -halfL + 0.08, 0.24);
  } else if (style === 'JEEP') {
    shape.moveTo(halfL - 0.06, groundY);
    shape.lineTo(halfL + 0.02, 0.88);
    shape.lineTo(halfL * 0.34, 0.96);
    shape.lineTo(halfL * 0.22, 1.02);
    shape.lineTo(-halfL * 0.78, 1.00);
    shape.lineTo(-halfL, 0.84);
    shape.lineTo(-halfL + 0.04, groundY);
  } else {
    // SEDAN / SPORTS / MUSCLE / LUXURY lower hull carved cleanly at door beltline
    const hoodH = style === 'SPORTS' ? 0.74 : style === 'MUSCLE' ? 0.86 : style === 'LUXURY' ? 0.84 : 0.82;
    const beltY = style === 'SPORTS' ? 0.78 : style === 'MUSCLE' ? 0.88 : style === 'LUXURY' ? 0.86 : 0.84;
    const trunkH = style === 'MUSCLE' ? 0.90 : 0.86;

    shape.moveTo(halfL - 0.10, 0.24);
    shape.quadraticCurveTo(halfL + 0.08, 0.50, halfL - 0.06, hoodH - 0.06);
    shape.quadraticCurveTo(halfL * 0.60, hoodH + 0.03, halfL * 0.22, beltY);
    shape.lineTo(-halfL * 0.68, beltY);
    shape.lineTo(-halfL * 0.76, trunkH);
    shape.quadraticCurveTo(-halfL * 0.96, trunkH - 0.02, -halfL + 0.02, 0.68);
    shape.quadraticCurveTo(-halfL - 0.04, 0.36, -halfL + 0.10, 0.24);
  }

  if (style !== 'TRUCK_CAB') {
    shape.lineTo(wzR - archR, groundY);
    shape.absarc(wzR, groundY + 0.10, archR, Math.PI * 1.06, -0.06, true);
  }
  shape.lineTo(wzF - archR, groundY);
  shape.absarc(wzF, groundY + 0.10, archR, Math.PI * 1.06, -0.06, true);
  shape.closePath();

  const bevelSize = style === 'SUPERCAR' ? 0.11 : 0.14;
  const extrudeDepth = Math.max(0.4, bodyW - bevelSize * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize: 0.09,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geo.translate(0, 0, -extrudeDepth / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

interface CabinSpec {
  beltY: number;
  trunkBeltY: number;
  roofH: number;
  hoodEndZ: number;
  frontRoofZ: number;
  rearRoofZ: number;
  trunkStartZ: number;
  cabinW: number;
  seatY: number;
  driverX: number;
  driverZ: number;
  wheelY: number;
  wheelZ: number;
  hasRearGlass: boolean;
  hasMiddlePillar: boolean;
  busSeats?: number;
}

function addHollowCabinAndGlass(
  tiltGroup: THREE.Group,
  spec: CabinSpec,
  bodyPaintMat: THREE.Material,
  seatMat: THREE.Material = MAT_INTERIOR_DARK
): void {
  const {
    beltY,
    trunkBeltY,
    roofH,
    hoodEndZ,
    frontRoofZ,
    rearRoofZ,
    trunkStartZ,
    cabinW,
    seatY,
    driverX,
    driverZ,
    wheelY,
    wheelZ,
    hasRearGlass,
    hasMiddlePillar,
    busSeats,
  } = spec;

  const halfW = cabinW / 2;
  const cabCenterZ = (hoodEndZ + trunkStartZ) * 0.5;
  const cabLen = Math.max(1.0, hoodEndZ - trunkStartZ);

  // Dark recessed cabin interior floor + dashboard + center console
  const floorTub = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.94, 0.08, cabLen * 0.92), MAT_INTERIOR_DARK);
  floorTub.position.set(0, seatY - 0.14, cabCenterZ);
  tiltGroup.add(floorTub);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.90, 0.22, 0.36), MAT_INTERIOR_DARK);
  dash.position.set(0, beltY - 0.06, hoodEndZ - 0.18);
  tiltGroup.add(dash);

  // Tilted steering wheel & column on left driver side
  const steerGroup = new THREE.Group();
  steerGroup.position.set(driverX, wheelY, wheelZ);
  steerGroup.rotation.x = 0.42;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.019, 8, 16), MAT_TRIM);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 8), MAT_TRIM);
  wheelHub.rotation.x = Math.PI / 2;
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.24, 6), MAT_TRIM);
  steerCol.rotation.x = Math.PI / 2;
  steerCol.position.z = 0.12;
  steerGroup.add(wheelRim, wheelHub, steerCol);
  tiltGroup.add(steerGroup);

  // Driver & Passenger front bucket seats
  for (const side of [-1, 1]) {
    const sx = side < 0 ? driverX : -driverX;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.44), seatMat);
    cushion.position.set(sx, seatY + 0.03, driverZ + 0.02);
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.48, 0.10), seatMat);
    backrest.position.set(sx, seatY + 0.26, driverZ - 0.19);
    backrest.rotation.x = -0.18;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.08), seatMat);
    headrest.position.set(sx, seatY + 0.54, driverZ - 0.24);
    tiltGroup.add(cushion, backrest, headrest);
  }

  // Optional rear bench or bus passenger rows visible through side windows
  if (busSeats && busSeats > 0) {
    for (let r = 0; r < busSeats; r++) {
      const bz = driverZ - 0.95 - r * 0.88;
      if (bz < trunkStartZ + 0.35) break;
      for (const side of [-1, 1]) {
        const sBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.10, 0.38), seatMat);
        sBase.position.set(side * (halfW - 0.46), seatY + 0.02, bz);
        const sBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.09), seatMat);
        sBack.position.set(side * (halfW - 0.46), seatY + 0.25, bz - 0.16);
        tiltGroup.add(sBase, sBack);
      }
    }
  } else if (cabLen > 1.75) {
    const rearBench = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.78, 0.12, 0.40), seatMat);
    rearBench.position.set(0, seatY + 0.02, driverZ - 0.78);
    const rearBack = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.78, 0.40, 0.10), seatMat);
    rearBack.position.set(0, seatY + 0.24, driverZ - 0.96);
    rearBack.rotation.x = -0.15;
    tiltGroup.add(rearBench, rearBack);
  }

  // Roof cap
  const roofLen = Math.max(0.45, frontRoofZ - rearRoofZ);
  const roofCenterZ = (frontRoofZ + rearRoofZ) * 0.5;
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(cabinW * 0.96, 0.07, roofLen + 0.06), bodyPaintMat);
  roofCap.position.set(0, roofH, roofCenterZ);
  roofCap.castShadow = true;
  tiltGroup.add(roofCap);

  // Helper to place angled corner/side pillars & glass panes between two (y, z) edges
  const addSpan = (
    xPos: number,
    widthX: number,
    thick: number,
    z0: number,
    y0: number,
    z1: number,
    y1: number,
    mat: THREE.Material
  ) => {
    const dz = z1 - z0;
    const dy = y1 - y0;
    const len = Math.hypot(dz, dy);
    if (len < 0.05) return;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(widthX, len, thick), mat);
    mesh.position.set(xPos, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    mesh.rotation.x = Math.atan2(dz, dy);
    tiltGroup.add(mesh);
  };

  // A-pillars & B-pillars & C-pillars on left/right sides + transparent side window glass
  const glassH = Math.max(0.28, roofH - beltY - 0.04);
  const sideGlassLen = Math.max(0.4, hoodEndZ - trunkStartZ - 0.18);
  const sideGlassCenterZ = (hoodEndZ + trunkStartZ) * 0.5;

  for (const side of [-1, 1]) {
    const px = side * (halfW - 0.04);
    // A-pillar
    addSpan(px, 0.065, 0.065, hoodEndZ, beltY, frontRoofZ, roofH, bodyPaintMat);
    // C-pillar (or rear corner pillar)
    addSpan(px, 0.075, 0.075, trunkStartZ, trunkBeltY, rearRoofZ, roofH, bodyPaintMat);

    // Optional B-pillar (slender dark trim divider between front/rear door glass)
    if (hasMiddlePillar) {
      const bZ = driverZ - 0.28;
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.055, glassH, 0.07), MAT_TRIM);
      bPillar.position.set(px, beltY + glassH * 0.5, bZ);
      tiltGroup.add(bPillar);
    }

    // Clear transparent side window glass pane
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.022, glassH * 0.92, sideGlassLen), MAT_GLASS);
    sideWin.position.set(side * (halfW - 0.05), beltY + glassH * 0.48, sideGlassCenterZ);
    tiltGroup.add(sideWin);
  }

  // Front windshield glass pane (angled flush between hood cowl and front roof edge)
  addSpan(0, cabinW - 0.12, 0.024, hoodEndZ - 0.02, beltY + 0.02, frontRoofZ + 0.01, roofH - 0.02, MAT_GLASS);

  // Rear window glass pane
  if (hasRearGlass) {
    addSpan(0, cabinW - 0.14, 0.024, trunkStartZ + 0.02, trunkBeltY + 0.02, rearRoofZ - 0.01, roofH - 0.02, MAT_GLASS);
  }
}

function buildTwoWheelerRig(
  kind: VehicleKind,
  tiltGroup: THREE.Group,
  bodyPaintMat: THREE.MeshPhysicalMaterial,
  headLightsMat: THREE.MeshStandardMaterial,
  brakeLightsMat: THREE.MeshStandardMaterial,
  wheels: THREE.Group[],
  frontWheelSteerPivots: THREE.Group[]
): { handleSteerPivot: THREE.Group; crankGroup?: THREE.Group } {
  const handleSteerPivot = new THREE.Group();
  let crankGroup: THREE.Group | undefined;

  if (kind === 'BICYCLE') {
    handleSteerPivot.position.set(0, 0.34, 0.55);
    tiltGroup.add(handleSteerPivot);

    // Thin tubular diamond frame
    const tubeGeo = (r: number, len: number) => new THREE.CylinderGeometry(r, r, len, 8);
    const frameParts: Array<[number, number, number, number, number]> = [
      [0, 0.68, 0.04, Math.PI / 2 - 0.08, 0.78], // top tube
      [0, 0.50, 0.14, Math.PI / 4 + 0.15, 0.78], // down tube
      [0, 0.52, -0.22, -0.24, 0.58], // seat tube
      [0, 0.36, -0.34, Math.PI / 2, 0.44], // chain stay
      [0, 0.54, -0.36, -0.78, 0.54], // seat stay
    ];
    for (const [x, y, z, rx, len] of frameParts) {
      const m = new THREE.Mesh(tubeGeo(0.017, len), bodyPaintMat);
      m.position.set(x, y, z);
      m.rotation.x = rx;
      m.castShadow = true;
      tiltGroup.add(m);
    }

    // Saddle
    const saddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.14, 4, 8), MAT_TRIM);
    saddle.rotation.x = Math.PI / 2;
    saddle.scale.set(1.2, 1, 0.55);
    saddle.position.set(0, 0.82, -0.27);
    tiltGroup.add(saddle);

    // Steering fork + stem + handlebars + front LED light + front wheel
    const stem = new THREE.Mesh(tubeGeo(0.018, 0.54), MAT_CHROME);
    stem.position.set(0, 0.30, -0.06);
    stem.rotation.x = -0.22;
    const hbar = new THREE.Mesh(tubeGeo(0.014, 0.56), MAT_CHROME);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 0.56, -0.10);
    const gripL = new THREE.Mesh(tubeGeo(0.019, 0.11), MAT_TRIM);
    gripL.rotation.z = Math.PI / 2;
    gripL.position.set(-0.24, 0.56, -0.10);
    const gripR = gripL.clone();
    gripR.position.x = 0.24;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 8), headLightsMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0, 0.50, -0.06);
    handleSteerPivot.add(stem, hbar, gripL, gripR, lamp);

    const fw = makeWheel(1.0, 'BICYCLE');
    fw.steerPivot.position.set(0, 0, 0);
    handleSteerPivot.add(fw.steerPivot);
    wheels.push(fw.spinGroup);
    frontWheelSteerPivots.push(handleSteerPivot);

    const rw = makeWheel(1.0, 'BICYCLE');
    rw.steerPivot.position.set(0, 0.34, -0.56);
    tiltGroup.add(rw.steerPivot);
    wheels.push(rw.spinGroup);

    // Animated Crankset + Pedals
    crankGroup = new THREE.Group();
    crankGroup.position.set(0, 0.34, -0.15);
    const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 16), MAT_CHROME);
    sprocket.rotation.z = Math.PI / 2;
    sprocket.position.x = 0.035;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.15, 0.022), MAT_CHROME);
    armL.position.set(-0.045, 0.075, 0);
    const pedL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.048), MAT_TRIM);
    pedL.position.set(-0.085, 0.145, 0);
    const armR = armL.clone();
    armR.position.set(0.045, -0.075, 0);
    const pedR = pedL.clone();
    pedR.position.set(0.085, -0.145, 0);
    crankGroup.add(sprocket, armL, pedL, armR, pedR);
    tiltGroup.add(crankGroup);

    const rearRefl = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.02), brakeLightsMat);
    rearRefl.position.set(0, 0.74, -0.36);
    tiltGroup.add(rearRefl);

    return { handleSteerPivot, crankGroup };
  }

  if (kind === 'SCOOTER') {
    handleSteerPivot.position.set(0, 0.25, 0.56);
    tiltGroup.add(handleSteerPivot);

    // Vespa-style curved front apron + flat floorboard + rounded rear cowl
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.62, 14, 1, false, -0.8, 1.6), bodyPaintMat);
    shield.position.set(0, 0.56, 0.42);
    shield.rotation.x = -0.18;
    shield.castShadow = true;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.56), MAT_TRIM);
    deck.position.set(0, 0.26, 0.05);
    const rearPod = new THREE.Mesh(new THREE.CapsuleGeometry(0.20, 0.42, 6, 12), bodyPaintMat);
    rearPod.rotation.x = Math.PI / 2;
    rearPod.scale.set(1.05, 1.0, 0.92);
    rearPod.position.set(0, 0.46, -0.35);
    rearPod.castShadow = true;
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.38, 5, 10), MAT_INTERIOR_TAN);
    seat.rotation.x = Math.PI / 2;
    seat.position.set(0, 0.69, -0.28);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.04), brakeLightsMat);
    tl.position.set(0, 0.56, -0.74);
    tiltGroup.add(shield, deck, rearPod, seat, tl);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.62, 8), MAT_CHROME);
    stem.position.set(0, 0.34, -0.06);
    stem.rotation.x = -0.22;
    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.58, 10), MAT_CHROME);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 0.66, -0.10);
    const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), headLightsMat);
    headlight.position.set(0, 0.66, -0.01);
    handleSteerPivot.add(stem, hbar, headlight);

    const fw = makeWheel(0.95, 'SCOOTER');
    handleSteerPivot.add(fw.steerPivot);
    wheels.push(fw.spinGroup);
    frontWheelSteerPivots.push(handleSteerPivot);

    const rw = makeWheel(0.95, 'SCOOTER');
    rw.steerPivot.position.set(0, 0.25, -0.52);
    tiltGroup.add(rw.steerPivot);
    wheels.push(rw.spinGroup);

    return { handleSteerPivot };
  }

  if (kind === 'CRUISER_BIKE') {
    handleSteerPivot.position.set(0, 0.35, 0.82);
    tiltGroup.add(handleSteerPivot);

    // Long low Harley-style frame, V-twin chrome engine, teardrop tank, twin chrome exhausts & leather saddlebags
    const chassis = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1.15, 6, 10), MAT_TRIM);
    chassis.rotation.x = Math.PI / 2;
    chassis.position.set(0, 0.44, -0.05);
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.30, 10), MAT_CHROME);
    engine.rotation.z = Math.PI / 2;
    engine.position.set(0, 0.46, 0.08);
    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), bodyPaintMat);
    tank.scale.set(0.92, 0.72, 1.55);
    tank.position.set(0, 0.74, 0.26);
    tank.castShadow = true;
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.40, 5, 10), MAT_INTERIOR_DARK);
    seat.rotation.x = Math.PI / 2;
    seat.position.set(0, 0.62, -0.32);

    for (const side of [-1, 1]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.040, 1.12, 10), MAT_CHROME);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(side * 0.16, 0.31, -0.30);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.36), MAT_INTERIOR_TAN);
      bag.position.set(side * 0.21, 0.50, -0.58);
      tiltGroup.add(pipe, bag);
    }
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.04), brakeLightsMat);
    tl.position.set(0, 0.56, -0.96);
    tiltGroup.add(chassis, engine, tank, seat, tl);

    // Raked chrome fork & wide cruiser handlebars
    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.74, 8), MAT_CHROME);
    forkL.position.set(-0.10, 0.32, -0.14);
    forkL.rotation.x = -0.44;
    const forkR = forkL.clone();
    forkR.position.x = 0.10;
    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.86, 10), MAT_CHROME);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 0.70, -0.28);
    const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), headLightsMat);
    headlight.position.set(0, 0.58, -0.06);
    handleSteerPivot.add(forkL, forkR, hbar, headlight);

    const fw = makeWheel(1.0, 'CRUISER');
    handleSteerPivot.add(fw.steerPivot);
    wheels.push(fw.spinGroup);
    frontWheelSteerPivots.push(handleSteerPivot);

    const rw = makeWheel(1.04, 'CRUISER');
    rw.steerPivot.position.set(0, 0.35, -0.78);
    tiltGroup.add(rw.steerPivot);
    wheels.push(rw.spinGroup);

    return { handleSteerPivot };
  }

  if (kind === 'DIRT_BIKE') {
    handleSteerPivot.position.set(0, 0.38, 0.76);
    tiltGroup.add(handleSteerPivot);

    // High-clearance motocross frame, narrow bench seat, upswept muffler
    const frame = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 1.05, 6, 10), bodyPaintMat);
    frame.rotation.x = Math.PI / 2 - 0.08;
    frame.position.set(0, 0.66, 0);
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.30), MAT_HUB_DARK);
    engine.position.set(0, 0.50, 0.06);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.78), MAT_TRIM);
    seat.position.set(0, 0.86, -0.18);
    const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.42), bodyPaintMat);
    rearFender.rotation.x = 0.26;
    rearFender.position.set(0, 0.84, -0.68);
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.030, 0.58, 8), MAT_CHROME);
    muffler.rotation.x = Math.PI / 2 + 0.18;
    muffler.position.set(0.12, 0.70, -0.52);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.04), brakeLightsMat);
    tl.position.set(0, 0.86, -0.88);
    tiltGroup.add(frame, engine, seat, rearFender, muffler, tl);

    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.74, 8), MAT_RIM_GOLD);
    forkL.position.set(-0.09, 0.34, -0.10);
    forkL.rotation.x = -0.32;
    const forkR = forkL.clone();
    forkR.position.x = 0.09;
    const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.38), bodyPaintMat);
    frontFender.rotation.x = -0.12;
    frontFender.position.set(0, 0.42, 0.04);
    const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 8), MAT_TRIM);
    hbar.rotation.z = Math.PI / 2;
    hbar.position.set(0, 0.72, -0.20);
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.05), headLightsMat);
    headlight.position.set(0, 0.56, -0.02);
    handleSteerPivot.add(forkL, forkR, frontFender, hbar, headlight);

    const fw = makeWheel(1.02, 'BIKE');
    handleSteerPivot.add(fw.steerPivot);
    wheels.push(fw.spinGroup);
    frontWheelSteerPivots.push(handleSteerPivot);

    const rw = makeWheel(1.02, 'BIKE');
    rw.steerPivot.position.set(0, 0.37, -0.74);
    tiltGroup.add(rw.steerPivot);
    wheels.push(rw.spinGroup);

    return { handleSteerPivot };
  }

  // SPORTS_BIKE / MOTO (Hayabusa aerodynamic fairing style)
  handleSteerPivot.position.set(0, 0.34, 0.76);
  tiltGroup.add(handleSteerPivot);

  const frame = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 1.15, 6, 12), bodyPaintMat);
  frame.rotation.x = Math.PI / 2;
  frame.position.set(0, 0.58, 0);
  frame.castShadow = true;

  const frontCowl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), bodyPaintMat);
  frontCowl.scale.set(0.95, 0.85, 1.6);
  frontCowl.position.set(0, 0.76, 0.48);

  const windscreen = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), MAT_GLASS);
  windscreen.scale.set(0.88, 0.62, 1.35);
  windscreen.position.set(0, 0.94, 0.45);

  const tank = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), bodyPaintMat);
  tank.scale.set(0.92, 0.68, 1.35);
  tank.position.set(0, 0.84, 0.14);

  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.44, 5, 10), MAT_TRIM);
  seat.rotation.x = Math.PI / 2;
  seat.position.set(0, 0.78, -0.34);

  for (const side of [-1, 1]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.52, 10), MAT_CHROME);
    can.rotation.x = Math.PI / 2 + 0.12;
    can.position.set(side * 0.15, 0.45, -0.52);
    tiltGroup.add(can);
  }
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.04), brakeLightsMat);
  tl.position.set(0, 0.76, -0.84);
  tiltGroup.add(frame, frontCowl, windscreen, tank, seat, tl);

  const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.64, 8), MAT_CHROME);
  forkL.position.set(-0.09, 0.30, -0.10);
  forkL.rotation.x = -0.34;
  const forkR = forkL.clone();
  forkR.position.x = 0.09;
  const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.66, 10), MAT_CHROME);
  hbar.rotation.z = Math.PI / 2;
  hbar.position.set(0, 0.64, -0.20);
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), headLightsMat);
  headlight.position.set(0, 0.50, 0.02);
  handleSteerPivot.add(forkL, forkR, hbar, headlight);

  const fw = makeWheel(0.96, 'BIKE');
  handleSteerPivot.add(fw.steerPivot);
  wheels.push(fw.spinGroup);
  frontWheelSteerPivots.push(handleSteerPivot);

  const rw = makeWheel(1.0, 'BIKE');
  rw.steerPivot.position.set(0, 0.35, -0.74);
  tiltGroup.add(rw.steerPivot);
  wheels.push(rw.spinGroup);

  return { handleSteerPivot };
}

export function createVehicleRig(kind: VehicleKind, colorHex: string): VehicleRig {
  const root = new THREE.Group();
  const tiltGroup = new THREE.Group();
  root.add(tiltGroup);

  const isLuxury = kind === 'LUXURY';
  const isFuturisticCar = kind === 'CYBER_HYPER' || kind === 'HOVER_INTERCEPTOR' || kind === 'PLASMA_RACER';
  const isQuantumTruck = kind === 'QUANTUM_TRUCK';
  const isArcadeRacer = kind === 'TURBO_RACER' || kind === 'STUNT_BUGGY' || kind === 'CLASSIC_RACER';
  const isSupercar = kind === 'SUPERCAR' || isArcadeRacer || isFuturisticCar;
  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: isLuxury || isSupercar ? 0.10 : 0.22,
    metalness: isFuturisticCar || isQuantumTruck ? 0.80 : isLuxury ? 0.72 : isArcadeRacer ? 0.42 : 0.52,
    clearcoat: 1.0,
    clearcoatRoughness: isLuxury || isSupercar ? 0.03 : 0.07,
  });

  const headLightsMat = new THREE.MeshStandardMaterial({
    color: isFuturisticCar || isQuantumTruck ? 0x67e8f9 : 0xfefce8,
    emissive: isFuturisticCar || isQuantumTruck ? 0x22d3ee : 0xfef08a,
    emissiveIntensity: isFuturisticCar || isQuantumTruck ? 1.4 : 0.5,
    roughness: 0.12,
  });

  const brakeLightsMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.22,
    roughness: 0.22,
  });

  const wheels: THREE.Group[] = [];
  const frontWheelSteerPivots: THREE.Group[] = [];

  if (
    kind === 'SPORTS_BIKE' ||
    kind === 'CRUISER_BIKE' ||
    kind === 'SCOOTER' ||
    kind === 'DIRT_BIKE' ||
    kind === 'MOTO' ||
    kind === 'BICYCLE'
  ) {
    const bikeHandles = buildTwoWheelerRig(
      kind,
      tiltGroup,
      bodyPaintMat,
      headLightsMat,
      brakeLightsMat,
      wheels,
      frontWheelSteerPivots
    );
    return {
      root,
      tiltGroup,
      bodyPaintMat,
      wheels,
      frontWheelSteerPivots,
      handleSteerPivot: bikeHandles.handleSteerPivot,
      crankGroup: bikeHandles.crankGroup,
      brakeLightsMat,
      headLightsMat,
      driverSeatOffset: new THREE.Vector3(0, 0, 0),
      currentColor: colorHex,
    };
  }

  // --- Dedicated Heavy Construction, Forklift & Semi-Truck Rigs ---
  if (kind === 'BULLDOZER') {
    const bodyL = 4.6;
    const bodyW = 2.38;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.85, 3.2), bodyPaintMat);
    chassis.position.set(0, 0.95, -0.35);
    chassis.castShadow = true;
    const engineHood = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.72, 1.55), bodyPaintMat);
    engineHood.position.set(0, 1.52, -1.25);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.62, 0.08), MAT_GRILLE);
    grille.position.set(0, 1.52, -2.04);

    // Hollow Bulldozer Cab (seat, steering wheel, corner pillars, clear transparent windows)
    const cabSeatBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.44), MAT_INTERIOR_DARK);
    cabSeatBase.position.set(0, 1.44, 0.02);
    const cabSeatBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.10), MAT_INTERIOR_DARK);
    cabSeatBack.position.set(0, 1.70, -0.18);
    const dozerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 6, 14), MAT_TRIM);
    dozerWheel.rotation.x = 0.48;
    dozerWheel.position.set(0, 1.78, 0.42);
    for (const sx of [-0.60, 0.60]) {
      for (const sz of [-0.42, 0.66]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.90, 0.07), MAT_TRIM);
        post.position.set(sx, 1.88, sz);
        tiltGroup.add(post);
      }
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.82, 1.02), MAT_GLASS);
      sideGlass.position.set(sx, 1.88, 0.12);
      tiltGroup.add(sideGlass);
    }
    const frontWin = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.82, 0.024), MAT_GLASS);
    frontWin.position.set(0, 1.88, 0.66);
    const backWin = frontWin.clone();
    backWin.position.z = -0.42;

    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 1.32), bodyPaintMat);
    cabRoof.position.set(0, 2.34, 0.12);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 10), MAT_NEON_GOLD);
    beacon.position.set(0, 2.46, 0.12);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 8), MAT_TRIM);
    pipe.position.set(0.45, 2.15, -1.2);
    tiltGroup.add(chassis, engineHood, grille, cabSeatBase, cabSeatBack, dozerWheel, frontWin, backWin, cabRoof, beacon, pipe);

    // Front Loader Lift Arms & Wide Steel Scoop Bucket
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 1.85), bodyPaintMat);
      arm.position.set(side * 0.82, 0.92, 1.25);
      arm.rotation.x = 0.28;
      tiltGroup.add(arm);
    }
    const bucketBack = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.82, 0.14), MAT_BUCKET_STEEL);
    bucketBack.position.set(0, 0.62, 2.12);
    bucketBack.castShadow = true;
    const bucketFloor = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.12, 0.78), MAT_BUCKET_STEEL);
    bucketFloor.position.set(0, 0.22, 2.45);
    const bucketTop = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.10, 0.42), MAT_BUCKET_STEEL);
    bucketTop.position.set(0, 1.00, 2.28);
    tiltGroup.add(bucketBack, bucketFloor, bucketTop);

    const hlL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), headLightsMat);
    hlL.position.set(-0.62, 1.48, 0.72);
    const hlR = hlL.clone();
    hlR.position.x = 0.62;
    tiltGroup.add(hlL, hlR);

    for (const [wx, wz, isFront] of [
      [-1.08, 0.92, true],
      [1.08, 0.92, true],
      [-1.08, -1.25, false],
      [1.08, -1.25, false],
    ] as Array<[number, number, boolean]>) {
      const w = makeWheel(1.42, 'OFFROAD');
      w.steerPivot.position.set(wx, 0.52, wz);
      tiltGroup.add(w.steerPivot);
      wheels.push(w.spinGroup);
      if (isFront) frontWheelSteerPivots.push(w.steerPivot);
    }
    void bodyL;
    void bodyW;
    return {
      root,
      tiltGroup,
      bodyPaintMat,
      wheels,
      frontWheelSteerPivots,
      brakeLightsMat,
      headLightsMat,
      driverSeatOffset: new THREE.Vector3(0, 1.38, 0.04),
      currentColor: colorHex,
    };
  }

  if (kind === 'FORKLIFT') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.76, 1.92), bodyPaintMat);
    body.position.set(0, 0.64, -0.18);
    body.castShadow = true;
    const counterWt = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.68, 0.55), MAT_TRIM);
    counterWt.position.set(0, 0.62, -1.02);
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.44), MAT_INTERIOR_DARK);
    seatBase.position.set(0, 1.08, -0.25);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.10), MAT_INTERIOR_DARK);
    seatBack.position.set(0, 1.30, -0.45);
    const forkWheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 6, 14), MAT_TRIM);
    forkWheel.rotation.x = 0.45;
    forkWheel.position.set(0, 1.38, 0.16);
    const cageTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.18), MAT_TRIM);
    cageTop.position.set(0, 1.98, -0.10);
    for (const sx of [-0.48, 0.48]) {
      for (const sz of [-0.62, 0.42]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.96, 6), MAT_TRIM);
        post.position.set(sx, 1.50, sz);
        tiltGroup.add(post);
      }
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.05, 0.14), MAT_TRIM);
      mast.position.set(sx * 0.72, 1.28, 0.92);
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.98), MAT_BUCKET_STEEL);
      fork.position.set(sx * 0.58, 0.24, 1.44);
      tiltGroup.add(mast, fork);
    }
    const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.08), MAT_BUCKET_STEEL);
    carriage.position.set(0, 0.48, 0.98);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), headLightsMat);
    hl.position.set(-0.36, 1.72, 0.44);
    const hl2 = hl.clone();
    hl2.position.x = 0.36;
    tiltGroup.add(body, counterWt, seatBase, seatBack, forkWheel, cageTop, carriage, hl, hl2);

    for (const [wx, wz, isFront] of [
      [-0.64, 0.65, true],
      [0.64, 0.65, true],
      [-0.58, -0.82, false],
      [0.58, -0.82, false],
    ] as Array<[number, number, boolean]>) {
      const w = makeWheel(isFront ? 0.86 : 0.68, 'CAR');
      w.steerPivot.position.set(wx, isFront ? 0.31 : 0.25, wz);
      tiltGroup.add(w.steerPivot);
      wheels.push(w.spinGroup);
      if (!isFront) frontWheelSteerPivots.push(w.steerPivot);
    }
    return {
      root,
      tiltGroup,
      bodyPaintMat,
      wheels,
      frontWheelSteerPivots,
      brakeLightsMat,
      headLightsMat,
      driverSeatOffset: new THREE.Vector3(0, 1.06, -0.25),
      currentColor: colorHex,
    };
  }

  if (kind === 'SEMI_TRUCK') {
    // Blue/Red Long-Nose Semi Tractor + Hollow Cab with Transparent Glass + Cream Box Trailer
    const tractorW = 2.40;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.02, 1.45), bodyPaintMat);
    hood.position.set(0, 0.92, 2.75);
    hood.castShadow = true;

    const cabLower = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.96, 1.55), bodyPaintMat);
    cabLower.position.set(0, 0.96, 1.38);
    cabLower.castShadow = true;
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.12, 1.55), bodyPaintMat);
    cabRoof.position.set(0, 2.38, 1.38);
    cabRoof.castShadow = true;

    const seatL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.44), MAT_INTERIOR_DARK);
    seatL.position.set(-0.48, 1.48, 1.24);
    const seatR = seatL.clone();
    seatR.position.x = 0.48;
    const semiWheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 6, 14), MAT_TRIM);
    semiWheel.rotation.x = 0.48;
    semiWheel.position.set(-0.48, 1.76, 1.78);

    for (const sx of [-1.03, 1.03]) {
      for (const sz of [0.66, 2.10]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.08), bodyPaintMat);
        post.position.set(sx, 1.88, sz);
        tiltGroup.add(post);
      }
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.84, 1.36), MAT_GLASS);
      sideGlass.position.set(sx, 1.88, 1.38);
      tiltGroup.add(sideGlass);
    }
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.84, 0.025), MAT_GLASS);
    wind.position.set(0, 1.88, 2.12);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.92, 0.08), bodyPaintMat);
    backWall.position.set(0, 1.88, 0.64);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.86, 0.10), MAT_CHROME);
    grille.position.set(0, 0.92, 3.49);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.28, 0.18), MAT_CHROME);
    bumper.position.set(0, 0.42, 3.52);
    for (const side of [-1, 1]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.35, 10), MAT_CHROME);
      stack.position.set(side * 1.04, 1.85, 0.72);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.06), headLightsMat);
      hl.position.set(side * 0.78, 0.76, 3.49);
      tiltGroup.add(stack, hl);
    }
    const chassisBeam = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 6.8), MAT_TRIM);
    chassisBeam.position.set(0, 0.48, -0.3);
    const trailerMat = new THREE.MeshStandardMaterial({ color: 0xe6e1d1, roughness: 0.52 });
    const trailer = new THREE.Mesh(new THREE.BoxGeometry(tractorW, 2.15, 4.45), trailerMat);
    trailer.position.set(0, 1.72, -1.65);
    trailer.castShadow = true;
    trailer.receiveShadow = true;
    const trailerStripe = new THREE.Mesh(new THREE.BoxGeometry(tractorW + 0.04, 0.14, 4.42), bodyPaintMat);
    trailerStripe.position.set(0, 1.05, -1.65);
    tiltGroup.add(
      hood,
      cabLower,
      cabRoof,
      seatL,
      seatR,
      semiWheel,
      wind,
      backWall,
      grille,
      bumper,
      chassisBeam,
      trailer,
      trailerStripe
    );

    for (const [wx, wz, isFront] of [
      [-1.08, 2.85, true],
      [1.08, 2.85, true],
      [-1.08, 0.65, false],
      [1.08, 0.65, false],
      [-1.08, -2.55, false],
      [1.08, -2.55, false],
      [-1.08, -3.42, false],
      [1.08, -3.42, false],
    ] as Array<[number, number, boolean]>) {
      const w = makeWheel(1.14, 'CAR');
      w.steerPivot.position.set(wx, 0.41, wz);
      tiltGroup.add(w.steerPivot);
      wheels.push(w.spinGroup);
      if (isFront) frontWheelSteerPivots.push(w.steerPivot);
    }
    return {
      root,
      tiltGroup,
      bodyPaintMat,
      wheels,
      frontWheelSteerPivots,
      brakeLightsMat,
      headLightsMat,
      driverSeatOffset: new THREE.Vector3(-0.48, 1.36, 1.42),
      currentColor: colorHex,
    };
  }

  if (kind === 'SMALL_PLANE') {
    // Realistic Cessna-style Single-Engine High-Wing Light Aircraft
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 });
    const cabinFuseMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.14, clearcoat: 0.85 });

    // Lower & Cabin Fuselage + Tapered Tail Boom
    const cabinLower = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 2.35), cabinFuseMat);
    cabinLower.position.set(0, 0.96, 0.15);
    cabinLower.castShadow = true;

    const noseCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 1.32, 16), bodyPaintMat);
    noseCowl.rotation.x = Math.PI / 2;
    noseCowl.scale.set(1.06, 1.0, 0.86);
    noseCowl.position.set(0, 1.02, 1.92);
    noseCowl.castShadow = true;

    const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.56, 3.05, 14), cabinFuseMat);
    tailCone.rotation.x = Math.PI / 2;
    tailCone.scale.set(0.92, 1.0, 1.05);
    tailCone.position.set(0, 1.08, -2.48);
    tailCone.castShadow = true;

    // Red/Gold fuselage livery stripe
    const liveryL = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.13, 3.85), stripeMat);
    liveryL.position.set(0, 1.00, -0.45);

    // Hollow Cockpit Interior (pilot seat + dashboard + control yoke)
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.48), MAT_INTERIOR_TAN);
    seatBase.position.set(0, 0.88, 0.25);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.10), MAT_INTERIOR_TAN);
    seatBack.position.set(0, 1.18, 0.02);
    seatBack.rotation.x = -0.14;
    const dashPanel = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.34, 0.32), MAT_INTERIOR_DARK);
    dashPanel.position.set(0, 1.24, 1.12);
    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 6, 12, Math.PI), MAT_TRIM);
    yoke.position.set(0, 1.24, 0.82);
    tiltGroup.add(cabinLower, noseCowl, tailCone, liveryL, seatBase, seatBack, dashPanel, yoke);

    // Clear Wraparound Windshield & Side Cockpit Glass + Roof
    const windGlass = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.58, 0.03), MAT_GLASS);
    windGlass.position.set(0, 1.54, 1.08);
    windGlass.rotation.x = -0.58;
    for (const side of [-1, 1]) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 1.55), MAT_GLASS);
      sideGlass.position.set(side * 0.64, 1.54, 0.15);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.58, 0.07), cabinFuseMat);
      pillar.position.set(side * 0.64, 1.54, 0.96);
      pillar.rotation.x = -0.56;
      tiltGroup.add(sideGlass, pillar);
    }
    const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.10, 1.72), cabinFuseMat);
    cabinRoof.position.set(0, 1.82, 0.08);
    tiltGroup.add(windGlass, cabinRoof);

    // High Main Wing (8.6m wingspan) + Flaps + Wing Struts + Wingtip Nav Beacons
    const mainWing = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.14, 1.48), cabinFuseMat);
    mainWing.position.set(0, 1.88, 0.18);
    mainWing.castShadow = true;
    mainWing.receiveShadow = true;
    const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.03, 0.24), stripeMat);
    wingStripe.position.set(0, 1.95, -0.30);
    tiltGroup.add(mainWing, wingStripe);

    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.88, 8), MAT_CHROME);
      strut.position.set(side * 1.42, 1.32, 0.25);
      strut.rotation.z = side * 0.94;
      const tipPod = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.35, 4, 8), bodyPaintMat);
      tipPod.rotation.x = Math.PI / 2;
      tipPod.position.set(side * 4.32, 1.88, 0.15);
      const navLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        side < 0 ? brakeLightsMat : new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.4 })
      );
      navLight.position.set(side * 4.36, 1.88, 0.36);
      tiltGroup.add(strut, tipPod, navLight);
    }

    // Horizontal Tailplane + Vertical Swept Tailfin & Rudder
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.10, 0.78), cabinFuseMat);
    hStab.position.set(0, 1.18, -3.72);
    hStab.castShadow = true;
    const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.96), bodyPaintMat);
    vFin.position.set(0, 1.72, -3.65);
    vFin.rotation.x = -0.22;
    vFin.castShadow = true;
    const beaconTail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), brakeLightsMat);
    beaconTail.position.set(0, 2.32, -3.80);
    tiltGroup.add(hStab, vFin, beaconTail);

    // Nose Landing Light
    const noseLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), headLightsMat);
    noseLamp.rotation.x = Math.PI / 2;
    noseLamp.position.set(0, 0.80, 2.58);
    tiltGroup.add(noseLamp);

    // Front Spinning Propeller Assembly + Chrome Spinner
    const propellerGroup = new THREE.Group();
    propellerGroup.position.set(0, 1.04, 2.66);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 14), MAT_CHROME);
    spinner.rotation.x = Math.PI / 2;
    spinner.position.z = 0.08;
    const bladeGeo = new THREE.BoxGeometry(0.14, 1.84, 0.03);
    const blade1 = new THREE.Mesh(bladeGeo, MAT_CARBON);
    const bladeTipTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.036), MAT_YELLOW_ACCENT);
    bladeTipTop.position.y = 0.86;
    const bladeTipBot = bladeTipTop.clone();
    bladeTipBot.position.y = -0.86;
    propellerGroup.add(spinner, blade1, bladeTipTop, bladeTipBot);
    tiltGroup.add(propellerGroup);

    // Fixed Tricycle Landing Gear (Nose gear + 2 main struts + wheels)
    const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8), MAT_CHROME);
    noseStrut.position.set(0, 0.50, 1.92);
    tiltGroup.add(noseStrut);
    const nw = makeWheel(0.68, 'CAR');
    nw.steerPivot.position.set(0, 0.25, 1.92);
    tiltGroup.add(nw.steerPivot);
    wheels.push(nw.spinGroup);
    frontWheelSteerPivots.push(nw.steerPivot);

    for (const side of [-1, 1]) {
      const mainLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.14), cabinFuseMat);
      mainLeg.position.set(side * 0.82, 0.56, 0.18);
      mainLeg.rotation.z = -side * 0.42;
      tiltGroup.add(mainLeg);
      const mw = makeWheel(0.76, 'CAR');
      mw.steerPivot.position.set(side * 1.06, 0.28, 0.18);
      tiltGroup.add(mw.steerPivot);
      wheels.push(mw.spinGroup);
    }

    return {
      root,
      tiltGroup,
      bodyPaintMat,
      wheels,
      frontWheelSteerPivots,
      propellerGroup,
      brakeLightsMat,
      headLightsMat,
      driverSeatOffset: new THREE.Vector3(0, 0.94, 0.25),
      currentColor: colorHex,
    };
  }

  const isTruck = kind === 'TRUCK' || kind === 'ARMORED';
  const isFire = kind === 'FIRETRUCK';
  const isBus = kind === 'BUS' || kind === 'SCHOOL_BUS' || kind === 'TOUR_BUS';
  const isVan = kind === 'VAN' || kind === 'AMBULANCE' || kind === 'MINIVAN';
  const isSuv = kind === 'SUV';
  const isPickup = kind === 'PICKUP' || isQuantumTruck;
  const isJeep = kind === 'JEEP';
  const isConvertible = kind === 'CONVERTIBLE';
  const isSports = kind === 'SPORTS' || kind === 'SUPERCAR' || kind === 'MUSCLE' || isArcadeRacer || isFuturisticCar;

  const bodyW = isBus || isFire ? 2.46 : isTruck ? 2.42 : isVan ? 2.18 : isSuv || isPickup ? 2.16 : isSupercar ? 2.16 : 1.98;
  const bodyL = isBus
    ? kind === 'SCHOOL_BUS' ? 6.0 : 6.3
    : isFire
      ? 5.8
      : isTruck
        ? 5.3
        : isLuxury
          ? 4.78
          : kind === 'MINIVAN'
            ? 4.45
            : isVan || isPickup
              ? 4.68
              : isSuv
                ? 4.55
                : kind === 'HATCHBACK'
                  ? 3.72
                  : isJeep
                    ? 4.05
                    : isArcadeRacer
                      ? 4.35
                      : isSports
                        ? 4.42
                        : 4.35;

  let sirenLeftMat: THREE.MeshStandardMaterial | undefined;
  let sirenRightMat: THREE.MeshStandardMaterial | undefined;
  let driverSeatOffset = new THREE.Vector3(-0.34, 0.46, -0.14);

  if (isTruck) {
    const cabGeo = makeCurvedCarBodyGeo(bodyL, bodyW * 0.94, 'TRUCK_CAB');
    const cabMesh = new THREE.Mesh(cabGeo, bodyPaintMat);
    cabMesh.castShadow = true;
    cabMesh.receiveShadow = true;
    tiltGroup.add(cabMesh);

    const halfL = bodyL / 2;
    driverSeatOffset = new THREE.Vector3(-0.46, 0.92, bodyL * 0.23);
    addHollowCabinAndGlass(
      tiltGroup,
      {
        beltY: 1.08,
        trunkBeltY: 1.08,
        roofH: 1.84,
        hoodEndZ: halfL - 0.68,
        frontRoofZ: halfL - 0.94,
        rearRoofZ: halfL - 1.80,
        trunkStartZ: halfL - 1.82,
        cabinW: bodyW * 0.86,
        seatY: 0.96,
        driverX: driverSeatOffset.x,
        driverZ: driverSeatOffset.z,
        wheelY: 1.24,
        wheelZ: halfL - 0.88,
        hasRearGlass: false,
        hasMiddlePillar: false,
      },
      bodyPaintMat
    );

    const boxMat =
      kind === 'ARMORED'
        ? new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.42, metalness: 0.65 })
        : new THREE.MeshStandardMaterial({ color: 0xd4dae2, roughness: 0.64 });

    const cargo = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.98, 1.56, bodyL * 0.62), boxMat);
    cargo.position.set(0, 1.38, -bodyL * 0.19);
    cargo.castShadow = true;
    cargo.receiveShadow = true;
    tiltGroup.add(cargo);
  } else {
    const profileStyle: CarBodyProfile = isBus
      ? 'BUS'
      : isFire
        ? 'FIRETRUCK'
        : isVan
          ? 'VAN'
          : isSuv
            ? 'SUV'
            : isPickup
              ? 'PICKUP'
              : isJeep
                ? 'JEEP'
                : isConvertible
                  ? 'CONVERTIBLE'
                  : kind === 'HATCHBACK'
                    ? 'HATCHBACK'
                    : kind === 'SUPERCAR' || kind === 'TURBO_RACER' || kind === 'STUNT_BUGGY' || isFuturisticCar
                      ? 'SUPERCAR'
                      : kind === 'SPORTS'
                        ? 'SPORTS'
                        : kind === 'MUSCLE' || kind === 'CLASSIC_RACER'
                          ? 'MUSCLE'
                          : kind === 'LUXURY'
                            ? 'LUXURY'
                            : 'SEDAN';

    const isSolidRearBoxVan = kind === 'VAN' || kind === 'AMBULANCE';
    const bodyGeo = makeCurvedCarBodyGeo(bodyL, bodyW, profileStyle, isSolidRearBoxVan);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyPaintMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    tiltGroup.add(bodyMesh);

    const halfL = bodyL / 2;
    if (profileStyle === 'BUS') {
      driverSeatOffset = new THREE.Vector3(-0.56, 1.34, bodyL * 0.34);
      addHollowCabinAndGlass(
        tiltGroup,
        {
          beltY: 1.36,
          trunkBeltY: 1.36,
          roofH: 2.52,
          hoodEndZ: halfL - 0.04,
          frontRoofZ: halfL - 0.24,
          rearRoofZ: -halfL + 0.24,
          trunkStartZ: -halfL + 0.04,
          cabinW: bodyW * 0.92,
          seatY: 1.38,
          driverX: driverSeatOffset.x,
          driverZ: driverSeatOffset.z,
          wheelY: 1.66,
          wheelZ: halfL - 0.36,
          hasRearGlass: true,
          hasMiddlePillar: true,
          busSeats: 5,
        },
        bodyPaintMat,
        MAT_INTERIOR_TAN
      );
    } else if (profileStyle === 'FIRETRUCK') {
      driverSeatOffset = new THREE.Vector3(-0.54, 1.24, bodyL * 0.28);
      addHollowCabinAndGlass(
        tiltGroup,
        {
          beltY: 1.44,
          trunkBeltY: 1.44,
          roofH: 2.26,
          hoodEndZ: halfL - 0.06,
          frontRoofZ: halfL - 0.24,
          rearRoofZ: halfL - 1.92,
          trunkStartZ: halfL - 1.98,
          cabinW: bodyW * 0.90,
          seatY: 1.28,
          driverX: driverSeatOffset.x,
          driverZ: driverSeatOffset.z,
          wheelY: 1.62,
          wheelZ: halfL - 0.34,
          hasRearGlass: false,
          hasMiddlePillar: true,
        },
        bodyPaintMat
      );
    } else if (profileStyle === 'VAN') {
      driverSeatOffset = new THREE.Vector3(-0.40, 0.72, bodyL * 0.16);
      addHollowCabinAndGlass(
        tiltGroup,
        {
          beltY: 0.96,
          trunkBeltY: 1.00,
          roofH: 1.66,
          hoodEndZ: halfL - 0.18,
          frontRoofZ: halfL - 0.74,
          rearRoofZ: isSolidRearBoxVan ? halfL - 1.54 : -halfL + 0.22,
          trunkStartZ: isSolidRearBoxVan ? halfL - 1.58 : -halfL + 0.06,
          cabinW: bodyW * 0.86,
          seatY: 0.76,
          driverX: driverSeatOffset.x,
          driverZ: driverSeatOffset.z,
          wheelY: 1.08,
          wheelZ: halfL - 0.56,
          hasRearGlass: !isSolidRearBoxVan,
          hasMiddlePillar: true,
        },
        bodyPaintMat
      );
    } else if (profileStyle === 'SUV') {
      driverSeatOffset = new THREE.Vector3(-0.38, 0.74, 0.02);
      addHollowCabinAndGlass(
        tiltGroup,
        {
          beltY: 1.12,
          trunkBeltY: 1.12,
          roofH: 1.68,
          hoodEndZ: halfL * 0.22,
          frontRoofZ: -halfL * 0.04,
          rearRoofZ: -halfL * 0.80,
          trunkStartZ: -halfL + 0.04,
          cabinW: bodyW * 0.86,
          seatY: 0.78,
          driverX: driverSeatOffset.x,
          driverZ: driverSeatOffset.z,
          wheelY: 1.16,
          wheelZ: halfL * 0.14,
          hasRearGlass: true,
          hasMiddlePillar: true,
        },
        bodyPaintMat,
        MAT_INTERIOR_TAN
      );
    } else if (profileStyle === 'PICKUP') {
      driverSeatOffset = new THREE.Vector3(-0.38, 0.72, 0.14);
      addHollowCabinAndGlass(
        tiltGroup,
        {
          beltY: 1.08,
          trunkBeltY: 1.06,
          roofH: 1.66,
          hoodEndZ: halfL * 0.24,
          frontRoofZ: -halfL * 0.02,
          rearRoofZ: -halfL * 0.28,
          trunkStartZ: -halfL * 0.30,
          cabinW: bodyW * 0.86,
          seatY: 0.76,
          driverX: driverSeatOffset.x,
          driverZ: driverSeatOffset.z,
          wheelY: 1.14,
          wheelZ: halfL * 0.18,
          hasRearGlass: true,
          hasMiddlePillar: false,
        },
        bodyPaintMat
      );
    } else if (profileStyle === 'HATCHBACK') {
      driverSeatOffset = new THREE.Vector3(-0.32, 0.48, -0.12);
      addHollowCabinAndGlass(
        tiltGroup,
        {
          beltY: 0.86,
          trunkBeltY: 0.86,
          roofH: 1.40,
          hoodEndZ: halfL * 0.24,
          frontRoofZ: -halfL * 0.04,
          rearRoofZ: -halfL * 0.66,
          trunkStartZ: -halfL * 0.88,
          cabinW: bodyW * 0.84,
          seatY: 0.52,
          driverX: driverSeatOffset.x,
          driverZ: driverSeatOffset.z,
          wheelY: 0.94,
          wheelZ: halfL * 0.12,
          hasRearGlass: true,
          hasMiddlePillar: true,
        },
        bodyPaintMat
      );
    } else if (profileStyle === 'SUPERCAR') {
      driverSeatOffset = new THREE.Vector3(-0.34, 0.34, -0.18);
      addHollowCabinAndGlass(
        tiltGroup,
        {
          beltY: 0.72,
          trunkBeltY: 0.76,
          roofH: 1.24,
          hoodEndZ: halfL * 0.28,
          frontRoofZ: -halfL * 0.06,
          rearRoofZ: -halfL * 0.38,
          trunkStartZ: -halfL * 0.56,
          cabinW: bodyW * 0.84,
          seatY: 0.38,
          driverX: driverSeatOffset.x,
          driverZ: driverSeatOffset.z,
          wheelY: 0.78,
          wheelZ: halfL * 0.14,
          hasRearGlass: true,
          hasMiddlePillar: false,
        },
        bodyPaintMat
      );
    } else if (profileStyle === 'CONVERTIBLE') {
      driverSeatOffset = new THREE.Vector3(-0.38, 0.68, -bodyL * 0.12);
    } else if (profileStyle === 'JEEP') {
      driverSeatOffset = new THREE.Vector3(-0.38, 0.82, -bodyL * 0.10);
    } else {
      // SEDAN / SPORTS / MUSCLE / LUXURY
      const beltY = profileStyle === 'SPORTS' ? 0.78 : profileStyle === 'MUSCLE' ? 0.88 : profileStyle === 'LUXURY' ? 0.86 : 0.84;
      const roofH = profileStyle === 'SPORTS' ? 1.28 : profileStyle === 'MUSCLE' ? 1.36 : profileStyle === 'LUXURY' ? 1.38 : 1.40;
      const trunkBeltY = profileStyle === 'MUSCLE' ? 0.90 : 0.86;
      const seatY = profileStyle === 'SPORTS' ? 0.42 : 0.50;
      driverSeatOffset = new THREE.Vector3(-0.34, profileStyle === 'SPORTS' ? 0.38 : 0.46, -0.14);
      addHollowCabinAndGlass(
        tiltGroup,
        {
          beltY,
          trunkBeltY,
          roofH,
          hoodEndZ: halfL * 0.22,
          frontRoofZ: -halfL * 0.04,
          rearRoofZ: -halfL * 0.44,
          trunkStartZ: -halfL * 0.70,
          cabinW: bodyW * 0.85,
          seatY,
          driverX: driverSeatOffset.x,
          driverZ: driverSeatOffset.z,
          wheelY: beltY + 0.06,
          wheelZ: halfL * 0.12,
          hasRearGlass: true,
          hasMiddlePillar: true,
        },
        bodyPaintMat,
        isLuxury ? MAT_INTERIOR_TAN : MAT_INTERIOR_DARK
      );
    }

    // Side Mirrors
    for (const side of [-1, 1]) {
      const mirror = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.12, 4, 8), bodyPaintMat);
      mirror.rotation.z = Math.PI / 2;
      mirror.position.set(side * (bodyW * 0.50), isBus || isFire ? 1.52 : 0.92, isBus || isFire ? bodyL * 0.36 : bodyL * 0.12);
      tiltGroup.add(mirror);
    }

    // --- Car-Specific Authentic Details ---

    if (kind === 'HATCHBACK') {
      const roofWing = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.78, 0.05, 0.18), MAT_TRIM);
      roofWing.position.set(0, 1.39, -bodyL * 0.36);
      tiltGroup.add(roofWing);
    }

    if (kind === 'SUV') {
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, bodyL * 0.44, 8), MAT_TRIM);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(side * (bodyW * 0.34), 1.72, -bodyL * 0.16);
        tiltGroup.add(rail);
      }
      const rackBar1 = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.72, 0.03, 0.06), MAT_TRIM);
      rackBar1.position.set(0, 1.73, -bodyL * 0.04);
      const rackBar2 = rackBar1.clone();
      rackBar2.position.z = -bodyL * 0.28;
      tiltGroup.add(rackBar1, rackBar2);
    }

    if (kind === 'PICKUP') {
      // Open cargo bed liner + cargo props (wooden crate, strapped spare drum & toolbox)
      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.76, 0.08, bodyL * 0.38), MAT_GRILLE);
      bedFloor.position.set(0, 0.62, -bodyL * 0.29);
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.56), MAT_WOOD_CRATE);
      crate.position.set(-0.30, 0.88, -bodyL * 0.24);
      crate.castShadow = true;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 12), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
      barrel.position.set(0.32, 0.88, -bodyL * 0.34);
      const toolbox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.26), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
      toolbox.position.set(0.28, 0.76, -bodyL * 0.17);
      tiltGroup.add(bedFloor, crate, barrel, toolbox);
    }

    if (kind === 'SPORTS') {
      const wingW = bodyW * 0.88;
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.045, 0.24), bodyPaintMat);
      spoiler.position.set(0, 0.98, -bodyL * 0.44);
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.12), MAT_TRIM);
      postL.position.set(-wingW * 0.34, 0.90, -bodyL * 0.44);
      const postR = postL.clone();
      postR.position.x = wingW * 0.34;
      tiltGroup.add(spoiler, postL, postR);
    }

    if (kind === 'SUPERCAR' || isFuturisticCar) {
      // Carbon GT rear wing + side aero blades + louvered engine cover
      const wingW = bodyW * 0.96;
      const gtWing = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.04, 0.30), isFuturisticCar ? MAT_NEON_CYAN : MAT_CARBON);
      gtWing.position.set(0, 1.08, -bodyL * 0.45);
      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.18), MAT_CARBON);
        pylon.position.set(side * (wingW * 0.30), 0.95, -bodyL * 0.44);
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.34), isFuturisticCar ? MAT_NEON_PINK : MAT_CARBON);
        endplate.position.set(side * (wingW * 0.50), 1.08, -bodyL * 0.45);
        const intake = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.62), MAT_GRILLE);
        intake.position.set(side * (bodyW * 0.48), 0.56, -bodyL * 0.08);
        tiltGroup.add(pylon, endplate, intake);
        if (isFuturisticCar) {
          const neonBlade = new THREE.Mesh(
            new THREE.BoxGeometry(0.05, 0.06, bodyL * 0.72),
            kind === 'PLASMA_RACER' ? MAT_NEON_PINK : MAT_NEON_CYAN
          );
          neonBlade.position.set(side * (bodyW * 0.49), 0.30, 0);
          tiltGroup.add(neonBlade);
        }
      }
      for (let l = 0; l < 4; l++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.54, 0.03, 0.08), MAT_CARBON);
        louver.position.set(0, 0.96 - l * 0.04, -bodyL * 0.24 - l * 0.13);
        tiltGroup.add(louver);
      }
      if (isFuturisticCar) {
        const reactorCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.12, 14), MAT_NEON_CYAN);
        reactorCore.rotation.x = Math.PI / 2;
        reactorCore.position.set(0, 0.52, -bodyL / 2 - 0.04);
        tiltGroup.add(reactorCore);
      }
      tiltGroup.add(gtWing);
    }

    if (isQuantumTruck) {
      // Futuristic Cyber-Armored Quantum Truck cargo module + cyan trim rails
      const cyberPod = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.80, 0.44, bodyL * 0.38), MAT_CARBON);
      cyberPod.position.set(0, 0.82, -bodyL * 0.28);
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, bodyL * 0.76), MAT_NEON_CYAN);
        rail.position.set(side * (bodyW * 0.49), 0.38, 0);
        tiltGroup.add(rail);
      }
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.65, 0.08, 0.12), MAT_NEON_CYAN);
      lightBar.position.set(0, 1.71, bodyL * 0.02);
      tiltGroup.add(cyberPod, lightBar);
    }

    if (kind === 'MUSCLE') {
      // Raised chrome hood supercharger blower + dual racing stripes
      const blower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.55), MAT_CHROME);
      blower.position.set(0, 0.95, bodyL * 0.22);
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.16), MAT_RED_CROSS);
      scoop.position.set(0, 0.98, bodyL * 0.34);
      for (const side of [-1, 1]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, bodyL * 0.42), MAT_CHROME);
        stripe.position.set(side * 0.14, 0.91, bodyL * 0.24);
        tiltGroup.add(stripe);
      }
      tiltGroup.add(blower, scoop);
    }

    if (kind === 'LUXURY') {
      const hoodOrn = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.09, 6), MAT_CHROME);
      hoodOrn.position.set(0, 0.89, bodyL * 0.44);
      const chromeBelts = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.02, 0.04, bodyL * 0.58), MAT_CHROME);
      chromeBelts.position.set(0, 0.82, -bodyL * 0.06);
      tiltGroup.add(hoodOrn, chromeBelts);
    }

    if (kind === 'TAXI') {
      const topper = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.18, 0.26),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.45 })
      );
      topper.position.set(0, 1.48, -bodyL * 0.08);
      tiltGroup.add(topper);
    }

    if (kind === 'POLICE') {
      const whiteDoor = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW + 0.03, 0.54, bodyL * 0.36),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.30 })
      );
      whiteDoor.position.set(0, 0.58, -bodyL * 0.06);
      const whiteRoof = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW * 0.78, 0.04, bodyL * 0.28),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.30 })
      );
      whiteRoof.position.set(0, 1.39, -bodyL * 0.22);
      const pushBar = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.58, 0.28, 0.14), MAT_TRIM);
      pushBar.position.set(0, 0.50, bodyL / 2 + 0.08);
      tiltGroup.add(whiteDoor, whiteRoof, pushBar);
    }

    if (kind === 'AMBULANCE') {
      // Crisp Red Cross emblems on sides and roof
      for (const side of [-1, 1]) {
        const cx = side * (bodyW / 2 + 0.02);
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.48), MAT_RED_CROSS);
        hBar.position.set(cx, 1.18, -bodyL * 0.16);
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 0.16), MAT_RED_CROSS);
        vBar.position.set(cx, 1.18, -bodyL * 0.16);
        tiltGroup.add(hBar, vBar);
      }
      const rH = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.18), MAT_RED_CROSS);
      rH.position.set(0, 1.67, -bodyL * 0.16);
      const rV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.55), MAT_RED_CROSS);
      rV.position.set(0, 1.67, -bodyL * 0.16);
      tiltGroup.add(rH, rV);
    }

    if (kind === 'FIRETRUCK') {
      // Silver equipment lockers + rolled hoses + long turntable ladder on roof
      for (const side of [-1, 1]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.65, bodyL * 0.42), MAT_CHROME);
        panel.position.set(side * (bodyW * 0.50), 1.00, -bodyL * 0.18);
        tiltGroup.add(panel);
      }
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.18, 12), MAT_CHROME);
      turret.position.set(0, 1.69, -bodyL * 0.30);
      tiltGroup.add(turret);

      const ladderLen = bodyL * 0.72;
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, ladderLen), MAT_CHROME);
        rail.position.set(side * 0.24, 1.88, -bodyL * 0.08);
        rail.rotation.x = 0.05;
        tiltGroup.add(rail);
      }
      for (let r = 0; r < 11; r++) {
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.48, 6), MAT_CHROME);
        rung.rotation.z = Math.PI / 2;
        rung.position.set(0, 1.88 + (r - 5) * 0.015, -bodyL * 0.40 + r * (ladderLen / 11));
        tiltGroup.add(rung);
      }
    }

    if (kind === 'BUS') {
      // Glowing amber route destination display + 2 roof AC pods
      const routeSign = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW * 0.64, 0.18, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.7 })
      );
      routeSign.position.set(0, 2.26, bodyL / 2 - 0.06);
      const ac1 = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.55, 0.18, 0.95), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
      ac1.position.set(0, 2.58, bodyL * 0.08);
      const ac2 = ac1.clone();
      ac2.position.z = -bodyL * 0.22;
      tiltGroup.add(routeSign, ac1, ac2);
    }

    if (kind === 'SCHOOL_BUS') {
      // Classic yellow school bus nose, black rub rails, rooftop amber flashers & stop sign
      const nose = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.78, 0.85, 0.92), bodyPaintMat);
      nose.position.set(0, 0.86, bodyL / 2 + 0.34);
      nose.castShadow = true;
      const rubRailL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, bodyL * 0.82), MAT_TRIM);
      rubRailL.position.set(-bodyW * 0.50, 1.05, -0.1);
      const rubRailR = rubRailL.clone();
      rubRailR.position.x = bodyW * 0.50;
      const stopSign = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.04, 8), MAT_RED_CROSS);
      stopSign.rotation.z = Math.PI / 2;
      stopSign.position.set(-bodyW * 0.53, 1.25, bodyL * 0.22);
      const beacon1 = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.14, 10), MAT_NEON_GOLD);
      beacon1.position.set(-0.55, 2.56, bodyL * 0.38);
      const beacon2 = beacon1.clone();
      beacon2.position.x = 0.55;
      tiltGroup.add(nose, rubRailL, rubRailR, stopSign, beacon1, beacon2);
    }

    if (kind === 'TOUR_BUS') {
      const luggageTrim = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.03, 0.52, bodyL * 0.68), MAT_CHROME);
      luggageTrim.position.set(0, 0.68, -0.15);
      const roofPod = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.58, 0.22, bodyL * 0.45), MAT_WHITE_PAINT);
      roofPod.position.set(0, 2.58, -0.2);
      tiltGroup.add(luggageTrim, roofPod);
    }

    if (isArcadeRacer) {
      // Oversized Arcade Cartoon Racing Wings + Chrome V8 Supercharger Blowers + Racing Stripes + Neon Underglow (Image 2)
      const wingMat = kind === 'TURBO_RACER' ? MAT_NEON_PINK : kind === 'STUNT_BUGGY' ? MAT_NEON_CYAN : MAT_WHITE_PAINT;
      const neonMat = kind === 'TURBO_RACER' ? MAT_NEON_PINK : kind === 'STUNT_BUGGY' ? MAT_NEON_CYAN : MAT_NEON_GOLD;
      const wingW = bodyW * 1.12;
      const bigWing = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.09, 0.44), wingMat);
      bigWing.position.set(0, 1.56, -bodyL * 0.44);
      bigWing.rotation.x = 0.14;
      tiltGroup.add(bigWing);
      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.28), MAT_CARBON);
        pylon.position.set(side * (wingW * 0.30), 1.24, -bodyL * 0.42);
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.50), bodyPaintMat);
        endplate.position.set(side * (wingW * 0.51), 1.56, -bodyL * 0.44);
        // Chunky wide fender arches
        const flareF = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 12, 1, false, 0, Math.PI), MAT_TRIM);
        flareF.rotation.z = Math.PI / 2;
        flareF.position.set(side * (bodyW * 0.48), 0.40, bodyL * 0.31);
        const flareR = flareF.clone();
        flareR.position.z = -bodyL * 0.31;
        // Glowing side neon underglow strips
        const underBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, bodyL * 0.58), neonMat);
        underBar.position.set(side * (bodyW * 0.49), 0.21, 0);
        tiltGroup.add(pylon, endplate, flareF, flareR, underBar);
      }
      // Exposed Chrome Hood Supercharger Blower + Dual Center Racing Stripes
      const blower = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.60), MAT_CHROME);
      blower.position.set(0, 0.88, bodyL * 0.20);
      const intakeScoop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), MAT_NEON_GOLD);
      intakeScoop.position.set(0, 1.04, bodyL * 0.26);
      const roofStripeY = kind === 'CLASSIC_RACER' ? 1.40 : 1.28;
      const roofStripeLen = kind === 'CLASSIC_RACER' ? bodyL * 0.40 : bodyL * 0.32;
      const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, roofStripeLen), MAT_WHITE_PAINT);
      stripeL.position.set(-0.16, roofStripeY, -bodyL * 0.11);
      const stripeR = stripeL.clone();
      stripeR.position.x = 0.16;
      const hoodStripeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, bodyL * 0.36), MAT_YELLOW_ACCENT);
      hoodStripeL.position.set(-0.16, 0.72, bodyL * 0.28);
      const hoodStripeR = hoodStripeL.clone();
      hoodStripeR.position.x = 0.16;
      tiltGroup.add(blower, intakeScoop, stripeL, stripeR, hoodStripeL, hoodStripeR);
    }

    if (kind === 'CONVERTIBLE') {
      // Open cockpit interior + raked windshield + two bucket seats + dashboard + roll hoops
      const cabinWell = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.76, 0.18, bodyL * 0.42), MAT_INTERIOR_DARK);
      cabinWell.position.set(0, 0.76, -bodyL * 0.05);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.80, 0.42, 0.03), MAT_GLASS);
      windshield.rotation.x = -0.58;
      windshield.position.set(0, 1.02, bodyL * 0.14);
      for (const side of [-1, 1]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.42), MAT_INTERIOR_TAN);
        seat.position.set(side * 0.38, 0.94, -bodyL * 0.10);
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 14, Math.PI), MAT_CHROME);
        hoop.position.set(side * 0.38, 1.12, -bodyL * 0.22);
        tiltGroup.add(seat, hoop);
      }
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 6, 14), MAT_TRIM);
      wheel.rotation.x = 0.35;
      wheel.position.set(-0.38, 0.98, bodyL * 0.06);
      tiltGroup.add(cabinWell, windshield, wheel);
    }

    if (kind === 'JEEP') {
      // Rugged off-road windshield, tubular roll cage, steering wheel, bullbar & rear spare tire
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.78, 0.48, 0.03), MAT_GLASS);
      windshield.rotation.x = -0.22;
      windshield.position.set(0, 1.24, bodyL * 0.16);
      const jeepWheel = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.02, 6, 14), MAT_TRIM);
      jeepWheel.rotation.x = 0.42;
      jeepWheel.position.set(-0.38, 1.12, bodyL * 0.08);
      for (const side of [-1, 1]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.40), MAT_INTERIOR_DARK);
        seat.position.set(side * 0.38, 1.06, -bodyL * 0.08);
        const cageRail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, bodyL * 0.48, 8), MAT_TRIM);
        cageRail.rotation.x = Math.PI / 2;
        cageRail.position.set(side * (bodyW * 0.38), 1.54, -bodyL * 0.10);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8), MAT_TRIM);
        post.position.set(side * (bodyW * 0.38), 1.26, -bodyL * 0.34);
        tiltGroup.add(seat, cageRail, post);
      }
      const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, bodyW * 0.78, 8), MAT_TRIM);
      crossBar.rotation.z = Math.PI / 2;
      crossBar.position.set(0, 1.54, bodyL * 0.14);
      const bullbar = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.62, 0.28, 0.14), MAT_TRIM);
      bullbar.position.set(0, 0.66, bodyL / 2 + 0.09);

      const spare = makeWheel(0.88, 'OFFROAD');
      spare.steerPivot.rotation.y = Math.PI / 2;
      spare.steerPivot.position.set(0, 0.92, -bodyL / 2 - 0.14);

      tiltGroup.add(windshield, jeepWheel, crossBar, bullbar, spare.steerPivot);
    }
  }

  // Lower Rocker Skirts, Front Grille, Bumpers & Exhausts
  const grilleY = isBus || isFire ? 0.82 : isSuv || isPickup || isJeep ? 0.66 : 0.52;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.52, 0.20, 0.06), MAT_GRILLE);
  grille.position.set(0, grilleY, bodyL / 2 + 0.05);
  const grilleTrim = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.56, 0.03, 0.07), MAT_CHROME);
  grilleTrim.position.set(0, grilleY + 0.11, bodyL / 2 + 0.05);
  const lowerSplitter = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.88, 0.08, 0.14), MAT_TRIM);
  lowerSplitter.position.set(0, isSuv || isJeep ? 0.34 : 0.24, bodyL / 2 + 0.03);
  const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.86, 0.11, 0.12), MAT_TRIM);
  rearDiffuser.position.set(0, isSuv || isJeep ? 0.35 : 0.25, -bodyL / 2 - 0.02);
  tiltGroup.add(grille, grilleTrim, lowerSplitter, rearDiffuser);

  const exhaustGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.14, 10);
  exhaustGeo.rotateX(Math.PI / 2);
  const exL = new THREE.Mesh(exhaustGeo, MAT_CHROME);
  exL.position.set(-bodyW * 0.28, 0.26, -bodyL / 2 - 0.05);
  const exR = exL.clone();
  exR.position.x = bodyW * 0.28;
  tiltGroup.add(exL, exR);

  // Headlights & Taillights
  const lightY = isBus || isFire ? 0.78 : isSuv || isPickup || isJeep ? 0.76 : 0.64;
  const hlGeo = new THREE.CapsuleGeometry(0.068, 0.22, 4, 8);
  hlGeo.rotateZ(Math.PI / 2);
  const hlL = new THREE.Mesh(hlGeo, headLightsMat);
  hlL.rotation.y = -0.22;
  hlL.position.set(-bodyW * 0.34, lightY, bodyL / 2 + 0.02);
  const hlR = hlL.clone();
  hlR.rotation.y = 0.22;
  hlR.position.x = bodyW * 0.34;
  tiltGroup.add(hlL, hlR);

  const tlGeo = new THREE.CapsuleGeometry(0.062, 0.26, 4, 8);
  tlGeo.rotateZ(Math.PI / 2);
  const tlL = new THREE.Mesh(tlGeo, brakeLightsMat);
  tlL.rotation.y = 0.18;
  tlL.position.set(-bodyW * 0.34, lightY + 0.04, -bodyL / 2 - 0.01);
  const tlR = tlL.clone();
  tlR.rotation.y = -0.18;
  tlR.position.x = bodyW * 0.34;
  tiltGroup.add(tlL, tlR);

  // Police / Ambulance / Fire Truck Flashing Lightbar
  if (kind === 'POLICE' || kind === 'AMBULANCE' || kind === 'FIRETRUCK') {
    sirenLeftMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.25 });
    sirenRightMat = new THREE.MeshStandardMaterial({
      color: kind === 'FIRETRUCK' ? 0xf8fafc : 0x3b82f6,
      emissive: kind === 'FIRETRUCK' ? 0xf8fafc : 0x3b82f6,
      emissiveIntensity: 0.25,
    });
    const barY = isFire ? 2.30 : isVan ? 1.72 : 1.46;
    const barZ = isFire ? bodyL * 0.28 : isVan ? bodyL * 0.16 : -bodyL * 0.10;
    const barL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 4, 8), sirenLeftMat);
    barL.rotation.z = Math.PI / 2;
    barL.position.set(-0.24, barY, barZ);
    const barR = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 4, 8), sirenRightMat);
    barR.rotation.z = Math.PI / 2;
    barR.position.set(0.24, barY, barZ);
    tiltGroup.add(barL, barR);
  }

  // Wheel-Well Liners + 4 Real Tires with Alloy Rims
  const wheelX = bodyW * 0.45;
  const wheelZFront = isBus || isFire ? bodyL * 0.33 : bodyL * 0.31;
  const wheelZRear = -bodyL * 0.31;
  const wheelScale = isTruck || isBus || isFire ? 1.15 : isSuv || isJeep || isPickup ? 1.08 : kind === 'HATCHBACK' ? 0.90 : 0.98;
  const wheelStyle = isJeep || isSuv || isPickup ? 'OFFROAD' : isSupercar ? 'SUPERCAR' : 'CAR';

  const wheelCoords: Array<[number, number, boolean]> = [
    [-wheelX, wheelZFront, true],
    [wheelX, wheelZFront, true],
    [-wheelX, wheelZRear, false],
    [wheelX, wheelZRear, false],
  ];
  for (const [wx, wz, isFront] of wheelCoords) {
    if (kind === 'HOVER_INTERCEPTOR') {
      const hoverPod = new THREE.Group();
      hoverPod.position.set(wx * 0.96, 0.26, wz);
      const discOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.10, 16), MAT_CARBON);
      const discGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.12, 16), MAT_NEON_CYAN);
      hoverPod.add(discOuter, discGlow);
      tiltGroup.add(hoverPod);
      wheels.push(hoverPod);
      if (isFront) frontWheelSteerPivots.push(hoverPod);
      continue;
    }

    const well = new THREE.Mesh(WHEEL_WELL_GEO, MAT_GRILLE);
    well.position.set(wx * 0.92, 0.35 * wheelScale, wz);
    tiltGroup.add(well);

    const w = makeWheel(wheelScale, wheelStyle);
    w.steerPivot.position.set(wx, 0.36 * wheelScale, wz);
    tiltGroup.add(w.steerPivot);
    wheels.push(w.spinGroup);
    if (isFront) frontWheelSteerPivots.push(w.steerPivot);
  }

  return {
    root,
    tiltGroup,
    bodyPaintMat,
    wheels,
    frontWheelSteerPivots,
    brakeLightsMat,
    headLightsMat,
    sirenLeftMat,
    sirenRightMat,
    driverSeatOffset,
    currentColor: colorHex,
  };
}
