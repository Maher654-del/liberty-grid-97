export type PowerKind =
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

export type CharacterUniverse = 'MARVEL' | 'DC' | 'LIBERTY';

export interface CharacterDef {
  id: string;
  name: string;
  universe: CharacterUniverse;
  role: string;
  bio: string;
  suitColor: string;
  accentColor: string;
  pantsColor: string;
  skinColor: string;
  hairColor: string;
  hairStyle: 'SHORT' | 'LONG' | 'PONYTAIL' | 'BALD' | 'HELMET' | 'HOOD' | 'SPIKY';
  outfitStyle: 'JACKET' | 'SUIT' | 'HOODIE' | 'TANK' | 'HERO_SUIT' | 'SWIMWEAR';
  hasCape?: boolean;
  capeColor?: string;
  helmetVisorColor?: string;
  chestEmblem?: 'NONE' | 'ARC_REACTOR' | 'SHIELD_S' | 'BAT' | 'STAR' | 'BOLT' | 'SPIDER' | 'LANTERN' | 'SKULL' | 'MYSTIC';
  chestGlowColor?: string;
  eyeGlowColor?: string;
  hammerProp?: boolean;
  heightScale?: number;
  bulkScale?: number;
  defaultPower: PowerKind;
  canFly: boolean;
}

export const POWER_LABELS: Record<PowerKind, { label: string; short: string; desc: string }> = {
  NONE: { label: 'Street Brawler', short: 'Brawl', desc: 'Standard GTA street fighting' },
  SUPER_PUNCH: { label: 'Super Punch', short: 'S.Punch', desc: 'Sonic punch that launches cars' },
  SUPER_KICK: { label: 'Super Kick', short: 'S.Kick', desc: 'Roundhouse shockwave kick' },
  REPULSOR: { label: 'Repulsor & Unibeam', short: 'Repulsor', desc: 'Dual cyan hand beams + chest blast' },
  MJOLNIR_LIGHTNING: { label: 'Mjolnir & Thunder', short: 'Mjolnir', desc: 'Thrown hammer + sky lightning' },
  HEAT_VISION: { label: 'Heat Vision', short: 'Heat Eye', desc: 'Twin crimson laser eye beams' },
  SPEEDSTER: { label: 'Speedforce Dash', short: 'Speed', desc: 'Lightning trail supersonic dash' },
  SEISMIC_SLAM: { label: 'Seismic Smash', short: 'Smash', desc: 'Earth-shattering shockwave slam' },
  ARCANE_BLAST: { label: 'Energy Projection', short: 'Energy', desc: 'Mystic / Lantern energy bolts' },
  SHIELD_WEB: { label: 'Tactical Throw', short: 'Ricochet', desc: 'High-impact kinetic energy throw' },
};

const M = (
  id: string,
  name: string,
  role: string,
  suitColor: string,
  accentColor: string,
  pantsColor: string,
  skinColor: string,
  hairColor: string,
  hairStyle: CharacterDef['hairStyle'],
  defaultPower: PowerKind,
  canFly: boolean,
  extra: Partial<CharacterDef> = {},
): CharacterDef => ({
  id,
  name,
  universe: 'MARVEL',
  role,
  bio: `${name} — ${role}`,
  suitColor,
  accentColor,
  pantsColor,
  skinColor,
  hairColor,
  hairStyle,
  outfitStyle: 'HERO_SUIT',
  defaultPower,
  canFly,
  ...extra,
});

const D = (
  id: string,
  name: string,
  role: string,
  suitColor: string,
  accentColor: string,
  pantsColor: string,
  skinColor: string,
  hairColor: string,
  hairStyle: CharacterDef['hairStyle'],
  defaultPower: PowerKind,
  canFly: boolean,
  extra: Partial<CharacterDef> = {},
): CharacterDef => ({
  id,
  name,
  universe: 'DC',
  role,
  bio: `${name} — ${role}`,
  suitColor,
  accentColor,
  pantsColor,
  skinColor,
  hairColor,
  hairStyle,
  outfitStyle: 'HERO_SUIT',
  defaultPower,
  canFly,
  ...extra,
});

export const CHARACTER_ROSTER: CharacterDef[] = [
  // ======================== LIBERTY ORIGINALS (6) ========================
  {
    id: 'liberty_classic',
    name: 'Tommy Vance',
    universe: 'LIBERTY',
    role: 'Liberty Street Original',
    bio: 'Classic realistic black leather jacket, blue jeans & sneakers.',
    suitColor: '#1a1c21',
    accentColor: '#374151',
    pantsColor: '#254166',
    skinColor: '#cfa17c',
    hairColor: '#1f1814',
    hairStyle: 'SHORT',
    outfitStyle: 'JACKET',
    defaultPower: 'SUPER_PUNCH',
    canFly: false,
  },
  {
    id: 'liberty_heroine',
    name: 'Elena Cross',
    universe: 'LIBERTY',
    role: 'Tactical Specialist',
    bio: 'Armored street operator from Downtown Liberty Grid.',
    suitColor: '#d1d5db',
    accentColor: '#38bdf8',
    pantsColor: '#1e2430',
    skinColor: '#e0b394',
    hairColor: '#a84426',
    hairStyle: 'LONG',
    outfitStyle: 'HERO_SUIT',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#38bdf8',
    defaultPower: 'SUPER_KICK',
    canFly: false,
  },
  {
    id: 'liberty_lifeguard',
    name: 'Kai Shoreline',
    universe: 'LIBERTY',
    role: 'Sunset Beach Guard',
    bio: 'Sun-tanned coastal surfer & ocean rescue champion.',
    suitColor: '#dc2626',
    accentColor: '#facc15',
    pantsColor: '#ef4444',
    skinColor: '#c78c5d',
    hairColor: '#eab308',
    hairStyle: 'SPIKY',
    outfitStyle: 'SWIMWEAR',
    defaultPower: 'SUPER_KICK',
    canFly: false,
  },
  {
    id: 'liberty_racer',
    name: 'Apex Stig',
    universe: 'LIBERTY',
    role: 'Grand Prix Driver',
    bio: 'Apex Island champion wearing full aerodynamic racing helmet.',
    suitColor: '#f8fafc',
    accentColor: '#ef4444',
    pantsColor: '#e2e8f0',
    skinColor: '#d9ad8b',
    hairColor: '#111827',
    hairStyle: 'HELMET',
    helmetVisorColor: '#0ea5e9',
    outfitStyle: 'HERO_SUIT',
    defaultPower: 'SPEEDSTER',
    canFly: false,
  },
  {
    id: 'liberty_cyber',
    name: 'Neon Ronin',
    universe: 'LIBERTY',
    role: 'Cyber Mercenary',
    bio: 'Futuristic glowing visor mercenary built for hypercar runs.',
    suitColor: '#0f172a',
    accentColor: '#22d3ee',
    pantsColor: '#111827',
    skinColor: '#cfa17c',
    hairColor: '#06b6d4',
    hairStyle: 'HELMET',
    helmetVisorColor: '#22d3ee',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#22d3ee',
    outfitStyle: 'HERO_SUIT',
    defaultPower: 'REPULSOR',
    canFly: true,
  },
  {
    id: 'liberty_brawler',
    name: 'Bruno Steel',
    universe: 'LIBERTY',
    role: 'Underground Heavyweight',
    bio: 'Harbor dockyard powerhouse with devastating fists.',
    suitColor: '#3b2f2f',
    accentColor: '#f59e0b',
    pantsColor: '#1f2937',
    skinColor: '#8d5534',
    hairColor: '#111111',
    hairStyle: 'BALD',
    outfitStyle: 'TANK',
    bulkScale: 1.15,
    heightScale: 1.05,
    defaultPower: 'SEISMIC_SLAM',
    canFly: false,
  },

  // ======================== MARVEL UNIVERSE (58) ========================
  M('iron_man', 'Iron Man (Mk 85)', 'Armored Genius', '#b91c1c', '#facc15', '#991b1b', '#e0b394', '#1f1814', 'HELMET', 'REPULSOR', true, {
    helmetVisorColor: '#38bdf8',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#38bdf8',
    eyeGlowColor: '#7dd3fc',
  }),
  M('thor', 'Thor Odinson', 'God of Thunder', '#1e293b', '#94a3b8', '#1e293b', '#e8be9e', '#eab308', 'LONG', 'MJOLNIR_LIGHTNING', true, {
    hasCape: true,
    capeColor: '#b91c1c',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#60a5fa',
    eyeGlowColor: '#93c5fd',
    hammerProp: true,
    bulkScale: 1.08,
  }),
  M('spider_man', 'Spider-Man', 'Web-Slinger', '#dc2626', '#1d4ed8', '#1d4ed8', '#e0b394', '#3b2618', 'HELMET', 'SHIELD_WEB', false, {
    helmetVisorColor: '#f8fafc',
    chestEmblem: 'SPIDER',
  }),
  M('captain_america', 'Captain America', 'First Avenger', '#1d4ed8', '#dc2626', '#1e3a8a', '#e2b695', '#d9a441', 'HELMET', 'SHIELD_WEB', false, {
    helmetVisorColor: '#e2b695',
    chestEmblem: 'STAR',
    chestGlowColor: '#f8fafc',
  }),
  M('hulk', 'The Hulk', 'Gamma Titan', '#15803d', '#4c1d95', '#581c87', '#22c55e', '#14532d', 'SPIKY', 'SEISMIC_SLAM', false, {
    outfitStyle: 'TANK',
    bulkScale: 1.38,
    heightScale: 1.18,
  }),
  M('black_widow', 'Black Widow', 'Master Spy', '#111827', '#ef4444', '#0f172a', '#e8be9e', '#b91c1c', 'LONG', 'SUPER_KICK', false),
  M('doctor_strange', 'Doctor Strange', 'Sorcerer Supreme', '#1e3a8a', '#f59e0b', '#0f172a', '#dfc0a3', '#1f2937', 'SHORT', 'ARCANE_BLAST', true, {
    hasCape: true,
    capeColor: '#dc2626',
    chestEmblem: 'MYSTIC',
    chestGlowColor: '#22c55e',
  }),
  M('black_panther', 'Black Panther', 'King of Wakanda', '#0f172a', '#a855f7', '#090d16', '#5c3824', '#111111', 'HELMET', 'SUPER_KICK', false, {
    helmetVisorColor: '#cbd5e1',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#a855f7',
  }),
  M('scarlet_witch', 'Scarlet Witch', 'Chaos Sorceress', '#991b1b', '#f43f5e', '#1c1917', '#ecc4a8', '#9a3412', 'LONG', 'ARCANE_BLAST', true, {
    hasCape: true,
    capeColor: '#7f1d1d',
    eyeGlowColor: '#ef4444',
  }),
  M('captain_marvel', 'Captain Marvel', 'Cosmic Binary', '#1d4ed8', '#facc15', '#b91c1c', '#e6bd9d', '#facc15', 'PONYTAIL', 'REPULSOR', true, {
    chestEmblem: 'STAR',
    chestGlowColor: '#facc15',
    eyeGlowColor: '#fde047',
  }),
  M('thanos', 'Thanos', 'Mad Titan', '#581c87', '#eab308', '#1e1b4b', '#8b5cf6', '#6d28d9', 'BALD', 'SEISMIC_SLAM', false, {
    bulkScale: 1.32,
    heightScale: 1.16,
    chestEmblem: 'STAR',
    chestGlowColor: '#facc15',
  }),
  M('loki', 'Loki Laufeyson', 'God of Mischief', '#14532d', '#eab308', '#0f172a', '#e8c4aa', '#111827', 'LONG', 'ARCANE_BLAST', false, {
    hasCape: true,
    capeColor: '#166534',
  }),
  M('deadpool', 'Deadpool', 'Merc with a Mouth', '#b91c1c', '#111827', '#991b1b', '#e0b394', '#111111', 'HELMET', 'SUPER_KICK', false, {
    helmetVisorColor: '#f8fafc',
  }),
  M('wolverine', 'Wolverine', 'Adamantium Mutant', '#eab308', '#1d4ed8', '#1e3a8a', '#d7a57f', '#111827', 'SPIKY', 'SUPER_PUNCH', false),
  M('war_machine', 'War Machine', 'Heavy Armor', '#334155', '#e2e8f0', '#1e293b', '#6d442b', '#111111', 'HELMET', 'REPULSOR', true, {
    helmetVisorColor: '#ef4444',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#f87171',
  }),
  M('iron_spider', 'Iron Spider', 'Nano-Tech Spider', '#b91c1c', '#facc15', '#1e3a8a', '#e0b394', '#3b2618', 'HELMET', 'SHIELD_WEB', true, {
    helmetVisorColor: '#38bdf8',
    chestEmblem: 'SPIDER',
    chestGlowColor: '#facc15',
  }),
  M('miles_morales', 'Miles Morales', 'Brooklyn Spider-Man', '#0f172a', '#ef4444', '#111827', '#6f452c', '#111111', 'HELMET', 'SHIELD_WEB', false, {
    helmetVisorColor: '#f8fafc',
    chestEmblem: 'SPIDER',
    chestGlowColor: '#ef4444',
  }),
  M('ant_man', 'Ant-Man', 'Pym Particle Hero', '#991b1b', '#94a3b8', '#1e293b', '#e2b695', '#3b2618', 'HELMET', 'SUPER_PUNCH', false, {
    helmetVisorColor: '#ef4444',
  }),
  M('wasp', 'The Wasp', 'Bio-Wing Avenger', '#1e293b', '#facc15', '#0f172a', '#e8be9e', '#292524', 'HELMET', 'REPULSOR', true, {
    helmetVisorColor: '#facc15',
  }),
  M('hawkeye', 'Hawkeye', 'Master Archer', '#312e81', '#a855f7', '#0f172a', '#dfb392', '#6b4f35', 'SHORT', 'SUPER_KICK', false),
  M('vision', 'Vision', 'Solar Synthezoid', '#15803d', '#facc15', '#166534', '#dc2626', '#dc2626', 'BALD', 'HEAT_VISION', true, {
    hasCape: true,
    capeColor: '#eab308',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#fde047',
    eyeGlowColor: '#fde047',
  }),
  M('falcon', 'Falcon', 'Winged Avenger', '#334155', '#dc2626', '#1e293b', '#6d442b', '#111111', 'SHORT', 'REPULSOR', true, {
    helmetVisorColor: '#ef4444',
  }),
  M('winter_soldier', 'Winter Soldier', 'Bionic Assassin', '#1e293b', '#cbd5e1', '#111827', '#dfb392', '#292524', 'LONG', 'SUPER_PUNCH', false),
  M('ultron', 'Ultron Prime', 'Apex A.I.', '#475569', '#ef4444', '#334155', '#64748b', '#475569', 'HELMET', 'REPULSOR', true, {
    helmetVisorColor: '#ef4444',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#ef4444',
    eyeGlowColor: '#ef4444',
  }),
  M('storm', 'Storm', 'Weather Goddess', '#f8fafc', '#facc15', '#e2e8f0', '#7c4e32', '#f8fafc', 'LONG', 'MJOLNIR_LIGHTNING', true, {
    hasCape: true,
    capeColor: '#f8fafc',
    eyeGlowColor: '#e0f2fe',
  }),
  M('cyclops', 'Cyclops', 'X-Men Leader', '#1d4ed8', '#facc15', '#1e3a8a', '#e0b394', '#5c3c24', 'SHORT', 'HEAT_VISION', false, {
    helmetVisorColor: '#ef4444',
    eyeGlowColor: '#ef4444',
  }),
  M('magneto', 'Magneto', 'Master of Magnetism', '#7f1d1d', '#9333ea', '#581c87', '#e5c1a6', '#e2e8f0', 'HELMET', 'ARCANE_BLAST', true, {
    hasCape: true,
    capeColor: '#6b21a8',
  }),
  M('jean_grey', 'Phoenix (Jean Grey)', 'Omega Telekinetic', '#15803d', '#facc15', '#166534', '#ecc4a8', '#dc2626', 'LONG', 'ARCANE_BLAST', true, {
    chestEmblem: 'STAR',
    chestGlowColor: '#f97316',
    eyeGlowColor: '#f97316',
  }),
  M('rogue', 'Rogue', 'Southern Powerhouse', '#15803d', '#facc15', '#166534', '#e8be9e', '#4a2e1b', 'LONG', 'SUPER_PUNCH', true),
  M('gambit', 'Gambit', 'Kinetic Card Ace', '#581c87', '#ec4899', '#1e293b', '#dfb392', '#6b4226', 'SHORT', 'ARCANE_BLAST', false, {
    outfitStyle: 'JACKET',
  }),
  M('nightcrawler', 'Nightcrawler', 'Shadow Teleporter', '#b91c1c', '#1e293b', '#0f172a', '#2563eb', '#1e1b4b', 'SPIKY', 'SPEEDSTER', false),
  M('colossus', 'Colossus', 'Organic Steel Titan', '#94a3b8', '#dc2626', '#cbd5e1', '#cbd5e1', '#1e293b', 'SHORT', 'SEISMIC_SLAM', false, {
    bulkScale: 1.25,
    heightScale: 1.12,
  }),
  M('venom', 'Venom', 'Lethal Protector', '#090d16', '#f8fafc', '#090d16', '#0f172a', '#090d16', 'HELMET', 'SEISMIC_SLAM', false, {
    helmetVisorColor: '#f8fafc',
    chestEmblem: 'SPIDER',
    bulkScale: 1.22,
    heightScale: 1.1,
  }),
  M('carnage', 'Carnage', 'Crimson Symbiote', '#991b1b', '#090d16', '#7f1d1d', '#991b1b', '#7f1d1d', 'HELMET', 'SUPER_PUNCH', false, {
    helmetVisorColor: '#f8fafc',
  }),
  M('daredevil', 'Daredevil', 'Man Without Fear', '#991b1b', '#dc2626', '#7f1d1d', '#dfb392', '#b45309', 'HELMET', 'SUPER_KICK', false, {
    helmetVisorColor: '#991b1b',
  }),
  M('punisher', 'The Punisher', 'Vigilante Marksman', '#111827', '#f8fafc', '#1e293b', '#d9ad8b', '#1c1917', 'SHORT', 'SUPER_PUNCH', false, {
    outfitStyle: 'JACKET',
    chestEmblem: 'SKULL',
  }),
  M('luke_cage', 'Luke Cage', 'Unbreakable Hero', '#ca8a04', '#1e293b', '#1e3a8a', '#5c3824', '#111111', 'BALD', 'SUPER_PUNCH', false, {
    outfitStyle: 'TANK',
    bulkScale: 1.12,
  }),
  M('iron_fist', 'Iron Fist', 'Immortal Weapon', '#15803d', '#facc15', '#166534', '#e2b695', '#eab308', 'SHORT', 'SUPER_PUNCH', false, {
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#facc15',
  }),
  M('star_lord', 'Star-Lord', 'Guardian Leader', '#7f1d1d', '#cbd5e1', '#1e293b', '#e2b695', '#854d0e', 'HELMET', 'REPULSOR', true, {
    outfitStyle: 'JACKET',
    helmetVisorColor: '#ef4444',
  }),
  M('gamora', 'Gamora', 'Deadliest Woman', '#1e293b', '#a855f7', '#0f172a', '#4ade80', '#7e22ce', 'LONG', 'SUPER_KICK', false),
  M('drax', 'Drax the Destroyer', 'Vengeful Warrior', '#475569', '#dc2626', '#1e293b', '#64748b', '#475569', 'BALD', 'SEISMIC_SLAM', false, {
    bulkScale: 1.18,
  }),
  M('rocket', 'Rocket Raccoon', 'Ordnance Expert', '#c2410c', '#1e293b', '#7c2d12', '#6b4f35', '#9ca3af', 'SPIKY', 'REPULSOR', false, {
    heightScale: 0.78,
  }),
  M('groot', 'Groot', 'Flora Colossus', '#5c4033', '#22c55e', '#4a3328', '#6b4c3b', '#3f6212', 'SPIKY', 'SEISMIC_SLAM', false, {
    heightScale: 1.16,
    bulkScale: 1.12,
  }),
  M('moon_knight', 'Moon Knight', 'Fist of Khonshu', '#f8fafc', '#cbd5e1', '#e2e8f0', '#e2e8f0', '#f8fafc', 'HOOD', 'SUPER_KICK', false, {
    hasCape: true,
    capeColor: '#f8fafc',
    eyeGlowColor: '#e0f2fe',
  }),
  M('shang_chi', 'Shang-Chi', 'Master of Kung Fu', '#b91c1c', '#111827', '#0f172a', '#e2b695', '#111827', 'SHORT', 'SUPER_KICK', false),
  M('ghost_rider', 'Ghost Rider', 'Spirit of Vengeance', '#111827', '#f97316', '#0f172a', '#fb923c', '#facc15', 'SPIKY', 'HEAT_VISION', false, {
    outfitStyle: 'JACKET',
    eyeGlowColor: '#f97316',
    chestEmblem: 'SKULL',
  }),
  M('blade', 'Blade', 'Daywalker Hunter', '#111827', '#dc2626', '#0f172a', '#5c3824', '#111111', 'SHORT', 'SUPER_KICK', false, {
    outfitStyle: 'JACKET',
  }),
  M('silver_surfer', 'Silver Surfer', 'Cosmic Herald', '#cbd5e1', '#38bdf8', '#94a3b8', '#e2e8f0', '#cbd5e1', 'BALD', 'ARCANE_BLAST', true, {
    eyeGlowColor: '#e0f2fe',
  }),
  M('sentry', 'The Sentry', 'Golden Guardian', '#eab308', '#1d4ed8', '#ca8a04', '#e6bd9d', '#facc15', 'LONG', 'HEAT_VISION', true, {
    hasCape: true,
    capeColor: '#1d4ed8',
    chestEmblem: 'BOLT',
    chestGlowColor: '#fde047',
  }),
  M('beta_ray_bill', 'Beta Ray Bill', 'Stormbreaker Champion', '#1e293b', '#eab308', '#0f172a', '#c2410c', '#7c2d12', 'BALD', 'MJOLNIR_LIGHTNING', true, {
    hasCape: true,
    capeColor: '#b91c1c',
    hammerProp: true,
  }),
  M('hela', 'Hela', 'Goddess of Death', '#064e3b', '#111827', '#022c22', '#e8c4aa', '#111827', 'LONG', 'ARCANE_BLAST', false, {
    hasCape: true,
    capeColor: '#064e3b',
  }),
  M('namor', 'Namor', 'King of Talokan', '#15803d', '#eab308', '#166534', '#c9936c', '#111827', 'SHORT', 'SUPER_PUNCH', true, {
    outfitStyle: 'SWIMWEAR',
  }),
  M('ms_marvel', 'Ms. Marvel', 'Embiggen Hero', '#1d4ed8', '#dc2626', '#1e3a8a', '#c9936c', '#292524', 'LONG', 'SUPER_PUNCH', false, {
    chestEmblem: 'BOLT',
    chestGlowColor: '#facc15',
  }),
  M('she_hulk', 'She-Hulk', 'Gamma Attorney', '#6b21a8', '#f8fafc', '#581c87', '#4ade80', '#14532d', 'LONG', 'SEISMIC_SLAM', false, {
    heightScale: 1.08,
  }),
  M('green_goblin', 'Green Goblin', 'Osborn Menace', '#581c87', '#22c55e', '#4c1d95', '#16a34a', '#581c87', 'HELMET', 'ARCANE_BLAST', true, {
    helmetVisorColor: '#facc15',
  }),
  M('kang', 'Kang the Conqueror', 'Time Warlord', '#15803d', '#6b21a8', '#166534', '#38bdf8', '#1e3a8a', 'HELMET', 'ARCANE_BLAST', true, {
    helmetVisorColor: '#38bdf8',
  }),
  M('nick_fury', 'Nick Fury', 'S.H.I.E.L.D. Director', '#111827', '#475569', '#0f172a', '#5c3824', '#111111', 'BALD', 'SUPER_PUNCH', false, {
    outfitStyle: 'JACKET',
  }),
  M('shuri', 'Shuri', 'Wakandan Panther', '#1e1b4b', '#facc15', '#0f172a', '#5c3824', '#111111', 'HELMET', 'REPULSOR', false, {
    helmetVisorColor: '#facc15',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#facc15',
  }),

  // ======================== DC UNIVERSE (52) ========================
  D('superman', 'Superman', 'Man of Steel', '#1d4ed8', '#dc2626', '#1d4ed8', '#e5b997', '#111827', 'SHORT', 'HEAT_VISION', true, {
    hasCape: true,
    capeColor: '#dc2626',
    chestEmblem: 'SHIELD_S',
    chestGlowColor: '#facc15',
    eyeGlowColor: '#ef4444',
    bulkScale: 1.06,
  }),
  D('batman', 'Batman', 'Dark Knight', '#334155', '#eab308', '#1e293b', '#dfc0a3', '#111111', 'HELMET', 'SUPER_KICK', false, {
    hasCape: true,
    capeColor: '#0f172a',
    helmetVisorColor: '#f8fafc',
    chestEmblem: 'BAT',
  }),
  D('wonder_woman', 'Wonder Woman', 'Amazon Princess', '#b91c1c', '#facc15', '#1d4ed8', '#deb08e', '#111827', 'LONG', 'SUPER_KICK', true, {
    chestEmblem: 'STAR',
    chestGlowColor: '#facc15',
  }),
  D('flash', 'The Flash', 'Scarlet Speedster', '#dc2626', '#facc15', '#b91c1c', '#e2b695', '#92400e', 'HELMET', 'SPEEDSTER', false, {
    helmetVisorColor: '#e2b695',
    chestEmblem: 'BOLT',
    chestGlowColor: '#fde047',
  }),
  D('aquaman', 'Aquaman', 'King of Atlantis', '#ca8a04', '#15803d', '#166534', '#d8a682', '#78350f', 'LONG', 'SEISMIC_SLAM', false, {
    bulkScale: 1.06,
  }),
  D('green_lantern_hal', 'Green Lantern (Hal)', 'Emerald Knight', '#15803d', '#090d16', '#090d16', '#e2b695', '#4a3328', 'SHORT', 'ARCANE_BLAST', true, {
    chestEmblem: 'LANTERN',
    chestGlowColor: '#22c55e',
    eyeGlowColor: '#4ade80',
  }),
  D('green_lantern_john', 'Green Lantern (John)', 'Sector 2814 Guardian', '#16a34a', '#0f172a', '#0f172a', '#5c3824', '#111111', 'SHORT', 'ARCANE_BLAST', true, {
    chestEmblem: 'LANTERN',
    chestGlowColor: '#22c55e',
  }),
  D('cyborg', 'Cyborg', 'Justice League Tech', '#94a3b8', '#ef4444', '#475569', '#5c3824', '#111111', 'SHORT', 'REPULSOR', true, {
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#ef4444',
    eyeGlowColor: '#ef4444',
  }),
  D('shazam', 'Shazam', 'Champion of Magic', '#dc2626', '#facc15', '#b91c1c', '#e2b695', '#1f2937', 'SHORT', 'MJOLNIR_LIGHTNING', true, {
    hasCape: true,
    capeColor: '#f8fafc',
    chestEmblem: 'BOLT',
    chestGlowColor: '#fde047',
  }),
  D('martian_manhunter', 'Martian Manhunter', 'Telepathic Warrior', '#1d4ed8', '#dc2626', '#1e3a8a', '#15803d', '#15803d', 'BALD', 'HEAT_VISION', true, {
    hasCape: true,
    capeColor: '#1e3a8a',
    eyeGlowColor: '#ef4444',
  }),
  D('green_arrow', 'Green Arrow', 'Emerald Archer', '#166534', '#22c55e', '#14532d', '#e2b695', '#eab308', 'HOOD', 'SUPER_KICK', false),
  D('supergirl', 'Supergirl', 'Maid of Might', '#2563eb', '#dc2626', '#b91c1c', '#ecc4a8', '#facc15', 'LONG', 'HEAT_VISION', true, {
    hasCape: true,
    capeColor: '#dc2626',
    chestEmblem: 'SHIELD_S',
    chestGlowColor: '#facc15',
    eyeGlowColor: '#ef4444',
  }),
  D('nightwing', 'Nightwing', 'Blüdhaven Acrobat', '#0f172a', '#38bdf8', '#090d16', '#e2b695', '#111827', 'SHORT', 'SUPER_KICK', false),
  D('batgirl', 'Batgirl', 'Oracle Guardian', '#312e81', '#facc15', '#1e1b4b', '#ecc4a8', '#b91c1c', 'LONG', 'SUPER_KICK', false, {
    hasCape: true,
    capeColor: '#4c1d95',
    chestEmblem: 'BAT',
  }),
  D('red_hood', 'Red Hood', 'Gotham Outlaw', '#52525b', '#dc2626', '#1e293b', '#e2b695', '#dc2626', 'HELMET', 'SUPER_PUNCH', false, {
    outfitStyle: 'JACKET',
    helmetVisorColor: '#f8fafc',
  }),
  D('robin', 'Robin', 'Boy Wonder', '#dc2626', '#facc15', '#15803d', '#dfb392', '#111827', 'SPIKY', 'SUPER_KICK', false, {
    hasCape: true,
    capeColor: '#eab308',
  }),
  D('harley_quinn', 'Harley Quinn', 'Gotham Jester', '#dc2626', '#2563eb', '#1d4ed8', '#f5d5c8', '#fde047', 'PONYTAIL', 'SUPER_KICK', false),
  D('joker', 'The Joker', 'Clown Prince', '#6b21a8', '#22c55e', '#581c87', '#f1f5f9', '#16a34a', 'SHORT', 'SUPER_PUNCH', false, {
    outfitStyle: 'JACKET',
  }),
  D('lex_luthor', 'Lex Luthor (Warsuit)', 'Metropolis Mogul', '#15803d', '#9333ea', '#166534', '#e0b394', '#e0b394', 'BALD', 'REPULSOR', true, {
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#22c55e',
    bulkScale: 1.16,
  }),
  D('darkseid', 'Darkseid', 'Lord of Apokolips', '#1e3a8a', '#334155', '#0f172a', '#475569', '#334155', 'BALD', 'HEAT_VISION', true, {
    eyeGlowColor: '#ef4444',
    bulkScale: 1.35,
    heightScale: 1.18,
  }),
  D('general_zod', 'General Zod', 'Kryptonian Commander', '#1e293b', '#94a3b8', '#0f172a', '#dfb392', '#1f2937', 'SHORT', 'HEAT_VISION', true, {
    hasCape: true,
    capeColor: '#111827',
    eyeGlowColor: '#ef4444',
  }),
  D('deathstroke', 'Deathstroke', 'Mercenary Terminator', '#c2410c', '#1e3a8a', '#0f172a', '#d9ad8b', '#e2e8f0', 'HELMET', 'SUPER_KICK', false, {
    helmetVisorColor: '#f97316',
  }),
  D('bane', 'Bane', 'Venom Juggernaut', '#1e293b', '#22c55e', '#111827', '#c2906c', '#111111', 'HELMET', 'SEISMIC_SLAM', false, {
    outfitStyle: 'TANK',
    bulkScale: 1.28,
    heightScale: 1.12,
  }),
  D('catwoman', 'Catwoman', 'Gotham Thief', '#0f172a', '#a855f7', '#090d16', '#e6bd9d', '#111827', 'HELMET', 'SUPER_KICK', false, {
    helmetVisorColor: '#ef4444',
  }),
  D('poison_ivy', 'Poison Ivy', 'Botanical Queen', '#15803d', '#4ade80', '#166534', '#a7f3d0', '#dc2626', 'LONG', 'ARCANE_BLAST', false),
  D('scarecrow', 'Scarecrow', 'Fear Master', '#78350f', '#f59e0b', '#451a03', '#cbd5e1', '#78350f', 'HOOD', 'ARCANE_BLAST', false),
  D('riddler', 'The Riddler', 'Puzzle Master', '#16a34a', '#7e22ce', '#15803d', '#e2b695', '#9a3412', 'SHORT', 'SUPER_PUNCH', false, {
    outfitStyle: 'JACKET',
  }),
  D('penguin', 'The Penguin', 'Iceberg Lounge Boss', '#111827', '#a855f7', '#0f172a', '#e8c4aa', '#1e293b', 'SHORT', 'SUPER_PUNCH', false, {
    outfitStyle: 'JACKET',
    bulkScale: 1.15,
  }),
  D('two_face', 'Two-Face', 'Split Syndicate', '#1e293b', '#f8fafc', '#111827', '#d9ad8b', '#475569', 'SHORT', 'SUPER_PUNCH', false, {
    outfitStyle: 'JACKET',
  }),
  D('black_adam', 'Black Adam', 'Kahndaq Sovereign', '#0f172a', '#facc15', '#090d16', '#c9936c', '#111827', 'BALD', 'MJOLNIR_LIGHTNING', true, {
    chestEmblem: 'BOLT',
    chestGlowColor: '#fde047',
    eyeGlowColor: '#fde047',
  }),
  D('sinestro', 'Sinestro', 'Yellow Fear Lantern', '#eab308', '#0f172a', '#090d16', '#f43f5e', '#111827', 'SHORT', 'ARCANE_BLAST', true, {
    chestEmblem: 'LANTERN',
    chestGlowColor: '#fde047',
  }),
  D('reverse_flash', 'Reverse-Flash', 'Negative Speedforce', '#eab308', '#dc2626', '#ca8a04', '#e2b695', '#facc15', 'HELMET', 'SPEEDSTER', false, {
    chestEmblem: 'BOLT',
    chestGlowColor: '#ef4444',
    eyeGlowColor: '#ef4444',
  }),
  D('brainiac', 'Brainiac', 'Collector of Worlds', '#1e293b', '#22c55e', '#0f172a', '#4ade80', '#22c55e', 'BALD', 'ARCANE_BLAST', true, {
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#22c55e',
  }),
  D('doomsday', 'Doomsday', 'Kryptonian Beast', '#64748b', '#94a3b8', '#15803d', '#94a3b8', '#e2e8f0', 'SPIKY', 'SEISMIC_SLAM', false, {
    bulkScale: 1.38,
    heightScale: 1.18,
    eyeGlowColor: '#ef4444',
  }),
  D('lobo', 'Lobo', 'Main Man Bounty Hunter', '#111827', '#cbd5e1', '#1e293b', '#e2e8f0', '#090d16', 'LONG', 'SUPER_PUNCH', false, {
    outfitStyle: 'JACKET',
    bulkScale: 1.18,
  }),
  D('constantine', 'John Constantine', 'Occult Detective', '#a16207', '#f8fafc', '#1e293b', '#e2b695', '#eab308', 'SHORT', 'ARCANE_BLAST', false, {
    outfitStyle: 'JACKET',
  }),
  D('zatanna', 'Zatanna', 'Mistress of Magic', '#111827', '#f8fafc', '#0f172a', '#ecc4a8', '#111827', 'LONG', 'ARCANE_BLAST', false, {
    hasCape: true,
    capeColor: '#1e1b4b',
  }),
  D('raven', 'Raven', 'Azarath Mystic', '#312e81', '#dc2626', '#1e1b4b', '#cbd5e1', '#4c1d95', 'HOOD', 'ARCANE_BLAST', true, {
    hasCape: true,
    capeColor: '#312e81',
    eyeGlowColor: '#ef4444',
  }),
  D('starfire', 'Starfire', 'Tamaran Princess', '#7e22ce', '#22c55e', '#6b21a8', '#f59e0b', '#dc2626', 'LONG', 'REPULSOR', true, {
    eyeGlowColor: '#4ade80',
  }),
  D('beast_boy', 'Beast Boy', 'Shapeshifter', '#7e22ce', '#f8fafc', '#1e293b', '#22c55e', '#15803d', 'SPIKY', 'SUPER_KICK', false),
  D('blue_beetle', 'Blue Beetle', 'Scarab Armor', '#1d4ed8', '#38bdf8', '#1e3a8a', '#c9936c', '#111827', 'HELMET', 'REPULSOR', true, {
    helmetVisorColor: '#38bdf8',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#38bdf8',
  }),
  D('booster_gold', 'Booster Gold', 'Future Hero', '#eab308', '#2563eb', '#1d4ed8', '#e2b695', '#facc15', 'SHORT', 'REPULSOR', true, {
    helmetVisorColor: '#facc15',
    chestEmblem: 'STAR',
  }),
  D('hawkman', 'Hawkman', 'Nth Metal Warrior', '#15803d', '#facc15', '#b91c1c', '#d9ad8b', '#4a3328', 'HELMET', 'SUPER_PUNCH', true),
  D('hawkgirl', 'Hawkgirl', 'Thanagarian Wing', '#15803d', '#facc15', '#ca8a04', '#e6bd9d', '#b91c1c', 'HELMET', 'MJOLNIR_LIGHTNING', true, {
    hammerProp: true,
  }),
  D('black_canary', 'Black Canary', 'Sonic Fighter', '#0f172a', '#38bdf8', '#1e293b', '#ecc4a8', '#facc15', 'LONG', 'SUPER_KICK', false, {
    outfitStyle: 'JACKET',
  }),
  D('doctor_fate', 'Doctor Fate', 'Lord of Order', '#1d4ed8', '#facc15', '#1e3a8a', '#facc15', '#eab308', 'HELMET', 'ARCANE_BLAST', true, {
    hasCape: true,
    capeColor: '#eab308',
    helmetVisorColor: '#fde047',
  }),
  D('peacemaker', 'Peacemaker', 'Liberty Enforcer', '#dc2626', '#cbd5e1', '#e2e8f0', '#e0b394', '#4a3328', 'HELMET', 'SUPER_PUNCH', false, {
    helmetVisorColor: '#cbd5e1',
  }),
  D('static_shock', 'Static Shock', 'Electromagnetic Kid', '#1d4ed8', '#facc15', '#0f172a', '#5c3824', '#111111', 'SHORT', 'MJOLNIR_LIGHTNING', true, {
    chestEmblem: 'BOLT',
    chestGlowColor: '#fde047',
  }),
  D('kid_flash', 'Kid Flash', 'Young Speedster', '#eab308', '#dc2626', '#b91c1c', '#e2b695', '#dc2626', 'HELMET', 'SPEEDSTER', false, {
    chestEmblem: 'BOLT',
  }),
  D('mr_freeze', 'Mr. Freeze', 'Cryo Suit', '#38bdf8', '#0284c7', '#334155', '#bae6fd', '#38bdf8', 'HELMET', 'ARCANE_BLAST', false, {
    helmetVisorColor: '#7dd3fc',
    chestEmblem: 'ARC_REACTOR',
    chestGlowColor: '#38bdf8',
  }),
  D('killer_croc', 'Killer Croc', 'Sewer Brute', '#166534', '#78350f', '#334155', '#15803d', '#14532d', 'BALD', 'SEISMIC_SLAM', false, {
    bulkScale: 1.3,
    heightScale: 1.14,
  }),
  D('mera', 'Mera', 'Queen of Xebel', '#15803d', '#facc15', '#166534', '#ecc4a8', '#dc2626', 'LONG', 'ARCANE_BLAST', true),
];

export const CHARACTER_BY_ID: Record<string, CharacterDef> = Object.fromEntries(
  CHARACTER_ROSTER.map((c) => [c.id, c]),
);

export function getCharacterDef(id?: string): CharacterDef {
  return (id && CHARACTER_BY_ID[id]) || CHARACTER_ROSTER[0];
}
