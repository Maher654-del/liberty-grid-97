export type GameScreenState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'WASTED' | 'BUSTED';

export type DistrictId =
  | 'DOWNTOWN'
  | 'CHINATOWN'
  | 'HARBOR'
  | 'MIDTOWN'
  | 'CENTRAL_PARK'
  | 'SUNSET_BEACH'
  | 'LIBERTY_HILLS'
  | 'APEX_ISLAND'
  | 'EMERALD_ISLAND'
  | 'OUTLAW_ISLAND';

export type TileKind =
  | 'ROAD_NS'
  | 'ROAD_EW'
  | 'INTERSECTION'
  | 'BRIDGE_NS'
  | 'BRIDGE_EW'
  | 'BUILDING'
  | 'PARK'
  | 'BEACH'
  | 'HILL'
  | 'WATER'
  | 'PIER'
  | 'ALLEY'
  | 'STADIUM'
  | 'GOLF'
  | 'RACETRACK'
  | 'OFFROAD_TRACK'
  | 'AIRPORT';

export type BuildingStyle =
  | 'GLASS_SKYSCRAPER'
  | 'ART_DECO_BANK'
  | 'CHINATOWN_PAGODA'
  | 'DINER_STOREFRONT'
  | 'HARBOR_WAREHOUSE'
  | 'HOSPITAL_CIVIC'
  | 'MIDTOWN_BROWNSTONE';

export type BuildingShape =
  | 'BLOCK'
  | 'L_WING'
  | 'T_CROSS'
  | 'U_COURTYARD'
  | 'STEPPED'
  | 'TWIN_TOWER'
  | 'OCTAGON'
  | 'STRIP_LOW';

export type WorkplaceType =
  | 'OFFICE'
  | 'BANK'
  | 'DINER'
  | 'COFFEE_SHOP'
  | 'DOCKS'
  | 'MARKET'
  | 'GARAGE'
  | 'APARTMENT'
  | 'HOSPITAL'
  | 'POLICE_HQ'
  | 'PARK_PLAZA';

export interface Building {
  id: string;
  name: string;
  col: number;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
  height: number; // 2.5D extrusion height (e.g., 18..220)
  roofColor: string;
  wallColor: string;
  accentColor: string;
  neonSign?: string;
  district: DistrictId;
  workplace: WorkplaceType;
  style: BuildingStyle;
  shape?: BuildingShape;
  hasHelipad?: boolean;
}

export interface IntersectionLight {
  col: number;
  row: number;
  x: number;
  y: number;
  phaseOffset: number;
  nsGreen: boolean;
  nsYellow: boolean;
  ewGreen: boolean;
  ewYellow: boolean;
}

export type VehicleKind =
  | 'SEDAN'
  | 'HATCHBACK'
  | 'SUV'
  | 'PICKUP'
  | 'SPORTS'
  | 'SUPERCAR'
  | 'MUSCLE'
  | 'LUXURY'
  | 'TAXI'
  | 'POLICE'
  | 'AMBULANCE'
  | 'FIRETRUCK'
  | 'BUS'
  | 'SCHOOL_BUS'
  | 'TOUR_BUS'
  | 'TRUCK'
  | 'SEMI_TRUCK'
  | 'BULLDOZER'
  | 'FORKLIFT'
  | 'MINIVAN'
  | 'TURBO_RACER'
  | 'STUNT_BUGGY'
  | 'CLASSIC_RACER'
  | 'CYBER_HYPER'
  | 'HOVER_INTERCEPTOR'
  | 'PLASMA_RACER'
  | 'QUANTUM_TRUCK'
  | 'CONVERTIBLE'
  | 'JEEP'
  | 'VAN'
  | 'ARMORED'
  | 'SPORTS_BIKE'
  | 'CRUISER_BIKE'
  | 'SCOOTER'
  | 'DIRT_BIKE'
  | 'MOTO'
  | 'BICYCLE'
  | 'SMALL_PLANE';

export type VehicleCategory = 'CAR' | 'BIKE' | 'BICYCLE' | 'PLANE';

export type VehicleSoundProfile =
  | 'NORMAL'
  | 'SUPERCAR'
  | 'MUSCLE'
  | 'HEAVY'
  | 'BIKE_SPORT'
  | 'BIKE_CRUISER'
  | 'SCOOTER'
  | 'BICYCLE'
  | 'PLANE';

export type RiderPosture =
  | 'NONE'
  | 'SPORT_BIKE'
  | 'CRUISER_BIKE'
  | 'SCOOTER'
  | 'DIRT_BIKE'
  | 'BICYCLE'
  | 'CONVERTIBLE'
  | 'SEATED_CAR'
  | 'SEATED_TRUCK'
  | 'HORSE_RIDE';

export interface VehicleSpec {
  kind: VehicleKind;
  name: string;
  category: VehicleCategory;
  soundProfile: VehicleSoundProfile;
  riderPosture: RiderPosture;
  width: number;
  length: number;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
  grip: number;
  mass: number;
  maxHp: number;
  colors: string[];
  offRoad?: boolean;
  hasSiren?: boolean;
  isFuturistic?: boolean;
}

export interface Vehicle {
  id: string;
  kind: VehicleKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  leanAngle: number;
  pedalPhase: number;
  width: number;
  length: number;
  color: string;
  hp: number;
  maxHp: number;
  sirenOn: boolean;
  braking: boolean;
  headlightsOn: boolean;
  z: number; // airborne height from stunt jumps
  vz: number;
  driverId: string | null; // 'PLAYER' or citizen id or null (parked)
  aiDir: 0 | 1 | 2 | 3; // 0=E, 1=S, 2=W, 3=N
  aiTargetX: number;
  aiTargetY: number;
  aiWaitTimer: number;
  aiHonkCooldown: number;
  exploding: boolean;
  explodeTimer: number;
  wrecked: boolean;
  missionTag?: string;
  raceWaypointIdx?: number;
}

export type BoatKind =
  | 'SPEEDBOAT'
  | 'YACHT'
  | 'FISHING_BOAT'
  | 'SAILBOAT'
  | 'CARGO_SHIP'
  | 'PATROL_BOAT'
  | 'JETSKI';

export interface Boat {
  id: string;
  kind: BoatKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  width: number;
  length: number;
  color: string;
  accentColor: string;
  driverId: string | null; // 'PLAYER' | 'AI_CAPTAIN' | null (docked)
  patrolCenterX: number;
  patrolCenterY: number;
  patrolRadius: number;
  patrolPhase: number;
  patrolSpeed: number;
}

export type CitizenRoutine =
  | 'COMMUTING_TO_WORK'
  | 'WORKING'
  | 'COFFEE_BREAK'
  | 'STROLLING'
  | 'HEADING_HOME'
  | 'FLEEING'
  | 'PATROLLING'
  | 'TAXI_WAITING'
  | 'CHATTING'
  | 'BENCH_REST'
  | 'WINDOW_SHOPPING'
  | 'BEACH_RELAX'
  | 'WITNESS_CALL'
  | 'PHONE_CALL'
  | 'ZOO_PHOTO'
  | 'PARK_CRICKET'
  | 'KIDS_PLAY'
  | 'ZOO_KEEPER';

export type Occupation =
  | 'Stockbroker'
  | 'Barista'
  | 'Dock Worker'
  | 'Street Chef'
  | 'Courier'
  | 'Mechanic'
  | 'Office Clerk'
  | 'Paramedic'
  | 'Taxi Driver'
  | 'Police Officer'
  | 'Freelance Artist'
  | 'Nightclub DJ'
  | 'Zoo Keeper'
  | 'Park Cricketer'
  | 'School Kid';

export interface Citizen {
  id: string;
  name: string;
  age: number;
  occupation: Occupation;
  homeBuildingId: string;
  workBuildingId: string;
  routine: CitizenRoutine;
  mood: 'Calm' | 'Busy' | 'Happy' | 'Hurried' | 'Panicked' | 'Alert';
  thought: string;
  speechBubble: string;
  speechTimer: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  shirtColor: string;
  jacketColor: string;
  pantsColor: string;
  skinColor: string;
  hairColor: string;
  hairStyle: 0 | 1 | 2 | 3 | 4 | 5;
  hasSunglasses?: boolean;
  outfitStyle?: 'JACKET' | 'VEST' | 'HOODIE' | 'ARMOR' | 'SWIMWEAR';
  isFemale?: boolean;
  isChild?: boolean;
  petKind?: 'DOG_LEASH' | 'CAT_HELD';
  petColor?: string;
  bikiniTopColor?: string;
  heightScale: number;
  isPolice: boolean;
  isHostile: boolean;
  hp: number;
  inVehicleId: string | null;
  goalX: number;
  goalY: number;
  targetX: number;
  targetY: number;
  waypointTimer: number;
  pauseTimer: number;
  chatPartnerId: string | null;
  walkCycle: number;
  alive: boolean;
  respawnTimer: number;
  missionTarget?: boolean;
  taxiFareDest?: { x: number; y: number; districtName: string };
}

export type WeaponId = 'FISTS' | 'PISTOL' | 'UZI' | 'SHOTGUN';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  damage: number;
  cooldown: number;
  range: number;
  spread: number;
  pellets: number;
  ammoCost: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ownerId: string;
  damage: number;
  life: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

export interface Payphone {
  id: string;
  x: number;
  y: number;
  district: DistrictId;
  missionIndex: number;
  ringing: boolean;
}

export interface Garage {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  district: DistrictId;
}

export interface StuntRamp {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
}

export interface Pickup {
  id: string;
  kind: 'CASH' | 'HEALTH' | 'ARMOR' | 'AMMO_UZI' | 'AMMO_SHOTGUN' | 'BRIBE' | 'BRIEFCASE';
  x: number;
  y: number;
  amount: number;
  respawnTimer: number;
  missionOnly?: boolean;
}

export interface MissionStep {
  id: string;
  description: string;
  type: 'GOTO' | 'STEAL_VEHICLE' | 'DELIVER_VEHICLE' | 'COLLECT_PICKUPS' | 'ELIMINATE_TARGETS' | 'LOSE_WANTED';
  targetX?: number;
  targetY?: number;
  radius?: number;
  requiredVehicleTag?: string;
  requiredCount?: number;
}

export interface MissionDef {
  id: string;
  title: string;
  caller: string;
  district: DistrictId;
  reward: number;
  briefing: string;
  steps: MissionStep[];
}

export interface ActiveMissionState {
  def: MissionDef;
  stepIndex: number;
  progress: number;
  timeLeft: number; // seconds
  completed: boolean;
}

export interface TaxiJobState {
  passengerName: string;
  destX: number;
  destY: number;
  destName: string;
  fare: number;
  timeLeft: number;
}

export type OpenPlaceKind = 'MART' | 'HOUSE' | 'PUB';

export interface OpenPlace {
  id: string;
  kind: OpenPlaceKind;
  name: string;
  district: DistrictId;
  doorX: number;
  doorY: number;
  buildingId: string;
}

export type InteriorSpotKind =
  | 'MART_SNACK'
  | 'MART_MEDKIT'
  | 'MART_ARMOR'
  | 'MART_AMMO'
  | 'MART_ROB'
  | 'HOUSE_BED'
  | 'HOUSE_WARDROBE'
  | 'HOUSE_STASH'
  | 'PUB_DRINK'
  | 'PUB_VIP'
  | 'PUB_DJ_DANCE'
  | 'EXIT_DOOR';

export interface InteriorSpot {
  id: string;
  kind: InteriorSpotKind;
  label: string;
  sublabel: string;
  price?: number;
  x: number;
  z: number;
}

export interface ActiveInterior {
  placeId: string;
  kind: OpenPlaceKind;
  name: string;
  returnX: number;
  returnY: number;
  playerX: number;
  playerZ: number;
  playerAngle: number;
  spots: InteriorSpot[];
  robbed: boolean;
}

export type PowerActionKind =
  | 'NONE'
  | 'SUPER_PUNCH'
  | 'SUPER_KICK'
  | 'REPULSOR'
  | 'MJOLNIR_LIGHTNING'
  | 'HEAT_VISION'
  | 'SPEEDSTER'
  | 'SEISMIC_SLAM'
  | 'ARCANE_BLAST'
  | 'SHIELD_WEB';

export interface PowerBeamVfx {
  id: string;
  kind?: 'REPULSOR' | 'HEAT_VISION' | 'ARCANE' | 'LIGHTNING';
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  color: string;
  life: number;
  maxLife: number;
  thickness?: number;
  isLightning?: boolean;
}

export interface HammerThrowVfx {
  id: string;
  x: number;
  y: number;
  z: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  returning: boolean;
  color: string;
  spin?: number;
}

export interface ShockwaveVfx {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface CricketState {
  active: boolean;
  phase: 'READY' | 'BOWLING' | 'BALL_IN_PLAY' | 'OVER_SUMMARY';
  runs: number;
  wickets: number;
  ballsBowled: number;
  maxBalls: number;
  lastOutcome: string;
  aimAngle: number; // -0.9..0.9 rad relative to pitch straight drive
  swingTimer: number;
  phaseTimer: number;
  ballX: number;
  ballY: number;
  ballZ: number; // meters
  ballVx: number;
  ballVy: number;
  ballVz: number;
  bowlerX: number;
  bowlerY: number;
  batsmanX: number;
  batsmanY: number;
  canHit: boolean;
  hasHit: boolean;
  hitScoreAwarded: boolean;
}

export interface GolfState {
  active: boolean;
  phase: 'AIMING' | 'SWING_POWER' | 'BALL_FLIGHT' | 'HOLE_COMPLETE';
  strokes: number;
  par: number;
  aimAngle: number;
  powerMeter: number; // 0..1
  powerDir: number; // 1 or -1
  ballX: number;
  ballY: number;
  ballZ: number; // meters
  ballVx: number;
  ballVy: number;
  ballVz: number;
  cupX: number;
  cupY: number;
  teeX: number;
  teeY: number;
  windX: number;
  windY: number;
  lastShotNote: string;
  distanceYards: number;
}

export interface PlayerState {
  x: number;
  y: number;
  z: number; // vertical height above ground in meters (for jumping/flying)
  vz: number; // vertical jump velocity in m/s
  isGrounded: boolean;
  isSwimming: boolean;
  swimStamina: number; // 0..100
  isDying: boolean;
  deathTimer: number;
  outfitIndex: number;
  characterId: string;
  powersEnabled: boolean;
  powerOverride: PowerActionKind | 'CHARACTER_DEFAULT';
  allFlightEnabled: boolean;
  isFlying: boolean;
  powerCooldown: number;
  meleeAnimTimer: number;
  meleeKind: 'PUNCH' | 'SUPER_PUNCH' | 'SUPER_KICK' | null;
  powerCastTimer: number;
  powerCastKind: PowerActionKind | null;
  landingBounce: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  armor: number;
  money: number;
  score: number;
  multiplier: number;
  wantedLevel: number; // 0..5
  wantedHeat: number; // 0..500
  wantedDecayTimer: number;
  inVehicleId: string | null;
  inBoatId: string | null;
  ridingHorseId: string | null;
  weapon: WeaponId;
  ammo: Record<WeaponId, number>;
  fireCooldown: number;
  walkCycle: number;
  stuntCooldown: number;
  stats: {
    missionsCompleted: number;
    carsStolen: number;
    taxiFares: number;
    stuntJumps: number;
    distanceDriven: number;
  };
}

export type BirdSpecies = 'PIGEON' | 'SEAGULL' | 'EAGLE';

export interface BirdEntity {
  id: string;
  species: BirdSpecies;
  x: number;
  y: number;
  z: number; // meters
  vx: number;
  vy: number;
  vz: number;
  angle: number;
  state: 'PERCHED' | 'FLYING';
  homeX: number;
  homeY: number;
  homeZ: number;
  perchTimer: number;
  wingPhase: number;
  flockId: number;
  color: string;
}

export interface SkyPlaneEntity {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number; // meters
  angle: number;
  speed: number;
  color: string;
  accentColor: string;
  contrailTimer: number;
}

export interface HelicopterEntity {
  id: string;
  x: number;
  y: number;
  z: number;
  angle: number;
  rotorPhase: number;
  patrolPhase: number;
  searchAngle: number;
}

export type AnimalKind =
  | 'LION'
  | 'ELEPHANT'
  | 'MONKEY'
  | 'ZEBRA'
  | 'GIRAFFE'
  | 'TIGER'
  | 'BEAR'
  | 'SNAKE'
  | 'DOG'
  | 'CAT'
  | 'HORSE'
  | 'COW'
  | 'GOAT';

export interface AnimalEntity {
  id: string;
  kind: AnimalKind;
  name: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  walkPhase: number;
  color: string;
  accentColor: string;
  scale: number;
  enclosureId?: string;
  homeX: number;
  homeY: number;
  roamRadius: number;
  targetX: number;
  targetY: number;
  waitTimer: number;
  soundCooldown: number;
  fedTimer: number;
  followingPlayer?: boolean;
  riddenByPlayer?: boolean;
  fleeTimer?: number;
  sitOnWall?: boolean;
}

export interface FishEntity {
  id: string;
  x: number;
  y: number;
  z: number; // negative depth below wave surface
  angle: number;
  speed: number;
  centerX: number;
  centerY: number;
  radius: number;
  phase: number;
  color: string;
  scale: number;
}

export interface ZooEnclosure {
  id: string;
  name: string;
  animalKind: AnimalKind;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  feedX: number;
  feedY: number;
  isGlass?: boolean;
}

export interface WeatherState {
  kind: 'CLEAR' | 'RAIN';
  intensity: number; // 0..1
  timer: number;
  lightningFlash: number; // 0..1
  nextLightningIn: number;
}

export interface HudSnapshot {
  screen: GameScreenState;
  money: number;
  score: number;
  multiplier: number;
  hp: number;
  maxHp: number;
  armor: number;
  isSwimming: boolean;
  swimStamina: number;
  isDying: boolean;
  outfitName: string;
  characterId: string;
  characterName: string;
  characterUniverse: string;
  powersEnabled: boolean;
  activePowerKind: PowerActionKind;
  canFly: boolean;
  isFlying: boolean;
  powerCooldown: number;
  powerOverride: PowerActionKind | 'CHARACTER_DEFAULT';
  allFlightEnabled: boolean;
  wantedLevel: number;
  weapon: WeaponId;
  ammo: number;
  inVehicleName: string | null;
  inVehicleHp: number;
  inVehicleMaxHp: number;
  vehicleCategory: VehicleCategory | null;
  isBicycle: boolean;
  isPlane: boolean;
  planeAltitudeM: number;
  ridingHorseName: string | null;
  speedMph: number;
  isTaxi: boolean;
  isPolice: boolean;
  sirenOn: boolean;
  weatherKind: 'CLEAR' | 'RAIN';
  district: DistrictId;
  timeOfDayStr: string;
  timeNormalized: number; // 0..1
  radioStation: string;
  muted: boolean;
  pagerMessage: string;
  pagerSubtext: string;
  pagerTimer: number;
  activeMission: ActiveMissionState | null;
  taxiJob: TaxiJobState | null;
  inspectedCitizen: Citizen | null;
  customWaypoint: { x: number; y: number } | null;
  nearPrompt: string | null;
  activeInterior: {
    name: string;
    kind: OpenPlaceKind;
    nearSpotId: string | null;
    spots: InteriorSpot[];
  } | null;
  cricket: CricketState | null;
  golf: GolfState | null;
  completedMissionIds: string[];
  playerX: number;
  playerY: number;
  stats: PlayerState['stats'];
}
