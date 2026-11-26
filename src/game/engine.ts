import { soundEngine } from './audio';
import { CHARACTER_ROSTER, getCharacterDef } from './characters';
import {
  CityMapData,
  DISTRICT_NAMES,
  generateCityMap,
  getCoastalTerrainHeight,
  getDistrictAtWorld,
  GRID_SIZE,
  LANE_OFFSET,
  TILE_SIZE,
  VEHICLE_SPECS,
  WEAPON_SPECS,
  WORLD_SIZE,
} from './cityGen';
import { MISSIONS } from './missions';
import {
  ActiveInterior,
  ActiveMissionState,
  AnimalEntity,
  AnimalKind,
  BirdEntity,
  BirdSpecies,
  Boat,
  BoatKind,
  Building,
  Citizen,
  CitizenRoutine,
  CricketState,
  FishEntity,
  GameScreenState,
  GolfState,
  HammerThrowVfx,
  HelicopterEntity,
  HudSnapshot,
  InteriorSpot,
  Occupation,
  OpenPlace,
  Particle,
  PlayerState,
  PowerActionKind,
  PowerBeamVfx,
  Projectile,
  ShockwaveVfx,
  SkidMark,
  SkyPlaneEntity,
  TaxiJobState,
  Vehicle,
  VehicleKind,
  WeaponId,
  WeatherState,
} from './types';

const OUTFIT_NAMES = [
  'Black Leather Jacket',
  'Crimson Turbo Bomber',
  'Ocean Surf Hoodie',
  'Liberty Gold VIP',
  'Emerald Street Track',
];

const BOAT_SPECS: Record<BoatKind, { name: string; width: number; length: number; maxSpeed: number; accel: number; turnSpeed: number }> = {
  JETSKI: { name: 'Sea-Shark Jetski', width: 16, length: 34, maxSpeed: 420, accel: 380, turnSpeed: 3.4 },
  SPEEDBOAT: { name: 'Squalo Speedboat', width: 24, length: 64, maxSpeed: 460, accel: 330, turnSpeed: 2.5 },
  PATROL_BOAT: { name: 'Coast Guard Cutter', width: 28, length: 78, maxSpeed: 380, accel: 260, turnSpeed: 2.1 },
  FISHING_BOAT: { name: 'Atlantic Trawler', width: 32, length: 84, maxSpeed: 230, accel: 160, turnSpeed: 1.5 },
  SAILBOAT: { name: 'Mariner Sloop', width: 28, length: 86, maxSpeed: 260, accel: 170, turnSpeed: 1.7 },
  YACHT: { name: 'Liberty Marquis Yacht', width: 38, length: 120, maxSpeed: 300, accel: 190, turnSpeed: 1.35 },
  CARGO_SHIP: { name: 'Panamax Freighter', width: 54, length: 185, maxSpeed: 145, accel: 90, turnSpeed: 0.7 },
};

const FIRST_NAMES = [
  'Marco', 'Elena', 'Devon', 'Mei', 'Carlos', 'Nadia', 'Tariq', 'Hannah',
  'Victor', 'Chloe', 'Dante', 'Priya', 'Liam', 'Sofia', 'Kenji', 'Rosa',
  'Miles', 'Aisha', 'Frankie', 'Maya', 'Samir', 'Grace', 'Tony', 'Zara',
];
const LAST_NAMES = [
  'Vance', 'Chen', 'Moretti', 'Brooks', 'Alvarez', 'Kowalski', 'Patel', 'Sato',
  'Mercer', 'Reyes', 'Novak', 'Castillo', 'Lin', 'OConnor', 'Benson', 'Cruz',
];

const OCCUPATIONS: Occupation[] = [
  'Stockbroker', 'Barista', 'Dock Worker', 'Street Chef', 'Courier',
  'Mechanic', 'Office Clerk', 'Paramedic', 'Taxi Driver', 'Freelance Artist', 'Nightclub DJ',
];

const SKIN_TONES = ['#e7b999', '#d8a27b', '#c68b61', '#9e623d', '#6e4024', '#dda884'];
const SHIRT_COLORS = [
  '#cbd5e1', '#94a3b8', '#1e293b', '#7f1d1d', '#14532d',
  '#1e3a8a', '#7c2d12', '#374151', '#9f1239', '#0f4c5c',
];
const JACKET_COLORS = [
  '#18181b', '#27272a', '#451a03', '#1e293b', '#3f3f46',
  '#14532d', '#6b2c1a', '#312e81', '#44403c', '#334155',
];
const PANTS_COLORS = ['#1e293b', '#18181b', '#334155', '#44403c', '#3f3f46', '#1e3a8a'];
const HAIR_COLORS = ['#18181b', '#27272a', '#451a03', '#78350f', '#92400e', '#52525b', '#5c2d16'];

const CHAT_LINES = [
  'Did you see traffic on 5th?',
  'Grabbing coffee after this shift.',
  'Heard sirens near Chinatown.',
  'Rent in Midtown went up again.',
  'Catching the evening game tonight?',
  'Liberty Park looks great today.',
  'Watch out for those Banshees.',
  'Need a cab to the harbor soon.',
];

const SAVE_KEY = 'liberty_grid_97_save_v1';

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jump: boolean;
  handbrake: boolean;
  fire: boolean;
  joyX: number; // -1..1 analog touch joystick X
  joyY: number; // -1..1 analog touch joystick Y (up = +1)
  mouseScreenX: number;
  mouseScreenY: number;
  mouseMovedRecently: boolean;
  pointerLocked: boolean;
}

export class GameEngine {
  public map: CityMapData;
  public screen: GameScreenState = 'TITLE_MENU';
  public player: PlayerState;
  public vehicles: Vehicle[] = [];
  public boats: Boat[] = [];
  public citizens: Citizen[] = [];
  public projectiles: Projectile[] = [];
  public particles: Particle[] = [];
  public skidMarks: SkidMark[] = [];
  public powerBeams: PowerBeamVfx[] = [];
  public hammerThrows: HammerThrowVfx[] = [];
  public shockwaves: ShockwaveVfx[] = [];
  public cricket: CricketState | null = null;
  public golf: GolfState | null = null;
  public birds: BirdEntity[] = [];
  public skyPlanes: SkyPlaneEntity[] = [];
  public helicopter: HelicopterEntity = {
    id: 'heli_city',
    x: 16 * TILE_SIZE,
    y: 12 * TILE_SIZE,
    z: 34,
    angle: 0,
    rotorPhase: 0,
    patrolPhase: 0,
    searchAngle: 0,
  };
  public animals: AnimalEntity[] = [];
  public fish: FishEntity[] = [];
  public weather: WeatherState = {
    kind: 'CLEAR',
    intensity: 0,
    timer: 42,
    lightningFlash: 0,
    nextLightningIn: 14,
  };

  public camera = {
    x: 0,
    y: 0,
    zoom: 1.0,
    shake: 0,
    yaw: 0, // radians, 0 = +X East, PI/2 = +Z South
    pitch: 0.28, // vertical tilt behind character
    orbitCooldown: 0,
  };

  public timeSec = 0;
  public gameClockMinutes = 8 * 60 + 30; // 08:30 AM start
  public pagerMessage = 'LIBERTY GRID 97';
  public pagerSubtext = 'Answer a ringing payphone or explore the living city.';
  public pagerTimer = 7;

  public activeMission: ActiveMissionState | null = null;
  public completedMissionIds: string[] = [];
  public taxiJob: TaxiJobState | null = null;
  public inspectedCitizenId: string | null = null;
  public customWaypoint: { x: number; y: number } | null = null;
  public nearPrompt: string | null = null;
  public activeInterior: ActiveInterior | null = null;
  public nearInteriorSpotId: string | null = null;
  private robbedPlaceIds = new Set<string>();
  public bustedHoldTimer = 0;
  private phoneRingCooldown = 0;
  private policeSpawnTimer = 0;
  private playerHitCooldown = 0;
  private nextEntityId = 1;

  public input: InputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
    handbrake: false,
    fire: false,
    joyX: 0,
    joyY: 0,
    mouseScreenX: 0,
    mouseScreenY: 0,
    mouseMovedRecently: false,
    pointerLocked: false,
  };

  constructor() {
    this.map = generateCityMap();
    this.player = this.createInitialPlayer();
    this.populateCity();
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
  }

  private uid(prefix: string) {
    return `${prefix}_${this.nextEntityId++}`;
  }

  private createInitialPlayer(): PlayerState {
    return {
      x: 3 * TILE_SIZE + 14,
      y: 3 * TILE_SIZE + 54,
      z: 0,
      vz: 0,
      isGrounded: true,
      isSwimming: false,
      swimStamina: 100,
      isDying: false,
      deathTimer: 0,
      outfitIndex: 0,
      characterId: 'liberty_classic',
      powersEnabled: true,
      powerOverride: 'CHARACTER_DEFAULT',
      allFlightEnabled: false,
      isFlying: false,
      powerCooldown: 0,
      meleeAnimTimer: 0,
      meleeKind: null,
      powerCastTimer: 0,
      powerCastKind: null,
      landingBounce: 0,
      vx: 0,
      vy: 0,
      angle: 0,
      hp: 100,
      maxHp: 100,
      armor: 25,
      money: 500,
      score: 0,
      multiplier: 1,
      wantedLevel: 0,
      wantedHeat: 0,
      wantedDecayTimer: 0,
      inVehicleId: null,
      inBoatId: null,
      ridingHorseId: null,
      weapon: 'PISTOL',
      ammo: { FISTS: 999, PISTOL: 64, UZI: 90, SHOTGUN: 18 },
      fireCooldown: 0,
      walkCycle: 0,
      stuntCooldown: 0,
      stats: {
        missionsCompleted: 0,
        carsStolen: 0,
        taxiFares: 0,
        stuntJumps: 0,
        distanceDriven: 0,
      },
    };
  }

  public hasSavedCareer(): boolean {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  public saveProgress() {
    try {
      const data = {
        money: this.player.money,
        score: this.player.score,
        ammo: this.player.ammo,
        outfitIndex: this.player.outfitIndex,
        characterId: this.player.characterId,
        powersEnabled: this.player.powersEnabled,
        powerOverride: this.player.powerOverride,
        allFlightEnabled: this.player.allFlightEnabled,
        completedMissionIds: this.completedMissionIds,
        stats: this.player.stats,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage errors
    }
  }

  public startNewGame() {
    this.map = generateCityMap();
    const prevChar = this.player?.characterId || 'liberty_classic';
    const prevPowers = this.player?.powersEnabled ?? true;
    const prevOverride = this.player?.powerOverride ?? 'CHARACTER_DEFAULT';
    const prevFlight = this.player?.allFlightEnabled ?? false;
    this.player = this.createInitialPlayer();
    this.player.characterId = prevChar;
    this.player.powersEnabled = prevPowers;
    this.player.powerOverride = prevOverride;
    this.player.allFlightEnabled = prevFlight;
    this.completedMissionIds = [];
    this.activeMission = null;
    this.activeInterior = null;
    this.nearInteriorSpotId = null;
    this.robbedPlaceIds.clear();
    this.taxiJob = null;
    this.inspectedCitizenId = null;
    this.customWaypoint = null;
    this.cricket = null;
    this.golf = null;
    this.vehicles = [];
    this.boats = [];
    this.citizens = [];
    this.projectiles = [];
    this.particles = [];
    this.skidMarks = [];
    this.powerBeams = [];
    this.hammerThrows = [];
    this.shockwaves = [];
    this.birds = [];
    this.skyPlanes = [];
    this.animals = [];
    this.fish = [];
    this.weather = { kind: 'CLEAR', intensity: 0, timer: 42, lightningFlash: 0, nextLightningIn: 14 };
    this.helicopter = {
      id: 'heli_city',
      x: 16 * TILE_SIZE,
      y: 12 * TILE_SIZE,
      z: 34,
      angle: 0,
      rotorPhase: 0,
      patrolPhase: 0,
      searchAngle: 0,
    };
    this.gameClockMinutes = 8 * 60 + 30;
    this.populateCity();
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this.screen = 'PLAYING';
    this.showPager('WELCOME TO LIBERTY ARCHIPELAGO', 'Cross 6 Bridges to Cricket Stadium, Golf Links, Race Tracks, Pubs 21+ & 110+ Heroes!', 7);
    this.saveProgress();
  }

  public continueGame() {
    this.startNewGame();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (typeof saved.money === 'number') this.player.money = saved.money;
        if (typeof saved.score === 'number') this.player.score = saved.score;
        if (typeof saved.outfitIndex === 'number') this.player.outfitIndex = saved.outfitIndex;
        if (typeof saved.characterId === 'string') this.player.characterId = saved.characterId;
        if (typeof saved.powersEnabled === 'boolean') this.player.powersEnabled = saved.powersEnabled;
        if (typeof saved.powerOverride === 'string') this.player.powerOverride = saved.powerOverride;
        if (typeof saved.allFlightEnabled === 'boolean') this.player.allFlightEnabled = saved.allFlightEnabled;
        if (saved.ammo) this.player.ammo = { ...this.player.ammo, ...saved.ammo };
        if (Array.isArray(saved.completedMissionIds)) this.completedMissionIds = saved.completedMissionIds;
        if (saved.stats) this.player.stats = { ...this.player.stats, ...saved.stats };
        this.map.payphones.forEach((p) => {
          const m = MISSIONS[p.missionIndex];
          if (m && this.completedMissionIds.includes(m.id)) {
            p.ringing = false;
          }
        });
      }
    } catch {
      // fallback to fresh
    }
  }

  public respawnAfterPenalty(kind: 'WASTED' | 'BUSTED') {
    const hospitalX = 4 * TILE_SIZE + 14;
    const hospitalY = 18 * TILE_SIZE + 14;
    const precinctX = 3 * TILE_SIZE + 14;
    const precinctY = 6 * TILE_SIZE + 14;

    if (this.player.inVehicleId) {
      const v = this.vehicles.find((veh) => veh.id === this.player.inVehicleId);
      if (v) v.driverId = null;
    }
    if (this.player.inBoatId) {
      const b = this.boats.find((bt) => bt.id === this.player.inBoatId);
      if (b) b.driverId = null;
    }
    this.activeInterior = null;
    this.nearInteriorSpotId = null;
    this.player.inVehicleId = null;
    this.player.inBoatId = null;
    this.player.isSwimming = false;
    this.player.swimStamina = 100;
    this.player.isDying = false;
    this.player.deathTimer = 0;
    this.player.x = kind === 'WASTED' ? hospitalX : precinctX;
    this.player.y = kind === 'WASTED' ? hospitalY : precinctY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.hp = this.player.maxHp;
    this.player.armor = kind === 'WASTED' ? 0 : 25;
    this.player.money = Math.max(0, this.player.money - 250);
    this.player.wantedLevel = 0;
    this.player.wantedHeat = 0;
    this.bustedHoldTimer = 0;
    this.activeMission = null;
    this.taxiJob = null;
    this.screen = 'PLAYING';
    this.showPager(
      kind === 'WASTED' ? 'DISCHARGED FROM ALL SAINTS' : 'RELEASED ON BAIL',
      'Medical/bail fee: $250. Stay sharp on the streets.',
      5
    );
  }

  public showPager(title: string, sub: string, duration = 5) {
    this.pagerMessage = title;
    this.pagerSubtext = sub;
    this.pagerTimer = duration;
  }

  private getRoadLaneSpot(col: number, row: number, dir: 0 | 1 | 2 | 3) {
    const cx = col * TILE_SIZE + TILE_SIZE / 2;
    const cy = row * TILE_SIZE + TILE_SIZE / 2;
    if (dir === 0) return { x: cx, y: cy + LANE_OFFSET }; // East
    if (dir === 1) return { x: cx - LANE_OFFSET, y: cy }; // South
    if (dir === 2) return { x: cx, y: cy - LANE_OFFSET }; // West
    return { x: cx + LANE_OFFSET, y: cy }; // North
  }

  private spawnVehicle(kind: VehicleKind, x: number, y: number, angle: number, aiDir: 0 | 1 | 2 | 3, withDriver: boolean, missionTag?: string): Vehicle {
    const spec = VEHICLE_SPECS[kind];
    const color = spec.colors[Math.floor(Math.random() * spec.colors.length)];
    const veh: Vehicle = {
      id: this.uid('veh'),
      kind,
      name: spec.name,
      x,
      y,
      vx: 0,
      vy: 0,
      angle,
      speed: 0,
      leanAngle: 0,
      pedalPhase: Math.random() * Math.PI * 2,
      width: spec.width,
      length: spec.length,
      color,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      sirenOn: false,
      braking: false,
      headlightsOn: false,
      z: 0,
      vz: 0,
      driverId: withDriver ? 'AI_DRIVER' : null,
      aiDir,
      aiTargetX: x,
      aiTargetY: y,
      aiWaitTimer: 0,
      aiHonkCooldown: 0,
      exploding: false,
      explodeTimer: 0,
      wrecked: false,
      missionTag,
    };
    this.vehicles.push(veh);
    return veh;
  }

  private populateCity() {
    const trafficMix: VehicleKind[] = [
      'SEDAN', 'SEDAN', 'HATCHBACK', 'HATCHBACK', 'MINIVAN', 'MINIVAN', 'SUV', 'PICKUP', 'TAXI', 'TAXI',
      'SPORTS', 'SUPERCAR', 'TURBO_RACER', 'CLASSIC_RACER', 'MUSCLE', 'LUXURY', 'CONVERTIBLE', 'JEEP',
      'CYBER_HYPER', 'HOVER_INTERCEPTOR',
      'VAN', 'BUS', 'SCHOOL_BUS', 'TOUR_BUS', 'TRUCK', 'SEMI_TRUCK', 'BULLDOZER', 'POLICE', 'AMBULANCE', 'FIRETRUCK',
      'SPORTS_BIKE', 'CRUISER_BIKE', 'SCOOTER', 'SCOOTER', 'DIRT_BIKE', 'BICYCLE', 'BICYCLE',
    ];

    // Spawn 78 active traffic vehicles across mainland & island road tiles
    let spawned = 0;
    for (let attempt = 0; attempt < 520 && spawned < 78; attempt++) {
      const onVertical = attempt % 2 === 0;
      const c = onVertical
        ? this.map.roadCols[Math.floor(Math.random() * this.map.roadCols.length)]
        : Math.floor(Math.random() * (GRID_SIZE - 1));
      const r = onVertical
        ? Math.floor(Math.random() * (GRID_SIZE - 1))
        : this.map.roadRows[Math.floor(Math.random() * this.map.roadRows.length)];

      const tile = this.map.tiles[r]?.[c];
      if (tile !== 'ROAD_NS' && tile !== 'ROAD_EW' && tile !== 'BRIDGE_NS' && tile !== 'BRIDGE_EW') continue;

      const isNS = tile === 'ROAD_NS' || tile === 'BRIDGE_NS';
      const dir: 0 | 1 | 2 | 3 = isNS ? (Math.random() > 0.5 ? 1 : 3) : Math.random() > 0.5 ? 0 : 2;
      const spot = this.getRoadLaneSpot(c, r, dir);
      const angle = dir === 0 ? 0 : dir === 1 ? Math.PI / 2 : dir === 2 ? Math.PI : -Math.PI / 2;

      if (this.vehicles.some((v) => Math.hypot(v.x - spot.x, v.y - spot.y) < 105)) continue;
      if (Math.hypot(spot.x - this.player.x, spot.y - this.player.y) < 130) continue;

      const kind = trafficMix[Math.floor(Math.random() * trafficMix.length)];
      this.spawnVehicle(kind, spot.x, spot.y, angle, dir, true);
      spawned++;
    }

    // Active Asphalt Grand Prix Circuit Racers on Apex Island!
    const asphaltKinds: VehicleKind[] = ['PLASMA_RACER', 'CYBER_HYPER', 'TURBO_RACER', 'SUPERCAR', 'HOVER_INTERCEPTOR', 'SPORTS'];
    for (let i = 0; i < 6; i++) {
      const wpIdx = (i * 4) % this.map.asphaltTrackLoop.length;
      const wp = this.map.asphaltTrackLoop[wpIdx];
      const nextWp = this.map.asphaltTrackLoop[(wpIdx + 1) % this.map.asphaltTrackLoop.length];
      const ang = Math.atan2(nextWp.y - wp.y, nextWp.x - wp.x);
      const racer = this.spawnVehicle(asphaltKinds[i % asphaltKinds.length], wp.x, wp.y, ang, 0, true, 'RACE_ASPHALT');
      racer.raceWaypointIdx = (wpIdx + 1) % this.map.asphaltTrackLoop.length;
    }

    // Active Off-Road Rally Racers on Outlaw Island!
    const offroadKinds: VehicleKind[] = ['QUANTUM_TRUCK', 'STUNT_BUGGY', 'JEEP', 'DIRT_BIKE', 'PICKUP'];
    for (let i = 0; i < 5; i++) {
      const wpIdx = (i * 4) % this.map.offroadTrackLoop.length;
      const wp = this.map.offroadTrackLoop[wpIdx];
      const nextWp = this.map.offroadTrackLoop[(wpIdx + 1) % this.map.offroadTrackLoop.length];
      const ang = Math.atan2(nextWp.y - wp.y, nextWp.x - wp.x);
      const racer = this.spawnVehicle(offroadKinds[i % offroadKinds.length], wp.x, wp.y, ang, 0, true, 'RACE_OFFROAD');
      racer.raceWaypointIdx = (wpIdx + 1) % this.map.offroadTrackLoop.length;
    }

    // Parked starter & futuristic showcase vehicles across Downtown, House, and the 3 Islands
    const starterSedan = this.spawnVehicle('SEDAN', 3 * TILE_SIZE + 108, 3 * TILE_SIZE - 60, -Math.PI / 2, 3, false);
    starterSedan.color = '#b91c1c';
    this.spawnVehicle('CYBER_HYPER', 3 * TILE_SIZE + 18, 2 * TILE_SIZE + 110, -Math.PI / 2, 3, false); // Futuristic car right near Downtown spawn!
    this.spawnVehicle('HOVER_INTERCEPTOR', 4 * TILE_SIZE + 100, 3 * TILE_SIZE + 108, 0, 0, false); // Outside Your House!
    this.spawnVehicle('TURBO_RACER', 4 * TILE_SIZE + 36, 3 * TILE_SIZE + 108, 0, 0, false);
    this.spawnVehicle('CLASSIC_RACER', 5 * TILE_SIZE + 36, 3 * TILE_SIZE + 108, 0, 0, false);
    this.spawnVehicle('SCHOOL_BUS', 6 * TILE_SIZE + 108, 4 * TILE_SIZE + 80, -Math.PI / 2, 3, false);
    this.spawnVehicle('MINIVAN', 3 * TILE_SIZE + 108, 3 * TILE_SIZE - 155, -Math.PI / 2, 3, false);
    this.spawnVehicle('SPORTS_BIKE', 3 * TILE_SIZE + 18, 3 * TILE_SIZE + 95, 0, 0, false);
    this.spawnVehicle('BICYCLE', 3 * TILE_SIZE + 18, 3 * TILE_SIZE + 25, 0, 0, false);
    this.spawnVehicle('TAXI', 3 * TILE_SIZE + 52, 4 * TILE_SIZE + 40, Math.PI / 2, 1, false);
    this.spawnVehicle('CRUISER_BIKE', 5 * TILE_SIZE + 120, 3 * TILE_SIZE + 108, 0, 0, false);
    this.spawnVehicle('SCOOTER', 6 * TILE_SIZE + 16, 3 * TILE_SIZE + 108, 0, 0, false);
    this.spawnVehicle('MUSCLE', 6 * TILE_SIZE + 108, 5 * TILE_SIZE + 70, -Math.PI / 2, 3, false);
    this.spawnVehicle('SEMI_TRUCK', 21 * TILE_SIZE + 52, 10 * TILE_SIZE + 70, Math.PI / 2, 1, false);
    this.spawnVehicle('BULLDOZER', 21 * TILE_SIZE + 115, 11 * TILE_SIZE + 65, -Math.PI / 2, 3, false);
    this.spawnVehicle('FORKLIFT', 22 * TILE_SIZE + 25, 12 * TILE_SIZE + 80, 0, 0, false);
    this.spawnVehicle('TOUR_BUS', 9 * TILE_SIZE + 52, 14 * TILE_SIZE + 80, Math.PI / 2, 1, false);
    this.spawnVehicle('STUNT_BUGGY', 2.35 * TILE_SIZE, 18.6 * TILE_SIZE, Math.PI, 2, false);
    this.spawnVehicle('JEEP', 2.4 * TILE_SIZE, 16.5 * TILE_SIZE, Math.PI, 2, false);
    this.spawnVehicle('DIRT_BIKE', 2.4 * TILE_SIZE, 17.5 * TILE_SIZE, Math.PI, 2, false);

    // Futuristic & Rally parked rides on Apex, Emerald & Outlaw Islands
    this.spawnVehicle('PLASMA_RACER', 26.8 * TILE_SIZE, 9.5 * TILE_SIZE, 0, 0, false);
    this.spawnVehicle('CYBER_HYPER', 31.2 * TILE_SIZE, 8.4 * TILE_SIZE, 0, 0, false);
    this.spawnVehicle('HOVER_INTERCEPTOR', 15.6 * TILE_SIZE, 26.4 * TILE_SIZE, 0, 0, false);
    this.spawnVehicle('CONVERTIBLE', 23.6 * TILE_SIZE, 32.3 * TILE_SIZE, 0, 0, false);
    this.spawnVehicle('QUANTUM_TRUCK', 6.4 * TILE_SIZE, 26.5 * TILE_SIZE, Math.PI / 2, 1, false);
    this.spawnVehicle('DIRT_BIKE', 2.5 * TILE_SIZE, 29.4 * TILE_SIZE, 0, 0, false);

    // Spawn diverse Ocean Boats (Docked drivable craft + cruising fleet)
    const addBoat = (
      kind: BoatKind,
      x: number,
      y: number,
      angle: number,
      color: string,
      accentColor: string,
      isAI: boolean,
      patrolRadius = 260,
      patrolSpeed = 0.25
    ) => {
      const spec = BOAT_SPECS[kind];
      this.boats.push({
        id: this.uid('boat'),
        kind,
        name: spec.name,
        x,
        y,
        vx: 0,
        vy: 0,
        angle,
        speed: 0,
        width: spec.width,
        length: spec.length,
        color,
        accentColor,
        driverId: isAI ? 'AI_CAPTAIN' : null,
        patrolCenterX: x,
        patrolCenterY: y,
        patrolRadius,
        patrolPhase: Math.random() * Math.PI * 2,
        patrolSpeed,
      });
    };

    // Docked drivable boats moored off Sunset Beach, Harbor Piers, and Emerald Resort Beach
    addBoat('JETSKI', 0.65 * TILE_SIZE, 18.8 * TILE_SIZE, -Math.PI * 0.5, '#0369a1', '#ca8a04', false);
    addBoat('SPEEDBOAT', 0.58 * TILE_SIZE, 20.6 * TILE_SIZE, -Math.PI * 0.4, '#b91c1c', '#d6d3d1', false);
    addBoat('JETSKI', 2.45 * TILE_SIZE, 23.22 * TILE_SIZE, 0, '#c2410c', '#18181b', false);
    addBoat('JETSKI', 23.15 * TILE_SIZE, 6.45 * TILE_SIZE, 0, '#c2410c', '#18181b', false);
    addBoat('SPEEDBOAT', 23.22 * TILE_SIZE, 12.45 * TILE_SIZE, 0, '#1d4ed8', '#cbd5e1', false);
    addBoat('PATROL_BOAT', 23.25 * TILE_SIZE, 18.45 * TILE_SIZE, 0, '#1e293b', '#0284c7', false);
    addBoat('SPEEDBOAT', 19.5 * TILE_SIZE, 35.15 * TILE_SIZE, 0, '#0ea5e9', '#f8fafc', false);
    addBoat('JETSKI', 21.0 * TILE_SIZE, 35.15 * TILE_SIZE, 0, '#f59e0b', '#111827', false);

    // Cruising Ocean Fleet across channels & outer waters
    addBoat('YACHT', 24.4 * TILE_SIZE, 4.5 * TILE_SIZE, 0, '#f8fafc', '#0284c7', true, 200, 0.22);
    addBoat('YACHT', -1.8 * TILE_SIZE, 21.0 * TILE_SIZE, 1.2, '#f8fafc', '#d97706', true, 240, 0.18);
    addBoat('YACHT', 20.0 * TILE_SIZE, 37.2 * TILE_SIZE, 0, '#f8fafc', '#ec4899', true, 280, 0.18);
    addBoat('SAILBOAT', 24.2 * TILE_SIZE, 12.2 * TILE_SIZE, 0.8, '#1e3a8a', '#f8fafc', true, 180, 0.19);
    addBoat('SAILBOAT', -1.2 * TILE_SIZE, 14.5 * TILE_SIZE, 2.1, '#0f766e', '#fef3c7', true, 210, 0.2);
    addBoat('SAILBOAT', 10.5 * TILE_SIZE, 24.4 * TILE_SIZE, 0.3, '#be123c', '#f8fafc', true, 160, 0.18);
    addBoat('FISHING_BOAT', 24.0 * TILE_SIZE, 19.8 * TILE_SIZE, 1.5, '#b45309', '#f59e0b', true, 190, 0.24);
    addBoat('FISHING_BOAT', 3.5 * TILE_SIZE, 24.4 * TILE_SIZE, 0, '#334155', '#f97316', true, 160, 0.21);
    addBoat('CARGO_SHIP', 37.2 * TILE_SIZE, 14.5 * TILE_SIZE, Math.PI / 2, '#991b1b', '#facc15', true, 480, 0.09);
    addBoat('CARGO_SHIP', 31.6 * TILE_SIZE, 29.5 * TILE_SIZE, -Math.PI / 2, '#1e3a8a', '#fb923c', true, 420, 0.08);
    addBoat('SPEEDBOAT', 24.1 * TILE_SIZE, 22.5 * TILE_SIZE, -0.8, '#10b981', '#ffffff', true, 200, 0.34);
    addBoat('PATROL_BOAT', 24.6 * TILE_SIZE, 17.4 * TILE_SIZE, 0.4, '#1e293b', '#38bdf8', true, 180, 0.32);

    const BIKINI_COLORS = ['#ec4899', '#06b6d4', '#facc15', '#ef4444', '#a855f7', '#f97316', '#f8fafc'];
    const randAppearance = (isCop: boolean, isSwimwear = false) => ({
      shirtColor: isCop
        ? '#e2e8f0'
        : isSwimwear
          ? BIKINI_COLORS[Math.floor(Math.random() * BIKINI_COLORS.length)]
          : SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
      jacketColor: isCop
        ? '#1d4ed8'
        : JACKET_COLORS[Math.floor(Math.random() * JACKET_COLORS.length)],
      pantsColor: isCop ? '#172554' : isSwimwear ? BIKINI_COLORS[Math.floor(Math.random() * BIKINI_COLORS.length)] : PANTS_COLORS[Math.floor(Math.random() * PANTS_COLORS.length)],
      skinColor: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
      hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
      hairStyle: (isSwimwear ? (Math.random() > 0.3 ? 1 : 2) : Math.floor(Math.random() * 6)) as 0 | 1 | 2 | 3 | 4 | 5,
      hasSunglasses: !isCop && (isSwimwear ? Math.random() < 0.65 : Math.random() < 0.28),
      outfitStyle: (isCop
        ? 'JACKET'
        : isSwimwear
          ? 'SWIMWEAR'
          : (['JACKET', 'VEST', 'HOODIE'] as const)[Math.floor(Math.random() * 3)]) as
        | 'JACKET'
        | 'VEST'
        | 'HOODIE'
        | 'ARMOR'
        | 'SWIMWEAR',
      isFemale: isSwimwear ? Math.random() < 0.78 : Math.random() < 0.38,
      bikiniTopColor: isSwimwear ? BIKINI_COLORS[Math.floor(Math.random() * BIKINI_COLORS.length)] : undefined,
      heightScale: 0.94 + Math.random() * 0.11,
    });

    // Spawn 115 living citizens including PG-13 bikini/swimwear beachgoers on Sunset & Resort beaches
    const buildings = this.map.buildings;
    for (let i = 0; i < 115; i++) {
      const home = buildings[Math.floor(Math.random() * buildings.length)];
      const work = buildings[Math.floor(Math.random() * buildings.length)];
      const isCop = i < 10;
      const isBeachGoer = !isCop && i >= 10 && i < 34;
      const occupation: Occupation = isCop
        ? 'Police Officer'
        : OCCUPATIONS[Math.floor(Math.random() * OCCUPATIONS.length)];

      let sideX = 0;
      let sideY = 0;
      if (isBeachGoer) {
        if (i % 2 === 0) {
          // Sunset Golden Beach
          sideX = (1.1 + Math.random() * 1.4) * TILE_SIZE;
          sideY = (14.5 + Math.random() * 6.5) * TILE_SIZE;
        } else {
          // Emerald Resort Island South Beach
          sideX = (14.5 + Math.random() * 11.0) * TILE_SIZE;
          sideY = (33.15 + Math.random() * 1.35) * TILE_SIZE;
        }
      } else if (i >= 100) {
        // Citizens walking on Apex, Emerald & Outlaw Islands
        const islandSpots = [
          { x: 26 * TILE_SIZE + 14, y: 6 * TILE_SIZE + 80 },
          { x: 31 * TILE_SIZE + 14, y: 5 * TILE_SIZE + 80 },
          { x: 15 * TILE_SIZE + 14, y: 28 * TILE_SIZE + 80 },
          { x: 24 * TILE_SIZE + 14, y: 29 * TILE_SIZE + 80 },
          { x: 2 * TILE_SIZE + 14, y: 28 * TILE_SIZE + 80 },
          { x: 9 * TILE_SIZE + 14, y: 30 * TILE_SIZE + 80 },
        ];
        const sp = islandSpots[i % islandSpots.length];
        sideX = sp.x + (Math.random() - 0.5) * 40;
        sideY = sp.y + (Math.random() - 0.5) * 80;
      } else {
        const onNS = Math.random() > 0.4;
        if (onNS) {
          const roadCol = [3, 6, 9, 12, 15, 18, 21][Math.floor(Math.random() * 7)];
          const roadRow = 3 + Math.floor(Math.random() * 18);
          sideX = roadCol * TILE_SIZE + (Math.random() > 0.5 ? 12 : TILE_SIZE - 12);
          sideY = roadRow * TILE_SIZE + 28 + Math.random() * (TILE_SIZE - 56);
        } else {
          const roadRow = [3, 6, 9, 12, 15, 18, 21][Math.floor(Math.random() * 7)];
          const roadCol = 3 + Math.floor(Math.random() * 18);
          sideX = roadCol * TILE_SIZE + 28 + Math.random() * (TILE_SIZE - 56);
          sideY = roadRow * TILE_SIZE + (Math.random() > 0.5 ? 12 : TILE_SIZE - 12);
        }
      }

      const name = `${FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]} ${
        LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]
      }`;
      const app = randAppearance(isCop, isBeachGoer);

      const citizen: Citizen = {
        id: this.uid('cit'),
        name,
        age: 21 + Math.floor(Math.random() * 38),
        occupation,
        homeBuildingId: home?.id || 'b_1',
        workBuildingId: work?.id || 'b_2',
        routine: isCop ? 'PATROLLING' : isBeachGoer ? 'BEACH_RELAX' : Math.random() < 0.12 ? 'TAXI_WAITING' : 'COMMUTING_TO_WORK',
        mood: isCop ? 'Alert' : isBeachGoer ? 'Happy' : 'Busy',
        thought: isCop
          ? 'Keeping an eye on intersection traffic.'
          : isBeachGoer
            ? 'Soaking up the sun on the resort beach.'
            : `Heading toward ${work?.name || 'Downtown'} for my shift.`,
        speechBubble: '',
        speechTimer: 0,
        x: sideX,
        y: sideY,
        vx: 0,
        vy: 0,
        angle: Math.random() * Math.PI * 2,
        speed: isCop ? 62 : 42 + Math.random() * 18,
        shirtColor: app.shirtColor,
        jacketColor: app.jacketColor,
        pantsColor: app.pantsColor,
        skinColor: app.skinColor,
        hairColor: app.hairColor,
        hairStyle: app.hairStyle,
        hasSunglasses: app.hasSunglasses,
        outfitStyle: app.outfitStyle,
        isFemale: app.isFemale,
        bikiniTopColor: app.bikiniTopColor,
        heightScale: app.heightScale,
        isPolice: isCop,
        isHostile: false,
        hp: isCop ? 90 : 50,
        inVehicleId: null,
        goalX: sideX,
        goalY: sideY,
        targetX: sideX,
        targetY: sideY,
        waypointTimer: 0,
        pauseTimer: 0,
        chatPartnerId: null,
        walkCycle: Math.random() * 10,
        alive: true,
        respawnTimer: 0,
      };
      this.assignCitizenNextTarget(citizen, true);
      if (!isCop && !isBeachGoer && Math.random() < 0.14) {
        citizen.petKind = Math.random() < 0.65 ? 'DOG_LEASH' : 'CAT_HELD';
        citizen.petColor = ['#a16207', '#451a03', '#d6d3d1', '#18181b', '#c2410c'][Math.floor(Math.random() * 5)];
      } else if (!isCop && !isBeachGoer && Math.random() < 0.14) {
        citizen.routine = 'PHONE_CALL';
        citizen.thought = 'On a quick call with a friend.';
      }
      this.citizens.push(citizen);
    }

    // --- Airport Flyable Small Plane ---
    this.spawnVehicle('SMALL_PLANE', this.map.airport.planeSpawnX, this.map.airport.planeSpawnY, 0, 0, false);

    // --- Sky Life: 42 Birds (Pigeons, Seagulls, Eagles) ---
    const spawnBird = (species: BirdSpecies, x: number, y: number, z: number, flockId: number, perched: boolean) => {
      const color =
        species === 'PIGEON'
          ? ['#64748b', '#94a3b8', '#475569'][flockId % 3]
          : species === 'SEAGULL'
            ? '#f8fafc'
            : '#451a03';
      this.birds.push({
        id: this.uid('bird'),
        species,
        x,
        y,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        angle: Math.random() * Math.PI * 2,
        state: perched ? 'PERCHED' : 'FLYING',
        homeX: x,
        homeY: y,
        homeZ: z,
        perchTimer: perched ? 4 + Math.random() * 10 : 0,
        wingPhase: Math.random() * Math.PI * 2,
        flockId,
        color,
      });
    };

    // 18 Pigeons near Downtown/Midtown buildings, ledges & Central Park benches
    for (let i = 0; i < 18; i++) {
      const flock = Math.floor(i / 4);
      const bld = this.map.buildings[i % Math.min(20, this.map.buildings.length)];
      const bx = i < 6 ? (7.4 + (i % 3) * 0.45) * TILE_SIZE : (bld ? bld.x + (i % 2 === 0 ? 10 : bld.w - 10) : 6 * TILE_SIZE);
      const by = i < 6 ? (7.5 + Math.floor(i / 3) * 2.8) * TILE_SIZE : (bld ? bld.y + 12 : 6 * TILE_SIZE);
      const bz = i < 6 ? 0.5 : (bld ? Math.min(28, bld.height * 0.08 + 0.3) : 6);
      spawnBird('PIGEON', bx + (Math.random() - 0.5) * 18, by + (Math.random() - 0.5) * 18, i % 3 === 0 ? 12 : bz, flock, i % 3 !== 0);
    }
    // 14 Seagulls near Harbor Piers & Beaches
    for (let i = 0; i < 14; i++) {
      const flock = 10 + Math.floor(i / 4);
      const atHarbor = i % 2 === 0;
      const sx = atHarbor ? (21.5 + Math.random() * 2.5) * TILE_SIZE : (1.2 + Math.random() * 1.6) * TILE_SIZE;
      const sy = atHarbor ? (5.5 + Math.random() * 14) * TILE_SIZE : (13 + Math.random() * 9) * TILE_SIZE;
      const perched = i % 3 === 0;
      spawnBird('SEAGULL', sx, sy, perched ? 0.8 : 11 + Math.random() * 8, flock, perched);
    }
    // 10 Eagles high over Liberty Hills
    for (let i = 0; i < 10; i++) {
      const flock = 20 + Math.floor(i / 3);
      const ex = (1.2 + Math.random() * 4.5) * TILE_SIZE;
      const ey = (0.8 + Math.random() * 2.2) * TILE_SIZE;
      spawnBird('EAGLE', ex, ey, 28 + Math.random() * 16, flock, false);
    }

    // --- 2 High-Altitude Passenger Airplanes ---
    this.skyPlanes.push(
      {
        id: 'airliner_1',
        name: 'Liberty Air 747',
        x: 6 * TILE_SIZE,
        y: 8 * TILE_SIZE,
        z: 68,
        angle: 0.24,
        speed: 440,
        color: '#f8fafc',
        accentColor: '#0284c7',
        contrailTimer: 0,
      },
      {
        id: 'airliner_2',
        name: 'Pacific Express Jet',
        x: 28 * TILE_SIZE,
        y: 26 * TILE_SIZE,
        z: 76,
        angle: -2.45,
        speed: 470,
        color: '#f1f5f9',
        accentColor: '#dc2626',
        contrailTimer: 0,
      }
    );

    // --- Zoo Animals inside Central Park Zoo Enclosures ---
    const addAnimal = (
      kind: AnimalKind,
      name: string,
      x: number,
      y: number,
      roamRadius: number,
      color: string,
      accentColor: string,
      scale = 1.0,
      enclosureId?: string,
      sitOnWall = false
    ) => {
      this.animals.push({
        id: this.uid('ani'),
        kind,
        name,
        x,
        y,
        z: sitOnWall ? 1.15 : 0,
        vx: 0,
        vy: 0,
        angle: Math.random() * Math.PI * 2,
        speed: 0,
        walkPhase: Math.random() * Math.PI * 2,
        color,
        accentColor,
        scale,
        enclosureId,
        homeX: x,
        homeY: y,
        roamRadius,
        targetX: x,
        targetY: y,
        waitTimer: Math.random() * 2,
        soundCooldown: 4 + Math.random() * 8,
        fedTimer: 0,
        sitOnWall,
      });
    };

    for (const enc of this.map.zooEnclosures) {
      const cx = (enc.x1 + enc.x2) * 0.5;
      const cy = (enc.y1 + enc.y2) * 0.5;
      if (enc.id === 'zoo_lion') {
        addAnimal('LION', 'Simba the Lion', cx - 22, cy - 12, 42, '#d97706', '#78350f', 1.05, enc.id);
        addAnimal('LION', 'Nala the Lioness', cx + 22, cy + 16, 42, '#f59e0b', '#92400e', 0.96, enc.id);
      } else if (enc.id === 'zoo_tiger') {
        addAnimal('TIGER', 'Rajah Bengal Tiger', cx, cy, 44, '#ea580c', '#18181b', 1.05, enc.id);
      } else if (enc.id === 'zoo_elephant') {
        addAnimal('ELEPHANT', 'Jumbo Elephant', cx - 24, cy - 10, 40, '#64748b', '#94a3b8', 1.15, enc.id);
        addAnimal('ELEPHANT', 'Maya Elephant', cx + 24, cy + 16, 40, '#475569', '#94a3b8', 1.02, enc.id);
      } else if (enc.id === 'zoo_monkey') {
        for (let m = 0; m < 5; m++) {
          const ang = (m / 5) * Math.PI * 2;
          addAnimal('MONKEY', `Monkey #${m + 1}`, cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 26, 44, '#78350f', '#d6b48c', 0.9 + (m % 2) * 0.1, enc.id);
        }
      } else if (enc.id === 'zoo_zebra_giraffe') {
        addAnimal('ZEBRA', 'Stripes Zebra', cx - 26, cy - 18, 42, '#f8fafc', '#18181b', 1.0, enc.id);
        addAnimal('ZEBRA', 'Dash Zebra', cx - 20, cy + 20, 42, '#f8fafc', '#18181b', 0.96, enc.id);
        addAnimal('GIRAFFE', 'Tallie Giraffe', cx + 24, cy - 16, 42, '#f59e0b', '#78350f', 1.08, enc.id);
        addAnimal('GIRAFFE', 'Spot Giraffe', cx + 26, cy + 22, 42, '#eab308', '#7c2d12', 1.0, enc.id);
      } else if (enc.id === 'zoo_bear') {
        addAnimal('BEAR', 'Barnaby Grizzly', cx, cy, 44, '#5c2d16', '#3b1c0a', 1.1, enc.id);
      } else if (enc.id === 'zoo_snake') {
        addAnimal('SNAKE', 'Emerald Python', cx - 22, cy - 14, 34, '#15803d', '#86efac', 1.0, enc.id);
        addAnimal('SNAKE', 'King Cobra', cx + 18, cy - 8, 34, '#a16207', '#fde047', 1.05, enc.id);
        addAnimal('SNAKE', 'Coral Viper', cx, cy + 22, 34, '#dc2626', '#18181b', 0.95, enc.id);
      }
    }

    // --- 10 Stray Dogs across streets, parks & shops ---
    const dogSpots: Array<[number, number, string]> = [
      [3.2, 3.6, 'Buddy'], [5.8, 4.1, 'Rex'], [7.4, 8.2, 'Max'], [8.6, 10.2, 'Rocky'],
      [13.4, 4.2, 'Lucky'], [14.8, 12.1, 'Bruno'], [17.8, 6.2, 'Scout'], [6.2, 15.8, 'Cooper'],
      [4.1, 18.8, 'Duke'], [19.2, 15.1, 'Shadow'],
    ];
    const dogColors = ['#a16207', '#78350f', '#d6d3d1', '#18181b', '#c2410c'];
    dogSpots.forEach(([cx, cy, dName], idx) => {
      addAnimal('DOG', dName, cx * TILE_SIZE, cy * TILE_SIZE, 150, dogColors[idx % dogColors.length], '#f8fafc', 1.0);
    });

    // --- 8 Stray Cats sitting on walls, near houses & alleys ---
    const catSpots: Array<[number, number, boolean]> = [
      [4.3, 4.05, true], [5.2, 14.2, true], [14.2, 4.2, true], [16.2, 17.2, true],
      [7.2, 7.2, true], [8.8, 13.8, false], [11.8, 5.2, false], [3.8, 7.8, false],
    ];
    const catColors = ['#f97316', '#18181b', '#94a3b8', '#e2e8f0'];
    catSpots.forEach(([cx, cy, onWall], idx) => {
      addAnimal('CAT', `Stray Cat #${idx + 1}`, cx * TILE_SIZE, cy * TILE_SIZE, 95, catColors[idx % catColors.length], '#fef3c7', 0.95, undefined, onWall);
    });

    // --- 3 Rideable Horses in Central Park West ---
    const horseSpots: Array<[number, number, string, string]> = [
      [7.4, 10.3, 'Mustang Spirit', '#7c2d12'],
      [8.2, 10.6, 'Midnight Stallion', '#18181b'],
      [7.7, 11.2, 'Golden Palomino', '#b45309'],
    ];
    horseSpots.forEach(([cx, cy, hName, hCol]) => {
      addAnimal('HORSE', hName, cx * TILE_SIZE, cy * TILE_SIZE, 130, hCol, '#292524', 1.08);
    });

    // --- Emerald Island Village Cows & Goats (near Golf Ground) ---
    const vx = this.map.villageArea.centerX;
    const vy = this.map.villageArea.centerY;
    for (let i = 0; i < 4; i++) {
      addAnimal('COW', `Village Cow #${i + 1}`, vx + (i - 1.5) * 44, vy - 55 + (i % 2) * 38, 120, '#f8fafc', '#18181b', 1.05);
      addAnimal('GOAT', `Village Goat #${i + 1}`, vx + (i - 1.5) * 40, vy + 55 + (i % 2) * 32, 115, i % 2 === 0 ? '#e7e5e4' : '#78350f', '#27272a', 0.95);
    }

    // --- 36 Fish in Sea Shores & Ponds ---
    const fishZones: Array<{ x: number; y: number; r: number; count: number }> = [
      { x: 0.35 * TILE_SIZE, y: 17.5 * TILE_SIZE, r: 95, count: 10 }, // Sunset Beach shore
      { x: 23.2 * TILE_SIZE, y: 10.5 * TILE_SIZE, r: 120, count: 10 }, // Harbor channel
      { x: 19.5 * TILE_SIZE, y: 35.1 * TILE_SIZE, r: 120, count: 8 }, // Emerald South Beach
      { x: this.map.golfCourse.pondX, y: this.map.golfCourse.pondY, r: 72, count: 4 }, // Golf Pond
      { x: 7.5 * TILE_SIZE, y: 8.5 * TILE_SIZE, r: 40, count: 4 }, // Central Park Pond
    ];
    const fishColors = ['#38bdf8', '#fb923c', '#facc15', '#34d399', '#f472b6'];
    fishZones.forEach((zone) => {
      for (let f = 0; f < zone.count; f++) {
        const ang = (f / zone.count) * Math.PI * 2;
        const rad = zone.r * (0.4 + Math.random() * 0.55);
        this.fish.push({
          id: this.uid('fish'),
          x: zone.x + Math.cos(ang) * rad,
          y: zone.y + Math.sin(ang) * rad,
          z: -0.9 - Math.random() * 0.9,
          angle: ang + Math.PI / 2,
          speed: 0.45 + Math.random() * 0.55,
          centerX: zone.x,
          centerY: zone.y,
          radius: rad,
          phase: ang,
          color: fishColors[f % fishColors.length],
          scale: 0.8 + Math.random() * 0.5,
        });
      }
    });

    // --- Enriched People Life: Zoo Keepers, Zoo Visitors, Park Cricketers & Playing Kids ---
    const addSpecialCitizen = (
      name: string,
      occupation: Occupation,
      routine: CitizenRoutine,
      x: number,
      y: number,
      opts: Partial<Citizen> = {}
    ) => {
      const app = randAppearance(false, false);
      this.citizens.push({
        id: this.uid('cit_sp'),
        name,
        age: opts.isChild ? 10 : 28,
        occupation,
        homeBuildingId: 'b_1',
        workBuildingId: 'b_2',
        routine,
        mood: 'Happy',
        thought: opts.thought || 'Enjoying Liberty City.',
        speechBubble: '',
        speechTimer: 0,
        x,
        y,
        vx: 0,
        vy: 0,
        angle: Math.random() * Math.PI * 2,
        speed: opts.isChild ? 62 : 34,
        shirtColor: opts.shirtColor || app.shirtColor,
        jacketColor: opts.jacketColor || app.jacketColor,
        pantsColor: opts.pantsColor || app.pantsColor,
        skinColor: app.skinColor,
        hairColor: app.hairColor,
        hairStyle: app.hairStyle,
        hasSunglasses: false,
        outfitStyle: opts.outfitStyle || 'VEST',
        isFemale: opts.isFemale ?? Math.random() < 0.45,
        isChild: opts.isChild,
        heightScale: opts.isChild ? 0.68 : 1.0,
        isPolice: false,
        isHostile: false,
        hp: 50,
        inVehicleId: null,
        goalX: x,
        goalY: y,
        targetX: x,
        targetY: y,
        waypointTimer: 4,
        pauseTimer: 2 + Math.random() * 4,
        chatPartnerId: null,
        walkCycle: Math.random() * 10,
        alive: true,
        respawnTimer: 0,
      });
    };

    // 4 Zoo Keepers standing near enclosures
    const keeperEncs = [this.map.zooEnclosures[0], this.map.zooEnclosures[2], this.map.zooEnclosures[4], this.map.zooEnclosures[5]];
    keeperEncs.forEach((enc, idx) => {
      if (!enc) return;
      addSpecialCitizen(`Keeper ${FIRST_NAMES[idx]}`, 'Zoo Keeper', 'ZOO_KEEPER', enc.feedX, enc.feedY, {
        shirtColor: '#84cc16',
        jacketColor: '#3f6212',
        pantsColor: '#78350f',
        thought: `Caring for the animals at ${enc.name}.`,
      });
    });

    // 8 Zoo Visitors walking & taking photos
    for (let i = 0; i < 8; i++) {
      const enc = this.map.zooEnclosures[i % this.map.zooEnclosures.length];
      addSpecialCitizen(
        `${FIRST_NAMES[(i + 4) % FIRST_NAMES.length]} ${LAST_NAMES[(i + 2) % LAST_NAMES.length]}`,
        'Freelance Artist',
        i % 2 === 0 ? 'ZOO_PHOTO' : 'BENCH_REST',
        enc.feedX + (Math.random() - 0.5) * 18,
        enc.feedY + (Math.random() - 0.5) * 28,
        { thought: `Snapping wildlife photos near ${enc.name}!` }
      );
    }

    // 4 Park Cricketers playing cricket in Central Park SW
    const parkCricketSpots: Array<[number, number]> = [
      [7.35 * TILE_SIZE, 7.6 * TILE_SIZE],
      [7.85 * TILE_SIZE, 7.6 * TILE_SIZE],
      [7.6 * TILE_SIZE, 7.25 * TILE_SIZE],
      [7.6 * TILE_SIZE, 7.95 * TILE_SIZE],
    ];
    parkCricketSpots.forEach(([px, py], idx) => {
      addSpecialCitizen(`Park Cricketer #${idx + 1}`, 'Park Cricketer', 'PARK_CRICKET', px, py, {
        shirtColor: '#f8fafc',
        jacketColor: '#f8fafc',
        pantsColor: '#e2e8f0',
        thought: 'Playing evening gully cricket in Central Park!',
      });
    });

    // 8 Children playing in Central Park
    for (let i = 0; i < 8; i++) {
      const kx = (7.25 + Math.random() * 1.4) * TILE_SIZE;
      const ky = (10.2 + Math.random() * 1.4) * TILE_SIZE;
      addSpecialCitizen(`Kid ${FIRST_NAMES[(i + 8) % FIRST_NAMES.length]}`, 'School Kid', 'KIDS_PLAY', kx, ky, {
        isChild: true,
        outfitStyle: 'HOODIE',
        thought: 'Playing tag and running around Central Park!',
      });
    }
  }

  private getSidewalkPointNearBuilding(b: Building | undefined): { x: number; y: number } {
    if (!b) return { x: 3 * TILE_SIZE + 12, y: 3 * TILE_SIZE + 80 };
    const col = b.col;
    const row = b.row;
    const nearRoadCol = this.map.roadCols.reduce((prev, curr) =>
      Math.abs(curr - col) < Math.abs(prev - col) ? curr : prev
    );
    const nearRoadRow = this.map.roadRows.reduce((prev, curr) =>
      Math.abs(curr - row) < Math.abs(prev - row) ? curr : prev
    );
    if (Math.abs(nearRoadCol - col) <= Math.abs(nearRoadRow - row)) {
      const offset = nearRoadCol < col ? TILE_SIZE - 12 : 12;
      return {
        x: nearRoadCol * TILE_SIZE + offset,
        y: row * TILE_SIZE + 32 + Math.random() * 96,
      };
    }
    const offset = nearRoadRow < row ? TILE_SIZE - 12 : 12;
    return {
      x: col * TILE_SIZE + 32 + Math.random() * 96,
      y: nearRoadRow * TILE_SIZE + offset,
    };
  }

  private getNextSidewalkWaypointToward(cx: number, cy: number, goalX: number, goalY: number): { x: number; y: number } {
    const col = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(cx / TILE_SIZE)));
    const row = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(cy / TILE_SIZE)));
    const nearRoadCol = this.map.roadCols.reduce((prev, curr) =>
      Math.abs(curr * TILE_SIZE + TILE_SIZE / 2 - cx) < Math.abs(prev * TILE_SIZE + TILE_SIZE / 2 - cx) ? curr : prev
    );
    const nearRoadRow = this.map.roadRows.reduce((prev, curr) =>
      Math.abs(curr * TILE_SIZE + TILE_SIZE / 2 - cy) < Math.abs(prev * TILE_SIZE + TILE_SIZE / 2 - cy) ? curr : prev
    );

    const onNSRoad = this.map.roadCols.includes(col);
    const onEWRoad = this.map.roadRows.includes(row);

    // If citizen is off-road (e.g. inside Central Park or knocked aside), guide back to nearest sidewalk edge
    if (!onNSRoad && !onEWRoad) {
      if (this.map.tiles[row]?.[col] === 'PARK' && Math.hypot(goalX - cx, goalY - cy) < 280) {
        return { x: goalX, y: goalY };
      }
      const dCol = Math.abs(nearRoadCol * TILE_SIZE + TILE_SIZE / 2 - cx);
      const dRow = Math.abs(nearRoadRow * TILE_SIZE + TILE_SIZE / 2 - cy);
      if (dCol < dRow) {
        const edge = cx < nearRoadCol * TILE_SIZE + TILE_SIZE / 2 ? 12 : TILE_SIZE - 12;
        return { x: nearRoadCol * TILE_SIZE + edge, y: cy };
      }
      const edge = cy < nearRoadRow * TILE_SIZE + TILE_SIZE / 2 ? 12 : TILE_SIZE - 12;
      return { x: cx, y: nearRoadRow * TILE_SIZE + edge };
    }

    // Choose sidewalk edge closest to goal direction
    const goalRightOfRoad = goalX >= nearRoadCol * TILE_SIZE + TILE_SIZE / 2;
    const goalBelowRoad = goalY >= nearRoadRow * TILE_SIZE + TILE_SIZE / 2;
    const sideX = nearRoadCol * TILE_SIZE + (goalRightOfRoad ? TILE_SIZE - 12 : 12);
    const sideY = nearRoadRow * TILE_SIZE + (goalBelowRoad ? TILE_SIZE - 12 : 12);

    // If closely aligned along the current road column or row, walk straight along that sidewalk
    if (onNSRoad && Math.abs(goalX - sideX) < 38) {
      return { x: sideX, y: goalY };
    }
    if (onEWRoad && Math.abs(goalY - sideY) < 38) {
      return { x: cx, y: sideY };
    }

    // Walk along current road to an intersection corner, then turn toward goal
    const goalRoadCol = this.map.roadCols.reduce((prev, curr) =>
      Math.abs(curr * TILE_SIZE + TILE_SIZE / 2 - goalX) < Math.abs(prev * TILE_SIZE + TILE_SIZE / 2 - goalX) ? curr : prev
    );
    const goalRoadRow = this.map.roadRows.reduce((prev, curr) =>
      Math.abs(curr * TILE_SIZE + TILE_SIZE / 2 - goalY) < Math.abs(prev * TILE_SIZE + TILE_SIZE / 2 - goalY) ? curr : prev
    );

    if (onNSRoad && onEWRoad) {
      // At an intersection: head along whichever road axis closes more distance to goal
      if (Math.abs(goalX - cx) > Math.abs(goalY - cy)) {
        const targetColX = goalRoadCol * TILE_SIZE + (goalX > cx ? 12 : TILE_SIZE - 12);
        return { x: targetColX, y: sideY };
      }
      const targetRowY = goalRoadRow * TILE_SIZE + (goalY > cy ? 12 : TILE_SIZE - 12);
      return { x: sideX, y: targetRowY };
    }

    if (onNSRoad) {
      const nextInterY = goalRoadRow * TILE_SIZE + (goalY > cy ? 12 : TILE_SIZE - 12);
      // Step to nearest intersection toward goal
      const stepRow = this.map.roadRows.find((r) => (goalY > cy ? r * TILE_SIZE > cy + 20 : r * TILE_SIZE < cy - 20)) ?? nearRoadRow;
      return {
        x: sideX,
        y: Math.abs(goalY - cy) < TILE_SIZE * 1.5 ? nextInterY : stepRow * TILE_SIZE + (goalY > cy ? 12 : TILE_SIZE - 12),
      };
    }

    const stepCol = this.map.roadCols.find((c2) => (goalX > cx ? c2 * TILE_SIZE > cx + 20 : c2 * TILE_SIZE < cx - 20)) ?? nearRoadCol;
    return {
      x: Math.abs(goalX - cx) < TILE_SIZE * 1.5 ? goalRoadCol * TILE_SIZE + (goalX > cx ? 12 : TILE_SIZE - 12) : stepCol * TILE_SIZE + (goalX > cx ? 12 : TILE_SIZE - 12),
      y: sideY,
    };
  }

  private assignCitizenNextTarget(c: Citizen, pickNewGoal = true) {
    const hour = Math.floor(this.gameClockMinutes / 60) % 24;
    c.chatPartnerId = null;

    if (c.routine === 'FLEEING') {
      const rc = this.map.roadCols[Math.floor(Math.random() * this.map.roadCols.length)];
      const rr = this.map.roadRows[Math.floor(Math.random() * this.map.roadRows.length)];
      c.goalX = rc * TILE_SIZE + (Math.random() > 0.5 ? 12 : TILE_SIZE - 12);
      c.goalY = rr * TILE_SIZE + (Math.random() > 0.5 ? 12 : TILE_SIZE - 12);
      c.targetX = c.goalX;
      c.targetY = c.goalY;
      c.waypointTimer = 5;
      return;
    }

    if (!pickNewGoal && Math.hypot(c.goalX - c.x, c.goalY - c.y) > 45) {
      if (Math.hypot(c.goalX - c.x, c.goalY - c.y) < 130) {
        c.targetX = c.goalX;
        c.targetY = c.goalY;
      } else {
        const wp = this.getNextSidewalkWaypointToward(c.x, c.y, c.goalX, c.goalY);
        c.targetX = wp.x;
        c.targetY = wp.y;
      }
      c.waypointTimer = 9 + Math.random() * 6;
      return;
    }

    let goalPt: { x: number; y: number } | null = null;

    if (c.isPolice) {
      c.routine = 'PATROLLING';
      c.mood = this.player.wantedLevel > 0 ? 'Alert' : 'Calm';
      c.thought =
        this.player.wantedLevel > 0
          ? 'All units: suspect spotted in vicinity!'
          : 'Patrolling Liberty Grid beat.';
    } else if (c.occupation === 'Zoo Keeper') {
      c.routine = 'ZOO_KEEPER';
      const encs = this.map.zooEnclosures;
      const pick = encs[Math.floor(Math.random() * encs.length)];
      goalPt = pick
        ? { x: pick.feedX + (Math.random() - 0.5) * 28, y: pick.feedY + (Math.random() - 0.5) * 24 }
        : { x: 11 * TILE_SIZE, y: 8.5 * TILE_SIZE };
      c.mood = 'Busy';
      c.thought = `Checking on the ${pick?.name || 'Zoo'} enclosure.`;
    } else if (c.occupation === 'Park Cricketer') {
      c.routine = 'PARK_CRICKET';
      goalPt = {
        x: (7.25 + Math.random() * 0.75) * TILE_SIZE,
        y: (7.25 + Math.random() * 0.75) * TILE_SIZE,
      };
      c.mood = 'Happy';
      c.thought = 'Playing friendly park cricket in Central Park!';
    } else if (c.isChild || c.routine === 'KIDS_PLAY') {
      c.routine = 'KIDS_PLAY';
      goalPt = {
        x: (7.25 + Math.random() * 1.45) * TILE_SIZE,
        y: (10.15 + Math.random() * 1.45) * TILE_SIZE,
      };
      c.mood = 'Happy';
      c.thought = 'Playing tag and running around Central Park!';
    } else if (c.routine === 'ZOO_PHOTO' || (Math.random() < 0.08 && hour >= 7 && hour < 20 && this.map.zooEnclosures.length > 0)) {
      c.routine = 'ZOO_PHOTO';
      const encs = this.map.zooEnclosures;
      const pick = encs[Math.floor(Math.random() * encs.length)];
      goalPt = pick
        ? { x: pick.feedX + (Math.random() - 0.5) * 34, y: pick.feedY + (Math.random() - 0.5) * 28 }
        : { x: 11 * TILE_SIZE, y: 8.5 * TILE_SIZE };
      c.mood = 'Happy';
      c.thought = `Taking photos at ${pick?.name || 'Liberty Zoo'}!`;
    } else if (Math.random() < 0.11 && !c.petKind) {
      c.routine = 'PHONE_CALL';
      c.pauseTimer = 5 + Math.random() * 5;
      c.mood = 'Busy';
      c.thought = 'On a quick mobile call while out in town.';
    } else if (Math.random() < 0.15 && hour >= 7 && hour < 20) {
      c.routine = 'BEACH_RELAX';
      goalPt = {
        x: (1.25 + Math.random() * 1.1) * TILE_SIZE,
        y: (14.5 + Math.random() * 6.0) * TILE_SIZE,
      };
      c.mood = 'Happy';
      c.thought = 'Enjoying the ocean breeze at Sunset Golden Beach.';
    } else if (hour >= 7 && hour < 11) {
      const roll = Math.random();
      if (roll < 0.14) {
        c.routine = 'TAXI_WAITING';
        c.pauseTimer = 7 + Math.random() * 5;
        c.mood = 'Hurried';
        c.thought = 'Need a cab right now — late for work!';
      } else if (roll < 0.30) {
        c.routine = 'COFFEE_BREAK';
        const cafes = this.map.buildings.filter((b) => b.workplace === 'COFFEE_SHOP' || b.workplace === 'DINER');
        const pick = cafes[Math.floor(Math.random() * cafes.length)];
        goalPt = this.getSidewalkPointNearBuilding(pick);
        c.mood = 'Busy';
        c.thought = `Picking up morning espresso at ${pick?.name || 'Apex Espresso'}.`;
      } else {
        c.routine = 'COMMUTING_TO_WORK';
        const work = this.map.buildings.find((b) => b.id === c.workBuildingId);
        goalPt = this.getSidewalkPointNearBuilding(work);
        c.mood = 'Busy';
        c.thought = `Walking to ${work?.name || 'the office'} as a ${c.occupation}.`;
      }
    } else if (hour >= 11 && hour < 15) {
      const roll = Math.random();
      if (roll < 0.42) {
        c.routine = 'COFFEE_BREAK';
        const cafes = this.map.buildings.filter(
          (b) => b.workplace === 'COFFEE_SHOP' || b.workplace === 'DINER' || b.workplace === 'PARK_PLAZA'
        );
        const pick = cafes[Math.floor(Math.random() * cafes.length)];
        goalPt = this.getSidewalkPointNearBuilding(pick);
        c.mood = 'Happy';
        c.thought = `Grabbing lunch near ${pick?.name || 'Central Park'}.`;
      } else if (roll < 0.65) {
        c.routine = 'WINDOW_SHOPPING';
        const shops = this.map.buildings.filter((b) => b.workplace === 'MARKET' || b.workplace === 'DINER');
        const pick = shops[Math.floor(Math.random() * shops.length)];
        goalPt = this.getSidewalkPointNearBuilding(pick);
        c.mood = 'Calm';
        c.thought = `Browsing around ${pick?.name || 'Chinatown Market'}.`;
      } else {
        c.routine = 'WORKING';
        const work = this.map.buildings.find((b) => b.id === c.workBuildingId);
        goalPt = this.getSidewalkPointNearBuilding(work);
        c.mood = 'Busy';
        c.thought = `On shift (${c.occupation}) — busy afternoon.`;
      }
    } else if (hour >= 15 && hour < 20) {
      const roll = Math.random();
      if (roll < 0.16) {
        c.routine = 'TAXI_WAITING';
        c.pauseTimer = 7 + Math.random() * 5;
        c.mood = 'Hurried';
        c.thought = 'Hailing a taxi home after a long day.';
      } else if (roll < 0.42) {
        c.routine = 'BENCH_REST';
        goalPt = {
          x: (7 + Math.floor(Math.random() * 5)) * TILE_SIZE + 40 + Math.random() * 80,
          y: (7 + Math.floor(Math.random() * 5)) * TILE_SIZE + 40 + Math.random() * 80,
        };
        c.mood = 'Calm';
        c.thought = 'Unwinding in Liberty Central Park.';
      } else {
        c.routine = 'STROLLING';
        c.mood = 'Calm';
        c.thought = 'Taking an evening walk through the city.';
      }
    } else {
      c.routine = 'HEADING_HOME';
      const home = this.map.buildings.find((b) => b.id === c.homeBuildingId);
      goalPt = this.getSidewalkPointNearBuilding(home);
      c.mood = 'Calm';
      c.thought = `Heading back home to ${home?.name || 'Midtown'}.`;
    }

    if (goalPt) {
      c.goalX = goalPt.x;
      c.goalY = goalPt.y;
      if (Math.hypot(goalPt.x - c.x, goalPt.y - c.y) < 130) {
        c.targetX = goalPt.x;
        c.targetY = goalPt.y;
      } else {
        const wp = this.getNextSidewalkWaypointToward(c.x, c.y, goalPt.x, goalPt.y);
        c.targetX = wp.x;
        c.targetY = wp.y;
      }
      c.waypointTimer = 10 + Math.random() * 8;
      return;
    }

    // Default sidewalk stroll along the nearest road corridor (never diagonally across buildings)
    const nearRoadCol = this.map.roadCols.reduce((prev, curr) =>
      Math.abs(curr * TILE_SIZE + TILE_SIZE / 2 - c.x) < Math.abs(prev * TILE_SIZE + TILE_SIZE / 2 - c.x) ? curr : prev
    );
    const nearRoadRow = this.map.roadRows.reduce((prev, curr) =>
      Math.abs(curr * TILE_SIZE + TILE_SIZE / 2 - c.y) < Math.abs(prev * TILE_SIZE + TILE_SIZE / 2 - c.y) ? curr : prev
    );
    if (Math.random() > 0.5) {
      c.targetX = nearRoadCol * TILE_SIZE + (Math.random() > 0.5 ? 12 : TILE_SIZE - 12);
      c.targetY = Math.max(40, Math.min(WORLD_SIZE - 260, c.y + (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 340)));
    } else {
      c.targetX = Math.max(40, Math.min(WORLD_SIZE - 360, c.x + (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 340)));
      c.targetY = nearRoadRow * TILE_SIZE + (Math.random() > 0.5 ? 12 : TILE_SIZE - 12);
    }
    c.goalX = c.targetX;
    c.goalY = c.targetY;
    c.waypointTimer = 9 + Math.random() * 7;
  }

  public isPointBlockedByBuilding(x: number, y: number, pad = 6, allowWater = false): boolean {
    for (let i = 0; i < this.map.buildings.length; i++) {
      const b = this.map.buildings[i];
      if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) {
        return true;
      }
    }
    for (let i = 0; i < this.map.zooEnclosures.length; i++) {
      const enc = this.map.zooEnclosures[i];
      if (x >= enc.x1 - pad && x <= enc.x2 + pad && y >= enc.y1 - pad && y <= enc.y2 + pad) {
        return true;
      }
    }
    if (allowWater) {
      const margin = 4.2 * TILE_SIZE;
      if (x < -margin || y < -margin || x > WORLD_SIZE + margin || y > WORLD_SIZE + margin) {
        return true;
      }
      return false;
    }
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);
    if (col < 0 || row < 0 || col >= GRID_SIZE || row >= GRID_SIZE) return true;
    if (this.map.tiles[row][col] === 'WATER') return true;
    return false;
  }

  public getNearbyOpenPlace(): OpenPlace | null {
    if (this.player.inVehicleId || this.player.inBoatId || this.activeInterior) return null;
    for (const p of this.map.openPlaces) {
      if (Math.hypot(p.doorX - this.player.x, p.doorY - this.player.y) < 68) {
        return p;
      }
    }
    return null;
  }

  public enterInterior(place: OpenPlace) {
    const spots: InteriorSpot[] =
      place.kind === 'MART'
        ? [
            { id: 'mart_snack', kind: 'MART_SNACK', label: 'Burgers & Drinks', sublabel: '+40 HP & Full Swim Stamina', price: 15, x: -0.4, z: -0.4 },
            { id: 'mart_medkit', kind: 'MART_MEDKIT', label: 'First-Aid Medkit', sublabel: 'Restore 100 Health', price: 60, x: -2.2, z: -4.1 },
            { id: 'mart_armor', kind: 'MART_ARMOR', label: 'Kevlar Armor Vest', sublabel: 'Full 100 Body Armor', price: 150, x: 2.4, z: -4.1 },
            { id: 'mart_ammo', kind: 'MART_AMMO', label: 'Ammo Crate', sublabel: '+45 Uzi & +12 Shotgun', price: 120, x: 5.0, z: -0.5 },
            { id: 'mart_rob', kind: 'MART_ROB', label: 'Rob Cash Register', sublabel: 'Take ~$550 (+2 Wanted Stars)', x: -2.5, z: 0.2 },
            { id: 'exit_door', kind: 'EXIT_DOOR', label: 'Exit to Street', sublabel: 'Leave Mart', x: 0, z: 5.2 },
          ]
        : place.kind === 'PUB'
          ? [
              { id: 'pub_drink', kind: 'PUB_DRINK', label: 'Signature Cocktail Bar', sublabel: 'Restore +55 HP & Full Stamina', price: 25, x: -2.5, z: -2.5 },
              { id: 'pub_vip', kind: 'PUB_VIP', label: 'VIP Lounge Bottle Service', sublabel: '100 HP · +60 Armor · -1 Wanted Star', price: 120, x: 4.1, z: -2.8 },
              { id: 'pub_dance', kind: 'PUB_DJ_DANCE', label: 'Neon DJ Dance Floor', sublabel: 'Hit the floor (+$75 Lounge Tip)', x: 0.2, z: 0.6 },
              { id: 'exit_door', kind: 'EXIT_DOOR', label: 'Exit Pub', sublabel: 'Back to Street', x: 0, z: 5.2 },
            ]
          : [
              { id: 'house_bed', kind: 'HOUSE_BED', label: 'Sleep & Save', sublabel: 'Heal 100 HP · Clear Heat · +6h · Save', x: 2.9, z: -3.7 },
              { id: 'house_wardrobe', kind: 'HOUSE_WARDROBE', label: 'Wardrobe Closet', sublabel: 'Change Jacket & Street Outfit', x: -5.0, z: 0.8 },
              { id: 'house_stash', kind: 'HOUSE_STASH', label: 'Kitchen & Stash', sublabel: 'Free Snack (+40 HP) & +24 Pistol', x: -3.6, z: -4.0 },
              { id: 'exit_door', kind: 'EXIT_DOOR', label: 'Front Door', sublabel: 'Step Outside', x: 0, z: 5.2 },
            ];

    this.activeInterior = {
      placeId: place.id,
      kind: place.kind,
      name: place.name,
      returnX: this.player.x,
      returnY: this.player.y,
      playerX: 0,
      playerZ: 4.1,
      playerAngle: -Math.PI / 2,
      spots,
      robbed: this.robbedPlaceIds.has(place.id),
    };
    this.camera.yaw = -Math.PI / 2;
    this.nearInteriorSpotId = null;
    this.player.vx = 0;
    this.player.vy = 0;
    soundEngine.playDoorChime();
    this.showPager(
      place.name.toUpperCase(),
      place.kind === 'MART'
        ? 'Walk to shelves/counter & press E to buy!'
        : place.kind === 'PUB'
          ? 'Welcome to the 21+ Neon Lounge! Visit the Bar, VIP Booth or DJ Dance Floor.'
          : 'Home sweet home! Rest, save or change outfits.',
      4.5
    );
  }

  public exitInterior() {
    if (!this.activeInterior) return;
    const retX = this.activeInterior.returnX;
    const retY = this.activeInterior.returnY;
    this.activeInterior = null;
    this.nearInteriorSpotId = null;
    this.player.x = retX;
    this.player.y = retY;
    this.player.vx = 0;
    this.player.vy = 0;
    soundEngine.playDoorChime();
  }

  public interactInteriorSpot(spotId: string) {
    if (!this.activeInterior) return;
    const spot = this.activeInterior.spots.find((s) => s.id === spotId);
    if (!spot) return;

    if (spot.kind === 'EXIT_DOOR') {
      this.exitInterior();
      return;
    }
    if (spot.kind === 'PUB_DRINK') {
      if (this.player.money < 25) {
        this.showPager('NOT ENOUGH CASH', 'Need $25 at the Bar.', 3);
        return;
      }
      this.player.money -= 25;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 55);
      this.player.swimStamina = 100;
      soundEngine.playHeal();
      this.showPager('CHEERS!', 'Enjoyed a Neon Cocktail (+55 HP · Full Stamina).', 3.5);
      return;
    }
    if (spot.kind === 'PUB_VIP') {
      if (this.player.money < 120) {
        this.showPager('NOT ENOUGH CASH', 'Need $120 for VIP Lounge Booth.', 3);
        return;
      }
      this.player.money -= 120;
      this.player.hp = this.player.maxHp;
      this.player.armor = Math.min(100, this.player.armor + 60);
      this.player.wantedLevel = Math.max(0, this.player.wantedLevel - 1);
      this.player.wantedHeat = this.player.wantedLevel * 85;
      soundEngine.playCash();
      this.showPager('VIP TREATMENT', '100 HP · +60 Armor · Police heat cooled!', 3.5);
      return;
    }
    if (spot.kind === 'PUB_DJ_DANCE') {
      this.player.money += 75;
      this.player.score += 150;
      this.player.walkCycle += 6;
      soundEngine.playCash();
      this.showPager('DANCE FLOOR HYPE!', 'Crowd loved the moves! +$75 Lounge Tip.', 3);
      return;
    }
    if (spot.kind === 'MART_SNACK') {
      if (this.player.money < 15) {
        this.showPager('NOT ENOUGH CASH', 'Need $15 for Burgers & Energy Drink.', 3);
        return;
      }
      this.player.money -= 15;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 40);
      this.player.swimStamina = 100;
      soundEngine.playHeal();
      this.showPager('REFRESHED!', 'Ate Hot Burger & Soda (+40 HP · Full Stamina).', 3);
      return;
    }
    if (spot.kind === 'MART_MEDKIT') {
      if (this.player.money < 60) {
        this.showPager('NOT ENOUGH CASH', 'Need $60 for First-Aid Medkit.', 3);
        return;
      }
      this.player.money -= 60;
      this.player.hp = this.player.maxHp;
      soundEngine.playHeal();
      this.showPager('FULL HEALTH', 'Medkit applied · 100 HP restored.', 3);
      return;
    }
    if (spot.kind === 'MART_ARMOR') {
      if (this.player.money < 150) {
        this.showPager('NOT ENOUGH CASH', 'Need $150 for Kevlar Armor Vest.', 3);
        return;
      }
      this.player.money -= 150;
      this.player.armor = 100;
      soundEngine.playCash();
      this.showPager('ARMOR EQUIPPED', 'Heavy Kevlar Vest equipped (100 Armor).', 3);
      return;
    }
    if (spot.kind === 'MART_AMMO') {
      if (this.player.money < 120) {
        this.showPager('NOT ENOUGH CASH', 'Need $120 for Ammo Crate.', 3);
        return;
      }
      this.player.money -= 120;
      this.player.ammo.PISTOL += 24;
      this.player.ammo.UZI += 45;
      this.player.ammo.SHOTGUN += 12;
      soundEngine.playCash();
      this.showPager('AMMO RESUPPLIED', '+24 Pistol · +45 Uzi · +12 Shotgun shells!', 3);
      return;
    }
    if (spot.kind === 'MART_ROB') {
      if (this.activeInterior.robbed) {
        this.showPager('REGISTER EMPTY', 'You already cleaned out this register!', 3);
        return;
      }
      this.activeInterior.robbed = true;
      this.robbedPlaceIds.add(this.activeInterior.placeId);
      const loot = 450 + Math.floor(Math.random() * 300);
      this.player.money += loot;
      this.player.score += loot * 2;
      this.addCrimeHeat(190);
      soundEngine.playCash();
      this.showPager(`HOLD-UP! +$${loot}`, 'Alarm tripped! Get outside fast—LCPD is responding!', 4.5);
      return;
    }
    if (spot.kind === 'HOUSE_BED') {
      this.player.hp = this.player.maxHp;
      this.player.swimStamina = 100;
      this.player.wantedLevel = Math.max(0, this.player.wantedLevel - 2);
      this.player.wantedHeat = this.player.wantedLevel * 85;
      this.gameClockMinutes = (this.gameClockMinutes + 360) % (24 * 60);
      this.saveProgress();
      soundEngine.playHeal();
      this.showPager('RESTED & SAVED', 'Health 100%, Heat cooled down & Career Progress saved!', 4);
      return;
    }
    if (spot.kind === 'HOUSE_WARDROBE') {
      this.player.outfitIndex = (this.player.outfitIndex + 1) % OUTFIT_NAMES.length;
      this.saveProgress();
      soundEngine.playCash();
      this.showPager('OUTFIT CHANGED', `Wearing: ${OUTFIT_NAMES[this.player.outfitIndex]}`, 3);
      return;
    }
    if (spot.kind === 'HOUSE_STASH') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 40);
      this.player.ammo.PISTOL = Math.max(this.player.ammo.PISTOL, 64);
      this.player.ammo.UZI += 20;
      soundEngine.playHeal();
      this.showPager('HOME STASH', 'Grabbed fresh food (+40 HP) & spare ammo!', 3);
    }
  }

  public handleInteract() {
    if (this.screen !== 'PLAYING' || this.player.isDying) return;

    if (this.cricket?.active) {
      this.exitCricket();
      return;
    }
    if (this.golf?.active) {
      this.exitGolf();
      return;
    }

    // 0. Inside an Open 24/7 Mart, Pub 21+, or Main House Interior
    if (this.activeInterior) {
      if (this.nearInteriorSpotId) {
        this.interactInteriorSpot(this.nearInteriorSpotId);
      }
      return;
    }

    // 0B. Enter nearby Open 24/7 Mart, Pub 21+, or Player Main House
    const nearPlace = this.getNearbyOpenPlace();
    if (nearPlace) {
      this.enterInterior(nearPlace);
      return;
    }

    // 0C. Start Cricket Match at Apex Stadium or Golf at Emerald Links
    if (!this.player.inVehicleId && !this.player.inBoatId) {
      const ca = this.map.cricketArena;
      if (Math.hypot(this.player.x - ca.centerX, this.player.y - ca.centerY) < 260) {
        this.startCricket();
        return;
      }
      const gc = this.map.golfCourse;
      if (Math.hypot(this.player.x - gc.teeX, this.player.y - gc.teeY) < 150) {
        this.startGolf();
        return;
      }
    }

    // 1. Check nearby ringing Payphone when on foot
    if (!this.player.inVehicleId && !this.player.inBoatId && !this.activeMission) {
      for (const phone of this.map.payphones) {
        if (Math.hypot(phone.x - this.player.x, phone.y - this.player.y) < 58) {
          this.startMission(phone.missionIndex);
          return;
        }
      }
    }

    // 2. If inside a vehicle/boat: Taxi pickup first, otherwise exit/dismount with E
    if (this.player.inVehicleId) {
      const veh = this.vehicles.find((v) => v.id === this.player.inVehicleId);
      if (veh && veh.kind === 'TAXI' && !this.taxiJob && Math.abs(veh.speed) < 110) {
        const passenger = this.citizens.find(
          (c) => c.alive && !c.isPolice && Math.hypot(c.x - veh.x, c.y - veh.y) < 110
        );
        if (passenger) {
          const destBld = this.map.buildings[Math.floor(Math.random() * this.map.buildings.length)];
          const pt = this.getSidewalkPointNearBuilding(destBld);
          const dist = Math.hypot(pt.x - veh.x, pt.y - veh.y);
          const fare = Math.max(120, Math.round(dist * 0.28));
          this.taxiJob = {
            passengerName: passenger.name,
            destX: pt.x,
            destY: pt.y,
            destName: `${destBld?.name || 'Downtown'} (${DISTRICT_NAMES[destBld?.district || 'DOWNTOWN']})`,
            fare,
            timeLeft: Math.max(35, Math.round(dist / 32)),
          };
          passenger.alive = false;
          passenger.respawnTimer = 45;
          soundEngine.playCash();
          this.showPager(`TAXI FARE: ${passenger.name.toUpperCase()}`, `Drop off at ${this.taxiJob.destName} for $${fare}`, 5);
          return;
        }
      }
      this.handleToggleEnterVehicle();
      return;
    }

    if (this.player.inBoatId || this.player.ridingHorseId) {
      this.handleToggleEnterVehicle();
      return;
    }

    // 2B. Feed Zoo Animal, Pet Stray Dog, or Mount Horse with E
    for (const enc of this.map.zooEnclosures) {
      if (Math.hypot(enc.feedX - this.player.x, enc.feedY - this.player.y) < 68) {
        for (const a of this.animals) {
          if (a.enclosureId === enc.id) {
            a.fedTimer = 9.0;
            a.targetX = enc.feedX + (Math.random() - 0.5) * 16;
            a.targetY = enc.feedY + (Math.random() - 0.5) * 16;
          }
        }
        soundEngine.playAnimalSound(enc.animalKind);
        this.showPager(`ZOO FEEDING: ${enc.name.toUpperCase()}`, 'Animals come closer happily to eat snacks!', 3.2);
        return;
      }
    }

    const nearHorse = this.animals.find(
      (a) => a.kind === 'HORSE' && !a.riddenByPlayer && Math.hypot(a.x - this.player.x, a.y - this.player.y) < 62
    );
    if (nearHorse) {
      this.handleToggleEnterVehicle();
      return;
    }

    const nearDog = this.animals.find(
      (a) => a.kind === 'DOG' && !a.enclosureId && Math.hypot(a.x - this.player.x, a.y - this.player.y) < 62
    );
    if (nearDog) {
      nearDog.followingPlayer = !nearDog.followingPlayer;
      soundEngine.playAnimalSound('DOG');
      this.showPager(
        nearDog.followingPlayer ? `${nearDog.name.toUpperCase()} IS FOLLOWING YOU!` : `${nearDog.name.toUpperCase()} STAYED HERE`,
        nearDog.followingPlayer ? 'Loyal street dog will run beside you.' : 'Press E anytime to pet & call again.',
        3.2
      );
      return;
    }

    // 3. Steal / enter / ride any nearby vehicle, bike, bicycle, plane, or boat with E
    const nearVeh = this.vehicles.find(
      (v) => !v.wrecked && !v.exploding && Math.hypot(v.x - this.player.x, v.y - this.player.y) < (v.kind === 'SMALL_PLANE' ? 95 : 68)
    );
    const nearBoat = this.boats.find(
      (bt) => bt.kind !== 'CARGO_SHIP' && Math.hypot(bt.x - this.player.x, bt.y - this.player.y) < 145
    );
    if (nearVeh || nearBoat) {
      this.handleToggleEnterVehicle();
      return;
    }

    // 4. Inspect nearest citizen
    const nearCit = this.findNearestCitizen(this.player.x, this.player.y, 90);
    if (nearCit) {
      this.inspectedCitizenId = nearCit.id;
      nearCit.speechBubble = nearCit.thought;
      nearCit.speechTimer = 4;
    }
  }

  public startMission(missionIndex: number) {
    const def = MISSIONS[missionIndex % MISSIONS.length];
    if (!def) return;
    this.activeMission = {
      def,
      stepIndex: 0,
      progress: 0,
      timeLeft: 160,
      completed: false,
    };

    // Spawn mission-specific entities
    if (def.id === 'm1_hotwire') {
      this.spawnVehicle('SPORTS', 6 * TILE_SIZE + 108, 4 * TILE_SIZE + 80, -Math.PI / 2, 3, false, 'M1_BANSHEE');
    } else if (def.id === 'm2_dock_shakedown') {
      const spots = [
        { x: 22 * TILE_SIZE + 40, y: 6 * TILE_SIZE + 80 },
        { x: 22 * TILE_SIZE + 40, y: 12 * TILE_SIZE + 80 },
        { x: 22 * TILE_SIZE + 40, y: 18 * TILE_SIZE + 80 },
      ];
      spots.forEach((s, idx) => {
        this.map.pickups.push({
          id: `m2_bc_${idx}_${Date.now()}`,
          kind: 'BRIEFCASE',
          x: s.x,
          y: s.y,
          amount: 1,
          respawnTimer: 0,
          missionOnly: true,
        });
      });
    } else if (def.id === 'm3_convoy_hijack') {
      this.spawnVehicle('ARMORED', 9 * TILE_SIZE + 52, 15 * TILE_SIZE + 80, Math.PI / 2, 1, true, 'M3_ARMORED');
    } else if (def.id === 'm4_neon_hit') {
      for (let i = 0; i < 3; i++) {
        this.citizens.push({
          id: this.uid('enforcer'),
          name: `Syndicate Enforcer #${i + 1}`,
          age: 31,
          occupation: 'Courier',
          homeBuildingId: 'b_1',
          workBuildingId: 'b_2',
          routine: 'PATROLLING',
          mood: 'Alert',
          thought: 'Protecting Neon Market turf.',
          speechBubble: 'Back off!',
          speechTimer: 3,
          x: 15 * TILE_SIZE + 45 + i * 38,
          y: 4 * TILE_SIZE + 40 + i * 30,
          vx: 0,
          vy: 0,
          angle: 0,
          speed: 75,
          shirtColor: '#dc2626',
          jacketColor: '#18181b',
          pantsColor: '#18181b',
          skinColor: SKIN_TONES[i % SKIN_TONES.length],
          hairColor: '#18181b',
          hairStyle: 1,
          hasSunglasses: true,
          outfitStyle: 'VEST',
          heightScale: 1.04,
          isPolice: false,
          isHostile: true,
          hp: 95,
          inVehicleId: null,
          goalX: 15 * TILE_SIZE + 80,
          goalY: 5 * TILE_SIZE + 80,
          targetX: 15 * TILE_SIZE + 80,
          targetY: 5 * TILE_SIZE + 80,
          waypointTimer: 4,
          pauseTimer: 0,
          chatPartnerId: null,
          walkCycle: 0,
          alive: true,
          respawnTimer: 0,
          missionTarget: true,
        });
      }
    }

    soundEngine.playPhoneRing();
    this.showPager(`MISSION: ${def.title.toUpperCase()}`, `${def.caller}: "${def.briefing}"`, 8);
  }

  public handleToggleEnterVehicle() {
    if (this.screen !== 'PLAYING' || this.player.isDying) return;
    if (this.activeInterior) {
      this.exitInterior();
      return;
    }
    soundEngine.init();

    // 1. Exit Boat onto nearby shore/pier OR dive into ocean to swim
    if (this.player.inBoatId) {
      const boat = this.boats.find((bt) => bt.id === this.player.inBoatId);
      if (boat) {
        boat.driverId = null;
        boat.speed = 0;
        let exitX = boat.x + Math.cos(boat.angle - Math.PI / 2) * 32;
        let exitY = boat.y + Math.sin(boat.angle - Math.PI / 2) * 32;
        for (let dist = 36; dist <= 130; dist += 22) {
          let foundLand = false;
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2;
            const tx = boat.x + Math.cos(a) * dist;
            const ty = boat.y + Math.sin(a) * dist;
            if (!this.isPointBlockedByBuilding(tx, ty, 8, false)) {
              exitX = tx;
              exitY = ty;
              foundLand = true;
              break;
            }
          }
          if (foundLand) break;
        }
        this.player.x = exitX;
        this.player.y = exitY;
        this.player.angle = boat.angle;
      }
      this.player.inBoatId = null;
      soundEngine.stopEngine();
      soundEngine.stopRadio();
      return;
    }

    // 1B. Dismount Horse
    if (this.player.ridingHorseId) {
      const horse = this.animals.find((a) => a.id === this.player.ridingHorseId);
      if (horse) {
        horse.riddenByPlayer = false;
        horse.speed = 0;
        const exitA = horse.angle - Math.PI / 2;
        const ex = horse.x + Math.cos(exitA) * 26;
        const ey = horse.y + Math.sin(exitA) * 26;
        if (!this.isPointBlockedByBuilding(ex, ey, 8)) {
          this.player.x = ex;
          this.player.y = ey;
        }
        this.player.z = 0;
        this.player.vz = 0;
        this.player.isGrounded = true;
      }
      this.player.ridingHorseId = null;
      return;
    }

    // 2. Exit Land Vehicle / Plane
    if (this.player.inVehicleId) {
      const veh = this.vehicles.find((v) => v.id === this.player.inVehicleId);
      if (veh) {
        veh.driverId = null;
        veh.sirenOn = false;
        const exitAngle = veh.angle - Math.PI / 2;
        let ex = veh.x + Math.cos(exitAngle) * 32;
        let ey = veh.y + Math.sin(exitAngle) * 32;
        if (this.isPointBlockedByBuilding(ex, ey)) {
          ex = veh.x - Math.cos(exitAngle) * 32;
          ey = veh.y - Math.sin(exitAngle) * 32;
        }
        this.player.x = ex;
        this.player.y = ey;
        this.player.angle = veh.angle;
        if (veh.z > 2) {
          this.player.z = Math.min(26, veh.z);
          this.player.vz = 0;
          this.player.isGrounded = false;
        }
      }
      this.player.inVehicleId = null;
      soundEngine.stopEngine();
      soundEngine.stopSiren();
      soundEngine.stopRadio();
      return;
    }

    // 2B. Mount nearby Horse
    const nearHorse = this.animals.find(
      (a) => a.kind === 'HORSE' && !a.riddenByPlayer && Math.hypot(a.x - this.player.x, a.y - this.player.y) < 62
    );
    if (nearHorse) {
      nearHorse.riddenByPlayer = true;
      this.player.ridingHorseId = nearHorse.id;
      this.player.x = nearHorse.x;
      this.player.y = nearHorse.y;
      this.player.angle = nearHorse.angle;
      this.camera.yaw = nearHorse.angle;
      this.camera.orbitCooldown = 0;
      soundEngine.playAnimalSound('HORSE');
      this.showPager(nearHorse.name.toUpperCase(), 'W A S D Ride · Shift Gallop · Space Jump · E/F Dismount', 3.5);
      return;
    }

    // 3. Board a nearby Boat / Jetski (from pier, beach, OR while swimming!)
    let bestBoat: Boat | null = null;
    let bestBoatDist = 145;
    for (const bt of this.boats) {
      if (bt.kind === 'CARGO_SHIP') continue;
      const d = Math.hypot(bt.x - this.player.x, bt.y - this.player.y);
      if (d < bestBoatDist) {
        bestBoatDist = d;
        bestBoat = bt;
      }
    }

    // 4. Find closest drivable vehicle/plane within range
    let best: Vehicle | null = null;
    let bestDist = 96;
    for (const v of this.vehicles) {
      if (v.wrecked || v.exploding) continue;
      const maxR = v.kind === 'SMALL_PLANE' ? 96 : 68;
      const d = Math.hypot(v.x - this.player.x, v.y - this.player.y);
      if (d < maxR && d < bestDist) {
        bestDist = d;
        best = v;
      }
    }

    if (bestBoat && (!best || bestBoatDist < bestDist + 20)) {
      bestBoat.driverId = 'PLAYER';
      this.player.inBoatId = bestBoat.id;
      this.player.x = bestBoat.x;
      this.player.y = bestBoat.y;
      this.camera.yaw = bestBoat.angle;
      this.camera.orbitCooldown = 0;
      soundEngine.startRadio();
      this.showPager(bestBoat.name.toUpperCase(), 'Open Ocean Craft · Press F near a pier or beach to disembark', 3.5);
      return;
    }

    if (best) {
      const wasOccupied = best.driverId !== null;
      if (wasOccupied) {
        this.player.stats.carsStolen++;
        this.spawnEjectedDriver(best);
        const policeNear = this.citizens.some(
          (c) => c.alive && c.isPolice && Math.hypot(c.x - best!.x, c.y - best!.y) < 260
        );
        if (best.kind === 'POLICE' || policeNear) {
          this.addCrimeHeat(best.kind === 'POLICE' ? 120 : 65);
        }
        if (best.kind === 'POLICE' && this.player.ammo.SHOTGUN < 12) {
          this.player.ammo.SHOTGUN += 6;
        }
      }
      best.driverId = 'PLAYER';
      this.player.inVehicleId = best.id;
      this.player.x = best.x;
      this.player.y = best.y;
      this.camera.yaw = best.angle;
      this.camera.orbitCooldown = 0;
      const enteredSpec = VEHICLE_SPECS[best.kind];
      if (enteredSpec.category !== 'BICYCLE') {
        soundEngine.startRadio();
      } else {
        soundEngine.stopRadio();
      }
      const enterSub =
        enteredSpec.category === 'PLANE'
          ? 'W/S Thrust · A/D Turn · SPACE Ascend · SHIFT Descend · E/F Exit'
          : enteredSpec.category === 'BICYCLE'
            ? 'Ride roads, footpaths & parks · Q: Bell · E/F: Dismount'
            : enteredSpec.category === 'BIKE'
              ? 'Lean into turns · Avoid high-speed crashes! · E/F: Dismount'
              : `${enteredSpec.maxSpeed > 490 ? 'High-performance chassis' : enteredSpec.offRoad ? 'All-terrain chassis' : 'City vehicle'} · Press R for Radio · E/F: Exit`;
      this.showPager(best.name.toUpperCase(), enterSub, 4.0);
    }
  }

  private spawnEjectedDriver(v: Vehicle) {
    const exitA = v.angle + Math.PI / 2;
    const x = v.x + Math.cos(exitA) * 26;
    const y = v.y + Math.sin(exitA) * 26;
    const angryLines = ['Hey! My car!', 'Call the cops!', 'You maniac!', 'Get out of my ride!'];
    const isCop = v.kind === 'POLICE';
    this.citizens.push({
      id: this.uid('ejected'),
      name: `${FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]}`,
      age: 34,
      occupation: isCop ? 'Police Officer' : 'Office Clerk',
      homeBuildingId: 'b_1',
      workBuildingId: 'b_2',
      routine: 'FLEEING',
      mood: 'Panicked',
      thought: 'Someone just hijacked my vehicle!',
      speechBubble: angryLines[Math.floor(Math.random() * angryLines.length)],
      speechTimer: 4,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: exitA,
      speed: 95,
      shirtColor: isCop ? '#e2e8f0' : '#f1f5f9',
      jacketColor: isCop ? '#1d4ed8' : '#7c2d12',
      pantsColor: isCop ? '#172554' : '#334155',
      skinColor: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
      hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
      hairStyle: (Math.floor(Math.random() * 6) as 0 | 1 | 2 | 3 | 4 | 5),
      hasSunglasses: Math.random() < 0.25,
      outfitStyle: 'JACKET',
      heightScale: 0.98 + Math.random() * 0.06,
      isPolice: isCop,
      isHostile: false,
      hp: 60,
      inVehicleId: null,
      goalX: x + (Math.random() - 0.5) * 400,
      goalY: y + (Math.random() - 0.5) * 400,
      targetX: x + (Math.random() - 0.5) * 400,
      targetY: y + (Math.random() - 0.5) * 400,
      waypointTimer: 6,
      pauseTimer: 0,
      chatPartnerId: null,
      walkCycle: 0,
      alive: true,
      respawnTimer: 0,
    });
  }

  public handleCanvasClick(worldX: number, worldY: number) {
    const c = this.findNearestCitizen(worldX, worldY, 42);
    if (c) {
      this.inspectedCitizenId = c.id;
      c.speechBubble = c.thought;
      c.speechTimer = 4;
      return;
    }
    // Check if clicking a vehicle with driver
    const v = this.vehicles.find((veh) => Math.hypot(veh.x - worldX, veh.y - worldY) < 42);
    if (v && v.driverId && v.driverId !== 'PLAYER') {
      // Create/show transient info via nearest citizen or clear
      this.showPager(`${v.name.toUpperCase()}`, `Citizen commuter driving in ${DISTRICT_NAMES[getDistrictAtWorld(v.x, v.y)]}.`, 3.5);
    } else {
      this.inspectedCitizenId = null;
    }
  }

  private findNearestCitizen(x: number, y: number, maxDist: number): Citizen | null {
    let best: Citizen | null = null;
    let dist = maxDist;
    for (const c of this.citizens) {
      if (!c.alive) continue;
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < dist) {
        dist = d;
        best = c;
      }
    }
    return best;
  }

  public addCrimeHeat(amount: number) {
    this.player.wantedHeat = Math.min(500, this.player.wantedHeat + amount);
    this.player.wantedDecayTimer = 18;
    const newLevel = Math.min(5, Math.ceil(this.player.wantedHeat / 95));
    if (newLevel > this.player.wantedLevel) {
      this.player.wantedLevel = newLevel;
      this.showPager(`WANTED LEVEL ${newLevel}`, 'LCPD units dispatched! Visit a Pay & Spray to lose heat.', 4);
    }
  }

  public switchWeapon(w: WeaponId) {
    this.player.weapon = w;
  }

  public toggleSirenOrHorn() {
    if (this.player.inBoatId) {
      soundEngine.playHorn(175);
      return;
    }
    if (!this.player.inVehicleId) return;
    const v = this.vehicles.find((veh) => veh.id === this.player.inVehicleId);
    if (!v) return;
    const spec = VEHICLE_SPECS[v.kind];
    if (spec.hasSiren) {
      v.sirenOn = !v.sirenOn;
      if (!v.sirenOn) soundEngine.stopSiren();
    } else if (spec.category === 'BICYCLE') {
      soundEngine.playBicycleBell();
      for (const c of this.citizens) {
        if (!c.alive || c.isPolice || c.isHostile) continue;
        if (Math.hypot(c.x - v.x, c.y - v.y) < 90) {
          const away = Math.atan2(c.y - v.y, c.x - v.x);
          c.targetX = c.x + Math.cos(away) * 35;
          c.targetY = c.y + Math.sin(away) * 35;
        }
      }
    } else {
      const pitch = spec.soundProfile === 'HEAVY' ? 180 : spec.soundProfile === 'MUSCLE' ? 255 : 340;
      soundEngine.playHorn(pitch);
      // Honk makes nearby citizens jump clear of the road
      for (const c of this.citizens) {
        if (!c.alive || c.isPolice || c.isHostile) continue;
        if (Math.hypot(c.x - v.x, c.y - v.y) < 120) {
          c.pauseTimer = 0;
          const away = Math.atan2(c.y - v.y, c.x - v.x);
          c.targetX = c.x + Math.cos(away) * 55;
          c.targetY = c.y + Math.sin(away) * 55;
          c.speechBubble = 'Whoa! Watch it!';
          c.speechTimer = 2.0;
        }
      }
    }
  }

  public cycleRadio(): string {
    const id = soundEngine.cycleRadio(Boolean(this.player.inVehicleId || this.player.inBoatId));
    return id;
  }

  public selectCharacter(characterId: string) {
    const def = getCharacterDef(characterId);
    this.player.characterId = def.id;
    if (!this.canPlayerFly() && this.player.isFlying) {
      this.player.isFlying = false;
    }
    this.saveProgress();
    this.showPager(def.name.toUpperCase(), `${def.role} · Power: ${def.defaultPower.replace(/_/g, ' ')}`, 4);
  }

  public setPowersConfig(opts: {
    powersEnabled?: boolean;
    powerOverride?: PowerActionKind | 'CHARACTER_DEFAULT';
    allFlightEnabled?: boolean;
  }) {
    if (typeof opts.powersEnabled === 'boolean') this.player.powersEnabled = opts.powersEnabled;
    if (opts.powerOverride) this.player.powerOverride = opts.powerOverride;
    if (typeof opts.allFlightEnabled === 'boolean') this.player.allFlightEnabled = opts.allFlightEnabled;
    if (!this.canPlayerFly() && this.player.isFlying) {
      this.player.isFlying = false;
    }
    this.saveProgress();
  }

  public setTimeOfDay(hour: number) {
    const normalized = ((hour % 24) + 24) % 24;
    this.gameClockMinutes = normalized * 60;
  }

  public getActivePowerKind(): PowerActionKind {
    if (!this.player.powersEnabled) return 'NONE';
    if (this.player.powerOverride !== 'CHARACTER_DEFAULT') return this.player.powerOverride;
    return getCharacterDef(this.player.characterId).defaultPower;
  }

  public canPlayerFly(): boolean {
    if (!this.player.powersEnabled) return false;
    return this.player.allFlightEnabled || getCharacterDef(this.player.characterId).canFly;
  }

  public toggleFlight() {
    if (this.screen !== 'PLAYING' || this.player.isDying || this.activeInterior) return;
    if (this.player.inVehicleId || this.player.inBoatId || this.cricket?.active || this.golf?.active) return;
    if (!this.canPlayerFly()) {
      this.showPager('FLIGHT LOCKED', 'Switch to a flying hero (Iron Man, Thor, Superman...) or enable All-Hero Flight in Settings [P].', 3.5);
      return;
    }
    this.player.isFlying = !this.player.isFlying;
    if (this.player.isFlying) {
      this.player.isGrounded = false;
      this.player.z = Math.max(this.player.z, 2.2);
      this.player.vz = 5.5;
      soundEngine.playSuperImpact();
    }
  }

  private applySuperBlast(
    originX: number,
    originY: number,
    dirX: number,
    dirY: number,
    range: number,
    coneCos: number,
    force: number,
    damage: number,
    color: string,
    radial = false
  ) {
    this.camera.shake = Math.max(this.camera.shake, 7.5);
    for (let i = 0; i < 14; i++) {
      const a = radial ? Math.random() * Math.PI * 2 : Math.atan2(dirY, dirX) + (Math.random() - 0.5) * 0.9;
      const spd = 90 + Math.random() * 190;
      this.particles.push({
        x: originX + dirX * 14,
        y: originY + dirY * 14,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 4 + Math.random() * 6,
        color,
        alpha: 1,
        life: 0.48,
        maxLife: 0.48,
      });
    }

    for (const v of this.vehicles) {
      if (v.wrecked || v.driverId === 'PLAYER') continue;
      const dx = v.x - originX;
      const dy = v.y - originY;
      const d = Math.hypot(dx, dy);
      if (d > range || d < 1) continue;
      const nx = dx / d;
      const ny = dy / d;
      if (!radial && nx * dirX + ny * dirY < coneCos) continue;
      v.vx += nx * force;
      v.vy += ny * force;
      v.vz = Math.max(v.vz, 58 + force * 0.14);
      v.z = Math.max(v.z, 1.5);
      v.hp -= damage;
      this.player.score += 120;
    }

    for (const c of this.citizens) {
      if (!c.alive) continue;
      const dx = c.x - originX;
      const dy = c.y - originY;
      const d = Math.hypot(dx, dy);
      if (d > range || d < 1) continue;
      const nx = dx / d;
      const ny = dy / d;
      if (!radial && nx * dirX + ny * dirY < coneCos) continue;
      this.damageCitizen(c, damage, 'PLAYER');
      c.x += nx * 24;
      c.y += ny * 24;
    }
  }

  public triggerSuperPunch() {
    if (this.screen !== 'PLAYING' || this.player.isDying || this.activeInterior) return;
    if (this.player.inVehicleId || this.player.inBoatId || this.cricket?.active || this.golf?.active) return;
    if (!this.player.powersEnabled) {
      this.showPager('POWERS OFF', 'Enable Superpowers in Settings [P] to use Super Punch.', 2.5);
      return;
    }
    if (this.player.powerCooldown > 0) return;
    this.player.powerCooldown = 0.42;
    this.player.meleeAnimTimer = 0.42;
    this.player.meleeKind = 'SUPER_PUNCH';
    this.player.angle = this.camera.yaw;
    const dx = Math.cos(this.player.angle);
    const dy = Math.sin(this.player.angle);
    soundEngine.playSuperImpact();
    this.shockwaves.push({
      id: this.uid('sw'),
      x: this.player.x + dx * 22,
      y: this.player.y + dy * 22,
      z: this.player.z + 1.0,
      radius: 10,
      maxRadius: 110,
      color: '#38bdf8',
      life: 0.32,
      maxLife: 0.32,
    });
    this.applySuperBlast(this.player.x, this.player.y, dx, dy, 130, 0.25, 420, 68, '#38bdf8', false);
  }

  public triggerSuperKick() {
    if (this.screen !== 'PLAYING' || this.player.isDying || this.activeInterior) return;
    if (this.player.inVehicleId || this.player.inBoatId || this.cricket?.active || this.golf?.active) return;
    if (!this.player.powersEnabled) {
      this.showPager('POWERS OFF', 'Enable Superpowers in Settings [P] to use Super Kick.', 2.5);
      return;
    }
    if (this.player.powerCooldown > 0) return;
    this.player.powerCooldown = 0.5;
    this.player.meleeAnimTimer = 0.48;
    this.player.meleeKind = 'SUPER_KICK';
    this.player.angle = this.camera.yaw;
    const dx = Math.cos(this.player.angle);
    const dy = Math.sin(this.player.angle);
    soundEngine.playSuperImpact();
    this.shockwaves.push({
      id: this.uid('sw'),
      x: this.player.x + dx * 18,
      y: this.player.y + dy * 18,
      z: this.player.z + 0.8,
      radius: 12,
      maxRadius: 145,
      color: '#f97316',
      life: 0.38,
      maxLife: 0.38,
    });
    this.applySuperBlast(this.player.x, this.player.y, dx, dy, 150, -0.1, 490, 82, '#f97316', true);
  }

  public triggerSignaturePower() {
    if (this.screen !== 'PLAYING' || this.player.isDying || this.activeInterior) return;
    if (this.player.inVehicleId || this.player.inBoatId || this.cricket?.active || this.golf?.active) return;
    if (!this.player.powersEnabled) {
      this.showPager('POWERS OFF', 'Enable Superpowers in Settings [P] to cast Hero Powers.', 2.5);
      return;
    }
    if (this.player.powerCooldown > 0) return;

    const kind = this.getActivePowerKind();
    if (kind === 'SUPER_PUNCH' || kind === 'NONE') {
      this.triggerSuperPunch();
      return;
    }
    if (kind === 'SUPER_KICK') {
      this.triggerSuperKick();
      return;
    }

    this.player.angle = this.camera.yaw;
    const dx = Math.cos(this.player.angle);
    const dy = Math.sin(this.player.angle);
    this.player.powerCastTimer = 0.45;
    this.player.powerCastKind = kind;

    if (kind === 'REPULSOR' || kind === 'HEAT_VISION' || kind === 'ARCANE_BLAST') {
      this.player.powerCooldown = 0.36;
      const color = kind === 'HEAT_VISION' ? '#ef4444' : kind === 'REPULSOR' ? '#38bdf8' : '#22c55e';
      soundEngine.playRepulsorBeam();
      const range = 360;
      const endX = this.player.x + dx * range;
      const endY = this.player.y + dy * range;
      this.powerBeams.push({
        id: this.uid('beam'),
        kind: kind === 'HEAT_VISION' ? 'HEAT_VISION' : kind === 'REPULSOR' ? 'REPULSOR' : 'ARCANE',
        x1: this.player.x + dx * 12,
        y1: this.player.y + dy * 12,
        z1: this.player.z + (kind === 'HEAT_VISION' ? 1.56 : 1.18),
        x2: endX,
        y2: endY,
        z2: Math.max(0.4, this.player.z + 0.9),
        color,
        life: 0.24,
        maxLife: 0.24,
      });
      this.applySuperBlast(this.player.x, this.player.y, dx, dy, range, 0.92, 340, 75, color, false);
      return;
    }

    if (kind === 'MJOLNIR_LIGHTNING') {
      this.player.powerCooldown = 0.72;
      soundEngine.playLightningThunder();
      const targetX = this.player.x + dx * 290;
      const targetY = this.player.y + dy * 290;
      this.hammerThrows.push({
        id: this.uid('mjolnir'),
        x: this.player.x + dx * 14,
        y: this.player.y + dy * 14,
        z: this.player.z + 1.35,
        startX: this.player.x,
        startY: this.player.y,
        targetX,
        targetY,
        progress: 0,
        returning: false,
        color: '#60a5fa',
      });
      this.powerBeams.push({
        id: this.uid('bolt'),
        kind: 'LIGHTNING',
        x1: targetX,
        y1: targetY,
        z1: 26,
        x2: targetX,
        y2: targetY,
        z2: 0.2,
        color: '#93c5fd',
        life: 0.34,
        maxLife: 0.34,
      });
      this.shockwaves.push({
        id: this.uid('sw'),
        x: targetX,
        y: targetY,
        z: 0.4,
        radius: 10,
        maxRadius: 170,
        color: '#60a5fa',
        life: 0.4,
        maxLife: 0.4,
      });
      this.applySuperBlast(targetX, targetY, dx, dy, 175, -1, 520, 95, '#60a5fa', true);
      return;
    }

    if (kind === 'SPEEDSTER') {
      this.player.powerCooldown = 0.45;
      soundEngine.playRepulsorBeam();
      for (let step = 1; step <= 6; step++) {
        const tx = this.player.x + dx * (step * 34);
        const ty = this.player.y + dy * (step * 34);
        if (this.isPointBlockedByBuilding(tx, ty, 10, true)) break;
        this.player.x = tx;
        this.player.y = ty;
        this.particles.push({
          x: tx,
          y: ty,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          size: 5,
          color: '#facc15',
          alpha: 1,
          life: 0.35,
          maxLife: 0.35,
        });
      }
      this.applySuperBlast(this.player.x, this.player.y, dx, dy, 130, -1, 360, 50, '#facc15', true);
      return;
    }

    if (kind === 'SEISMIC_SLAM') {
      this.player.powerCooldown = 0.85;
      soundEngine.playSuperImpact();
      this.shockwaves.push({
        id: this.uid('sw'),
        x: this.player.x,
        y: this.player.y,
        z: 0.2,
        radius: 16,
        maxRadius: 230,
        color: '#22c55e',
        life: 0.48,
        maxLife: 0.48,
      });
      this.applySuperBlast(this.player.x, this.player.y, dx, dy, 230, -1, 640, 110, '#22c55e', true);
      return;
    }

    // SHIELD_WEB / tactical ricochet
    this.player.powerCooldown = 0.42;
    soundEngine.playSuperImpact();
    this.hammerThrows.push({
      id: this.uid('shield'),
      x: this.player.x + dx * 14,
      y: this.player.y + dy * 14,
      z: this.player.z + 1.25,
      startX: this.player.x,
      startY: this.player.y,
      targetX: this.player.x + dx * 250,
      targetY: this.player.y + dy * 250,
      progress: 0,
      returning: false,
      color: '#ef4444',
    });
    this.applySuperBlast(this.player.x, this.player.y, dx, dy, 230, 0.86, 390, 72, '#ef4444', false);
  }

  private updatePowerVfx(dt: number) {
    for (let i = this.powerBeams.length - 1; i >= 0; i--) {
      this.powerBeams[i].life -= dt;
      if (this.powerBeams[i].life <= 0) this.powerBeams.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const t = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.radius = 12 + (sw.maxRadius - 12) * t;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.hammerThrows.length - 1; i >= 0; i--) {
      const h = this.hammerThrows[i];
      if (!h.returning) {
        h.progress += dt * 3.1;
        const p = Math.min(1, h.progress);
        h.x = h.startX + (h.targetX - h.startX) * p;
        h.y = h.startY + (h.targetY - h.startY) * p;
        for (const v of this.vehicles) {
          if (v.wrecked || v.driverId === 'PLAYER') continue;
          if (Math.hypot(v.x - h.x, v.y - h.y) < v.length * 0.7) {
            v.hp -= 20;
            v.vx += (h.targetX - h.startX) * 0.4;
            v.vy += (h.targetY - h.startY) * 0.4;
          }
        }
        if (h.progress >= 1) {
          h.returning = true;
          h.progress = 0;
        }
      } else {
        h.progress += dt * 3.4;
        const p = Math.min(1, h.progress);
        h.x = h.targetX + (this.player.x - h.targetX) * p;
        h.y = h.targetY + (this.player.y - h.targetY) * p;
        h.z = 1.25 + (this.player.z + 1.25 - 1.25) * p;
        if (h.progress >= 1) {
          this.hammerThrows.splice(i, 1);
        }
      }
    }
  }

  // ==================== 3D CRICKET STADIUM MINIGAME ====================
  public startCricket() {
    const ca = this.map.cricketArena;
    const batX = ca.centerX;
    const batY = ca.centerY + ca.pitchHalfLen - 14;
    const bowlX = ca.centerX;
    const bowlY = ca.centerY - ca.pitchHalfLen - 28;
    this.player.x = batX;
    this.player.y = batY;
    this.player.z = 0;
    this.player.isFlying = false;
    this.player.angle = -Math.PI / 2;
    this.camera.yaw = -Math.PI / 2;
    this.cricket = {
      active: true,
      phase: 'READY',
      runs: 0,
      wickets: 0,
      ballsBowled: 0,
      maxBalls: 6,
      lastOutcome: 'Over Started — Aim with A/D & Press SPACE / Click to Bat!',
      aimAngle: 0,
      swingTimer: 0,
      phaseTimer: 1.3,
      ballX: bowlX,
      ballY: bowlY,
      ballZ: 1.5,
      ballVx: 0,
      ballVy: 0,
      ballVz: 0,
      bowlerX: bowlX,
      bowlerY: bowlY,
      batsmanX: batX,
      batsmanY: batY,
      canHit: false,
      hasHit: false,
      hitScoreAwarded: false,
    };
    this.showPager('APEX CRICKET STADIUM', '6-Ball Over! Aim A/D · Swing SPACE or Click · Earn $60/run! Press E to Leave.', 5);
  }

  public exitCricket() {
    if (!this.cricket) return;
    const bonus = this.cricket.runs * 60;
    if (bonus > 0) {
      this.player.money += bonus;
      this.player.score += bonus * 2;
      soundEngine.playCash();
      this.showPager('INNINGS COMPLETE!', `Scored ${this.cricket.runs}/${this.cricket.wickets} · Earned +$${bonus} Match Purse!`, 4.5);
    }
    this.cricket = null;
  }

  public handleCricketSwing() {
    const c = this.cricket;
    if (!c || !c.active) return;
    if (c.phase === 'OVER_SUMMARY') {
      this.startCricket();
      return;
    }
    if (c.swingTimer <= 0) {
      c.swingTimer = 0.38;
      this.player.meleeAnimTimer = 0.36;
    }
    if (c.phase === 'BOWLING' && c.canHit && !c.hasHit) {
      c.hasHit = true;
      c.phase = 'BALL_IN_PLAY';
      c.phaseTimer = 3.2;
      const distToIdeal = Math.abs(c.ballY - (c.batsmanY - 12));
      const timing = Math.max(0.25, 1 - distToIdeal / 34);
      const shotAngle = -Math.PI / 2 + c.aimAngle;
      const hitSpeed = 240 + timing * 255;
      c.ballVx = Math.cos(shotAngle) * hitSpeed;
      c.ballVy = Math.sin(shotAngle) * hitSpeed;
      c.ballVz = 4.5 + timing * 10.2;
      soundEngine.playCricketBatHit();
      this.camera.shake = 2.8;
    }
  }

  private updateCricket(dt: number) {
    const c = this.cricket;
    if (!c || !c.active) return;
    const ca = this.map.cricketArena;
    if (c.swingTimer > 0) c.swingTimer = Math.max(0, c.swingTimer - dt);

    if (c.phase === 'READY') {
      c.phaseTimer -= dt;
      c.bowlerX = ca.centerX;
      c.bowlerY = ca.centerY - ca.pitchHalfLen - 34;
      c.ballX = c.bowlerX;
      c.ballY = c.bowlerY;
      c.ballZ = 1.4;
      if (c.phaseTimer <= 0) {
        c.phase = 'BOWLING';
        c.hasHit = false;
        c.hitScoreAwarded = false;
        c.canHit = false;
        c.phaseTimer = 0;
        const swingOffset = (Math.random() - 0.5) * 20;
        c.ballX = ca.centerX + swingOffset * 0.2;
        c.ballY = ca.centerY - ca.pitchHalfLen + 4;
        c.ballZ = 1.9;
        c.ballVx = swingOffset * 0.55;
        c.ballVy = 165 + Math.random() * 48;
        c.ballVz = -3.8;
      }
      return;
    }

    if (c.phase === 'BOWLING') {
      c.bowlerY = Math.min(ca.centerY - ca.pitchHalfLen + 6, c.bowlerY + 85 * dt);
      c.ballX += c.ballVx * dt;
      c.ballY += c.ballVy * dt;
      c.ballVz -= 13.5 * dt;
      c.ballZ += c.ballVz * dt;
      if (c.ballZ <= 0.06) {
        c.ballZ = 0.06;
        c.ballVz = Math.abs(c.ballVz) * 0.62;
      }
      c.canHit = c.ballY >= c.batsmanY - 40 && c.ballY <= c.batsmanY + 6;
      if (c.ballY > c.batsmanY + 12) {
        c.ballsBowled++;
        const hitStumps = Math.abs(c.ballX - c.batsmanX) < 11 && c.ballZ < 1.1;
        if (hitStumps) {
          c.wickets++;
          c.lastOutcome = 'CLEAN BOWLED! Wicket!';
          soundEngine.playCrash();
        } else {
          c.lastOutcome = 'Dot Ball — Good leave';
        }
        if (c.ballsBowled >= c.maxBalls || c.wickets >= 3) {
          c.phase = 'OVER_SUMMARY';
          c.phaseTimer = 999;
        } else {
          c.phase = 'READY';
          c.phaseTimer = 1.25;
        }
      }
      return;
    }

    if (c.phase === 'BALL_IN_PLAY') {
      c.ballX += c.ballVx * dt;
      c.ballY += c.ballVy * dt;
      c.ballVz -= 13.0 * dt;
      c.ballZ += c.ballVz * dt;
      if (c.ballZ <= 0.06) {
        c.ballZ = 0.06;
        c.ballVz = Math.abs(c.ballVz) * 0.52;
        c.ballVx *= 0.86;
        c.ballVy *= 0.86;
      }
      const distFromCenter = Math.hypot(c.ballX - ca.centerX, c.ballY - ca.centerY);
      if (!c.hitScoreAwarded && distFromCenter >= ca.radius - 10) {
        c.hitScoreAwarded = true;
        c.ballsBowled++;
        const isSix = c.ballZ > 1.2;
        const awarded = isSix ? 6 : 4;
        c.runs += awarded;
        this.player.money += awarded * 60;
        this.player.score += awarded * 150;
        soundEngine.playCash();
        c.lastOutcome = isSix ? 'MAXIMUM SIX! +$360' : 'CRACKING FOUR! +$240';
        c.phaseTimer = Math.min(c.phaseTimer, 0.85);
      }
      c.phaseTimer -= dt;
      if (c.phaseTimer <= 0 || (!c.hitScoreAwarded && Math.hypot(c.ballVx, c.ballVy) < 18 && c.ballZ < 0.2)) {
        if (!c.hitScoreAwarded) {
          c.ballsBowled++;
          const dShot = Math.hypot(c.ballX - c.batsmanX, c.ballY - c.batsmanY);
          const runsScored = dShot > 195 ? 3 : dShot > 125 ? 2 : dShot > 55 ? 1 : 0;
          c.runs += runsScored;
          if (runsScored > 0) {
            this.player.money += runsScored * 60;
            soundEngine.playCash();
          }
          c.lastOutcome = runsScored === 0 ? 'Dot Ball' : `${runsScored} Run${runsScored > 1 ? 's' : ''}! +$${runsScored * 60}`;
        }
        if (c.ballsBowled >= c.maxBalls || c.wickets >= 3) {
          c.phase = 'OVER_SUMMARY';
          c.phaseTimer = 999;
        } else {
          c.phase = 'READY';
          c.phaseTimer = 1.15;
        }
      }
    }
  }

  // ==================== 3D GOLF GROUND MINIGAME ====================
  public startGolf() {
    const gc = this.map.golfCourse;
    this.player.x = gc.teeX - 10;
    this.player.y = gc.teeY + 6;
    this.player.z = 0;
    this.player.isFlying = false;
    const initAngle = Math.atan2(gc.cupY - gc.teeY, gc.cupX - gc.teeX);
    this.player.angle = initAngle;
    this.camera.yaw = initAngle;
    const distPx = Math.hypot(gc.cupX - gc.teeX, gc.cupY - gc.teeY);
    this.golf = {
      active: true,
      phase: 'AIMING',
      strokes: 0,
      par: 4,
      aimAngle: initAngle,
      powerMeter: 0.5,
      powerDir: 1,
      ballX: gc.teeX,
      ballY: gc.teeY,
      ballZ: 0.05,
      ballVx: 0,
      ballVy: 0,
      ballVz: 0,
      cupX: gc.cupX,
      cupY: gc.cupY,
      teeX: gc.teeX,
      teeY: gc.teeY,
      windX: (Math.random() - 0.5) * 14,
      windY: (Math.random() - 0.5) * 14,
      lastShotNote: 'Aim A/D · Press SPACE / Click to start Power Bar!',
      distanceYards: Math.round(distPx * 0.28),
    };
    this.showPager('EMERALD LINKS GOLF (PAR 4)', 'Aim A/D · SPACE / Click to Charge & Shoot · Press E to Exit.', 5);
  }

  public exitGolf() {
    if (!this.golf) return;
    this.golf = null;
  }

  public handleGolfAction() {
    const g = this.golf;
    if (!g || !g.active) return;
    if (g.phase === 'HOLE_COMPLETE') {
      this.startGolf();
      return;
    }
    if (g.phase === 'AIMING') {
      g.phase = 'SWING_POWER';
      g.powerMeter = 0.08;
      g.powerDir = 1;
      g.lastShotNote = 'Tap SPACE / Click again at desired Power!';
      return;
    }
    if (g.phase === 'SWING_POWER') {
      g.strokes++;
      g.phase = 'BALL_FLIGHT';
      const power = 140 + g.powerMeter * 370;
      g.ballVx = Math.cos(g.aimAngle) * power;
      g.ballVy = Math.sin(g.aimAngle) * power;
      g.ballVz = 2.8 + g.powerMeter * 12.2;
      this.player.meleeAnimTimer = 0.42;
      soundEngine.playGolfSwing();
      g.lastShotNote = `Stroke #${g.strokes} launched (${Math.round(g.powerMeter * 100)}% power)`;
    }
  }

  private updateGolf(dt: number) {
    const g = this.golf;
    if (!g || !g.active) return;
    const gc = this.map.golfCourse;

    if (g.phase === 'SWING_POWER') {
      g.powerMeter += g.powerDir * dt * 1.45;
      if (g.powerMeter >= 1) {
        g.powerMeter = 1;
        g.powerDir = -1;
      } else if (g.powerMeter <= 0.05) {
        g.powerMeter = 0.05;
        g.powerDir = 1;
      }
      return;
    }

    if (g.phase === 'BALL_FLIGHT') {
      g.ballVx += g.windX * dt * 0.4;
      g.ballVy += g.windY * dt * 0.4;
      g.ballX += g.ballVx * dt;
      g.ballY += g.ballVy * dt;
      g.ballVz -= 13.8 * dt;
      g.ballZ += g.ballVz * dt;

      if (g.ballZ <= 0.04) {
        g.ballZ = 0.04;
        if (Math.abs(g.ballVz) > 1.2) {
          g.ballVz = Math.abs(g.ballVz) * 0.46;
        } else {
          g.ballVz = 0;
        }
        const inBunker = gc.bunkers.some((b) => Math.hypot(g.ballX - b.x, g.ballY - b.y) < b.r);
        const drag = inBunker ? 0.58 : 0.88;
        g.ballVx *= drag;
        g.ballVy *= drag;
      }

      // Water hazard pond check
      if (g.ballZ <= 0.12 && Math.hypot(g.ballX - gc.pondX, g.ballY - gc.pondY) < gc.pondR - 14) {
        soundEngine.playSplash();
        g.strokes++;
        g.ballX = gc.teeX + (gc.pondX - gc.teeX) * 0.55;
        g.ballY = gc.teeY - 40;
        g.ballVx = 0;
        g.ballVy = 0;
        g.ballVz = 0;
        g.phase = 'AIMING';
        g.aimAngle = Math.atan2(g.cupY - g.ballY, g.cupX - g.ballX);
        this.player.x = g.ballX - Math.cos(g.aimAngle) * 14;
        this.player.y = g.ballY - Math.sin(g.aimAngle) * 14;
        this.player.angle = g.aimAngle;
        g.lastShotNote = 'Water Hazard! +1 Penalty Stroke';
        return;
      }

      const dCup = Math.hypot(g.ballX - g.cupX, g.ballY - g.cupY);
      const speed = Math.hypot(g.ballVx, g.ballVy);
      if (dCup < 24 && g.ballZ < 0.25 && speed < 155) {
        g.ballX = g.cupX;
        g.ballY = g.cupY;
        g.ballVx = 0;
        g.ballVy = 0;
        g.ballZ = 0;
        g.phase = 'HOLE_COMPLETE';
        g.distanceYards = 0;
        const diff = g.strokes - g.par;
        const label = diff <= -2 ? 'EAGLE!' : diff === -1 ? 'BIRDIE!' : diff === 0 ? 'PAR!' : `+${diff} BOGEY`;
        const purse = Math.max(150, 650 - g.strokes * 90);
        this.player.money += purse;
        this.player.score += purse * 2;
        soundEngine.playMissionComplete();
        g.lastShotNote = `${label} Holed in ${g.strokes} · +$${purse}!`;
        this.showPager(`GOLF HOLE COMPLETE (${label})`, `Finished in ${g.strokes} strokes · Won +$${purse}!`, 5);
        return;
      }

      g.distanceYards = Math.round(dCup * 0.28);
      if (speed < 10 && g.ballZ <= 0.08) {
        g.ballVx = 0;
        g.ballVy = 0;
        g.ballZ = 0.04;
        g.phase = 'AIMING';
        g.aimAngle = Math.atan2(g.cupY - g.ballY, g.cupX - g.ballX);
        this.player.x = g.ballX - Math.cos(g.aimAngle) * 14;
        this.player.y = g.ballY - Math.sin(g.aimAngle) * 14;
        this.player.angle = g.aimAngle;
        this.camera.yaw = g.aimAngle;
        g.lastShotNote = `${g.distanceYards} yds to Pin · Aim A/D & Swing!`;
      }
    }
  }

  public update(dt: number, viewportW: number, viewportH: number) {
    if (this.screen !== 'PLAYING') {
      soundEngine.stopEngine();
      soundEngine.stopSiren();
      return;
    }

    const clampedDt = Math.min(dt, 0.05);
    this.timeSec += clampedDt;
    this.gameClockMinutes = (this.gameClockMinutes + clampedDt * 2.2) % (24 * 60);

    if (this.pagerTimer > 0) this.pagerTimer = Math.max(0, this.pagerTimer - clampedDt);
    if (this.player.fireCooldown > 0) this.player.fireCooldown -= clampedDt;
    if (this.player.stuntCooldown > 0) this.player.stuntCooldown -= clampedDt;
    if (this.playerHitCooldown > 0) this.playerHitCooldown = Math.max(0, this.playerHitCooldown - clampedDt);
    if (this.player.powerCooldown > 0) this.player.powerCooldown = Math.max(0, this.player.powerCooldown - clampedDt);
    if (this.player.meleeAnimTimer > 0) {
      this.player.meleeAnimTimer = Math.max(0, this.player.meleeAnimTimer - clampedDt);
      if (this.player.meleeAnimTimer <= 0) this.player.meleeKind = null;
    }
    if (this.player.powerCastTimer > 0) {
      this.player.powerCastTimer = Math.max(0, this.player.powerCastTimer - clampedDt);
      if (this.player.powerCastTimer <= 0) this.player.powerCastKind = null;
    }

    // 3D Death Collapse countdown before showing WASTED screen
    if (this.player.isDying) {
      this.player.deathTimer = Math.max(0, this.player.deathTimer - clampedDt);
      this.camera.yaw += clampedDt * 0.72;
      this.updateParticles(clampedDt);
      this.updateCamera(clampedDt);
      if (this.player.deathTimer <= 0) {
        this.player.isDying = false;
        this.screen = 'WASTED';
      }
      return;
    }

    this.updateIntersections(clampedDt);
    this.updateWeather(clampedDt);
    this.updatePlayer(clampedDt, viewportW, viewportH);
    this.updateVehicles(clampedDt);
    this.updateBoats(clampedDt);
    this.updateCitizens(clampedDt);
    this.updateSkyLife(clampedDt);
    this.updateAnimals(clampedDt);
    this.updateFish(clampedDt);
    this.updatePoliceSpawning(clampedDt);
    this.updateProjectiles(clampedDt);
    this.updatePowerVfx(clampedDt);
    this.updateCricket(clampedDt);
    this.updateGolf(clampedDt);
    this.updatePickups(clampedDt);
    this.updateParticles(clampedDt);
    this.updateMissionsAndTaxi(clampedDt);
    this.updateWantedDecay(clampedDt);
    this.updateCamera(clampedDt);
    this.updatePromptsAndSounds();
  }

  private updateIntersections(dt: number) {
    for (const light of this.map.intersections) {
      const cycle = (this.timeSec + light.phaseOffset) % 14;
      light.nsGreen = cycle < 5.5;
      light.nsYellow = cycle >= 5.5 && cycle < 7.0;
      light.ewGreen = cycle >= 7.0 && cycle < 12.5;
      light.ewYellow = cycle >= 12.5;
    }
    void dt;
  }

  private isPointNavigableForBoat(x: number, y: number): boolean {
    if (x < -8 * TILE_SIZE || x > WORLD_SIZE + 8 * TILE_SIZE || y < -8 * TILE_SIZE || y > WORLD_SIZE + 8 * TILE_SIZE) {
      return false;
    }
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);
    if (col < 0 || row < 0 || col >= GRID_SIZE || row >= GRID_SIZE) return true; // open ocean
    const tile = this.map.tiles[row][col];
    if (tile === 'WATER' || tile === 'BRIDGE_NS' || tile === 'BRIDGE_EW') return true;
    // Allow shallow submerged shoreline approaches while keeping dry beach & piers solid
    return tile === 'BEACH' && getCoastalTerrainHeight(this.map, x, y) < -0.22;
  }

  private updateBoats(dt: number) {
    for (const bt of this.boats) {
      if (bt.driverId === 'AI_CAPTAIN') {
        bt.patrolPhase += bt.patrolSpeed * dt;
        const tx = bt.patrolCenterX + Math.cos(bt.patrolPhase) * bt.patrolRadius;
        const ty = bt.patrolCenterY + Math.sin(bt.patrolPhase * 0.8) * (bt.patrolRadius * 0.72);
        const dx = tx - bt.x;
        const dy = ty - bt.y;
        const targetA = Math.atan2(dy, dx);
        const diff = Math.atan2(Math.sin(targetA - bt.angle), Math.cos(targetA - bt.angle));
        bt.angle += diff * Math.min(1, dt * 1.8);
        const spec = BOAT_SPECS[bt.kind];
        bt.speed = spec.maxSpeed * 0.45;
        const nx = bt.x + Math.cos(bt.angle) * bt.speed * dt;
        const ny = bt.y + Math.sin(bt.angle) * bt.speed * dt;
        if (this.isPointNavigableForBoat(nx, ny)) {
          bt.x = nx;
          bt.y = ny;
        }
        bt.vx = Math.cos(bt.angle) * bt.speed;
        bt.vy = Math.sin(bt.angle) * bt.speed;
      } else if (bt.driverId === null) {
        bt.vx *= Math.pow(0.25, dt);
        bt.vy *= Math.pow(0.25, dt);
        bt.speed = Math.hypot(bt.vx, bt.vy);
        const nx = bt.x + bt.vx * dt;
        const ny = bt.y + bt.vy * dt;
        if (this.isPointNavigableForBoat(nx, ny)) {
          bt.x = nx;
          bt.y = ny;
        }
      }
    }
  }

  private updateInteriorPlayer(dt: number) {
    const intr = this.activeInterior;
    if (!intr) return;

    const keyFwd = (this.input.up ? 1 : 0) - (this.input.down ? 1 : 0);
    const keyTurn = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const hasJoystick = Math.abs(this.input.joyX) > 0.08 || Math.abs(this.input.joyY) > 0.08;

    const fwdX = Math.cos(this.camera.yaw);
    const fwdZ = Math.sin(this.camera.yaw);
    const rightX = -fwdZ;
    const rightZ = fwdX;

    let mx = 0;
    let mz = 0;
    if (hasJoystick) {
      mx = fwdX * this.input.joyY + rightX * this.input.joyX;
      mz = fwdZ * this.input.joyY + rightZ * this.input.joyX;
    } else if (this.input.pointerLocked) {
      mx = fwdX * keyFwd + rightX * keyTurn;
      mz = fwdZ * keyFwd + rightZ * keyTurn;
    } else {
      if (keyTurn !== 0) this.camera.yaw += keyTurn * 2.4 * dt;
      mx = Math.cos(this.camera.yaw) * keyFwd;
      mz = Math.sin(this.camera.yaw) * keyFwd;
    }

    const len = Math.hypot(mx, mz);
    const speedM = this.input.sprint ? 5.2 : 3.4;
    if (len > 0.01) {
      mx /= len;
      mz /= len;
      this.player.walkCycle += dt * (this.input.sprint ? 12 : 8.5);
      const targetAngle = hasJoystick || this.input.pointerLocked || keyFwd >= 0
        ? Math.atan2(mz, mx)
        : Math.atan2(-mz, -mx);
      const diff = Math.atan2(Math.sin(targetAngle - intr.playerAngle), Math.cos(targetAngle - intr.playerAngle));
      intr.playerAngle += diff * Math.min(1, dt * 13);
      this.player.vx = mx * 110;
      this.player.vy = mz * 110;
    } else {
      this.player.vx = 0;
      this.player.vy = 0;
    }

    const obstacles: Array<{ x1: number; z1: number; x2: number; z2: number }> =
      intr.kind === 'MART'
        ? [
            { x1: 0.0, z1: -2.1, x2: 1.4, z2: 1.3 },
            { x1: 2.4, z1: -2.1, x2: 3.8, z2: 1.3 },
            { x1: -4.7, z1: -1.6, x2: -2.9, z2: 2.1 },
            { x1: 5.5, z1: -2.0, x2: 6.7, z2: 1.0 },
          ]
        : intr.kind === 'PUB'
          ? [
              { x1: -5.2, z1: -4.8, x2: -1.4, z2: -3.2 },
              { x1: 2.6, z1: -4.8, x2: 6.1, z2: -2.4 },
              { x1: -1.2, z1: -5.4, x2: 1.4, z2: -3.9 },
            ]
          : [
              { x1: 0.7, z1: 1.8, x2: 4.1, z2: 3.2 },
              { x1: 1.3, z1: 0.5, x2: 3.5, z2: 1.7 },
              { x1: 1.1, z1: -0.9, x2: 3.7, z2: 0.0 },
              { x1: 3.2, z1: -5.6, x2: 6.1, z2: -2.4 },
              { x1: -6.7, z1: -5.7, x2: -2.1, z2: -4.5 },
              { x1: -6.8, z1: -0.6, x2: -5.5, z2: 2.2 },
            ];

    const blockedInRoom = (tx: number, tz: number) => {
      if (tx < -6.35 || tx > 6.35 || tz < -5.35 || tz > 5.45) return true;
      for (const ob of obstacles) {
        if (tx >= ob.x1 - 0.35 && tx <= ob.x2 + 0.35 && tz >= ob.z1 - 0.35 && tz <= ob.z2 + 0.35) {
          return true;
        }
      }
      return false;
    };

    const nx = intr.playerX + (len > 0.01 ? mx * speedM * dt : 0);
    const nz = intr.playerZ + (len > 0.01 ? mz * speedM * dt : 0);
    if (!blockedInRoom(nx, intr.playerZ)) intr.playerX = nx;
    if (!blockedInRoom(intr.playerX, nz)) intr.playerZ = nz;

    // Nearest interior interaction hotspot
    let bestId: string | null = null;
    let bestD = 1.65;
    for (const sp of intr.spots) {
      const d = Math.hypot(sp.x - intr.playerX, sp.z - intr.playerZ);
      if (d < bestD) {
        bestD = d;
        bestId = sp.id;
      }
    }
    this.nearInteriorSpotId = bestId;

    // Auto-exit when walking right out of the front doorway mat
    if (intr.playerZ > 5.28 && Math.abs(intr.playerX) < 1.15) {
      this.exitInterior();
    }
  }

  private updatePlayer(dt: number, viewportW: number, viewportH: number) {
    if (this.activeInterior) {
      this.updateInteriorPlayer(dt);
      void viewportW;
      void viewportH;
      return;
    }

    if (this.player.inBoatId) {
      this.player.isSwimming = false;
      this.player.swimStamina = Math.min(100, this.player.swimStamina + dt * 25);
      const boat = this.boats.find((bt) => bt.id === this.player.inBoatId);
      if (!boat) {
        this.player.inBoatId = null;
        return;
      }
      const spec = BOAT_SPECS[boat.kind];
      const throttle = Math.abs(this.input.joyY) > 0.1
        ? this.input.joyY
        : (this.input.up ? 1 : 0) - (this.input.down ? 1 : 0);
      const steer = Math.abs(this.input.joyX) > 0.1
        ? this.input.joyX
        : (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);

      // Drive identically to a car: forward/reverse velocity vectors + lateral grip + responsive steering
      const forwardX = Math.cos(boat.angle);
      const forwardY = Math.sin(boat.angle);
      const rightX = -forwardY;
      const rightY = forwardX;

      let fwdSpeed = boat.vx * forwardX + boat.vy * forwardY;
      let latSpeed = boat.vx * rightX + boat.vy * rightY;

      if (throttle !== 0) {
        const accelFactor = throttle > 0 ? spec.accel : spec.accel * 0.72;
        fwdSpeed += throttle * accelFactor * dt;
      } else {
        fwdSpeed *= Math.pow(0.45, dt);
      }
      if (this.input.handbrake) {
        fwdSpeed *= Math.pow(0.24, dt);
      }
      fwdSpeed = Math.max(-spec.maxSpeed * 0.42, Math.min(spec.maxSpeed, fwdSpeed));

      const turnScale = Math.min(1, 0.45 + Math.abs(fwdSpeed) / 70);
      const dirSign = fwdSpeed >= -5 ? 1 : -1;
      const driftBoost = this.input.handbrake ? 1.3 : 1.0;
      boat.angle += steer * spec.turnSpeed * turnScale * dirSign * driftBoost * dt;

      const lateralGrip = this.input.handbrake ? 0.58 : 0.86;
      latSpeed *= Math.pow(1 - lateralGrip, dt * 8);

      const newFwdX = Math.cos(boat.angle);
      const newFwdY = Math.sin(boat.angle);
      const newRightX = -newFwdY;
      const newRightY = newFwdX;

      boat.vx = newFwdX * fwdSpeed + newRightX * latSpeed;
      boat.vy = newFwdY * fwdSpeed + newRightY * latSpeed;
      boat.speed = fwdSpeed;

      const nx = boat.x + boat.vx * dt;
      const ny = boat.y + boat.vy * dt;
      const curElev = getCoastalTerrainHeight(this.map, boat.x, boat.y);

      const canMoveX =
        this.isPointNavigableForBoat(nx, boat.y) ||
        getCoastalTerrainHeight(this.map, nx, boat.y) < curElev;
      const canMoveY =
        this.isPointNavigableForBoat(boat.x, ny) ||
        getCoastalTerrainHeight(this.map, boat.x, ny) < curElev;

      if (canMoveX) {
        boat.x = nx;
      } else {
        boat.vx *= -0.15;
        boat.speed *= 0.5;
      }
      if (canMoveY) {
        boat.y = ny;
      } else {
        boat.vy *= -0.15;
        boat.speed *= 0.5;
      }

      this.player.x = boat.x;
      this.player.y = boat.y;
      this.player.vx = boat.vx;
      this.player.vy = boat.vy;
      this.player.angle = boat.angle;

      if (this.camera.orbitCooldown <= 0 && Math.abs(fwdSpeed) > 18) {
        const targetYaw = fwdSpeed >= 0 ? boat.angle : boat.angle + Math.PI;
        const diff = Math.atan2(Math.sin(targetYaw - this.camera.yaw), Math.cos(targetYaw - this.camera.yaw));
        this.camera.yaw += diff * Math.min(1, dt * 3.8);
      }
      return;
    }

    if (this.player.inVehicleId) {
      this.player.isSwimming = false;
      this.player.swimStamina = Math.min(100, this.player.swimStamina + dt * 25);
      const veh = this.vehicles.find((v) => v.id === this.player.inVehicleId);
      if (!veh || veh.wrecked) {
        this.player.inVehicleId = null;
        return;
      }
      const spec = VEHICLE_SPECS[veh.kind];
      const throttle = Math.abs(this.input.joyY) > 0.1
        ? this.input.joyY
        : (this.input.up ? 1 : 0) - (this.input.down ? 1 : 0);
      const steer = Math.abs(this.input.joyX) > 0.1
        ? this.input.joyX
        : (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);

      veh.braking = (this.input.down || this.input.joyY < -0.25) && veh.speed > 20;
      const forwardX = Math.cos(veh.angle);
      const forwardY = Math.sin(veh.angle);

      let fwdSpeed = veh.vx * forwardX + veh.vy * forwardY;
      const rightX = -forwardY;
      const rightY = forwardX;
      let latSpeed = veh.vx * rightX + veh.vy * rightY;

      if (spec.category === 'PLANE') {
        // Flyable Skyhawk Airplane Controls: W/S Thrust, A/D Turn/Bank, Space Ascend, Shift Descend
        const thrust = throttle;
        if (thrust > 0) {
          fwdSpeed += thrust * spec.accel * dt;
        } else if (thrust < 0) {
          fwdSpeed += thrust * spec.accel * 0.85 * dt;
        } else if (veh.z > 0.5) {
          fwdSpeed *= Math.pow(0.92, dt);
        } else {
          fwdSpeed *= Math.pow(0.5, dt);
        }
        if (this.input.handbrake) {
          fwdSpeed *= Math.pow(0.25, dt);
        }
        fwdSpeed = Math.max(-90, Math.min(spec.maxSpeed, fwdSpeed));

        const steerFactor = Math.min(1, 0.35 + Math.abs(fwdSpeed) / 110);
        veh.angle += steer * spec.turnSpeed * steerFactor * dt;
        veh.leanAngle += (steer * 0.48 * Math.min(1, Math.abs(fwdSpeed) / 140) - veh.leanAngle) * Math.min(1, dt * 6);

        const ascendInput = (this.input.jump ? 1 : 0) - (this.input.sprint ? 1 : 0);
        if (ascendInput > 0 && Math.abs(fwdSpeed) > 75) {
          veh.vz = 15.5;
        } else if (ascendInput < 0 && veh.z > 0) {
          veh.vz = -14.0;
        } else if (veh.z > 0.2) {
          // Gentle aerodynamic lift/glide based on airspeed
          const cruiseLift = Math.abs(fwdSpeed) > 165 ? 0 : -2.6;
          veh.vz += (cruiseLift - veh.vz) * Math.min(1, dt * 4.5);
        } else {
          veh.vz = 0;
        }
        veh.z = Math.max(0, Math.min(92, veh.z + veh.vz * dt));
        veh.vx = Math.cos(veh.angle) * fwdSpeed;
        veh.vy = Math.sin(veh.angle) * fwdSpeed;
        veh.speed = fwdSpeed;

        this.player.x = veh.x;
        this.player.y = veh.y;
        this.player.z = veh.z;
        this.player.angle = veh.angle;

        if (this.camera.orbitCooldown <= 0 && Math.abs(fwdSpeed) > 25) {
          const targetYaw = fwdSpeed >= 0 ? veh.angle : veh.angle + Math.PI;
          const diff = Math.atan2(Math.sin(targetYaw - this.camera.yaw), Math.cos(targetYaw - this.camera.yaw));
          this.camera.yaw += diff * Math.min(1, dt * 3.8);
        }
        return;
      }

      if (throttle !== 0) {
        const accelFactor = throttle > 0 ? spec.accel : spec.accel * 0.72;
        fwdSpeed += throttle * accelFactor * dt;
      } else {
        fwdSpeed *= Math.pow(0.45, dt);
      }

      if (this.input.handbrake) {
        fwdSpeed *= Math.pow(0.28, dt);
      }

      const vCol = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(veh.x / TILE_SIZE)));
      const vRow = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(veh.y / TILE_SIZE)));
      const vTile = this.map.tiles[vRow]?.[vCol];
      const onRoughTerrain = vTile === 'BEACH' || vTile === 'HILL' || vTile === 'PARK';
      const terrainCap = onRoughTerrain && !spec.offRoad ? 0.66 : 1.0;

      const topSpd = spec.maxSpeed * terrainCap;
      fwdSpeed = Math.max(-spec.maxSpeed * 0.42, Math.min(topSpd, fwdSpeed));

      const steerFactor = Math.min(1, Math.abs(fwdSpeed) / (spec.category === 'BICYCLE' ? 45 : 95));
      const dirSign = fwdSpeed >= -5 ? 1 : -1;
      const driftBoost = this.input.handbrake ? 1.35 : 1.0;
      veh.angle += steer * spec.turnSpeed * steerFactor * dirSign * driftBoost * dt;

      if (spec.category === 'BIKE' || spec.category === 'BICYCLE') {
        const maxLean =
          veh.kind === 'SPORTS_BIKE' || veh.kind === 'MOTO'
            ? 0.44
            : veh.kind === 'DIRT_BIKE'
              ? 0.38
              : veh.kind === 'BICYCLE'
                ? 0.25
                : 0.30;
        const leanMag = Math.min(1, Math.abs(fwdSpeed) / 145);
        const targetLean = steer * leanMag * maxLean * dirSign;
        veh.leanAngle += (targetLean - veh.leanAngle) * Math.min(1, dt * 10);
      } else {
        veh.leanAngle = 0;
      }

      if (spec.category === 'BICYCLE') {
        veh.pedalPhase += fwdSpeed * dt * 0.055;
        soundEngine.playPedalTick(Math.min(1, Math.abs(fwdSpeed) / spec.maxSpeed));
      }

      const lateralGrip = this.input.handbrake ? 0.55 : spec.grip;
      latSpeed *= Math.pow(1 - lateralGrip, dt * 8);

      const newFwdX = Math.cos(veh.angle);
      const newFwdY = Math.sin(veh.angle);
      const newRightX = -newFwdY;
      const newRightY = newFwdX;

      veh.vx = newFwdX * fwdSpeed + newRightX * latSpeed;
      veh.vy = newFwdY * fwdSpeed + newRightY * latSpeed;
      veh.speed = fwdSpeed;

      if (spec.category !== 'BICYCLE' && ((this.input.handbrake && Math.abs(fwdSpeed) > 130) || Math.abs(latSpeed) > 85)) {
        const backX = veh.x - newFwdX * (veh.length * 0.42);
        const backY = veh.y - newFwdY * (veh.length * 0.42);
        this.skidMarks.push({
          x1: backX - newRightX * (veh.width * 0.35),
          y1: backY - newRightY * (veh.width * 0.35),
          x2: backX + newRightX * (veh.width * 0.35),
          y2: backY + newRightY * (veh.width * 0.35),
          alpha: 0.45,
        });
        if (this.skidMarks.length > 500) this.skidMarks.shift();
      }

      this.player.stats.distanceDriven += Math.hypot(veh.vx, veh.vy) * dt * 0.01;

      if (this.input.fire && (this.player.weapon === 'PISTOL' || this.player.weapon === 'UZI')) {
        this.tryFireWeapon(veh.x, veh.y, this.camera.yaw, 'PLAYER');
      }

      this.player.x = veh.x;
      this.player.y = veh.y;
      this.player.angle = veh.angle;

      if (this.camera.orbitCooldown <= 0 && Math.abs(fwdSpeed) > 25) {
        const targetYaw = fwdSpeed >= 0 ? veh.angle : veh.angle + Math.PI;
        const diff = Math.atan2(Math.sin(targetYaw - this.camera.yaw), Math.cos(targetYaw - this.camera.yaw));
        this.camera.yaw += diff * Math.min(1, dt * 3.8);
      }

      for (const g of this.map.garages) {
        if (
          veh.x > g.x &&
          veh.x < g.x + g.w &&
          veh.y > g.y &&
          veh.y < g.y + g.h &&
          Math.abs(veh.speed) < 120 &&
          (veh.hp < veh.maxHp || this.player.wantedLevel > 0)
        ) {
          const cost = this.player.money >= 200 ? 200 : 0;
          this.player.money -= cost;
          veh.hp = veh.maxHp;
          veh.exploding = false;
          const colors = VEHICLE_SPECS[veh.kind].colors;
          veh.color = colors[Math.floor(Math.random() * colors.length)];
          this.player.wantedLevel = 0;
          this.player.wantedHeat = 0;
          soundEngine.playCash();
          this.showPager(`${g.name.toUpperCase()}`, `Vehicle repaired & resprayed! Wanted level cleared (-$${cost}).`, 4.5);
        }
      }
      return;
    }

    // --- Horse Riding Locomotion ---
    if (this.player.ridingHorseId) {
      const horse = this.animals.find((a) => a.id === this.player.ridingHorseId);
      if (!horse) {
        this.player.ridingHorseId = null;
        return;
      }
      const throttle = Math.abs(this.input.joyY) > 0.1
        ? this.input.joyY
        : (this.input.up ? 1 : 0) - (this.input.down ? 1 : 0);
      const steer = Math.abs(this.input.joyX) > 0.1
        ? this.input.joyX
        : (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);

      const maxHorseSpd = this.input.sprint ? 360 : 195;
      const targetSpd = throttle > 0 ? maxHorseSpd * throttle : throttle < 0 ? -90 : 0;
      horse.speed += (targetSpd - horse.speed) * Math.min(1, dt * 6.5);
      horse.angle += steer * (this.input.sprint ? 2.5 : 3.0) * dt;

      if (this.input.jump && this.player.isGrounded) {
        this.player.vz = 6.5;
        this.player.isGrounded = false;
        this.player.z = 0.05;
        soundEngine.playAnimalSound('HORSE');
      }
      if (!this.player.isGrounded) {
        this.player.vz -= 18 * dt;
        this.player.z += this.player.vz * dt;
        if (this.player.z <= 0) {
          this.player.z = 0;
          this.player.vz = 0;
          this.player.isGrounded = true;
        }
      }
      horse.z = this.player.z;

      const hx = horse.x + Math.cos(horse.angle) * horse.speed * dt;
      const hy = horse.y + Math.sin(horse.angle) * horse.speed * dt;
      if (!this.isPointBlockedByBuilding(hx, horse.y, 10)) horse.x = hx;
      if (!this.isPointBlockedByBuilding(horse.x, hy, 10)) horse.y = hy;

      if (Math.abs(horse.speed) > 12) {
        horse.walkPhase += dt * (Math.abs(horse.speed) > 220 ? 14 : 9);
      }

      this.player.x = horse.x;
      this.player.y = horse.y;
      this.player.angle = horse.angle;
      this.player.vx = Math.cos(horse.angle) * horse.speed;
      this.player.vy = Math.sin(horse.angle) * horse.speed;

      if (this.camera.orbitCooldown <= 0 && Math.abs(horse.speed) > 20) {
        const diff = Math.atan2(Math.sin(horse.angle - this.camera.yaw), Math.cos(horse.angle - this.camera.yaw));
        this.camera.yaw += diff * Math.min(1, dt * 3.8);
      }
      return;
    }

    // Active 3D Cricket or Golf minigame aiming & stance lock
    if (this.cricket?.active) {
      const steerAim = Math.abs(this.input.joyX) > 0.1
        ? this.input.joyX
        : (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      this.cricket.aimAngle = Math.max(-0.92, Math.min(0.92, this.cricket.aimAngle + steerAim * 1.45 * dt));
      this.player.vx = 0;
      this.player.vy = 0;
      return;
    }
    if (this.golf?.active) {
      if (this.golf.phase === 'AIMING') {
        const steerAim = Math.abs(this.input.joyX) > 0.1
          ? this.input.joyX
          : (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
        this.golf.aimAngle += steerAim * 1.35 * dt;
        this.player.angle = this.golf.aimAngle;
        this.camera.yaw = this.golf.aimAngle;
      }
      this.player.vx = 0;
      this.player.vy = 0;
      return;
    }

    // 3D Third-Person On-Foot, Hero Flight & Ocean Swimming Locomotion
    if (this.player.landingBounce > 0) {
      this.player.landingBounce = Math.max(0, this.player.landingBounce - dt);
    }

    const pCol = Math.floor(this.player.x / TILE_SIZE);
    const pRow = Math.floor(this.player.y / TILE_SIZE);
    const pTile = pCol >= 0 && pRow >= 0 && pCol < GRID_SIZE && pRow < GRID_SIZE ? this.map.tiles[pRow][pCol] : 'WATER';
    const groundH = getCoastalTerrainHeight(this.map, this.player.x, this.player.y);
    const onBridge = pTile === 'BRIDGE_NS' || pTile === 'BRIDGE_EW';
    const inWater = !this.player.isFlying && !onBridge && (pTile === 'WATER' || (pTile !== 'PIER' && groundH < -0.16)) && this.player.z <= 0.08;
    const wasSwimming = this.player.isSwimming;
    this.player.isSwimming = inWater;

    if (!wasSwimming && this.player.isSwimming) {
      soundEngine.playSplash();
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * 65;
        this.particles.push({
          x: this.player.x,
          y: this.player.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 4 + Math.random() * 4,
          color: '#e0f2fe',
          alpha: 0.9,
          life: 0.45,
          maxLife: 0.45,
        });
      }
    }

    if (this.player.isFlying) {
      const ascend = this.input.jump ? 1 : this.input.handbrake ? -1 : 0;
      this.player.vz = ascend * 11.5;
      this.player.z = Math.max(0, Math.min(48, this.player.z + this.player.vz * dt));
      this.player.isGrounded = this.player.z <= 0.05;
      if (this.player.z <= 0.05 && ascend < 0) {
        this.player.isFlying = false;
        this.player.z = 0;
        this.player.vz = 0;
        this.player.isGrounded = true;
      }
    } else {
      if (this.input.jump && this.player.isGrounded) {
        this.player.vz = this.player.isSwimming ? 4.4 : 6.2;
        this.player.isGrounded = false;
        this.player.z = 0.02;
      }
      if (!this.player.isGrounded) {
        this.player.vz -= 18.0 * dt;
        this.player.z += this.player.vz * dt;
        if (this.player.z <= 0) {
          this.player.z = 0;
          this.player.vz = 0;
          this.player.isGrounded = true;
          this.player.landingBounce = this.player.isSwimming ? 0 : 0.18;
        }
      }
    }

    const keyFwd = (this.input.up ? 1 : 0) - (this.input.down ? 1 : 0);
    const keyTurn = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const hasJoystick = Math.abs(this.input.joyX) > 0.08 || Math.abs(this.input.joyY) > 0.08;

    const fwdX = Math.cos(this.camera.yaw);
    const fwdY = Math.sin(this.camera.yaw);
    const rightX = -fwdY;
    const rightY = fwdX;

    let mx = 0;
    let my = 0;
    let inputMag = 0;

    if (hasJoystick) {
      mx = fwdX * this.input.joyY + rightX * this.input.joyX;
      my = fwdY * this.input.joyY + rightY * this.input.joyX;
      inputMag = Math.min(1, Math.hypot(this.input.joyX, this.input.joyY));
    } else if (this.input.pointerLocked) {
      mx = fwdX * keyFwd + rightX * keyTurn;
      my = fwdY * keyFwd + rightY * keyTurn;
      inputMag = Math.hypot(mx, my) > 0.01 ? 1 : 0;
    } else {
      if (keyTurn !== 0) {
        this.camera.yaw += keyTurn * 2.45 * dt;
      }
      const nfwdX = Math.cos(this.camera.yaw);
      const nfwdY = Math.sin(this.camera.yaw);
      mx = nfwdX * keyFwd;
      my = nfwdY * keyFwd;
      inputMag = Math.abs(keyFwd) > 0 ? 1 : 0;
    }

    const len = Math.hypot(mx, my);
    const isSprinting = this.input.sprint && inputMag > 0.35;

    if (this.player.isSwimming) {
      if (len > 0.01 && isSprinting) {
        this.player.swimStamina = Math.max(0, this.player.swimStamina - dt * 15);
      } else if (len > 0.01) {
        this.player.swimStamina = Math.max(0, this.player.swimStamina - dt * 4.5);
      } else {
        this.player.swimStamina = Math.min(100, this.player.swimStamina + dt * 7.5);
      }
      if (this.player.swimStamina <= 0) {
        this.damagePlayer(9 * dt);
      }
      if (len > 0.01 && Math.random() < 0.35) {
        this.particles.push({
          x: this.player.x,
          y: this.player.y,
          vx: (Math.random() - 0.5) * 30,
          vy: (Math.random() - 0.5) * 30,
          size: 3.5,
          color: '#e0f2fe',
          alpha: 0.75,
          life: 0.35,
          maxLife: 0.35,
        });
      }
    } else {
      this.player.swimStamina = Math.min(100, this.player.swimStamina + dt * 28);
    }

    if (len > 0.01) {
      mx /= len;
      my /= len;
      if (this.player.isGrounded && !this.player.isFlying) {
        const cycleRate = this.player.isSwimming
          ? (isSprinting ? 10.5 : 7.2)
          : (isSprinting ? 14.5 : 8.8 * Math.max(0.55, inputMag));
        this.player.walkCycle += dt * cycleRate;
      }
      const targetAngle = hasJoystick || this.input.pointerLocked || keyFwd >= 0
        ? Math.atan2(my, mx)
        : Math.atan2(-my, -mx);
      const angleDiff = Math.atan2(Math.sin(targetAngle - this.player.angle), Math.cos(targetAngle - this.player.angle));
      this.player.angle += angleDiff * Math.min(1, dt * 13);
    } else if (this.input.fire && !this.player.isSwimming) {
      const angleDiff = Math.atan2(Math.sin(this.camera.yaw - this.player.angle), Math.cos(this.camera.yaw - this.player.angle));
      this.player.angle += angleDiff * Math.min(1, dt * 14);
    }

    const maxSpeed = this.player.isFlying
      ? (isSprinting ? 520 : 295)
      : this.player.isSwimming
        ? (isSprinting && this.player.swimStamina > 5 ? 140 : 94 * inputMag)
        : (isSprinting ? 210 : 112 * inputMag);
    const targetVx = len > 0.01 ? mx * maxSpeed : 0;
    const targetVy = len > 0.01 ? my * maxSpeed : 0;
    const accelLerp = Math.min(1, dt * (this.player.isSwimming ? 6 : len > 0.01 ? 11 : 14));
    this.player.vx += (targetVx - this.player.vx) * accelLerp;
    this.player.vy += (targetVy - this.player.vy) * accelLerp;

    const nx = this.player.x + this.player.vx * dt;
    const ny = this.player.y + this.player.vy * dt;

    if (this.player.isFlying && this.player.z > 5.0) {
      this.player.x = nx;
      this.player.y = ny;
    } else {
      if (!this.isPointBlockedByBuilding(nx, this.player.y, 10, true)) {
        this.player.x = nx;
      }
      if (!this.isPointBlockedByBuilding(this.player.x, ny, 10, true)) {
        this.player.y = ny;
      }
    }

    // Solid OBB collision against all parked and moving vehicles
    const resolvedVeh = this.resolveHumanVehicleCollisions(this.player.x, this.player.y, 8, (v, spd) => {
      if (this.playerHitCooldown <= 0) {
        this.playerHitCooldown = 0.65;
        soundEngine.playCrash();
        this.camera.shake = Math.min(8, spd * 0.025);
        this.damagePlayer(Math.min(26, Math.round(spd * 0.075)));
        const pushAngle = Math.atan2(this.player.y - v.y, this.player.x - v.x);
        const kx = this.player.x + Math.cos(pushAngle) * 18;
        const ky = this.player.y + Math.sin(pushAngle) * 18;
        if (!this.isPointBlockedByBuilding(kx, ky, 8, true)) {
          this.player.x = kx;
          this.player.y = ky;
        }
      }
    });
    this.player.x = resolvedVeh.x;
    this.player.y = resolvedVeh.y;

    // Solid human-vs-human separation with citizens
    for (let i = 0; i < this.citizens.length; i++) {
      const c = this.citizens[i];
      if (!c.alive) continue;
      const dx = this.player.x - c.x;
      const dy = this.player.y - c.y;
      const distSq = dx * dx + dy * dy;
      const minD = 11.5;
      if (distSq > 0.001 && distSq < minD * minD) {
        const dist = Math.sqrt(distSq);
        const overlap = minD - dist;
        const ux = dx / dist;
        const uy = dy / dist;
        const px = this.player.x + ux * overlap * 0.6;
        const py = this.player.y + uy * overlap * 0.6;
        if (!this.isPointBlockedByBuilding(px, py, 8, true)) {
          this.player.x = px;
          this.player.y = py;
        }
        const cx = c.x - ux * overlap * 0.4;
        const cy = c.y - uy * overlap * 0.4;
        if (!this.isPointBlockedByBuilding(cx, cy, 6)) {
          c.x = cx;
          c.y = cy;
        }
      }
    }

    const oceanPad = 4.0 * TILE_SIZE;
    this.player.x = Math.max(-oceanPad, Math.min(WORLD_SIZE + oceanPad, this.player.x));
    this.player.y = Math.max(-oceanPad, Math.min(WORLD_SIZE + oceanPad, this.player.y));

    if (this.input.fire && !this.player.isSwimming) {
      this.player.angle = this.camera.yaw;
      this.tryFireWeapon(this.player.x, this.player.y, this.camera.yaw, 'PLAYER');
    }
    void viewportW;
    void viewportH;
  }

  private resolveHumanVehicleCollisions(
    x: number,
    y: number,
    radius: number,
    onHighSpeedHit?: (v: Vehicle, speed: number) => void
  ): { x: number; y: number } {
    let rx = x;
    let ry = y;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.z > 6) continue;
      const cos = Math.cos(v.angle);
      const sin = Math.sin(v.angle);
      const dx = rx - v.x;
      const dy = ry - v.y;
      const maxR = Math.max(v.length, v.width) * 0.65 + radius + 4;
      if (Math.abs(dx) > maxR || Math.abs(dy) > maxR) continue;

      const localFwd = dx * cos + dy * sin;
      const localRight = -dx * sin + dy * cos;
      const halfL = v.length * 0.5 + radius;
      const halfW = v.width * 0.5 + radius;

      if (Math.abs(localFwd) < halfL && Math.abs(localRight) < halfW) {
        const penFwd = halfL - Math.abs(localFwd);
        const penRight = halfW - Math.abs(localRight);
        let pushFwd = 0;
        let pushRight = 0;
        if (penRight <= penFwd) {
          pushRight = (localRight >= 0 ? 1 : -1) * penRight;
        } else {
          pushFwd = (localFwd >= 0 ? 1 : -1) * penFwd;
        }
        const candX = rx + pushFwd * cos - pushRight * sin;
        const candY = ry + pushFwd * sin + pushRight * cos;
        if (!this.isPointBlockedByBuilding(candX, candY, 5)) {
          rx = candX;
          ry = candY;
        } else {
          if (!this.isPointBlockedByBuilding(candX, ry, 5)) rx = candX;
          else if (!this.isPointBlockedByBuilding(rx, candY, 5)) ry = candY;
        }

        if (onHighSpeedHit) {
          const vehSpeed = Math.hypot(v.vx, v.vy);
          if (vehSpeed > 95) {
            onHighSpeedHit(v, vehSpeed);
          }
        }
      }
    }
    return { x: rx, y: ry };
  }

  private tryFireWeapon(x: number, y: number, angle: number, ownerId: string) {
    if (ownerId === 'PLAYER') {
      if (this.player.fireCooldown > 0) return;
      const spec = WEAPON_SPECS[this.player.weapon];
      if (spec.ammoCost > 0 && this.player.ammo[this.player.weapon] <= 0) {
        this.player.weapon = 'FISTS';
        return;
      }
      this.player.fireCooldown = spec.cooldown;
      if (spec.ammoCost > 0) this.player.ammo[this.player.weapon] -= spec.ammoCost;
      soundEngine.playShot(spec.id);

      if (spec.id === 'FISTS') {
        const hit = this.findNearestCitizen(x + Math.cos(angle) * 26, y + Math.sin(angle) * 26, 30);
        if (hit) {
          this.damageCitizen(hit, spec.damage, ownerId);
        }
        return;
      }

      for (let i = 0; i < spec.pellets; i++) {
        const a = angle + (Math.random() - 0.5) * spec.spread;
        this.projectiles.push({
          id: this.uid('proj'),
          x: x + Math.cos(a) * 18,
          y: y + Math.sin(a) * 18,
          vx: Math.cos(a) * 760,
          vy: Math.sin(a) * 760,
          ownerId,
          damage: spec.damage,
          life: spec.range / 760,
          color: spec.id === 'UZI' ? '#fde047' : '#fbbf24',
        });
      }
      // Gunshot scares nearby pedestrians
      this.scareCitizensNear(x, y, 240);
    }
  }

  private scareCitizensNear(x: number, y: number, radius: number) {
    for (const c of this.citizens) {
      if (!c.alive || c.isPolice || c.isHostile) continue;
      if (Math.hypot(c.x - x, c.y - y) < radius) {
        if (Math.random() < 0.28) {
          c.routine = 'WITNESS_CALL';
          c.mood = 'Alert';
          c.pauseTimer = 5.5;
          c.speechBubble = '911! Suspect armed here!';
          c.speechTimer = 3.2;
          c.thought = 'Reporting a dangerous incident to LCPD.';
          this.addCrimeHeat(18);
        } else {
          c.routine = 'FLEEING';
          c.mood = 'Panicked';
          c.speed = 92;
          if (Math.random() < 0.35) {
            c.speechBubble = 'Watch out!!';
            c.speechTimer = 2.5;
          }
          this.assignCitizenNextTarget(c, true);
        }
      }
    }
  }

  private updateVehicles(dt: number) {
    const isNight = this.isNightTime();

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      v.headlightsOn = isNight && !v.wrecked && (v.driverId !== null || Math.abs(v.speed) > 10);

      if (v.exploding) {
        v.explodeTimer -= dt;
        if (v.explodeTimer <= 0) {
          this.triggerExplosion(v);
        }
        continue;
      }

      if (v.wrecked) {
        v.vx *= Math.pow(0.1, dt);
        v.vy *= Math.pow(0.1, dt);
        continue;
      }

      // Low HP smoke
      if (v.hp < v.maxHp * 0.35 && Math.random() < 0.35) {
        this.particles.push({
          x: v.x + Math.cos(v.angle) * (v.length * 0.35),
          y: v.y + Math.sin(v.angle) * (v.length * 0.35),
          vx: (Math.random() - 0.5) * 18,
          vy: -20 - Math.random() * 15,
          size: 5 + Math.random() * 5,
          color: v.hp < v.maxHp * 0.16 ? '#f97316' : '#52525b',
          alpha: 0.7,
          life: 0.7,
          maxLife: 0.7,
        });
      }

      // Airborne Stunt Jump / Airplane physics
      const isPlaneVeh = VEHICLE_SPECS[v.kind].category === 'PLANE';
      if (isPlaneVeh) {
        if (v.driverId !== 'PLAYER' && v.z > 0) {
          v.z = Math.max(0, v.z - 6.5 * dt);
        }
      } else if (v.z > 0 || v.vz > 0) {
        v.z += v.vz * dt;
        v.vz -= 220 * dt;
        if (v.z <= 0) {
          v.z = 0;
          v.vz = 0;
          this.camera.shake = Math.max(this.camera.shake, 4);
        }
      } else if (v.driverId === 'PLAYER' && Math.hypot(v.vx, v.vy) > 250 && this.player.stuntCooldown <= 0) {
        for (const r of this.map.ramps) {
          if (Math.hypot(v.x - (r.x + r.w / 2), v.y - (r.y + r.h / 2)) < 38) {
            v.vz = 145;
            v.z = 2;
            this.player.stuntCooldown = 3.5;
            this.player.stats.stuntJumps++;
            this.player.money += 150;
            this.player.score += 300 * this.player.multiplier;
            soundEngine.playCash();
            this.showPager('INSANE STUNT BONUS!', '+$150 Cash · Keep flying!', 3);
            break;
          }
        }
      }

      // AI Traffic & Police Pursuit behavior
      if (v.driverId && v.driverId !== 'PLAYER') {
        const prevAngle = v.angle;
        if (v.driverId === 'POLICE_CHASE' && this.player.wantedLevel > 0) {
          this.updatePoliceCarAI(v, dt);
        } else {
          this.updateCivilianCarAI(v, dt);
        }
        const vSpec = VEHICLE_SPECS[v.kind];
        if (vSpec.category === 'BIKE' || vSpec.category === 'BICYCLE') {
          const angRate = Math.atan2(Math.sin(v.angle - prevAngle), Math.cos(v.angle - prevAngle)) / Math.max(0.005, dt);
          const tLean = Math.max(-0.32, Math.min(0.32, angRate * 0.14));
          v.leanAngle += (tLean - v.leanAngle) * Math.min(1, dt * 8);
          if (vSpec.category === 'BICYCLE') {
            v.pedalPhase += v.speed * dt * 0.055;
          }
        }
      } else if (v.driverId === null) {
        v.vx *= Math.pow(0.15, dt);
        v.vy *= Math.pow(0.15, dt);
        v.speed = Math.hypot(v.vx, v.vy);
        v.leanAngle *= Math.pow(0.08, dt);
      }

      // Integrate position & check building collisions
      const nx = v.x + v.vx * dt;
      const ny = v.y + v.vy * dt;
      const pad = Math.min(v.width, v.length) * 0.42;

      if (v.z <= 4 && !(isPlaneVeh && v.z > 2.2)) {
        let wallImpact = 0;
        if (!this.isPointBlockedByBuilding(nx, v.y, pad)) {
          v.x = nx;
        } else {
          wallImpact = Math.max(wallImpact, Math.abs(v.vx));
          if (v.driverId === 'PLAYER' && Math.abs(v.vx) > 120) {
            v.hp -= Math.abs(v.vx) * 0.05;
            soundEngine.playCrash();
            this.camera.shake = 5;
          }
          v.vx *= -0.35;
        }
        if (!this.isPointBlockedByBuilding(v.x, ny, pad)) {
          v.y = ny;
        } else {
          wallImpact = Math.max(wallImpact, Math.abs(v.vy));
          if (v.driverId === 'PLAYER' && Math.abs(v.vy) > 120) {
            v.hp -= Math.abs(v.vy) * 0.05;
            soundEngine.playCrash();
            this.camera.shake = 5;
          }
          v.vy *= -0.35;
        }
        if (wallImpact > 145) {
          this.handleTwoWheelerCrash(v, wallImpact);
        }
      } else {
        const skyPad = isPlaneVeh ? 5 * TILE_SIZE : -30;
        v.x = Math.max(-skyPad, Math.min(WORLD_SIZE + skyPad, nx));
        v.y = Math.max(-skyPad, Math.min(WORLD_SIZE + skyPad, ny));
      }

      // Check car-vs-car collisions
      if (v.z <= 5) {
        for (let j = i + 1; j < this.vehicles.length; j++) {
          const other = this.vehicles[j];
          if (other.z > 5) continue;
          const dx = other.x - v.x;
          const dy = other.y - v.y;
          const minDist = (v.length + other.length) * 0.34;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < minDist) {
            const overlap = minDist - dist;
            const nxC = dx / dist;
            const nyC = dy / dist;
            const m1 = VEHICLE_SPECS[v.kind].mass;
            const m2 = VEHICLE_SPECS[other.kind].mass;
            const totalM = m1 + m2;
            v.x -= nxC * overlap * (m2 / totalM);
            v.y -= nyC * overlap * (m2 / totalM);
            other.x += nxC * overlap * (m1 / totalM);
            other.y += nyC * overlap * (m1 / totalM);

            const relVx = v.vx - other.vx;
            const relVy = v.vy - other.vy;
            const impact = Math.hypot(relVx, relVy);
            if (impact > 90) {
              v.vx -= nxC * impact * 0.4 * (m2 / totalM);
              v.vy -= nyC * impact * 0.4 * (m2 / totalM);
              other.vx += nxC * impact * 0.4 * (m1 / totalM);
              other.vy += nyC * impact * 0.4 * (m1 / totalM);

              if (v.driverId === 'PLAYER' || other.driverId === 'PLAYER') {
                soundEngine.playCrash();
                this.camera.shake = Math.min(8, impact * 0.02);
                v.hp -= impact * 0.03;
                other.hp -= impact * 0.04;
                if (other.kind === 'POLICE' || v.kind === 'POLICE') {
                  this.addCrimeHeat(45);
                }
              }

              if (impact > 140) {
                this.handleTwoWheelerCrash(v, impact);
                this.handleTwoWheelerCrash(other, impact);
              }
            }
          }
        }
      }

      if (v.hp <= 0 && !v.exploding && !v.wrecked) {
        v.exploding = true;
        v.explodeTimer = 1.1;
        if (v.driverId === 'PLAYER') {
          this.showPager('VEHICLE CRITICAL!', 'Bail out now! Press E or F!', 2.5);
        }
      }
    }
  }

  private handleTwoWheelerCrash(v: Vehicle, impactSpeed: number) {
    const spec = VEHICLE_SPECS[v.kind];
    if (spec.category !== 'BIKE' && spec.category !== 'BICYCLE') return;
    if (!v.driverId) return;

    if (v.driverId === 'PLAYER') {
      v.driverId = null;
      this.player.inVehicleId = null;
      const ejectA = v.angle + (Math.random() > 0.5 ? 0.75 : -0.75);
      const ex = v.x + Math.cos(ejectA) * 26;
      const ey = v.y + Math.sin(ejectA) * 26;
      if (!this.isPointBlockedByBuilding(ex, ey, 8)) {
        this.player.x = ex;
        this.player.y = ey;
      }
      this.player.z = 0.28;
      this.player.vz = 4.4;
      this.player.isGrounded = false;
      this.damagePlayer(Math.min(22, Math.round(impactSpeed * 0.055)));
      soundEngine.stopEngine();
      soundEngine.stopRadio();
      soundEngine.playCrash();
      this.camera.shake = 7.5;
      this.showPager('WIPED OUT!', `You fell off your ${v.name}! Press E to ride again.`, 3.5);
    } else if (v.driverId === 'AI_DRIVER') {
      v.driverId = null;
      this.spawnEjectedDriver(v);
    }
  }

  private updateCivilianCarAI(v: Vehicle, dt: number) {
    const spec = VEHICLE_SPECS[v.kind];

    // Circuit Racers & Off-Road Rally AI
    if (v.missionTag === 'RACE_ASPHALT' || v.missionTag === 'RACE_OFFROAD') {
      const loop = v.missionTag === 'RACE_ASPHALT' ? this.map.asphaltTrackLoop : this.map.offroadTrackLoop;
      if (loop.length > 0) {
        const idx = (v.raceWaypointIdx ?? 0) % loop.length;
        const wp = loop[idx];
        const dx = wp.x - v.x;
        const dy = wp.y - v.y;
        const d = Math.hypot(dx, dy);
        if (d < 85) {
          v.raceWaypointIdx = (idx + 1) % loop.length;
        }
        const targetAngle = Math.atan2(dy, dx);
        const diff = Math.atan2(Math.sin(targetAngle - v.angle), Math.cos(targetAngle - v.angle));
        v.angle += Math.max(-3.2 * dt, Math.min(3.2 * dt, diff * 4.5 * dt));
        const cornerScale = Math.abs(diff) > 0.45 ? 0.64 : 0.88;
        const raceSpd = spec.maxSpeed * cornerScale;
        v.speed += (raceSpd - v.speed) * Math.min(1, dt * 3.8);
        v.vx = Math.cos(v.angle) * v.speed;
        v.vy = Math.sin(v.angle) * v.speed;
        v.braking = Math.abs(diff) > 0.65;
        return;
      }
    }

    let targetSpeed = Math.min(205, spec.maxSpeed * 0.48);
    v.braking = false;

    const dirX = v.aiDir === 0 ? 1 : v.aiDir === 2 ? -1 : 0;
    const dirY = v.aiDir === 1 ? 1 : v.aiDir === 3 ? -1 : 0;

    // Yield if player has sirens on nearby
    const playerVeh = this.player.inVehicleId
      ? this.vehicles.find((pv) => pv.id === this.player.inVehicleId)
      : null;
    if (playerVeh && playerVeh.sirenOn && Math.hypot(playerVeh.x - v.x, playerVeh.y - v.y) < 180) {
      targetSpeed = 30;
      v.braking = true;
    }

    // Check traffic lights ahead
    const col = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(v.x / TILE_SIZE)));
    const row = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(v.y / TILE_SIZE)));
    const curTile = this.map.tiles[row]?.[col];
    const nextCol = col + dirX;
    const nextRow = row + dirY;

    const upcomingLight = this.map.intersections.find((l) => l.col === nextCol && l.row === nextRow);
    if (upcomingLight) {
      const distToCenter = Math.hypot(upcomingLight.x - v.x, upcomingLight.y - v.y);
      const isNS = v.aiDir === 1 || v.aiDir === 3;
      const canGo = isNS ? upcomingLight.nsGreen : upcomingLight.ewGreen;
      if (!canGo && distToCenter < 135 && distToCenter > 68) {
        targetSpeed = 0;
        v.braking = true;
      }
    }

    // Intersection turning decision when inside an intersection tile
    const curLight = this.map.intersections.find((l) => l.col === col && l.row === row);
    if (curLight && v.aiWaitTimer <= 0 && curTile !== 'BRIDGE_NS' && curTile !== 'BRIDGE_EW') {
      const distC = Math.hypot(curLight.x - v.x, curLight.y - v.y);
      if (distC < 26) {
        const turnRoll = Math.random();
        if (turnRoll < 0.25) {
          v.aiDir = ((v.aiDir + 1) % 4) as 0 | 1 | 2 | 3; // Right turn
        } else if (turnRoll < 0.42) {
          v.aiDir = ((v.aiDir + 3) % 4) as 0 | 1 | 2 | 3; // Left turn
        }
        v.aiWaitTimer = 1.4; // cooldown so car doesn't re-turn in same intersection
      }
    }
    if (v.aiWaitTimer > 0) v.aiWaitTimer -= dt;
    if (v.aiHonkCooldown > 0) v.aiHonkCooldown -= dt;

    // Forward obstacle check (other vehicles or pedestrians)
    for (const other of this.vehicles) {
      if (other.id === v.id) continue;
      const dx = other.x - v.x;
      const dy = other.y - v.y;
      const fwd = dx * dirX + dy * dirY;
      const lat = Math.abs(dx * -dirY + dy * dirX);
      if (fwd > 0 && fwd < 105 && lat < 30) {
        targetSpeed = 0;
        v.braking = true;
        if (other.driverId === 'PLAYER' && v.aiHonkCooldown <= 0 && Math.hypot(v.x - this.player.x, v.y - this.player.y) < 420) {
          soundEngine.playHorn(290);
          v.aiHonkCooldown = 4.0;
        }
        break;
      }
    }

    // Check pedestrian in front
    if (targetSpeed > 0) {
      for (const c of this.citizens) {
        if (!c.alive) continue;
        const dx = c.x - v.x;
        const dy = c.y - v.y;
        const fwd = dx * dirX + dy * dirY;
        const lat = Math.abs(dx * -dirY + dy * dirX);
        if (fwd > 0 && fwd < 75 && lat < 22) {
          targetSpeed = 0;
          v.braking = true;
          break;
        }
      }
      const pdx = this.player.x - v.x;
      const pdy = this.player.y - v.y;
      const pfwd = pdx * dirX + pdy * dirY;
      const plat = Math.abs(pdx * -dirY + pdy * dirX);
      if (!this.player.inVehicleId && pfwd > 0 && pfwd < 72 && plat < 22) {
        targetSpeed = 0;
        v.braking = true;
      }
    }

    // Keep vehicle aligned to its right-hand road or bridge lane
    const desiredAngle = v.aiDir === 0 ? 0 : v.aiDir === 1 ? Math.PI / 2 : v.aiDir === 2 ? Math.PI : -Math.PI / 2;
    const laneSpot = this.getRoadLaneSpot(col, row, v.aiDir);
    const laneErr = v.aiDir === 0 || v.aiDir === 2 ? laneSpot.y - v.y : laneSpot.x - v.x;
    const laneCorrection = Math.max(-0.35, Math.min(0.35, laneErr * 0.015 * (v.aiDir === 0 || v.aiDir === 3 ? 1 : -1)));

    const angleDiff = Math.atan2(Math.sin(desiredAngle + laneCorrection - v.angle), Math.cos(desiredAngle + laneCorrection - v.angle));
    v.angle += angleDiff * Math.min(1, dt * 6);

    v.speed += (targetSpeed - v.speed) * Math.min(1, dt * 3.5);
    v.vx = Math.cos(v.angle) * v.speed;
    v.vy = Math.sin(v.angle) * v.speed;

    // Reverse at archipelago borders or water edges
    const aheadTile = this.map.tiles[nextRow]?.[nextCol];
    if (
      aheadTile === 'WATER' ||
      v.x < 60 ||
      v.x > WORLD_SIZE - 80 ||
      v.y < 60 ||
      v.y > WORLD_SIZE - 80
    ) {
      v.aiDir = ((v.aiDir + 2) % 4) as 0 | 1 | 2 | 3;
      v.angle = v.aiDir === 0 ? 0 : v.aiDir === 1 ? Math.PI / 2 : v.aiDir === 2 ? Math.PI : -Math.PI / 2;
      v.x = Math.max(70, Math.min(WORLD_SIZE - 90, v.x));
      v.y = Math.max(70, Math.min(WORLD_SIZE - 90, v.y));
    }
  }

  private updatePoliceCarAI(v: Vehicle, dt: number) {
    v.sirenOn = true;
    const dx = this.player.x - v.x;
    const dy = this.player.y - v.y;
    const dist = Math.hypot(dx, dy);
    const targetAngle = Math.atan2(dy, dx);
    const diff = Math.atan2(Math.sin(targetAngle - v.angle), Math.cos(targetAngle - v.angle));
    v.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));

    const chaseSpeed = dist < 95 && !this.player.inVehicleId ? 60 : 310 + this.player.wantedLevel * 28;
    v.speed += (chaseSpeed - v.speed) * Math.min(1, dt * 3);
    v.vx = Math.cos(v.angle) * v.speed;
    v.vy = Math.sin(v.angle) * v.speed;

    // Arrest check if player is on foot near cop car
    if (!this.player.inVehicleId && dist < 58) {
      this.bustedHoldTimer += dt;
      if (this.bustedHoldTimer > 1.35) {
        this.screen = 'BUSTED';
      }
    }
  }

  private updatePoliceSpawning(dt: number) {
    if (this.player.wantedLevel <= 0) {
      for (const v of this.vehicles) {
        if (v.driverId === 'POLICE_CHASE') {
          v.driverId = 'AI_DRIVER';
          v.sirenOn = false;
        }
      }
      this.bustedHoldTimer = 0;
      return;
    }

    this.policeSpawnTimer -= dt;
    const activePolice = this.vehicles.filter((v) => v.driverId === 'POLICE_CHASE' && !v.wrecked).length;
    const targetCount = Math.min(5, this.player.wantedLevel);

    if (activePolice < targetCount && this.policeSpawnTimer <= 0) {
      this.policeSpawnTimer = 4.0;
      const rc = this.map.roadCols[Math.floor(Math.random() * this.map.roadCols.length)];
      const rr = this.map.roadRows[Math.floor(Math.random() * this.map.roadRows.length)];
      const sx = rc * TILE_SIZE + 80;
      const sy = rr * TILE_SIZE + 80;
      const d = Math.hypot(sx - this.player.x, sy - this.player.y);
      if (d > 420 && d < 1600) {
        this.spawnVehicle('POLICE', sx, sy, 0, 0, true).driverId = 'POLICE_CHASE';
      }
    }
  }

  private updateCitizens(dt: number) {
    let anyPoliceClose = false;

    for (let i = 0; i < this.citizens.length; i++) {
      const c = this.citizens[i];
      if (!c.alive) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0 && !c.missionTarget) {
          c.alive = true;
          c.hp = c.isPolice ? 90 : 50;
          c.pauseTimer = 0;
          c.chatPartnerId = null;
          c.routine = c.isPolice ? 'PATROLLING' : 'COMMUTING_TO_WORK';
          this.assignCitizenNextTarget(c);
        }
        continue;
      }

      if (c.speechTimer > 0) {
        c.speechTimer -= dt;
        if (c.speechTimer <= 0) c.speechBubble = '';
      }

      // Check if hit by player's fast-moving car
      if (this.player.inVehicleId) {
        const pv = this.vehicles.find((v) => v.id === this.player.inVehicleId);
        if (pv && pv.z < 5 && Math.hypot(pv.vx, pv.vy) > 105 && Math.hypot(c.x - pv.x, c.y - pv.y) < 25) {
          this.damageCitizen(c, 80, 'PLAYER');
          continue;
        }
      }

      // Hostile or Police AI targeting player
      if ((c.isPolice && this.player.wantedLevel > 0) || c.isHostile) {
        const dPlayer = Math.hypot(this.player.x - c.x, this.player.y - c.y);
        if (dPlayer < 450) {
          c.pauseTimer = 0;
          c.chatPartnerId = null;
          c.targetX = this.player.x;
          c.targetY = this.player.y;
          c.speed = 92;
          if (c.isPolice && !this.player.inVehicleId && dPlayer < 40) {
            anyPoliceClose = true;
          }
          if (dPlayer < 260 && Math.random() < dt * 1.4) {
            const a = Math.atan2(this.player.y - c.y, this.player.x - c.x);
            this.projectiles.push({
              id: this.uid('p_shot'),
              x: c.x + Math.cos(a) * 16,
              y: c.y + Math.sin(a) * 16,
              vx: Math.cos(a) * 520,
              vy: Math.sin(a) * 520,
              ownerId: c.id,
              damage: 11,
              life: 0.7,
              color: '#f87171',
            });
          }
        }
      }

      // Purposeful Pause / Activity State (Chatting, Coffee Break, Window Shopping, Bench Rest, Taxi Waiting)
      if (c.pauseTimer > 0 && c.routine !== 'FLEEING') {
        c.pauseTimer -= dt;
        c.vx = 0;
        c.vy = 0;

        if (c.routine === 'CHATTING' && c.chatPartnerId) {
          const partner = this.citizens.find((p) => p.id === c.chatPartnerId && p.alive && p.routine === 'CHATTING');
          if (!partner) {
            c.chatPartnerId = null;
            c.pauseTimer = 0;
          } else {
            c.angle = Math.atan2(partner.y - c.y, partner.x - c.x);
          }
        }

        // Keep stationary citizens solid against vehicles
        const resPaused = this.resolveHumanVehicleCollisions(c.x, c.y, 6.5);
        c.x = resPaused.x;
        c.y = resPaused.y;

        if (c.pauseTimer <= 0) {
          c.chatPartnerId = null;
          if (c.routine === 'WITNESS_CALL') c.routine = 'STROLLING';
          this.assignCitizenNextTarget(c, true);
        }
        continue;
      }

      // Near-miss dodge: jump clear if player's fast car barrels toward citizen
      if (this.player.inVehicleId && c.routine !== 'FLEEING' && !c.isHostile) {
        const pv = this.vehicles.find((v) => v.id === this.player.inVehicleId);
        if (pv && Math.hypot(pv.vx, pv.vy) > 140 && Math.hypot(c.x - pv.x, c.y - pv.y) < 92) {
          const away = Math.atan2(c.y - pv.y, c.x - pv.x);
          c.targetX = c.x + Math.cos(away) * 65;
          c.targetY = c.y + Math.sin(away) * 65;
          c.speed = 86;
          if (!c.speechBubble) {
            c.speechBubble = 'Watch the road!';
            c.speechTimer = 2.0;
          }
        }
      }

      c.waypointTimer -= dt;
      const dx = c.targetX - c.x;
      const dy = c.targetY - c.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 16 || c.waypointTimer <= 0) {
        if (c.routine === 'FLEEING') {
          c.routine = c.isPolice ? 'PATROLLING' : 'STROLLING';
          c.speed = 46;
        } else if (dist < 16 && Math.hypot(c.goalX - c.x, c.goalY - c.y) > 48 && !c.isPolice && !c.isHostile) {
          // Multi-step pathing: advance to next sidewalk block toward actual goal
          this.assignCitizenNextTarget(c, false);
          continue;
        } else if (dist < 16 && !c.isPolice && !c.isHostile) {
          // Arrived at destination — perform purposeful activity before heading onward
          if (c.routine === 'COFFEE_BREAK') {
            c.pauseTimer = 5 + Math.random() * 5;
            if (Math.random() < 0.35) {
              c.speechBubble = Math.random() < 0.5 ? 'Best espresso in town.' : 'Quick coffee break.';
              c.speechTimer = 3.5;
            }
            c.vx = 0;
            c.vy = 0;
            continue;
          } else if (c.routine === 'BEACH_RELAX') {
            c.pauseTimer = 7 + Math.random() * 6;
            c.angle = Math.PI; // face the sunset ocean waves
            if (Math.random() < 0.3) {
              c.speechBubble = 'Great ocean breeze today!';
              c.speechTimer = 3.5;
            }
            c.vx = 0;
            c.vy = 0;
            continue;
          } else if (c.routine === 'WINDOW_SHOPPING') {
            c.pauseTimer = 4 + Math.random() * 4;
            c.vx = 0;
            c.vy = 0;
            continue;
          } else if (c.routine === 'BENCH_REST') {
            c.pauseTimer = 5 + Math.random() * 6;
            c.vx = 0;
            c.vy = 0;
            continue;
          } else if (c.routine === 'TAXI_WAITING') {
            c.pauseTimer = 7 + Math.random() * 5;
            c.vx = 0;
            c.vy = 0;
            continue;
          } else if (c.routine === 'ZOO_KEEPER') {
            c.pauseTimer = 5 + Math.random() * 5;
            c.vx = 0;
            c.vy = 0;
            continue;
          } else if (c.routine === 'ZOO_PHOTO') {
            c.pauseTimer = 4 + Math.random() * 5;
            if (Math.random() < 0.35) {
              c.speechBubble = Math.random() < 0.5 ? 'Look at the lions!' : 'Amazing zoo photo!';
              c.speechTimer = 3.2;
            }
            c.vx = 0;
            c.vy = 0;
            continue;
          } else if (c.routine === 'PARK_CRICKET') {
            c.pauseTimer = 3.5 + Math.random() * 4;
            if (Math.random() < 0.3) {
              c.speechBubble = Math.random() < 0.5 ? 'Howzat! Clean bowled!' : 'Sixer over the park trees!';
              c.speechTimer = 3.0;
            }
            c.vx = 0;
            c.vy = 0;
            continue;
          } else if (c.routine === 'KIDS_PLAY') {
            c.pauseTimer = 1.5 + Math.random() * 2.5;
            c.vx = 0;
            c.vy = 0;
            continue;
          } else if (c.routine === 'PHONE_CALL') {
            c.pauseTimer = 5 + Math.random() * 4;
            if (Math.random() < 0.3) {
              c.speechBubble = 'Yeah, crossing Midtown now!';
              c.speechTimer = 3.0;
            }
            c.vx = 0;
            c.vy = 0;
            continue;
          } else if (Math.random() < 0.28) {
            // Check for a nearby citizen to have a street conversation with
            const partner = this.citizens.find(
              (other) =>
                other.id !== c.id &&
                other.alive &&
                !other.isPolice &&
                !other.isHostile &&
                other.routine !== 'FLEEING' &&
                other.routine !== 'CHATTING' &&
                other.pauseTimer <= 0 &&
                Math.hypot(other.x - c.x, other.y - c.y) < 38
            );
            if (partner) {
              const chatDur = 6 + Math.random() * 4;
              c.routine = 'CHATTING';
              partner.routine = 'CHATTING';
              c.chatPartnerId = partner.id;
              partner.chatPartnerId = c.id;
              c.pauseTimer = chatDur;
              partner.pauseTimer = chatDur;
              c.vx = 0;
              c.vy = 0;
              partner.vx = 0;
              partner.vy = 0;
              c.angle = Math.atan2(partner.y - c.y, partner.x - c.x);
              partner.angle = Math.atan2(c.y - partner.y, c.x - partner.x);
              const line = CHAT_LINES[Math.floor(Math.random() * CHAT_LINES.length)];
              c.speechBubble = line;
              c.speechTimer = 4;
              c.thought = `Chatting with ${partner.name} (${partner.occupation}).`;
              partner.thought = `Chatting with ${c.name} (${c.occupation}).`;
              continue;
            }
          }
        }
        this.assignCitizenNextTarget(c, true);
      } else {
        let moveScale = c.routine === 'TAXI_WAITING' && dist < 30 ? 0 : 1;

        // Curb traffic check: pause on sidewalk before stepping into roadway in front of fast traffic
        if (moveScale > 0 && c.routine !== 'FLEEING' && !c.isHostile) {
          const curModX = ((c.x % TILE_SIZE) + TILE_SIZE) % TILE_SIZE;
          const curModY = ((c.y % TILE_SIZE) + TILE_SIZE) % TILE_SIZE;
          const onRoadCenterX = curModX > 26 && curModX < TILE_SIZE - 26;
          const onRoadCenterY = curModY > 26 && curModY < TILE_SIZE - 26;
          if (!onRoadCenterX || !onRoadCenterY) {
            const stepX = c.x + (dx / dist) * 18;
            const stepY = c.y + (dy / dist) * 18;
            for (let vi = 0; vi < this.vehicles.length; vi++) {
              const veh = this.vehicles[vi];
              if (Math.hypot(veh.vx, veh.vy) > 40 && Math.hypot(veh.x - stepX, veh.y - stepY) < 75) {
                moveScale = 0;
                break;
              }
            }
          }
        }

        const vx = (dx / dist) * c.speed * moveScale;
        const vy = (dy / dist) * c.speed * moveScale;
        c.vx = vx;
        c.vy = vy;

        const nx = c.x + vx * dt;
        const ny = c.y + vy * dt;

        let blocked = false;
        if (!this.isPointBlockedByBuilding(nx, c.y, 6)) c.x = nx;
        else blocked = true;

        if (!this.isPointBlockedByBuilding(c.x, ny, 6)) c.y = ny;
        else blocked = true;

        if (blocked) {
          // Pick a fresh sidewalk-routed waypoint instead of bumping repeatedly into a wall
          this.assignCitizenNextTarget(c);
        }

        // Solid OBB collision against all vehicles (cars never pass through citizens)
        const resVeh = this.resolveHumanVehicleCollisions(c.x, c.y, 6.5, (v, spd) => {
          if (v.driverId !== 'PLAYER' && spd > 155 && c.hp > 0) {
            this.damageCitizen(c, 35, v.id);
          }
        });
        c.x = resVeh.x;
        c.y = resVeh.y;

        if (moveScale > 0) {
          c.angle = Math.atan2(dy, dx);
          c.walkCycle += dt * (c.speed > 75 ? 9.5 : 7);
        }
      }
    }

    // Human-vs-human separation among nearby living citizens
    for (let i = 0; i < this.citizens.length; i++) {
      const a = this.citizens[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.citizens.length; j++) {
        const b = this.citizens[j];
        if (!b.alive) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dSq = dx * dx + dy * dy;
        const minD = a.chatPartnerId === b.id ? 14 : 9.5;
        if (dSq > 0.001 && dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const overlap = (minD - d) * 0.5;
          const ux = dx / d;
          const uy = dy / d;
          if (!this.isPointBlockedByBuilding(a.x - ux * overlap, a.y - uy * overlap, 6)) {
            a.x -= ux * overlap;
            a.y -= uy * overlap;
          }
          if (!this.isPointBlockedByBuilding(b.x + ux * overlap, b.y + uy * overlap, 6)) {
            b.x += ux * overlap;
            b.y += uy * overlap;
          }
        }
      }
    }

    if (anyPoliceClose) {
      this.bustedHoldTimer += dt;
      if (this.bustedHoldTimer > 1.35) {
        this.screen = 'BUSTED';
      }
    } else if (!this.vehicles.some((v) => v.driverId === 'POLICE_CHASE' && Math.hypot(v.x - this.player.x, v.y - this.player.y) < 62)) {
      this.bustedHoldTimer = Math.max(0, this.bustedHoldTimer - dt * 2);
    }
  }

  private damageCitizen(c: Citizen, dmg: number, attackerId: string) {
    c.hp -= dmg;
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x: c.x,
        y: c.y,
        vx: (Math.random() - 0.5) * 90,
        vy: (Math.random() - 0.5) * 90,
        size: 3,
        color: '#ef4444',
        alpha: 0.9,
        life: 0.4,
        maxLife: 0.4,
      });
    }
    if (c.hp <= 0) {
      c.alive = false;
      c.respawnTimer = 28;
      this.map.pickups.push({
        id: this.uid('drop_cash'),
        kind: 'CASH',
        x: c.x,
        y: c.y,
        amount: 40 + Math.floor(Math.random() * 60),
        respawnTimer: 0,
        missionOnly: true,
      });
      if (attackerId === 'PLAYER') {
        this.player.score += 100 * this.player.multiplier;
        if (!c.isHostile) {
          this.addCrimeHeat(c.isPolice ? 120 : 55);
        } else if (this.activeMission?.def.id === 'm4_neon_hit') {
          this.activeMission.progress++;
        }
      }
    } else if (attackerId === 'PLAYER' && !c.isPolice && !c.isHostile) {
      c.routine = 'FLEEING';
      c.mood = 'Panicked';
      c.speed = 95;
      c.speechBubble = 'Help! Police!';
      c.speechTimer = 3;
      this.addCrimeHeat(35);
    }
  }

  private triggerExplosion(v: Vehicle) {
    v.exploding = false;
    v.wrecked = true;
    v.color = '#18181b';
    v.driverId = null;
    soundEngine.playExplosion();
    this.camera.shake = 12;

    if (this.player.inVehicleId === v.id) {
      this.player.inVehicleId = null;
      this.damagePlayer(95);
    }

    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 210;
      this.particles.push({
        x: v.x,
        y: v.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 6 + Math.random() * 10,
        color: i % 2 === 0 ? '#f97316' : '#facc15',
        alpha: 1,
        life: 0.75,
        maxLife: 0.75,
      });
    }

    this.addCrimeHeat(95);
    this.player.score += 450 * this.player.multiplier;
    this.scareCitizensNear(v.x, v.y, 350);
  }

  private damagePlayer(dmg: number) {
    if (this.player.isDying || this.screen !== 'PLAYING') return;
    if (this.player.armor > 0) {
      const absorbed = Math.min(this.player.armor, dmg * 0.7);
      this.player.armor -= absorbed;
      dmg -= absorbed;
    }
    this.player.hp = Math.max(0, this.player.hp - dmg);
    if (this.player.hp <= 0) {
      this.player.isDying = true;
      this.player.deathTimer = 1.65;
      this.player.vx = 0;
      this.player.vy = 0;
      this.activeInterior = null;
      if (this.player.inVehicleId) {
        const v = this.vehicles.find((veh) => veh.id === this.player.inVehicleId);
        if (v) v.driverId = null;
        this.player.inVehicleId = null;
      }
      if (this.player.inBoatId) {
        const b = this.boats.find((bt) => bt.id === this.player.inBoatId);
        if (b) b.driverId = null;
        this.player.inBoatId = null;
      }
      soundEngine.stopEngine();
      soundEngine.stopSiren();
      soundEngine.stopRadio();
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      let remove = p.life <= 0 || this.isPointBlockedByBuilding(p.x, p.y, 0);

      if (!remove && p.ownerId !== 'PLAYER') {
        const dP = Math.hypot(p.x - this.player.x, p.y - this.player.y);
        if (dP < 14) {
          this.damagePlayer(p.damage);
          remove = true;
        }
      }

      if (!remove) {
        for (const c of this.citizens) {
          if (!c.alive || c.id === p.ownerId) continue;
          if (Math.hypot(p.x - c.x, p.y - c.y) < 14) {
            this.damageCitizen(c, p.damage, p.ownerId);
            remove = true;
            break;
          }
        }
      }

      if (!remove) {
        for (const v of this.vehicles) {
          if (v.wrecked) continue;
          if (v.driverId === 'PLAYER' && p.ownerId === 'PLAYER') continue;
          if (Math.hypot(p.x - v.x, p.y - v.y) < v.width * 0.65) {
            v.hp -= p.damage * 0.65;
            remove = true;
            this.particles.push({
              x: p.x,
              y: p.y,
              vx: (Math.random() - 0.5) * 60,
              vy: (Math.random() - 0.5) * 60,
              size: 3,
              color: '#fef08a',
              alpha: 1,
              life: 0.2,
              maxLife: 0.2,
            });
            break;
          }
        }
      }

      if (remove) this.projectiles.splice(i, 1);
    }
  }

  private updatePickups(dt: number) {
    for (let i = this.map.pickups.length - 1; i >= 0; i--) {
      const pk = this.map.pickups[i];
      if (pk.respawnTimer > 0) {
        pk.respawnTimer -= dt;
        continue;
      }
      if (Math.hypot(pk.x - this.player.x, pk.y - this.player.y) < 28) {
        if (pk.kind === 'CASH') {
          this.player.money += pk.amount;
          this.player.score += pk.amount;
          soundEngine.playCash();
        } else if (pk.kind === 'HEALTH') {
          if (this.player.hp >= this.player.maxHp) continue;
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + pk.amount);
          soundEngine.playCash();
        } else if (pk.kind === 'ARMOR') {
          this.player.armor = Math.min(100, this.player.armor + pk.amount);
          soundEngine.playCash();
        } else if (pk.kind === 'AMMO_UZI') {
          this.player.ammo.UZI += pk.amount;
          this.player.weapon = 'UZI';
          soundEngine.playCash();
        } else if (pk.kind === 'AMMO_SHOTGUN') {
          this.player.ammo.SHOTGUN += pk.amount;
          this.player.weapon = 'SHOTGUN';
          soundEngine.playCash();
        } else if (pk.kind === 'BRIBE') {
          this.player.wantedLevel = Math.max(0, this.player.wantedLevel - 1);
          this.player.wantedHeat = this.player.wantedLevel * 85;
          soundEngine.playCash();
        } else if (pk.kind === 'BRIEFCASE') {
          if (this.activeMission?.def.id === 'm2_dock_shakedown') {
            this.activeMission.progress++;
            soundEngine.playCash();
            if (this.activeMission.progress >= 3) {
              this.addCrimeHeat(140);
            }
          }
        }

        if (pk.missionOnly) {
          this.map.pickups.splice(i, 1);
        } else {
          pk.respawnTimer = 45;
        }
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      pt.alpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  private updateMissionsAndTaxi(dt: number) {
    // Taxi job update
    if (this.taxiJob) {
      this.taxiJob.timeLeft -= dt;
      if (this.taxiJob.timeLeft <= 0) {
        this.showPager('TAXI FARE CANCELLED', 'Passenger got tired of waiting and hopped out.', 4);
        this.taxiJob = null;
      } else {
        const d = Math.hypot(this.taxiJob.destX - this.player.x, this.taxiJob.destY - this.player.y);
        if (d < 90 && this.player.inVehicleId) {
          const bonus = Math.round(this.taxiJob.timeLeft * 5);
          const total = this.taxiJob.fare + bonus;
          this.player.money += total;
          this.player.score += total * 2;
          this.player.stats.taxiFares++;
          soundEngine.playMissionComplete();
          this.showPager('TAXI DROP-OFF COMPLETE!', `Earned $${this.taxiJob.fare} + $${bonus} speed tip!`, 4.5);
          this.taxiJob = null;
          this.saveProgress();
        }
      }
    }

    // Main Payphone Mission progression
    if (!this.activeMission) return;
    this.activeMission.timeLeft -= dt;
    if (this.activeMission.timeLeft <= 0) {
      this.showPager('MISSION FAILED', 'Time ran out! Find a payphone to try again.', 5);
      this.activeMission = null;
      return;
    }

    const step = this.activeMission.def.steps[this.activeMission.stepIndex];
    if (!step) return;

    let advance = false;
    if (step.type === 'STEAL_VEHICLE') {
      const pv = this.vehicles.find((v) => v.id === this.player.inVehicleId);
      if (pv && pv.missionTag === step.requiredVehicleTag) {
        advance = true;
      }
    } else if (step.type === 'DELIVER_VEHICLE') {
      const pv = this.vehicles.find((v) => v.id === this.player.inVehicleId);
      if (pv && pv.missionTag === step.requiredVehicleTag && step.targetX && step.targetY) {
        if (Math.hypot(pv.x - step.targetX, pv.y - step.targetY) < (step.radius || 95)) {
          pv.missionTag = undefined;
          advance = true;
        }
      }
    } else if (step.type === 'COLLECT_PICKUPS' || step.type === 'ELIMINATE_TARGETS') {
      if (this.activeMission.progress >= (step.requiredCount || 1)) {
        advance = true;
      }
    } else if (step.type === 'LOSE_WANTED') {
      if (this.player.wantedLevel === 0) {
        advance = true;
      }
    } else if (step.type === 'GOTO' && step.targetX && step.targetY) {
      if (Math.hypot(this.player.x - step.targetX, this.player.y - step.targetY) < (step.radius || 95)) {
        if (this.activeMission.def.id === 'm5_midnight_heist' && this.activeMission.stepIndex === 0) {
          this.addCrimeHeat(280);
        }
        advance = true;
      }
    }

    if (advance) {
      this.activeMission.stepIndex++;
      this.activeMission.progress = 0;
      if (this.activeMission.stepIndex >= this.activeMission.def.steps.length) {
        const reward = this.activeMission.def.reward;
        this.player.money += reward;
        this.player.score += reward * 3;
        this.player.multiplier = Math.min(5, this.player.multiplier + 1);
        this.player.stats.missionsCompleted++;
        if (!this.completedMissionIds.includes(this.activeMission.def.id)) {
          this.completedMissionIds.push(this.activeMission.def.id);
        }
        const phone = this.map.payphones.find((p) => MISSIONS[p.missionIndex]?.id === this.activeMission?.def.id);
        if (phone) phone.ringing = false;

        soundEngine.playMissionComplete();
        this.showPager(`MISSION PASSED! +$${reward.toLocaleString()}`, `${this.activeMission.def.title} cleared · Multiplier x${this.player.multiplier}`, 6);
        this.activeMission = null;
        this.saveProgress();
      } else {
        const nextStep = this.activeMission.def.steps[this.activeMission.stepIndex];
        this.showPager('OBJECTIVE UPDATED', nextStep.description, 5);
      }
    }
  }

  private updateWantedDecay(dt: number) {
    if (this.player.wantedLevel <= 0) return;
    if (this.player.wantedDecayTimer > 0) {
      this.player.wantedDecayTimer -= dt;
      return;
    }
    this.player.wantedHeat = Math.max(0, this.player.wantedHeat - dt * 16);
    this.player.wantedLevel = Math.min(5, Math.ceil(this.player.wantedHeat / 95));
  }

  private updateWeather(dt: number) {
    this.weather.timer -= dt;
    if (this.weather.timer <= 0) {
      if (this.weather.kind === 'CLEAR') {
        this.weather.kind = 'RAIN';
        this.weather.timer = 26 + Math.random() * 18;
        this.weather.nextLightningIn = 4 + Math.random() * 6;
      } else {
        this.weather.kind = 'CLEAR';
        this.weather.timer = 45 + Math.random() * 25;
      }
    }
    const targetInt = this.weather.kind === 'RAIN' ? 1 : 0;
    this.weather.intensity += (targetInt - this.weather.intensity) * Math.min(1, dt * 0.8);
    if (this.weather.lightningFlash > 0) {
      this.weather.lightningFlash = Math.max(0, this.weather.lightningFlash - dt * 2.8);
    }
    if (this.weather.kind === 'RAIN') {
      this.weather.nextLightningIn -= dt;
      if (this.weather.nextLightningIn <= 0) {
        this.weather.lightningFlash = 1.0;
        this.weather.nextLightningIn = 7 + Math.random() * 10;
        soundEngine.playLightningThunder();
      }
    }
  }

  private updateSkyLife(dt: number) {
    // 1. Update 2 high-altitude passenger airliners
    for (const p of this.skyPlanes) {
      p.x += Math.cos(p.angle) * p.speed * dt;
      p.y += Math.sin(p.angle) * p.speed * dt;
      const pad = 12 * TILE_SIZE;
      if (p.x < -pad) p.x = WORLD_SIZE + pad;
      if (p.x > WORLD_SIZE + pad) p.x = -pad;
      if (p.y < -pad) p.y = WORLD_SIZE + pad;
      if (p.y > WORLD_SIZE + pad) p.y = -pad;
      p.contrailTimer -= dt;
      if (p.contrailTimer <= 0 && Math.hypot(p.x - this.player.x, p.y - this.player.y) < 1800) {
        p.contrailTimer = 11;
        soundEngine.playJetFlyby();
      }
    }

    // 2. Update 1 low-altitude Downtown & Harbor patrol Helicopter
    const h = this.helicopter;
    h.patrolPhase += dt * 0.14;
    const tx = 14.5 * TILE_SIZE + Math.cos(h.patrolPhase) * 850;
    const ty = 11.0 * TILE_SIZE + Math.sin(h.patrolPhase * 1.4) * 620;
    const dx = tx - h.x;
    const dy = ty - h.y;
    const targetA = Math.atan2(dy, dx);
    const diff = Math.atan2(Math.sin(targetA - h.angle), Math.cos(targetA - h.angle));
    h.angle += diff * Math.min(1, dt * 2.4);
    h.x += dx * Math.min(1, dt * 0.85);
    h.y += dy * Math.min(1, dt * 0.85);
    h.z = 34 + Math.sin(this.timeSec * 0.9) * 2.2;
    h.rotorPhase += dt * 28;
    h.searchAngle += dt * 1.1;

    // 3. Update 42 Birds (perch, flock fly, flee when player approaches)
    let birdSoundPlayed = false;
    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];
      const distPlayer = Math.hypot(b.x - this.player.x, b.y - this.player.y);
      const lowPlayer = this.player.z < 5 && !this.player.inVehicleId;

      if (b.state === 'PERCHED') {
        b.wingPhase = 0;
        b.perchTimer -= dt;
        // Startle & fly away when player walks near
        if ((lowPlayer && distPlayer < 95) || b.perchTimer <= 0) {
          b.state = 'FLYING';
          b.vz = 3.8 + Math.random() * 2.4;
          const away = Math.atan2(b.y - this.player.y, b.x - this.player.x) + (Math.random() - 0.5) * 1.1;
          const spd = b.species === 'EAGLE' ? 145 : b.species === 'SEAGULL' ? 125 : 105;
          b.vx = Math.cos(away) * spd;
          b.vy = Math.sin(away) * spd;
          b.angle = away;
          if (!birdSoundPlayed && distPlayer < 240) {
            soundEngine.playBirdChirp(b.species);
            birdSoundPlayed = true;
          }
        }
      } else {
        b.wingPhase += dt * (b.species === 'EAGLE' ? 7.5 : 14.0);
        const cruiseAlt = b.species === 'EAGLE' ? 32 : b.species === 'SEAGULL' ? 15 : 12;
        const targetAlt = b.homeZ > 4 ? b.homeZ : cruiseAlt;
        b.z += (targetAlt - b.z) * Math.min(1, dt * 1.5);

        // Gentle circular flocking around home zone
        const toHomeX = b.homeX - b.x;
        const toHomeY = b.homeY - b.y;
        const distHome = Math.hypot(toHomeX, toHomeY);
        const spd = b.species === 'EAGLE' ? 145 : b.species === 'SEAGULL' ? 118 : 96;
        const orbitAngle = Math.atan2(toHomeY, toHomeX) + (distHome > 240 ? 0.35 : 1.35);
        b.angle += Math.atan2(Math.sin(orbitAngle - b.angle), Math.cos(orbitAngle - b.angle)) * Math.min(1, dt * 2.2);
        b.vx = Math.cos(b.angle) * spd;
        b.vy = Math.sin(b.angle) * spd;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Occasional perched rest for pigeons & seagulls when player isn't right under them
        if (b.species !== 'EAGLE' && distHome < 32 && distPlayer > 140 && Math.random() < dt * 0.22) {
          b.state = 'PERCHED';
          b.x = b.homeX;
          b.y = b.homeY;
          b.z = b.homeZ;
          b.vx = 0;
          b.vy = 0;
          b.perchTimer = 5 + Math.random() * 9;
        }
        if (!birdSoundPlayed && distPlayer < 180 && Math.random() < dt * 0.08) {
          soundEngine.playBirdChirp(b.species);
          birdSoundPlayed = true;
        }
      }
    }
  }

  private updateAnimals(dt: number) {
    const playerSpeed = Math.hypot(this.player.vx, this.player.vy);
    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (a.riddenByPlayer) continue;

      if (a.fedTimer > 0) a.fedTimer = Math.max(0, a.fedTimer - dt);
      if (a.soundCooldown > 0) a.soundCooldown -= dt;
      if (a.fleeTimer && a.fleeTimer > 0) a.fleeTimer = Math.max(0, a.fleeTimer - dt);

      const distP = Math.hypot(a.x - this.player.x, a.y - this.player.y);
      if (a.soundCooldown <= 0 && distP < 210 && Math.random() < 0.25) {
        soundEngine.playAnimalSound(a.kind);
        a.soundCooldown = 7 + Math.random() * 10;
      }

      // Stray Cats run away if player runs/drives near
      if (a.kind === 'CAT' && !a.enclosureId && distP < 95 && playerSpeed > 95) {
        const away = Math.atan2(a.y - this.player.y, a.x - this.player.x);
        a.targetX = a.x + Math.cos(away) * 140;
        a.targetY = a.y + Math.sin(away) * 140;
        a.fleeTimer = 3.0;
        a.waitTimer = 0;
        a.z = 0;
        a.sitOnWall = false;
      }

      // Stray Dogs following player if petted
      if (a.kind === 'DOG' && a.followingPlayer) {
        const followDist = 34;
        if (distP > followDist) {
          const ang = Math.atan2(this.player.y - a.y, this.player.x - a.x);
          const spd = distP > 140 ? 155 : 92;
          a.angle = ang;
          a.speed = spd;
          a.x += Math.cos(ang) * spd * dt;
          a.y += Math.sin(ang) * spd * dt;
          a.walkPhase += dt * 11;
        } else {
          a.speed = 0;
        }
        continue;
      }

      if (a.sitOnWall && (!a.fleeTimer || a.fleeTimer <= 0)) {
        a.speed = 0;
        continue;
      }

      if (a.waitTimer > 0 && a.fedTimer <= 0 && (!a.fleeTimer || a.fleeTimer <= 0)) {
        a.waitTimer -= dt;
        a.speed = 0;
        if (a.kind === 'MONKEY') {
          // Monkeys jump playfully inside their canopy area
          a.z = Math.abs(Math.sin(this.timeSec * 4.5 + i)) * 1.1;
        }
        continue;
      }

      const dx = a.targetX - a.x;
      const dy = a.targetY - a.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 10) {
        // Pick next target within enclosure or home radius
        const enc = a.enclosureId ? this.map.zooEnclosures.find((e) => e.id === a.enclosureId) : null;
        if (enc) {
          a.targetX = enc.x1 + 14 + Math.random() * Math.max(10, enc.x2 - enc.x1 - 28);
          a.targetY = enc.y1 + 14 + Math.random() * Math.max(10, enc.y2 - enc.y1 - 28);
        } else {
          const ang = Math.random() * Math.PI * 2;
          const r = Math.random() * a.roamRadius;
          a.targetX = a.homeX + Math.cos(ang) * r;
          a.targetY = a.homeY + Math.sin(ang) * r;
        }
        a.waitTimer = a.fedTimer > 0 ? 0.5 : 1.5 + Math.random() * 3.5;
        a.speed = 0;
      } else {
        const baseSpd =
          a.kind === 'ELEPHANT' || a.kind === 'GIRAFFE' || a.kind === 'COW'
            ? 24
            : a.kind === 'SNAKE'
              ? 20
              : a.kind === 'MONKEY'
                ? 48
                : a.fleeTimer && a.fleeTimer > 0
                  ? 120
                  : 36;
        a.speed = baseSpd;
        const targetA = Math.atan2(dy, dx);
        a.angle += Math.atan2(Math.sin(targetA - a.angle), Math.cos(targetA - a.angle)) * Math.min(1, dt * 6);
        const nx = a.x + Math.cos(a.angle) * baseSpd * dt;
        const ny = a.y + Math.sin(a.angle) * baseSpd * dt;
        if (a.enclosureId) {
          const enc = this.map.zooEnclosures.find((e) => e.id === a.enclosureId);
          if (enc) {
            a.x = Math.max(enc.x1 + 10, Math.min(enc.x2 - 10, nx));
            a.y = Math.max(enc.y1 + 10, Math.min(enc.y2 - 10, ny));
          }
        } else if (!this.isPointBlockedByBuilding(nx, ny, 5)) {
          a.x = nx;
          a.y = ny;
        } else {
          a.targetX = a.homeX;
          a.targetY = a.homeY;
        }
        a.walkPhase += dt * (baseSpd * 0.22);
        if (a.kind === 'MONKEY') {
          a.z = Math.abs(Math.sin(a.walkPhase)) * 0.9;
        }
      }
    }
  }

  private updateFish(dt: number) {
    for (let i = 0; i < this.fish.length; i++) {
      const f = this.fish[i];
      f.phase += f.speed * dt;
      const nx = f.centerX + Math.cos(f.phase) * f.radius;
      const ny = f.centerY + Math.sin(f.phase * 1.15) * f.radius * 0.72;
      f.angle = Math.atan2(ny - f.y, nx - f.x);
      f.x = nx;
      f.y = ny;
    }
  }

  private updateCamera(dt: number) {
    if (this.camera.orbitCooldown > 0) {
      this.camera.orbitCooldown = Math.max(0, this.camera.orbitCooldown - dt);
    }
    let targetZoom = 1.05;
    let leadX = 0;
    let leadY = 0;

    if (this.player.inVehicleId) {
      const v = this.vehicles.find((veh) => veh.id === this.player.inVehicleId);
      if (v) {
        const spd = Math.hypot(v.vx, v.vy);
        targetZoom = v.kind === 'SMALL_PLANE' ? 0.56 : Math.max(0.62, 0.98 - (spd / 540) * 0.36);
        leadX = v.vx * 0.22;
        leadY = v.vy * 0.22;
      }
    } else if (this.player.ridingHorseId) {
      targetZoom = 0.88;
    }

    this.camera.zoom += (targetZoom - this.camera.zoom) * Math.min(1, dt * 3.5);
    this.camera.x += (this.player.x + leadX - this.camera.x) * Math.min(1, dt * 8);
    this.camera.y += (this.player.y + leadY - this.camera.y) * Math.min(1, dt * 8);
    if (this.camera.shake > 0) {
      this.camera.shake = Math.max(0, this.camera.shake - dt * 22);
    }
  }

  private updatePromptsAndSounds() {
    this.nearPrompt = null;
    if (this.player.isDying) return;

    if (this.cricket?.active) {
      this.nearPrompt = `CRICKET: ${this.cricket.runs}/${this.cricket.wickets} (${this.cricket.ballsBowled}/${this.cricket.maxBalls}) · A/D Aim · SPACE/Click Bat · E Exit`;
      return;
    }
    if (this.golf?.active) {
      this.nearPrompt = `GOLF: Stroke ${this.golf.strokes} (Par ${this.golf.par}) · ${this.golf.distanceYards} yds · A/D Aim · SPACE/Click Swing · E Exit`;
      return;
    }

    if (this.activeInterior) {
      if (this.nearInteriorSpotId) {
        const sp = this.activeInterior.spots.find((s) => s.id === this.nearInteriorSpotId);
        if (sp) {
          this.nearPrompt = sp.price
            ? `Press E: ${sp.label} ($${sp.price})`
            : `Press E: ${sp.label}`;
        }
      }
      return;
    }

    if (!this.player.inVehicleId && !this.player.inBoatId && !this.player.ridingHorseId) {
      const ca = this.map.cricketArena;
      if (Math.hypot(this.player.x - ca.centerX, this.player.y - ca.centerY) < 260) {
        this.nearPrompt = 'Press E to Play 3D Cricket Match (Apex Stadium)';
      }
      const gc = this.map.golfCourse;
      if (!this.nearPrompt && Math.hypot(this.player.x - gc.teeX, this.player.y - gc.teeY) < 150) {
        this.nearPrompt = 'Press E to Play 3D Golf (Emerald Links Par 4)';
      }
      const nearPlace = this.getNearbyOpenPlace();
      if (!this.nearPrompt && nearPlace) {
        this.nearPrompt = nearPlace.kind === 'HOUSE'
          ? `Press E to enter ${nearPlace.name} (HOME)`
          : nearPlace.kind === 'PUB'
            ? `Press E to enter ${nearPlace.name} (21+ PUB)`
            : `Press E to enter ${nearPlace.name} (OPEN 24/7)`;
      }
      if (!this.nearPrompt) {
        for (const enc of this.map.zooEnclosures) {
          if (Math.hypot(enc.feedX - this.player.x, enc.feedY - this.player.y) < 68) {
            this.nearPrompt = `Press E to Feed Animals (${enc.name})`;
            break;
          }
        }
      }
      if (!this.nearPrompt) {
        const nearHorse = this.animals.find(
          (a) => a.kind === 'HORSE' && !a.riddenByPlayer && Math.hypot(a.x - this.player.x, a.y - this.player.y) < 62
        );
        const nearDog = this.animals.find(
          (a) => a.kind === 'DOG' && !a.enclosureId && Math.hypot(a.x - this.player.x, a.y - this.player.y) < 62
        );
        if (nearHorse) {
          this.nearPrompt = `Press E to Ride ${nearHorse.name}`;
        } else if (nearDog) {
          this.nearPrompt = nearDog.followingPlayer
            ? `Press E to Tell ${nearDog.name} to Stay`
            : `Press E to Pet ${nearDog.name} (Follows You)`;
        }
      }
      if (!this.nearPrompt) {
        for (const phone of this.map.payphones) {
          if (Math.hypot(phone.x - this.player.x, phone.y - this.player.y) < 140) {
            if (phone.ringing && this.phoneRingCooldown <= 0 && !this.activeMission) {
              soundEngine.playPhoneRing();
              this.phoneRingCooldown = 2.4;
            }
            if (Math.hypot(phone.x - this.player.x, phone.y - this.player.y) < 58 && !this.activeMission) {
              const m = MISSIONS[phone.missionIndex];
              this.nearPrompt = `Press E to answer Payphone (${m?.title || 'Mission'})`;
            }
          }
        }
      }
      if (!this.nearPrompt) {
        const nearBoat = this.boats.find(
          (bt) => bt.kind !== 'CARGO_SHIP' && Math.hypot(bt.x - this.player.x, bt.y - this.player.y) < 145
        );
        const nearVeh = this.vehicles.find(
          (v) => !v.wrecked && Math.hypot(v.x - this.player.x, v.y - this.player.y) < (v.kind === 'SMALL_PLANE' ? 95 : 65)
        );
        if (nearBoat && (!nearVeh || Math.hypot(nearBoat.x - this.player.x, nearBoat.y - this.player.y) < 135)) {
          this.nearPrompt = `Press E to drive ${nearBoat.name}`;
        } else if (nearVeh) {
          const cat = VEHICLE_SPECS[nearVeh.kind].category;
          const verb = cat === 'PLANE' ? 'fly' : cat === 'CAR' ? 'drive' : 'ride';
          this.nearPrompt = `Press E to ${verb} ${nearVeh.name}`;
        } else if (this.player.isSwimming) {
          this.nearPrompt = 'Swimming · Shift Swim Faster · Reach Beach/Pier or Boat (E)';
        }
      }
    } else if (this.player.ridingHorseId) {
      this.nearPrompt = 'Horse Riding · W A S D Move · Shift Gallop · Space Jump · E/F Dismount';
    } else if (this.player.inBoatId) {
      const pb = this.boats.find((bt) => bt.id === this.player.inBoatId);
      if (pb) {
        soundEngine.updateEngine(true, Math.abs(pb.speed) / BOAT_SPECS[pb.kind].maxSpeed, 'NORMAL');
        soundEngine.updateSiren(false, this.timeSec);
      }
    } else {
      const pv = this.vehicles.find((v) => v.id === this.player.inVehicleId);
      if (pv) {
        const pvSpec = VEHICLE_SPECS[pv.kind];
        soundEngine.updateEngine(true, Math.hypot(pv.vx, pv.vy) / pvSpec.maxSpeed, pvSpec.soundProfile);
        soundEngine.updateSiren(pv.sirenOn, this.timeSec);
        if (pvSpec.category === 'PLANE') {
          this.nearPrompt = `SKYHAWK · Alt ${Math.round(pv.z)}m · W/S Thrust · A/D Turn · SPACE Up · SHIFT Down · E Exit`;
        } else if (pv.kind === 'TAXI' && !this.taxiJob) {
          const nearWaiting = this.citizens.find(
            (c) => c.alive && !c.isPolice && Math.hypot(c.x - pv.x, c.y - pv.y) < 110
          );
          if (nearWaiting) {
            this.nearPrompt = `Press E to pick up ${nearWaiting.name} (Taxi Fare)`;
          }
        }
      }
    }

    if (this.phoneRingCooldown > 0) this.phoneRingCooldown -= 0.016;
  }

  public isNightTime(): boolean {
    const h = this.gameClockMinutes / 60;
    return h >= 19.5 || h < 6.0;
  }

  public getTimeOfDayString(): string {
    const total = Math.floor(this.gameClockMinutes);
    const hh = Math.floor(total / 60) % 24;
    const mm = total % 60;
    return `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`;
  }

  public getHudSnapshot(): HudSnapshot {
    const pv = this.player.inVehicleId
      ? this.vehicles.find((v) => v.id === this.player.inVehicleId) || null
      : null;
    const pb = this.player.inBoatId
      ? this.boats.find((bt) => bt.id === this.player.inBoatId) || null
      : null;
    const ridingHorse = this.player.ridingHorseId
      ? this.animals.find((a) => a.id === this.player.ridingHorseId) || null
      : null;
    const pvSpec = pv ? VEHICLE_SPECS[pv.kind] : null;
    const charDef = getCharacterDef(this.player.characterId);

    const inspected = this.inspectedCitizenId
      ? this.citizens.find((c) => c.id === this.inspectedCitizenId && c.alive) || null
      : null;

    return {
      screen: this.screen,
      money: this.player.money,
      score: this.player.score,
      multiplier: this.player.multiplier,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      armor: Math.ceil(this.player.armor),
      isSwimming: this.player.isSwimming,
      swimStamina: Math.round(this.player.swimStamina),
      isDying: this.player.isDying,
      outfitName: OUTFIT_NAMES[this.player.outfitIndex % OUTFIT_NAMES.length],
      characterId: charDef.id,
      characterName: charDef.name,
      characterUniverse: charDef.universe,
      powersEnabled: this.player.powersEnabled,
      activePowerKind: this.getActivePowerKind(),
      canFly: this.canPlayerFly(),
      isFlying: this.player.isFlying,
      powerCooldown: this.player.powerCooldown,
      powerOverride: this.player.powerOverride,
      allFlightEnabled: this.player.allFlightEnabled,
      wantedLevel: this.player.wantedLevel,
      weapon: this.player.weapon,
      ammo: this.player.ammo[this.player.weapon],
      inVehicleName: pv ? pv.name : pb ? pb.name : null,
      inVehicleHp: pv ? Math.ceil(pv.hp) : pb ? 100 : 0,
      inVehicleMaxHp: pv ? pv.maxHp : pb ? 100 : 1,
      vehicleCategory: pvSpec ? pvSpec.category : null,
      isBicycle: pv?.kind === 'BICYCLE',
      isPlane: pvSpec?.category === 'PLANE',
      planeAltitudeM: pvSpec?.category === 'PLANE' && pv ? Math.round(pv.z) : 0,
      ridingHorseName: ridingHorse ? ridingHorse.name : null,
      speedMph: pv
        ? Math.round(Math.hypot(pv.vx, pv.vy) * 0.24)
        : pb
          ? Math.round(Math.abs(pb.speed) * 0.22)
          : ridingHorse
            ? Math.round(Math.abs(ridingHorse.speed) * 0.16)
            : 0,
      isTaxi: pv?.kind === 'TAXI',
      isPolice: Boolean(pvSpec?.hasSiren) || pb?.kind === 'PATROL_BOAT',
      sirenOn: Boolean(pv?.sirenOn),
      weatherKind: this.weather.kind,
      district: getDistrictAtWorld(this.player.x, this.player.y),
      timeOfDayStr: this.getTimeOfDayString(),
      timeNormalized: this.gameClockMinutes / (24 * 60),
      radioStation: soundEngine.currentStation,
      muted: soundEngine.isMuted(),
      pagerMessage: this.pagerMessage,
      pagerSubtext: this.pagerSubtext,
      pagerTimer: this.pagerTimer,
      activeMission: this.activeMission ? { ...this.activeMission } : null,
      taxiJob: this.taxiJob ? { ...this.taxiJob } : null,
      inspectedCitizen: inspected ? { ...inspected } : null,
      customWaypoint: this.customWaypoint,
      nearPrompt: this.nearPrompt,
      activeInterior: this.activeInterior
        ? {
            name: this.activeInterior.name,
            kind: this.activeInterior.kind,
            nearSpotId: this.nearInteriorSpotId,
            spots: this.activeInterior.spots,
          }
        : null,
      cricket: this.cricket ? { ...this.cricket } : null,
      golf: this.golf ? { ...this.golf } : null,
      completedMissionIds: [...this.completedMissionIds],
      playerX: this.player.x,
      playerY: this.player.y,
      stats: { ...this.player.stats },
    };
  }
}
