import {
  Building,
  BuildingShape,
  BuildingStyle,
  DistrictId,
  Garage,
  IntersectionLight,
  OpenPlace,
  Payphone,
  Pickup,
  StuntRamp,
  TileKind,
  VehicleKind,
  VehicleSpec,
  WeaponId,
  WeaponSpec,
  WorkplaceType,
  ZooEnclosure,
} from './types';

export const GRID_SIZE = 36;
export const TILE_SIZE = 160;
export const WORLD_SIZE = GRID_SIZE * TILE_SIZE; // 5760 x 5760
export const SIDEWALK_WIDTH = 24;
export const LANE_OFFSET = 28; // from road tile center

export const DISTRICT_NAMES: Record<DistrictId, string> = {
  DOWNTOWN: 'Downtown Financial',
  CHINATOWN: 'Chinatown Neon Market',
  HARBOR: 'Harbor & Marina',
  MIDTOWN: 'Midtown Heights',
  CENTRAL_PARK: 'Liberty Central Park',
  SUNSET_BEACH: 'Sunset Golden Beach',
  LIBERTY_HILLS: 'Liberty Coastal Hills',
  APEX_ISLAND: 'Apex Sports & Racing Island',
  EMERALD_ISLAND: 'Emerald Links & Resort Island',
  OUTLAW_ISLAND: 'Outlaw Off-Road Island',
};

export const WEAPON_SPECS: Record<WeaponId, WeaponSpec> = {
  FISTS: { id: 'FISTS', name: 'Fists', damage: 22, cooldown: 0.32, range: 44, spread: 0.25, pellets: 1, ammoCost: 0 },
  PISTOL: { id: 'PISTOL', name: '9mm Pistol', damage: 34, cooldown: 0.26, range: 440, spread: 0.04, pellets: 1, ammoCost: 1 },
  UZI: { id: 'UZI', name: 'Micro Uzi', damage: 18, cooldown: 0.09, range: 390, spread: 0.14, pellets: 1, ammoCost: 1 },
  SHOTGUN: { id: 'SHOTGUN', name: 'Pump Shotgun', damage: 24, cooldown: 0.65, range: 290, spread: 0.34, pellets: 5, ammoCost: 1 },
};

export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  SEDAN: {
    kind: 'SEDAN',
    name: 'Sedan',
    category: 'CAR',
    soundProfile: 'NORMAL',
    riderPosture: 'SEATED_CAR',
    width: 26,
    length: 52,
    maxSpeed: 390,
    accel: 290,
    turnSpeed: 2.75,
    grip: 0.91,
    mass: 1.2,
    maxHp: 140,
    colors: ['#334155', '#0f4c5c', '#8b1e24', '#1e293b', '#1e3a8a', '#3f6212', '#6b21a8'],
  },
  HATCHBACK: {
    kind: 'HATCHBACK',
    name: 'Hatchback',
    category: 'CAR',
    soundProfile: 'NORMAL',
    riderPosture: 'SEATED_CAR',
    width: 24,
    length: 45,
    maxSpeed: 375,
    accel: 315,
    turnSpeed: 3.45,
    grip: 0.93,
    mass: 0.95,
    maxHp: 120,
    colors: ['#0369a1', '#3f6212', '#581c87', '#9d174d', '#c2410c', '#a16207'],
  },
  SUV: {
    kind: 'SUV',
    name: 'SUV',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_CAR',
    width: 30,
    length: 58,
    maxSpeed: 350,
    accel: 255,
    turnSpeed: 2.25,
    grip: 0.9,
    mass: 2.15,
    maxHp: 245,
    colors: ['#18181b', '#27272a', '#6b1414', '#334155', '#064e3b'],
    offRoad: true,
  },
  PICKUP: {
    kind: 'PICKUP',
    name: 'Pickup Truck',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_CAR',
    width: 29,
    length: 60,
    maxSpeed: 370,
    accel: 280,
    turnSpeed: 2.45,
    grip: 0.89,
    mass: 1.75,
    maxHp: 205,
    colors: ['#7f1d1d', '#1e3a8a', '#3f3f46', '#14532d', '#9a3412'],
    offRoad: true,
  },
  SPORTS: {
    kind: 'SPORTS',
    name: 'Sports Car',
    category: 'CAR',
    soundProfile: 'NORMAL',
    riderPosture: 'SEATED_CAR',
    width: 28,
    length: 55,
    maxSpeed: 540,
    accel: 430,
    turnSpeed: 3.15,
    grip: 0.91,
    mass: 1.1,
    maxHp: 135,
    colors: ['#b91c1c', '#ca8a04', '#dc2626', '#1e3a8a'],
  },
  SUPERCAR: {
    kind: 'SUPERCAR',
    name: 'Supercar',
    category: 'CAR',
    soundProfile: 'SUPERCAR',
    riderPosture: 'SEATED_CAR',
    width: 29,
    length: 56,
    maxSpeed: 640,
    accel: 530,
    turnSpeed: 3.35,
    grip: 0.94,
    mass: 1.05,
    maxHp: 145,
    colors: ['#ca8a04', '#c2410c', '#b91c1c', '#18181b', '#0369a1'],
  },
  MUSCLE: {
    kind: 'MUSCLE',
    name: 'Muscle Car',
    category: 'CAR',
    soundProfile: 'MUSCLE',
    riderPosture: 'SEATED_CAR',
    width: 29,
    length: 58,
    maxSpeed: 485,
    accel: 420,
    turnSpeed: 2.7,
    grip: 0.84,
    mass: 1.38,
    maxHp: 170,
    colors: ['#c2410c', '#18181b', '#7c2d12', '#1d4ed8', '#991b1b'],
  },
  LUXURY: {
    kind: 'LUXURY',
    name: 'Luxury Car',
    category: 'CAR',
    soundProfile: 'NORMAL',
    riderPosture: 'SEATED_CAR',
    width: 28,
    length: 59,
    maxSpeed: 445,
    accel: 335,
    turnSpeed: 2.65,
    grip: 0.93,
    mass: 1.45,
    maxHp: 175,
    colors: ['#090a0d', '#111318', '#18181b'],
  },
  TAXI: {
    kind: 'TAXI',
    name: 'Taxi',
    category: 'CAR',
    soundProfile: 'NORMAL',
    riderPosture: 'SEATED_CAR',
    width: 27,
    length: 54,
    maxSpeed: 400,
    accel: 310,
    turnSpeed: 2.8,
    grip: 0.9,
    mass: 1.25,
    maxHp: 150,
    colors: ['#ca8a04'],
  },
  POLICE: {
    kind: 'POLICE',
    name: 'Police Car',
    category: 'CAR',
    soundProfile: 'NORMAL',
    riderPosture: 'SEATED_CAR',
    width: 28,
    length: 56,
    maxSpeed: 505,
    accel: 400,
    turnSpeed: 3.0,
    grip: 0.92,
    mass: 1.4,
    maxHp: 190,
    colors: ['#111318'],
    hasSiren: true,
  },
  AMBULANCE: {
    kind: 'AMBULANCE',
    name: 'Ambulance',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_TRUCK',
    width: 32,
    length: 64,
    maxSpeed: 410,
    accel: 300,
    turnSpeed: 2.4,
    grip: 0.89,
    mass: 1.9,
    maxHp: 210,
    colors: ['#d6d3d1'],
    hasSiren: true,
  },
  FIRETRUCK: {
    kind: 'FIRETRUCK',
    name: 'Fire Truck',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_TRUCK',
    width: 34,
    length: 78,
    maxSpeed: 355,
    accel: 230,
    turnSpeed: 1.95,
    grip: 0.88,
    mass: 3.0,
    maxHp: 310,
    colors: ['#991b1b'],
    hasSiren: true,
  },
  BUS: {
    kind: 'BUS',
    name: 'Bus',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_TRUCK',
    width: 35,
    length: 84,
    maxSpeed: 290,
    accel: 175,
    turnSpeed: 1.7,
    grip: 0.88,
    mass: 3.4,
    maxHp: 320,
    colors: ['#0369a1', '#15803d', '#b45309'],
  },
  SCHOOL_BUS: {
    kind: 'SCHOOL_BUS',
    name: 'School Bus',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_TRUCK',
    width: 34,
    length: 80,
    maxSpeed: 300,
    accel: 195,
    turnSpeed: 1.85,
    grip: 0.89,
    mass: 3.1,
    maxHp: 300,
    colors: ['#d97706', '#ca8a04'],
  },
  TOUR_BUS: {
    kind: 'TOUR_BUS',
    name: 'Coach Bus',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_TRUCK',
    width: 35,
    length: 84,
    maxSpeed: 315,
    accel: 190,
    turnSpeed: 1.75,
    grip: 0.89,
    mass: 3.2,
    maxHp: 310,
    colors: ['#64748b', '#475569', '#0369a1'],
  },
  TRUCK: {
    kind: 'TRUCK',
    name: 'Cargo Truck',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_TRUCK',
    width: 34,
    length: 74,
    maxSpeed: 310,
    accel: 210,
    turnSpeed: 1.9,
    grip: 0.87,
    mass: 2.8,
    maxHp: 280,
    colors: ['#334155', '#5c2d16', '#1e293b', '#3f6212'],
  },
  SEMI_TRUCK: {
    kind: 'SEMI_TRUCK',
    name: 'Semi-Truck Trailer',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_TRUCK',
    width: 36,
    length: 96,
    maxSpeed: 325,
    accel: 195,
    turnSpeed: 1.65,
    grip: 0.87,
    mass: 3.9,
    maxHp: 360,
    colors: ['#0369a1', '#991b1b', '#1e3a8a'],
  },
  BULLDOZER: {
    kind: 'BULLDOZER',
    name: 'Bulldozer Loader',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_TRUCK',
    width: 34,
    length: 62,
    maxSpeed: 235,
    accel: 230,
    turnSpeed: 2.3,
    grip: 0.94,
    mass: 4.2,
    maxHp: 420,
    colors: ['#d97706', '#ca8a04'],
    offRoad: true,
  },
  FORKLIFT: {
    kind: 'FORKLIFT',
    name: 'Forklift',
    category: 'CAR',
    soundProfile: 'NORMAL',
    riderPosture: 'CONVERTIBLE',
    width: 22,
    length: 40,
    maxSpeed: 245,
    accel: 270,
    turnSpeed: 3.85,
    grip: 0.95,
    mass: 1.35,
    maxHp: 170,
    colors: ['#ca8a04', '#c2410c'],
  },
  MINIVAN: {
    kind: 'MINIVAN',
    name: 'Minivan',
    category: 'CAR',
    soundProfile: 'NORMAL',
    riderPosture: 'SEATED_CAR',
    width: 29,
    length: 56,
    maxSpeed: 380,
    accel: 285,
    turnSpeed: 2.6,
    grip: 0.91,
    mass: 1.55,
    maxHp: 175,
    colors: ['#0e7490', '#581c87', '#3f6212', '#9a3412', '#475569'],
  },
  TURBO_RACER: {
    kind: 'TURBO_RACER',
    name: 'Turbo GT Racer',
    category: 'CAR',
    soundProfile: 'SUPERCAR',
    riderPosture: 'SEATED_CAR',
    width: 30,
    length: 56,
    maxSpeed: 660,
    accel: 560,
    turnSpeed: 3.45,
    grip: 0.95,
    mass: 1.08,
    maxHp: 160,
    colors: ['#0369a1', '#9d174d', '#b91c1c', '#ca8a04'],
  },
  STUNT_BUGGY: {
    kind: 'STUNT_BUGGY',
    name: 'Neon Stunt Racer',
    category: 'CAR',
    soundProfile: 'SUPERCAR',
    riderPosture: 'SEATED_CAR',
    width: 30,
    length: 52,
    maxSpeed: 615,
    accel: 525,
    turnSpeed: 3.55,
    grip: 0.94,
    mass: 1.15,
    maxHp: 175,
    colors: ['#c2410c', '#0e7490', '#3f6212', '#334155'],
    offRoad: true,
  },
  CLASSIC_RACER: {
    kind: 'CLASSIC_RACER',
    name: 'Turbo Hot-Rod',
    category: 'CAR',
    soundProfile: 'MUSCLE',
    riderPosture: 'SEATED_CAR',
    width: 29,
    length: 54,
    maxSpeed: 575,
    accel: 495,
    turnSpeed: 3.25,
    grip: 0.92,
    mass: 1.25,
    maxHp: 170,
    colors: ['#334155', '#991b1b', '#1e40af', '#ca8a04'],
  },
  CYBER_HYPER: {
    kind: 'CYBER_HYPER',
    name: 'Cyber Hypercar X9',
    category: 'CAR',
    soundProfile: 'SUPERCAR',
    riderPosture: 'SEATED_CAR',
    width: 30,
    length: 58,
    maxSpeed: 740,
    accel: 640,
    turnSpeed: 3.65,
    grip: 0.96,
    mass: 1.05,
    maxHp: 195,
    colors: ['#0f172a', '#1e1b4b', '#083344', '#18181b'],
    isFuturistic: true,
  },
  HOVER_INTERCEPTOR: {
    kind: 'HOVER_INTERCEPTOR',
    name: 'Aero Hover-Interceptor',
    category: 'CAR',
    soundProfile: 'SUPERCAR',
    riderPosture: 'SEATED_CAR',
    width: 31,
    length: 56,
    maxSpeed: 705,
    accel: 610,
    turnSpeed: 3.8,
    grip: 0.95,
    mass: 1.1,
    maxHp: 210,
    colors: ['#0c4a6e', '#3b0764', '#111827', '#064e3b'],
    offRoad: true,
    isFuturistic: true,
  },
  PLASMA_RACER: {
    kind: 'PLASMA_RACER',
    name: 'Plasma F1 Proto',
    category: 'CAR',
    soundProfile: 'SUPERCAR',
    riderPosture: 'CONVERTIBLE',
    width: 28,
    length: 58,
    maxSpeed: 725,
    accel: 630,
    turnSpeed: 3.75,
    grip: 0.97,
    mass: 0.95,
    maxHp: 175,
    colors: ['#991b1b', '#0284c7', '#4f46e5', '#ca8a04'],
    isFuturistic: true,
  },
  QUANTUM_TRUCK: {
    kind: 'QUANTUM_TRUCK',
    name: 'Quantum 6x6 Cyber-Rig',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_TRUCK',
    width: 34,
    length: 66,
    maxSpeed: 520,
    accel: 430,
    turnSpeed: 2.75,
    grip: 0.94,
    mass: 2.6,
    maxHp: 350,
    colors: ['#1e293b', '#0f172a', '#312e81', '#14532d'],
    offRoad: true,
    isFuturistic: true,
  },
  CONVERTIBLE: {
    kind: 'CONVERTIBLE',
    name: 'Convertible',
    category: 'CAR',
    soundProfile: 'NORMAL',
    riderPosture: 'CONVERTIBLE',
    width: 27,
    length: 54,
    maxSpeed: 470,
    accel: 370,
    turnSpeed: 3.05,
    grip: 0.9,
    mass: 1.12,
    maxHp: 125,
    colors: ['#9f1239', '#0369a1', '#b45309', '#475569', '#15803d'],
  },
  JEEP: {
    kind: 'JEEP',
    name: 'Off-Road Jeep',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'CONVERTIBLE',
    width: 28,
    length: 52,
    maxSpeed: 385,
    accel: 310,
    turnSpeed: 2.75,
    grip: 0.92,
    mass: 1.65,
    maxHp: 215,
    colors: ['#365314', '#78350f', '#7f1d1d', '#1e293b', '#a16207'],
    offRoad: true,
  },
  VAN: {
    kind: 'VAN',
    name: 'Courier Van',
    category: 'CAR',
    soundProfile: 'NORMAL',
    riderPosture: 'SEATED_TRUCK',
    width: 30,
    length: 60,
    maxSpeed: 360,
    accel: 265,
    turnSpeed: 2.35,
    grip: 0.89,
    mass: 1.7,
    maxHp: 185,
    colors: ['#0369a1', '#3730a3', '#b45309', '#475569'],
  },
  ARMORED: {
    kind: 'ARMORED',
    name: 'Securicar 97',
    category: 'CAR',
    soundProfile: 'HEAVY',
    riderPosture: 'SEATED_TRUCK',
    width: 34,
    length: 68,
    maxSpeed: 340,
    accel: 245,
    turnSpeed: 2.0,
    grip: 0.9,
    mass: 3.2,
    maxHp: 380,
    colors: ['#1e293b'],
  },
  SPORTS_BIKE: {
    kind: 'SPORTS_BIKE',
    name: 'Sports Bike',
    category: 'BIKE',
    soundProfile: 'BIKE_SPORT',
    riderPosture: 'SPORT_BIKE',
    width: 14,
    length: 34,
    maxSpeed: 580,
    accel: 510,
    turnSpeed: 3.75,
    grip: 0.94,
    mass: 0.55,
    maxHp: 90,
    colors: ['#b91c1c', '#1d4ed8', '#b45309', '#18181b'],
  },
  CRUISER_BIKE: {
    kind: 'CRUISER_BIKE',
    name: 'Cruiser Bike',
    category: 'BIKE',
    soundProfile: 'BIKE_CRUISER',
    riderPosture: 'CRUISER_BIKE',
    width: 15,
    length: 36,
    maxSpeed: 380,
    accel: 295,
    turnSpeed: 2.85,
    grip: 0.91,
    mass: 0.82,
    maxHp: 115,
    colors: ['#18181b', '#7f1d1d', '#5c2d16', '#334155'],
  },
  SCOOTER: {
    kind: 'SCOOTER',
    name: 'Scooter',
    category: 'BIKE',
    soundProfile: 'SCOOTER',
    riderPosture: 'SCOOTER',
    width: 12,
    length: 28,
    maxSpeed: 300,
    accel: 250,
    turnSpeed: 3.9,
    grip: 0.94,
    mass: 0.4,
    maxHp: 75,
    colors: ['#0284c7', '#be123c', '#ca8a04', '#334155', '#047857'],
  },
  DIRT_BIKE: {
    kind: 'DIRT_BIKE',
    name: 'Dirt Bike',
    category: 'BIKE',
    soundProfile: 'BIKE_SPORT',
    riderPosture: 'DIRT_BIKE',
    width: 13,
    length: 33,
    maxSpeed: 430,
    accel: 410,
    turnSpeed: 3.95,
    grip: 0.92,
    mass: 0.48,
    maxHp: 95,
    colors: ['#c2410c', '#15803d', '#ca8a04', '#1d4ed8'],
    offRoad: true,
  },
  MOTO: {
    kind: 'MOTO',
    name: 'Sports Bike',
    category: 'BIKE',
    soundProfile: 'BIKE_SPORT',
    riderPosture: 'SPORT_BIKE',
    width: 14,
    length: 34,
    maxSpeed: 550,
    accel: 480,
    turnSpeed: 3.7,
    grip: 0.94,
    mass: 0.55,
    maxHp: 90,
    colors: ['#b91c1c', '#0369a1', '#c2410c', '#15803d'],
  },
  BICYCLE: {
    kind: 'BICYCLE',
    name: 'Bicycle',
    category: 'BICYCLE',
    soundProfile: 'BICYCLE',
    riderPosture: 'BICYCLE',
    width: 10,
    length: 27,
    maxSpeed: 195,
    accel: 225,
    turnSpeed: 4.1,
    grip: 0.96,
    mass: 0.25,
    maxHp: 60,
    colors: ['#991b1b', '#0369a1', '#15803d', '#18181b', '#a16207'],
    offRoad: true,
  },
  SMALL_PLANE: {
    kind: 'SMALL_PLANE',
    name: 'Liberty Skyhawk Plane',
    category: 'PLANE',
    soundProfile: 'PLANE',
    riderPosture: 'SEATED_CAR',
    width: 44,
    length: 62,
    maxSpeed: 760,
    accel: 420,
    turnSpeed: 2.1,
    grip: 0.96,
    mass: 1.8,
    maxHp: 320,
    colors: ['#f8fafc', '#dc2626', '#0284c7'],
    offRoad: true,
  },
};

export interface BridgeSpan {
  id: string;
  name: string;
  orientation: 'NS' | 'EW';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

export interface CityMapData {
  tiles: TileKind[][]; // [row][col]
  districts: DistrictId[][];
  buildings: Building[];
  intersections: IntersectionLight[];
  payphones: Payphone[];
  garages: Garage[];
  ramps: StuntRamp[];
  pickups: Pickup[];
  openPlaces: OpenPlace[];
  roadCols: number[];
  roadRows: number[];
  bridges: BridgeSpan[];
  cricketArena: {
    centerX: number;
    centerY: number;
    radius: number;
    pitchHalfLen: number;
  };
  golfCourse: {
    centerX: number;
    centerY: number;
    teeX: number;
    teeY: number;
    cupX: number;
    cupY: number;
    pondX: number;
    pondY: number;
    pondR: number;
    bunkers: Array<{ x: number; y: number; r: number }>;
  };
  asphaltTrackLoop: Array<{ x: number; y: number }>;
  offroadTrackLoop: Array<{ x: number; y: number }>;
  airport: {
    runwayX1: number;
    runwayX2: number;
    runwayY: number;
    terminalX: number;
    terminalY: number;
    planeSpawnX: number;
    planeSpawnY: number;
  };
  zooArea: {
    gateX: number;
    gateY: number;
    northCenterX: number;
    northCenterY: number;
    southCenterX: number;
    southCenterY: number;
  };
  zooEnclosures: ZooEnclosure[];
  villageArea: {
    centerX: number;
    centerY: number;
  };
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getDistrictAt(col: number, row: number): DistrictId {
  if (col >= 25 && row <= 18) return 'APEX_ISLAND';
  if (col >= 12 && row >= 25) return 'EMERALD_ISLAND';
  if (col <= 11 && row >= 25) return 'OUTLAW_ISLAND';
  if (col <= 2 && row >= 12) return 'SUNSET_BEACH';
  if (row >= 20 && col <= 10) return 'SUNSET_BEACH';
  if (col <= 5 && row <= 2) return 'LIBERTY_HILLS';
  if (col >= 19) return 'HARBOR';
  if (col >= 7 && col <= 11 && row >= 7 && row <= 11) return 'CENTRAL_PARK';
  if (col <= 11 && row <= 11) return 'DOWNTOWN';
  if (col >= 12 && col < 19 && row <= 11) return 'CHINATOWN';
  return 'MIDTOWN';
}

export function getDistrictAtWorld(x: number, y: number): DistrictId {
  const col = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(x / TILE_SIZE)));
  const row = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(y / TILE_SIZE)));
  return getDistrictAt(col, row);
}

/**
 * Continuous coastal landscape heightfield (returns meters directly).
 * Supports elevated arched bridges, flat stadium & asphalt circuits, undulating off-road berms,
 * rolling golf greens & hazards, beach slopes, and deep ocean floor.
 */
export function getCoastalTerrainHeight(map: CityMapData, wx: number, wy: number): number {
  const col = Math.floor(wx / TILE_SIZE);
  const row = Math.floor(wy / TILE_SIZE);
  if (col < 0 || row < 0 || col >= GRID_SIZE || row >= GRID_SIZE) {
    return -2.4;
  }
  const tile = map.tiles[row][col];
  const nx = wx / TILE_SIZE;
  const ny = wy / TILE_SIZE;

  if (tile === 'BRIDGE_EW' || tile === 'BRIDGE_NS') {
    for (const b of map.bridges) {
      if (b.orientation === 'EW' && tile === 'BRIDGE_EW') {
        if (Math.abs(wy - b.y1) <= b.width * 0.56 && wx >= b.x1 - 4 && wx <= b.x2 + 4) {
          const t = Math.max(0, Math.min(1, (wx - b.x1) / Math.max(1, b.x2 - b.x1)));
          return 0.1 + Math.sin(t * Math.PI) * 3.8;
        }
      } else if (b.orientation === 'NS' && tile === 'BRIDGE_NS') {
        if (Math.abs(wx - b.x1) <= b.width * 0.56 && wy >= b.y1 - 4 && wy <= b.y2 + 4) {
          const t = Math.max(0, Math.min(1, (wy - b.y1) / Math.max(1, b.y2 - b.y1)));
          return 0.1 + Math.sin(t * Math.PI) * 3.8;
        }
      }
    }
    return 1.8;
  }

  if (tile === 'WATER') {
    return -2.0 - Math.sin(nx * 0.7 + ny * 0.4) * 0.25;
  }

  if (tile === 'BEACH') {
    const fx = (wx % TILE_SIZE) / TILE_SIZE;
    const fy = (wy % TILE_SIZE) / TILE_SIZE;
    let shoreT = 1;
    if (col <= 1) shoreT = Math.min(shoreT, fx);
    if (row >= 20 && row <= 22) shoreT = Math.min(shoreT, 1 - fy);
    if (row >= 33) shoreT = Math.min(shoreT, 1 - fy);
    if (col >= 35) shoreT = Math.min(shoreT, 1 - fx);
    const dune = Math.sin(nx * 2.1 + ny * 1.4) * 0.14;
    return -0.22 + shoreT * 0.65 + dune;
  }

  if (tile === 'HILL') {
    const hillWave =
      Math.sin(nx * 0.95 + 0.5) * 1.6 +
      Math.cos(ny * 1.15 - 0.3) * 1.4 +
      Math.sin((nx + ny) * 1.6) * 0.65;
    return Math.max(0.25, 2.2 + hillWave);
  }

  if (tile === 'STADIUM') {
    return 0.14;
  }

  if (tile === 'RACETRACK' || tile === 'AIRPORT') {
    return 0.12;
  }

  if (tile === 'GOLF') {
    const g = map.golfCourse;
    if (Math.hypot(wx - g.pondX, wy - g.pondY) < g.pondR) {
      return -0.65;
    }
    for (const bk of g.bunkers) {
      if (Math.hypot(wx - bk.x, wy - bk.y) < bk.r) return -0.18;
    }
    if (Math.hypot(wx - g.cupX, wy - g.cupY) < 95) {
      return 0.35;
    }
    return 0.16 + Math.sin(nx * 1.2) * Math.cos(ny * 1.1) * 0.28;
  }

  if (tile === 'OFFROAD_TRACK') {
    const mogul = Math.sin(nx * 2.8) * Math.cos(ny * 2.5) * 0.52;
    const berm = Math.sin((nx + ny) * 1.8) * 0.35;
    return Math.max(0.12, 0.45 + mogul + berm);
  }

  if (tile === 'PARK') {
    return 0.1 + Math.sin(nx * 1.5) * Math.cos(ny * 1.5) * 0.18;
  }

  if (tile === 'PIER') {
    return 0.42;
  }

  return 0.08;
}

const BUILDING_PALETTES: Record<
  DistrictId,
  Array<{
    name: string;
    roof: string;
    wall: string;
    accent: string;
    neon?: string;
    workplace: WorkplaceType;
    style: BuildingStyle;
    shapes: BuildingShape[];
    minH: number;
    maxH: number;
  }>
> = {
  DOWNTOWN: [
    { name: 'Liberty Tower', roof: '#18202c', wall: '#0f172a', accent: '#0284c7', neon: 'LIBERTY CORP', workplace: 'OFFICE', style: 'GLASS_SKYSCRAPER', shapes: ['OCTAGON', 'TWIN_TOWER', 'STEPPED'], minH: 130, maxH: 220 },
    { name: 'First National Bank', roof: '#475569', wall: '#334155', accent: '#d97706', neon: 'METRO BANK', workplace: 'BANK', style: 'ART_DECO_BANK', shapes: ['STEPPED', 'U_COURTYARD', 'T_CROSS'], minH: 76, maxH: 138 },
    { name: 'Omni Exchange', roof: '#111827', wall: '#1e293b', accent: '#0891b2', workplace: 'OFFICE', style: 'GLASS_SKYSCRAPER', shapes: ['TWIN_TOWER', 'L_WING', 'OCTAGON'], minH: 118, maxH: 205 },
    { name: 'Metro Police HQ', roof: '#1e293b', wall: '#334155', accent: '#2563eb', neon: 'LCPD HQ', workplace: 'POLICE_HQ', style: 'ART_DECO_BANK', shapes: ['U_COURTYARD', 'T_CROSS'], minH: 52, maxH: 88 },
    { name: 'Apex Espresso', roof: '#5c2d16', wall: '#44403c', accent: '#d97706', neon: '24H CAFE', workplace: 'COFFEE_SHOP', style: 'DINER_STOREFRONT', shapes: ['STRIP_LOW', 'L_WING'], minH: 18, maxH: 34 },
  ],
  CHINATOWN: [
    { name: 'Golden Dragon Noodle', roof: '#7f1d1d', wall: '#450a0a', accent: '#ca8a04', neon: 'NOODLES', workplace: 'DINER', style: 'CHINATOWN_PAGODA', shapes: ['STEPPED', 'BLOCK'], minH: 36, maxH: 78 },
    { name: 'Jade Arcade', roof: '#312e81', wall: '#1e1b4b', accent: '#be185d', neon: 'ARCADE 97', workplace: 'MARKET', style: 'DINER_STOREFRONT', shapes: ['STRIP_LOW', 'L_WING'], minH: 20, maxH: 38 },
    { name: 'Lotus Market', roof: '#6b1414', wall: '#4c1111', accent: '#e11d48', neon: 'MARKET', workplace: 'MARKET', style: 'CHINATOWN_PAGODA', shapes: ['U_COURTYARD', 'T_CROSS', 'BLOCK'], minH: 34, maxH: 66 },
    { name: 'Red Lantern Lofts', roof: '#3f3f46', wall: '#27272a', accent: '#dc2626', workplace: 'APARTMENT', style: 'MIDTOWN_BROWNSTONE', shapes: ['L_WING', 'U_COURTYARD', 'BLOCK'], minH: 58, maxH: 108 },
  ],
  HARBOR: [
    { name: 'Pier 42 Warehouse', roof: '#334155', wall: '#1e293b', accent: '#c2410c', neon: 'CARGO 42', workplace: 'DOCKS', style: 'HARBOR_WAREHOUSE', shapes: ['STRIP_LOW', 'L_WING', 'BLOCK'], minH: 24, maxH: 52 },
    { name: 'Atlantic Shipping', roof: '#365314', wall: '#293e14', accent: '#ca8a04', workplace: 'DOCKS', style: 'HARBOR_WAREHOUSE', shapes: ['T_CROSS', 'BLOCK'], minH: 34, maxH: 68 },
    { name: 'Harbor Chop Shop', roof: '#3f3b36', wall: '#292524', accent: '#c2410c', neon: 'CHOP SHOP', workplace: 'GARAGE', style: 'HARBOR_WAREHOUSE', shapes: ['STRIP_LOW', 'BLOCK'], minH: 20, maxH: 36 },
  ],
  MIDTOWN: [
    { name: 'Starlight Diner', roof: '#5c2414', wall: '#3b150c', accent: '#d97706', neon: 'DINER', workplace: 'DINER', style: 'DINER_STOREFRONT', shapes: ['STRIP_LOW', 'BLOCK'], minH: 18, maxH: 32 },
    { name: 'Midtown Brownstones', roof: '#44403c', wall: '#6b3626', accent: '#65a30d', workplace: 'APARTMENT', style: 'MIDTOWN_BROWNSTONE', shapes: ['U_COURTYARD', 'L_WING', 'T_CROSS', 'BLOCK'], minH: 48, maxH: 104 },
    { name: 'All Saints Hospital', roof: '#94a3b8', wall: '#64748b', accent: '#dc2626', neon: 'HOSPITAL', workplace: 'HOSPITAL', style: 'HOSPITAL_CIVIC', shapes: ['T_CROSS', 'U_COURTYARD'], minH: 74, maxH: 112 },
    { name: 'Benson Auto Repair', roof: '#27272a', wall: '#18181b', accent: '#d97706', neon: 'GARAGE', workplace: 'GARAGE', style: 'HARBOR_WAREHOUSE', shapes: ['STRIP_LOW', 'L_WING'], minH: 22, maxH: 38 },
    { name: 'Corner Roasters', roof: '#52525b', wall: '#3f3f46', accent: '#ca8a04', workplace: 'COFFEE_SHOP', style: 'DINER_STOREFRONT', shapes: ['STRIP_LOW', 'L_WING'], minH: 20, maxH: 38 },
  ],
  CENTRAL_PARK: [
    { name: 'Park Conservatory', roof: '#365314', wall: '#78716c', accent: '#65a30d', workplace: 'PARK_PLAZA', style: 'HOSPITAL_CIVIC', shapes: ['U_COURTYARD', 'OCTAGON'], minH: 24, maxH: 38 },
  ],
  SUNSET_BEACH: [
    { name: 'Boardwalk Surf Cafe', roof: '#0e7490', wall: '#a89274', accent: '#0891b2', neon: 'SURF CLUB', workplace: 'COFFEE_SHOP', style: 'DINER_STOREFRONT', shapes: ['STRIP_LOW', 'L_WING'], minH: 18, maxH: 30 },
  ],
  LIBERTY_HILLS: [
    { name: 'Hillside Villa', roof: '#6b2c1a', wall: '#9a8c7c', accent: '#d97706', workplace: 'APARTMENT', style: 'MIDTOWN_BROWNSTONE', shapes: ['L_WING', 'U_COURTYARD'], minH: 24, maxH: 44 },
  ],
  APEX_ISLAND: [
    { name: 'Apex Motorsport Paddock', roof: '#0f172a', wall: '#1e293b', accent: '#38bdf8', neon: 'APEX GP', workplace: 'GARAGE', style: 'GLASS_SKYSCRAPER', shapes: ['STRIP_LOW', 'L_WING'], minH: 28, maxH: 56 },
    { name: 'Cyber Future Showroom', roof: '#1e1b4b', wall: '#090d16', accent: '#ec4899', neon: 'FUTURE TECH', workplace: 'OFFICE', style: 'GLASS_SKYSCRAPER', shapes: ['OCTAGON', 'STEPPED'], minH: 45, maxH: 85 },
  ],
  EMERALD_ISLAND: [
    { name: 'Emerald Bay Resort', roof: '#0f766e', wall: '#e2e8f0', accent: '#f59e0b', neon: 'RESORT', workplace: 'APARTMENT', style: 'HOSPITAL_CIVIC', shapes: ['U_COURTYARD', 'L_WING'], minH: 34, maxH: 72 },
    { name: 'Links Clubhouse', roof: '#7c2d12', wall: '#d6d3d1', accent: '#22c55e', neon: 'GOLF CLUB', workplace: 'COFFEE_SHOP', style: 'MIDTOWN_BROWNSTONE', shapes: ['STRIP_LOW', 'T_CROSS'], minH: 22, maxH: 34 },
  ],
  OUTLAW_ISLAND: [
    { name: 'Dust Devil Garage', roof: '#78350f', wall: '#451a03', accent: '#f97316', neon: 'RALLY HQ', workplace: 'GARAGE', style: 'HARBOR_WAREHOUSE', shapes: ['STRIP_LOW', 'BLOCK'], minH: 20, maxH: 34 },
    { name: 'Outlaw Bunkhouse', roof: '#3f3f46', wall: '#57534e', accent: '#ef4444', neon: 'SALOON', workplace: 'DINER', style: 'DINER_STOREFRONT', shapes: ['L_WING', 'STRIP_LOW'], minH: 22, maxH: 38 },
  ],
};

export function generateCityMap(): CityMapData {
  const rand = seededRand(199702);
  const tiles: TileKind[][] = [];
  const districts: DistrictId[][] = [];
  const buildings: Building[] = [];
  const intersections: IntersectionLight[] = [];

  // Mainland + island road columns/rows
  const mainlandRoadCols = [3, 6, 9, 12, 15, 18, 21];
  const mainlandRoadRows = [3, 6, 9, 12, 15, 18, 21];
  const roadCols = [3, 6, 9, 12, 15, 18, 21, 26, 32, 34];
  const roadRows = [3, 6, 9, 12, 15, 18, 21, 26, 29, 32];

  const isMainlandRoadCol = (c: number) => mainlandRoadCols.includes(c);
  const isMainlandRoadRow = (r: number) => mainlandRoadRows.includes(r);

  for (let r = 0; r < GRID_SIZE; r++) {
    tiles[r] = [];
    districts[r] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      const dist = getDistrictAt(c, r);
      districts[r][c] = dist;

      // ========== BRIDGES OVER OCEAN CHANNELS ==========
      // 1. East Apex North Bridge (row 9, cols 22..25) & South Bridge (row 15, cols 22..25)
      if ((r === 9 || r === 15) && c >= 22 && c <= 25) {
        tiles[r][c] = 'BRIDGE_EW';
        continue;
      }
      // 2. Midtown -> Emerald Resort Golden Gate Bridge (col 15, rows 22..25)
      if (c === 15 && r >= 22 && r <= 25) {
        tiles[r][c] = 'BRIDGE_NS';
        continue;
      }
      // 3. Sunset -> Outlaw Suspension Bridge (col 6, rows 22..25)
      if (c === 6 && r >= 22 && r <= 25) {
        tiles[r][c] = 'BRIDGE_NS';
        continue;
      }
      // 4. Apex -> Emerald Ocean Causeway (col 27, rows 16..25)
      if (c === 27 && r >= 16 && r <= 25) {
        tiles[r][c] = 'BRIDGE_NS';
        continue;
      }
      // 5. Outlaw <-> Emerald Southern Isles Bridge (row 29, cols 10..12)
      if (r === 29 && c >= 10 && c <= 12) {
        tiles[r][c] = 'BRIDGE_EW';
        continue;
      }

      // ========== ISLAND 1: EAST APEX SPORTS, AIRPORT & RACING ISLAND (cols 26..35, rows 1..15) ==========
      if (c >= 26 && r <= 15) {
        if (r === 0) {
          tiles[r][c] = 'WATER';
          continue;
        }
        if (c === 35) {
          tiles[r][c] = r >= 4 && r <= 14 ? 'BEACH' : 'WATER';
          continue;
        }
        if (r === 1 || r === 2) {
          tiles[r][c] = c >= 26 && c <= 34 ? 'AIRPORT' : 'WATER';
          continue;
        }
        const apexRC = c === 26 || c === 31 || c === 34;
        const apexRR = r === 3 || r === 8 || r === 15 || (r === 9 && c === 26);
        // Racetrack (cols 27..33, rows 10..14)
        if (c >= 27 && c <= 33 && r >= 10 && r <= 14) {
          tiles[r][c] = 'RACETRACK';
          continue;
        }
        // Cricket Stadium (cols 27..30, rows 4..7)
        if (c >= 27 && c <= 30 && r >= 4 && r <= 7) {
          tiles[r][c] = 'STADIUM';
          continue;
        }
        // Roads on Apex Island
        if (apexRC && apexRR) {
          tiles[r][c] = 'INTERSECTION';
          intersections.push({
            col: c, row: r, x: c * TILE_SIZE + 80, y: r * TILE_SIZE + 80,
            phaseOffset: ((c + r) % 6) * 2.1, nsGreen: true, nsYellow: false, ewGreen: false, ewYellow: false,
          });
        } else if (c === 26 || c === 34 || (c === 31 && r >= 3 && r <= 9)) {
          tiles[r][c] = 'ROAD_NS';
        } else if (r === 3 || r === 8 || r === 15) {
          tiles[r][c] = 'ROAD_EW';
        } else if (r === 9) {
          tiles[r][c] = c >= 27 && c <= 33 ? 'PARK' : 'ROAD_EW';
        } else {
          tiles[r][c] = 'BUILDING';
        }
        continue;
      }

      // ========== ISLAND 2: SOUTH EMERALD GOLF & RESORT ISLAND (cols 13..27, rows 26..35) ==========
      if (c >= 13 && c <= 28 && r >= 26) {
        if (c === 28 || r === 35) {
          tiles[r][c] = 'WATER';
          continue;
        }
        if (r >= 33 && r <= 34) {
          tiles[r][c] = c >= 14 && c <= 26 ? 'BEACH' : 'WATER';
          continue;
        }
        // Golf Course (cols 16..23, rows 27..31)
        if (c >= 16 && c <= 23 && r >= 27 && r <= 31) {
          tiles[r][c] = 'GOLF';
          continue;
        }
        const emRC = c === 15 || c === 24 || c === 27;
        const emRR = r === 26 || r === 32 || (r === 29 && c <= 15);
        if (emRC && emRR) {
          tiles[r][c] = 'INTERSECTION';
          intersections.push({
            col: c, row: r, x: c * TILE_SIZE + 80, y: r * TILE_SIZE + 80,
            phaseOffset: ((c + r) % 6) * 2.1, nsGreen: true, nsYellow: false, ewGreen: false, ewYellow: false,
          });
        } else if (c === 15 || c === 24 || (c === 27 && r <= 32)) {
          tiles[r][c] = 'ROAD_NS';
        } else if (r === 26 || r === 32 || (r === 29 && c >= 13 && c <= 15)) {
          tiles[r][c] = 'ROAD_EW';
        } else if (c === 13 && r >= 30) {
          tiles[r][c] = 'BEACH';
        } else if (c >= 25 && c <= 26 && r >= 28 && r <= 30) {
          tiles[r][c] = 'PARK';
        } else {
          tiles[r][c] = 'BUILDING';
        }
        continue;
      }

      // ========== ISLAND 3: SOUTHWEST OUTLAW OFF-ROAD ISLAND (cols 1..9, rows 26..34) ==========
      if (c >= 1 && c <= 9 && r >= 26 && r <= 34) {
        if (r === 34) {
          tiles[r][c] = 'WATER';
          continue;
        }
        if (r === 33) {
          tiles[r][c] = c >= 2 && c <= 8 ? 'BEACH' : 'WATER';
          continue;
        }
        // Off-road Rally Track (cols 3..8, rows 27..31)
        if (c >= 3 && c <= 8 && r >= 27 && r <= 31) {
          tiles[r][c] = 'OFFROAD_TRACK';
          continue;
        }
        const outRC = c === 2 || c === 9 || (c === 6 && r === 26);
        const outRR = r === 26 || r === 32 || (r === 29 && c === 9);
        if (outRC && outRR) {
          tiles[r][c] = 'INTERSECTION';
          intersections.push({
            col: c, row: r, x: c * TILE_SIZE + 80, y: r * TILE_SIZE + 80,
            phaseOffset: ((c + r) % 6) * 2.1, nsGreen: true, nsYellow: false, ewGreen: false, ewYellow: false,
          });
        } else if (c === 2 || c === 9) {
          tiles[r][c] = 'ROAD_NS';
        } else if (r === 26 || r === 32) {
          tiles[r][c] = 'ROAD_EW';
        } else {
          tiles[r][c] = 'BUILDING';
        }
        continue;
      }

      // ========== OPEN SEA CHANNELS AROUND ISLANDS ==========
      if (c >= 22 || r >= 24) {
        // Keep mainland piers at col 22 rows 6, 12, 18
        if (c === 22 && (r === 6 || r === 12 || r === 18)) {
          tiles[r][c] = 'PIER';
        } else {
          tiles[r][c] = 'WATER';
        }
        continue;
      }

      // ========== MAINLAND (cols 0..21, rows 0..23) ==========
      if (c === 0 && r >= 10) {
        tiles[r][c] = r >= 18 || r === 11 ? 'WATER' : 'BEACH';
        continue;
      }
      if (c === 1 && r >= 12) {
        tiles[r][c] = r >= 22 ? 'WATER' : 'BEACH';
        continue;
      }
      if (c === 2 && r >= 15) {
        tiles[r][c] = r === 23 ? 'WATER' : 'BEACH';
        continue;
      }
      if (r === 23 && c <= 10) {
        tiles[r][c] = 'WATER';
        continue;
      }
      if (r === 22 && c >= 3 && c <= 9) {
        tiles[r][c] = 'BEACH';
        continue;
      }

      if ((r <= 2 && c <= 5) || (r === 0 && c <= 11)) {
        tiles[r][c] = r === 0 && c <= 2 ? 'WATER' : 'HILL';
        continue;
      }
      if (c === 0 && r <= 9) {
        tiles[r][c] = r <= 4 ? 'HILL' : 'BEACH';
        continue;
      }

      if (r === 23) {
        tiles[r][c] = isMainlandRoadCol(c) && c >= 12 ? 'PIER' : 'WATER';
        continue;
      }

      const rc = isMainlandRoadCol(c);
      const rr = isMainlandRoadRow(r);

      if (rc && rr) {
        tiles[r][c] = 'INTERSECTION';
        intersections.push({
          col: c,
          row: r,
          x: c * TILE_SIZE + TILE_SIZE / 2,
          y: r * TILE_SIZE + TILE_SIZE / 2,
          phaseOffset: ((c + r) % 6) * 2.1,
          nsGreen: true,
          nsYellow: false,
          ewGreen: false,
          ewYellow: false,
        });
      } else if (rc) {
        tiles[r][c] = 'ROAD_NS';
      } else if (rr) {
        tiles[r][c] = 'ROAD_EW';
      } else if (dist === 'CENTRAL_PARK') {
        tiles[r][c] = c === 8 && r === 8 ? 'BUILDING' : 'PARK';
      } else {
        if ((c === 5 && r === 14) || (c === 14 && r === 4) || (c === 16 && r === 17)) {
          tiles[r][c] = 'ALLEY';
        } else if ((c === 1 && r === 7) || (c === 2 && r === 8) || (c === 13 && r === 19)) {
          tiles[r][c] = 'PARK';
        } else {
          tiles[r][c] = 'BUILDING';
        }
      }
    }
  }

  // Build architecturally diverse buildings
  let bId = 1;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (tiles[r][c] !== 'BUILDING') continue;
      const dist = districts[r][c];
      const palette = BUILDING_PALETTES[dist] || BUILDING_PALETTES.DOWNTOWN;
      const spec = palette[Math.floor(rand() * palette.length)];
      const shape = spec.shapes[Math.floor(rand() * spec.shapes.length)];

      let w = 112;
      let h = 112;
      let offX = 24;
      let offY = 24;

      if (shape === 'STRIP_LOW') {
        if (rand() > 0.45) {
          w = 132 + Math.floor(rand() * 14);
          h = 66 + Math.floor(rand() * 28);
          offX = Math.floor((TILE_SIZE - w) / 2);
          offY = rand() > 0.5 ? 10 : TILE_SIZE - h - 10;
        } else {
          w = 66 + Math.floor(rand() * 28);
          h = 132 + Math.floor(rand() * 14);
          offX = rand() > 0.5 ? 10 : TILE_SIZE - w - 10;
          offY = Math.floor((TILE_SIZE - h) / 2);
        }
      } else if (shape === 'OCTAGON') {
        w = 92 + Math.floor(rand() * 34);
        h = w;
        offX = Math.floor((TILE_SIZE - w) / 2);
        offY = Math.floor((TILE_SIZE - h) / 2);
      } else if (shape === 'TWIN_TOWER' || shape === 'U_COURTYARD') {
        w = 130 + Math.floor(rand() * 16);
        h = 122 + Math.floor(rand() * 22);
        offX = Math.floor((TILE_SIZE - w) / 2);
        offY = Math.floor((TILE_SIZE - h) / 2);
      } else {
        const sizeRoll = rand();
        if (sizeRoll < 0.3) {
          w = 72 + Math.floor(rand() * 26);
          h = 74 + Math.floor(rand() * 26);
          offX = rand() > 0.5 ? 12 : TILE_SIZE - w - 12;
          offY = rand() > 0.5 ? 12 : TILE_SIZE - h - 12;
        } else if (sizeRoll < 0.65) {
          w = 96 + Math.floor(rand() * 36);
          h = 84 + Math.floor(rand() * 44);
          offX = Math.floor(10 + rand() * (TILE_SIZE - w - 20));
          offY = Math.floor(10 + rand() * (TILE_SIZE - h - 20));
        } else {
          w = 130 + Math.floor(rand() * 16);
          h = 126 + Math.floor(rand() * 18);
          offX = Math.floor((TILE_SIZE - w) / 2);
          offY = Math.floor((TILE_SIZE - h) / 2);
        }
      }

      const x = c * TILE_SIZE + offX;
      const y = r * TILE_SIZE + offY;
      const height = Math.round(spec.minH + rand() * (spec.maxH - spec.minH));

      buildings.push({
        id: `b_${bId++}`,
        name: spec.name,
        col: c,
        row: r,
        x,
        y,
        w,
        h,
        height,
        roofColor: spec.roof,
        wallColor: spec.wall,
        accentColor: spec.accent,
        neonSign: rand() > 0.42 ? spec.neon : undefined,
        district: dist,
        workplace: spec.workplace,
        style: spec.style,
        shape,
        hasHelipad: (dist === 'DOWNTOWN' && height > 135 && rand() > 0.45) || spec.workplace === 'HOSPITAL',
      });
    }
  }

  // 5 Ringing Payphones on sidewalk corners
  const payphones: Payphone[] = [
    { id: 'phone_1', x: 3 * TILE_SIZE + 14, y: 3 * TILE_SIZE + 14, district: 'DOWNTOWN', missionIndex: 0, ringing: true },
    { id: 'phone_2', x: 18 * TILE_SIZE + 14, y: 6 * TILE_SIZE + 14, district: 'HARBOR', missionIndex: 1, ringing: true },
    { id: 'phone_3', x: 6 * TILE_SIZE + 14, y: 15 * TILE_SIZE + 14, district: 'MIDTOWN', missionIndex: 2, ringing: true },
    { id: 'phone_4', x: 15 * TILE_SIZE + 14, y: 3 * TILE_SIZE + 14, district: 'CHINATOWN', missionIndex: 3, ringing: true },
    { id: 'phone_5', x: 9 * TILE_SIZE + 14, y: 6 * TILE_SIZE + 14, district: 'DOWNTOWN', missionIndex: 4, ringing: true },
  ];

  // 3 Pay 'n' Spray Garages
  const garages: Garage[] = [
    { id: 'garage_midtown', name: "Midtown Pay 'n' Spray", x: 5 * TILE_SIZE + 20, y: 14 * TILE_SIZE + 20, w: 120, h: 120, district: 'MIDTOWN' },
    { id: 'garage_chinatown', name: 'Jade Respray', x: 14 * TILE_SIZE + 20, y: 4 * TILE_SIZE + 20, w: 120, h: 120, district: 'CHINATOWN' },
    { id: 'garage_harbor', name: 'Harbor Chop & Spray', x: 16 * TILE_SIZE + 20, y: 17 * TILE_SIZE + 20, w: 120, h: 120, district: 'HARBOR' },
  ];

  // Stunt Ramps on mainland + Outlaw Island
  const ramps: StuntRamp[] = [
    { id: 'ramp_1', x: 6 * TILE_SIZE + 44, y: 10 * TILE_SIZE + 50, w: 34, h: 64, angle: -Math.PI / 2 },
    { id: 'ramp_2', x: 12 * TILE_SIZE + 82, y: 16 * TILE_SIZE + 50, w: 34, h: 64, angle: Math.PI / 2 },
    { id: 'ramp_3', x: 15 * TILE_SIZE + 50, y: 6 * TILE_SIZE + 84, w: 64, h: 34, angle: 0 },
    { id: 'ramp_4', x: 21 * TILE_SIZE + 44, y: 12 * TILE_SIZE + 50, w: 34, h: 64, angle: 0 },
    { id: 'ramp_5', x: 9 * TILE_SIZE + 50, y: 18 * TILE_SIZE + 44, w: 64, h: 34, angle: Math.PI },
    { id: 'ramp_outlaw_1', x: 5 * TILE_SIZE + 50, y: 27 * TILE_SIZE + 80, w: 64, h: 36, angle: 0 },
    { id: 'ramp_outlaw_2', x: 6 * TILE_SIZE + 50, y: 31 * TILE_SIZE + 60, w: 64, h: 36, angle: Math.PI },
  ];

  // Pickups across mainland & new islands
  const pickups: Pickup[] = [
    { id: 'pk_uzi_1', kind: 'AMMO_UZI', x: 5 * TILE_SIZE + 80, y: 14 * TILE_SIZE + 80, amount: 45, respawnTimer: 0 },
    { id: 'pk_uzi_2', kind: 'AMMO_UZI', x: 14 * TILE_SIZE + 80, y: 4 * TILE_SIZE + 80, amount: 45, respawnTimer: 0 },
    { id: 'pk_sg_1', kind: 'AMMO_SHOTGUN', x: 16 * TILE_SIZE + 80, y: 17 * TILE_SIZE + 80, amount: 16, respawnTimer: 0 },
    { id: 'pk_hp_1', kind: 'HEALTH', x: 8 * TILE_SIZE + 80, y: 9 * TILE_SIZE + 80, amount: 50, respawnTimer: 0 },
    { id: 'pk_hp_2', kind: 'HEALTH', x: 4 * TILE_SIZE + 140, y: 18 * TILE_SIZE + 20, amount: 50, respawnTimer: 0 },
    { id: 'pk_arm_1', kind: 'ARMOR', x: 2 * TILE_SIZE + 140, y: 3 * TILE_SIZE + 20, amount: 50, respawnTimer: 0 },
    { id: 'pk_arm_2', kind: 'ARMOR', x: 19 * TILE_SIZE + 140, y: 12 * TILE_SIZE + 20, amount: 50, respawnTimer: 0 },
    { id: 'pk_bribe_1', kind: 'BRIBE', x: 10 * TILE_SIZE + 80, y: 10 * TILE_SIZE + 80, amount: 1, respawnTimer: 0 },
    { id: 'pk_bribe_2', kind: 'BRIBE', x: 18 * TILE_SIZE + 140, y: 15 * TILE_SIZE + 20, amount: 1, respawnTimer: 0 },
    { id: 'pk_cash_1', kind: 'CASH', x: 7 * TILE_SIZE + 80, y: 8 * TILE_SIZE + 80, amount: 250, respawnTimer: 0 },
    { id: 'pk_cash_2', kind: 'CASH', x: 21 * TILE_SIZE + 140, y: 6 * TILE_SIZE + 80, amount: 350, respawnTimer: 0 },
    { id: 'pk_cash_beach', kind: 'CASH', x: 1 * TILE_SIZE + 80, y: 16 * TILE_SIZE + 80, amount: 300, respawnTimer: 0 },
    { id: 'pk_cash_apex', kind: 'CASH', x: 30 * TILE_SIZE + 80, y: 9 * TILE_SIZE + 80, amount: 500, respawnTimer: 0 },
    { id: 'pk_cash_emerald', kind: 'CASH', x: 20 * TILE_SIZE + 80, y: 33 * TILE_SIZE + 80, amount: 500, respawnTimer: 0 },
    { id: 'pk_cash_outlaw', kind: 'CASH', x: 5 * TILE_SIZE + 80, y: 29 * TILE_SIZE + 80, amount: 500, respawnTimer: 0 },
  ];

  // Enterable Houses, 24/7 Marts, and 21+ Neon Nightclub Pubs
  const findBldAt = (col: number, row: number) => buildings.find((b) => b.col === col && b.row === row);
  const openPlaces: OpenPlace[] = [];

  const placeSpecs: Array<{
    id: string;
    kind: 'HOUSE' | 'MART' | 'PUB';
    name: string;
    col: number;
    row: number;
    doorX: number;
    doorY: number;
    neon: string;
    accent: string;
  }> = [
    {
      id: 'house_main',
      kind: 'HOUSE',
      name: 'Your Liberty House',
      col: 4,
      row: 4,
      doorX: 4 * TILE_SIZE + TILE_SIZE * 0.5,
      doorY: 4 * TILE_SIZE - 4,
      neon: 'MY HOUSE',
      accent: '#38bdf8',
    },
    {
      id: 'mart_downtown',
      kind: 'MART',
      name: 'Liberty 24/7 Mart',
      col: 5,
      row: 4,
      doorX: 5 * TILE_SIZE + TILE_SIZE * 0.5,
      doorY: 4 * TILE_SIZE - 4,
      neon: 'OPEN 24/7',
      accent: '#22c55e',
    },
    {
      id: 'mart_chinatown',
      kind: 'MART',
      name: 'Jade Express Mart',
      col: 13,
      row: 4,
      doorX: 13 * TILE_SIZE + TILE_SIZE * 0.5,
      doorY: 4 * TILE_SIZE - 4,
      neon: 'OPEN 24/7',
      accent: '#22c55e',
    },
    {
      id: 'mart_midtown',
      kind: 'MART',
      name: 'Midtown Corner Mart',
      col: 8,
      row: 14,
      doorX: 9 * TILE_SIZE + 4,
      doorY: 14 * TILE_SIZE + TILE_SIZE * 0.5,
      neon: 'OPEN 24/7',
      accent: '#22c55e',
    },
    {
      id: 'mart_beach',
      kind: 'MART',
      name: 'Sunset Surf Mart',
      col: 4,
      row: 19,
      doorX: 4 * TILE_SIZE - 4,
      doorY: 19 * TILE_SIZE + TILE_SIZE * 0.5,
      neon: 'OPEN 24/7',
      accent: '#22c55e',
    },
    {
      id: 'pub_downtown',
      kind: 'PUB',
      name: 'Club Eclipse 21+ Pub',
      col: 7,
      row: 4,
      doorX: 7 * TILE_SIZE + TILE_SIZE * 0.5,
      doorY: 4 * TILE_SIZE - 4,
      neon: 'PUB 21+',
      accent: '#ec4899',
    },
    {
      id: 'pub_apex',
      kind: 'PUB',
      name: 'Apex VIP Sky Pub 21+',
      col: 32,
      row: 4,
      doorX: 32 * TILE_SIZE + TILE_SIZE * 0.5,
      doorY: 4 * TILE_SIZE - 4,
      neon: 'CLUB 21+',
      accent: '#ec4899',
    },
    {
      id: 'pub_emerald',
      kind: 'PUB',
      name: 'Emerald Velvet Lounge 21+',
      col: 14,
      row: 27,
      doorX: 14 * TILE_SIZE + TILE_SIZE * 0.5,
      doorY: 27 * TILE_SIZE - 4,
      neon: 'LOUNGE 21+',
      accent: '#a855f7',
    },
    {
      id: 'pub_outlaw',
      kind: 'PUB',
      name: 'Outlaw Neon Saloon 21+',
      col: 1,
      row: 28,
      doorX: 2 * TILE_SIZE - 4,
      doorY: 28 * TILE_SIZE + TILE_SIZE * 0.5,
      neon: 'SALOON 21+',
      accent: '#f43f5e',
    },
  ];

  for (const ps of placeSpecs) {
    const bld = findBldAt(ps.col, ps.row);
    if (bld) {
      bld.name = ps.name;
      bld.neonSign = ps.neon;
      bld.accentColor = ps.accent;
      if (ps.kind === 'HOUSE') {
        bld.style = 'MIDTOWN_BROWNSTONE';
        bld.shape = 'L_WING';
        bld.wallColor = '#6b3626';
        bld.roofColor = '#334155';
        bld.height = 46;
        bld.x = ps.col * TILE_SIZE + 14;
        bld.y = ps.row * TILE_SIZE + 6;
        bld.w = 132;
        bld.h = 118;
      } else if (ps.kind === 'PUB') {
        bld.style = 'DINER_STOREFRONT';
        bld.shape = 'STRIP_LOW';
        bld.wallColor = '#1e1b4b';
        bld.roofColor = '#0f172a';
        bld.height = 42;
        bld.workplace = 'DINER';
        if (ps.col === 1 && ps.row === 28) {
          bld.x = ps.col * TILE_SIZE + 22;
          bld.y = ps.row * TILE_SIZE + 10;
          bld.w = 132;
          bld.h = 140;
        } else {
          bld.x = ps.col * TILE_SIZE + 8;
          bld.y = ps.row * TILE_SIZE + 6;
          bld.w = 144;
          bld.h = 114;
        }
      } else {
        bld.style = 'DINER_STOREFRONT';
        bld.shape = 'STRIP_LOW';
        bld.height = 36;
        bld.workplace = 'MARKET';
        if (ps.col === 8 && ps.row === 14) {
          bld.x = ps.col * TILE_SIZE + 22;
          bld.y = ps.row * TILE_SIZE + 10;
          bld.w = 132;
          bld.h = 140;
        } else if (ps.col === 4 && ps.row === 19) {
          bld.x = ps.col * TILE_SIZE + 6;
          bld.y = ps.row * TILE_SIZE + 10;
          bld.w = 132;
          bld.h = 140;
        } else {
          bld.x = ps.col * TILE_SIZE + 8;
          bld.y = ps.row * TILE_SIZE + 6;
          bld.w = 144;
          bld.h = 114;
        }
      }
    }
    openPlaces.push({
      id: ps.id,
      kind: ps.kind,
      name: ps.name,
      district: districts[ps.row]?.[ps.col] || 'DOWNTOWN',
      doorX: ps.doorX,
      doorY: ps.doorY,
      buildingId: bld?.id || 'b_1',
    });
  }

  const bridges: BridgeSpan[] = [
    {
      id: 'bridge_apex_north',
      name: 'Apex Harbor Skybridge',
      orientation: 'EW',
      x1: 22 * TILE_SIZE,
      y1: 9 * TILE_SIZE + 80,
      x2: 26 * TILE_SIZE,
      y2: 9 * TILE_SIZE + 80,
      width: 112,
    },
    {
      id: 'bridge_apex_south',
      name: 'Grand Prix Marina Bridge',
      orientation: 'EW',
      x1: 22 * TILE_SIZE,
      y1: 15 * TILE_SIZE + 80,
      x2: 26 * TILE_SIZE,
      y2: 15 * TILE_SIZE + 80,
      width: 112,
    },
    {
      id: 'bridge_midtown_emerald',
      name: 'Liberty Golden Gate Bridge',
      orientation: 'NS',
      x1: 15 * TILE_SIZE + 80,
      y1: 22 * TILE_SIZE,
      x2: 15 * TILE_SIZE + 80,
      y2: 26 * TILE_SIZE,
      width: 112,
    },
    {
      id: 'bridge_sunset_outlaw',
      name: 'Sunset Outlaw Bridge',
      orientation: 'NS',
      x1: 6 * TILE_SIZE + 80,
      y1: 22 * TILE_SIZE,
      x2: 6 * TILE_SIZE + 80,
      y2: 26 * TILE_SIZE,
      width: 112,
    },
    {
      id: 'bridge_apex_emerald',
      name: 'Apex-Emerald Ocean Causeway',
      orientation: 'NS',
      x1: 27 * TILE_SIZE + 80,
      y1: 16 * TILE_SIZE,
      x2: 27 * TILE_SIZE + 80,
      y2: 26 * TILE_SIZE,
      width: 112,
    },
    {
      id: 'bridge_southern_isles',
      name: 'Southern Isles Bridge',
      orientation: 'EW',
      x1: 10 * TILE_SIZE,
      y1: 29 * TILE_SIZE + 80,
      x2: 13 * TILE_SIZE,
      y2: 29 * TILE_SIZE + 80,
      width: 112,
    },
  ];

  // Cricket Stadium center (cols 27..30, rows 4..7)
  const cricketArena = {
    centerX: 29 * TILE_SIZE,
    centerY: 6 * TILE_SIZE,
    radius: 280,
    pitchHalfLen: 88,
  };

  // Golf Course (cols 16..23, rows 27..31)
  const golfCourse = {
    centerX: 20 * TILE_SIZE,
    centerY: 29.5 * TILE_SIZE,
    teeX: 16.7 * TILE_SIZE,
    teeY: 29.7 * TILE_SIZE,
    cupX: 23.0 * TILE_SIZE,
    cupY: 28.6 * TILE_SIZE,
    pondX: 19.8 * TILE_SIZE,
    pondY: 30.6 * TILE_SIZE,
    pondR: 115,
    bunkers: [
      { x: 18.9 * TILE_SIZE, y: 28.4 * TILE_SIZE, r: 62 },
      { x: 22.1 * TILE_SIZE, y: 29.8 * TILE_SIZE, r: 68 },
    ],
  };

  // Smooth Asphalt Racing Track Loop on Apex Island (cols 27..33, rows 10..14)
  const cxA = 30.5 * TILE_SIZE;
  const cyA = 12.5 * TILE_SIZE;
  const rxA = 460;
  const ryA = 290;
  const asphaltTrackLoop: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * Math.PI * 2;
    const kink = Math.sin(t * 2) * 35;
    asphaltTrackLoop.push({
      x: cxA + Math.cos(t) * (rxA + kink),
      y: cyA + Math.sin(t) * ryA,
    });
  }

  // Rugged Off-Road Rally Loop on Outlaw Island (cols 3..8, rows 27..31)
  const cxO = 6 * TILE_SIZE;
  const cyO = 29.5 * TILE_SIZE;
  const rxO = 385;
  const ryO = 290;
  const offroadTrackLoop: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 20; i++) {
    const t = (i / 20) * Math.PI * 2;
    const wobble = Math.cos(t * 3) * 48;
    offroadTrackLoop.push({
      x: cxO + Math.cos(t) * (rxO + wobble),
      y: cyO + Math.sin(t) * (ryO - wobble * 0.4),
    });
  }

  const airport = {
    runwayX1: 26.3 * TILE_SIZE,
    runwayX2: 34.7 * TILE_SIZE,
    runwayY: 1.78 * TILE_SIZE,
    terminalX: 27.6 * TILE_SIZE,
    terminalY: 2.65 * TILE_SIZE,
    planeSpawnX: 27.1 * TILE_SIZE,
    planeSpawnY: 1.78 * TILE_SIZE,
  };

  const zooArea = {
    gateX: 11 * TILE_SIZE,
    gateY: 8.95 * TILE_SIZE,
    northCenterX: 11 * TILE_SIZE,
    northCenterY: 8 * TILE_SIZE,
    southCenterX: 11 * TILE_SIZE,
    southCenterY: 11 * TILE_SIZE,
  };

  const zooEnclosures: ZooEnclosure[] = [
    {
      id: 'zoo_lion',
      name: 'Lion Pride Den',
      animalKind: 'LION',
      x1: 1614,
      y1: 1136,
      x2: 1736,
      y2: 1258,
      feedX: 1738,
      feedY: 1197,
    },
    {
      id: 'zoo_tiger',
      name: 'Bengal Tiger Habitat',
      animalKind: 'TIGER',
      x1: 1784,
      y1: 1136,
      x2: 1906,
      y2: 1258,
      feedX: 1782,
      feedY: 1197,
    },
    {
      id: 'zoo_monkey',
      name: 'Monkey Canopy',
      animalKind: 'MONKEY',
      x1: 1614,
      y1: 1294,
      x2: 1736,
      y2: 1412,
      feedX: 1738,
      feedY: 1353,
    },
    {
      id: 'zoo_snake',
      name: 'Glass Snake House',
      animalKind: 'SNAKE',
      x1: 1784,
      y1: 1294,
      x2: 1906,
      y2: 1412,
      feedX: 1782,
      feedY: 1353,
      isGlass: true,
    },
    {
      id: 'zoo_elephant',
      name: 'Elephant Sanctuary',
      animalKind: 'ELEPHANT',
      x1: 1614,
      y1: 1618,
      x2: 1736,
      y2: 1744,
      feedX: 1738,
      feedY: 1681,
    },
    {
      id: 'zoo_zebra_giraffe',
      name: 'Savanna Zebra & Giraffe',
      animalKind: 'GIRAFFE',
      x1: 1784,
      y1: 1618,
      x2: 1906,
      y2: 1744,
      feedX: 1782,
      feedY: 1681,
    },
    {
      id: 'zoo_bear',
      name: 'Grizzly Bear Cave',
      animalKind: 'BEAR',
      x1: 1614,
      y1: 1780,
      x2: 1736,
      y2: 1902,
      feedX: 1738,
      feedY: 1841,
    },
  ];

  const villageArea = {
    centerX: 25.95 * TILE_SIZE,
    centerY: 29.5 * TILE_SIZE,
  };

  return {
    tiles,
    districts,
    buildings,
    intersections,
    payphones,
    garages,
    ramps,
    pickups,
    openPlaces,
    roadCols,
    roadRows,
    bridges,
    cricketArena,
    golfCourse,
    asphaltTrackLoop,
    offroadTrackLoop,
    airport,
    zooArea,
    zooEnclosures,
    villageArea,
  };
}
