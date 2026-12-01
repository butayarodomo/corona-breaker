// Flight corridor constants, sunlit sky-canyon palette, jet handling, and aerial wave definitions.

export const FLIGHT_CONFIG = Object.freeze({
  maxX: 15.5,
  minY: 2.3,
  maxY: 14.2,
  playerZ: 0,
  steerSpeedX: 25,
  steerSpeedY: 19,
  baseSpeed: 165,
  boostSpeed: 310,
  cameraFov: 56,
  boostFov: 67,
  cameraZ: 11.6,
  cameraOffsetY: 2.35,
  cameraFollowFactor: 0.42,
  bankRollMax: 0.56,
  pitchMax: 0.34,
  rollDuration: 0.36,
  rollCooldown: 0.9,
  vulcanInterval: 0.08,
  vulcanSpeed: 290,
  vulcanDamage: 15,
  maxLocks: 6,
  lockRadiusNdc: 0.46,
  hitRadius: 1.05,
  invulnDuration: 1.7,
  startLives: 3,
  maxLives: 5,
  startCredits: 3,
});

export const PALETTE = Object.freeze({
  skyZenith: 0x0e2a5c,
  skyHorizon: 0xf4974e,
  oceanDeep: 0x0b3a6e,
  mesaRed: 0x8f4328,
  mesaGold: 0xc97a3e,
  gildedBronze: 0xd99b38,
  obsidianMetal: 0x1d2332,

  heroCeramic: 0xf4f7ff,
  heroCobalt: 0x1b66f5,
  heroCyan: 0x2cf6ff,

  enemyCoral: 0xff3358,
  enemyAmber: 0xffb82e,
  enemyLime: 0x7eff3b,
  enemyViolet: 0xd45cff,
  bossGold: 0xf0aa34,
  bossCrimson: 0xe6294f,
  lockEmerald: 0x3dff9c,
  shardGold: 0xffd24c,
  pickupGold: 0xffe066,
});

export const WEAPON_TIERS = Object.freeze([
  { level: 1, name: 'TWIN VULCAN', interval: 0.08, damage: 15, missileDamage: 120, maxLocks: 6, splash: 0, boltColor: 0x8efcff, muzzles: [{ x: -0.75, y: -0.1, sx: 0, sy: 0 }, { x: 0.75, y: -0.1, sx: 0, sy: 0 }] },
  { level: 2, name: 'QUAD SPREAD', interval: 0.072, damage: 17, missileDamage: 140, maxLocks: 7, splash: 0, boltColor: 0x52ffec, muzzles: [{ x: -1.45, y: -0.05, sx: -7, sy: 0 }, { x: -0.58, y: -0.1, sx: 0, sy: 0 }, { x: 0.58, y: -0.1, sx: 0, sy: 0 }, { x: 1.45, y: -0.05, sx: 7, sy: 0 }] },
  { level: 3, name: 'PLASMA LANCE', interval: 0.066, damage: 19, missileDamage: 165, maxLocks: 8, splash: 2.8, boltColor: 0x4dff9e, muzzles: [{ x: -1.65, y: 0, sx: -9, sy: 1 }, { x: -0.72, y: -0.1, sx: -2, sy: 0 }, { x: 0, y: 0.12, sx: 0, sy: 0 }, { x: 0.72, y: -0.1, sx: 2, sy: 0 }, { x: 1.65, y: 0, sx: 9, sy: 1 }] },
  { level: 4, name: 'CORONA OVERDRIVE', interval: 0.058, damage: 21, missileDamage: 195, maxLocks: 8, splash: 4.5, boltColor: 0xffdf5c, muzzles: [{ x: -1.8, y: 0.04, sx: -12, sy: 1.5 }, { x: -1.05, y: -0.08, sx: -4.5, sy: 0 }, { x: -0.35, y: 0.1, sx: 0, sy: 0 }, { x: 0.35, y: 0.1, sx: 0, sy: 0 }, { x: 1.05, y: -0.08, sx: 4.5, sy: 0 }, { x: 1.8, y: 0.04, sx: 12, sy: 1.5 }] },
]);

export const SCORING_CONFIG = Object.freeze({
  killBase: 450,
  missileBonus: 220,
  multiLockStep: 0.35,
  evadeBonus: 800,
  maxMultiplier: 16,
  chainDecaySec: 5.0,
  oneUpInterval: 50000,
  waveClearBonus: 2000,
});

export const WAVE_DEFINITIONS = Object.freeze([
  {
    wave: 1,
    title: 'SUNLIT ARCHIPELAGO',
    subtitle: 'SWEEP TARGETS TO LOCK • [E / R-CLICK] SALVO • [SHIFT] AFTERBURNER',
    groups: [
      { delay: 0.0, type: 'viper', count: 4, formation: 'v-formation' },
      { delay: 3.4, type: 'gunship', count: 2, formation: 'flank-sweep' },
      { delay: 6.4, type: 'viper', count: 5, formation: 'high-dive' },
    ],
  },
  {
    wave: 2,
    title: 'CANYON GAUNTLET',
    subtitle: 'BARREL ROLL [Q] TO SHRED INCOMING MISSILES',
    groups: [
      { delay: 0.2, type: 'gunship', count: 3, formation: 'corridor-wall' },
      { delay: 2.6, type: 'sniper', count: 2, formation: 'flank-sweep' },
      { delay: 5.8, type: 'viper', count: 6, formation: 'v-formation' },
    ],
  },
  {
    wave: 3,
    title: 'STRATOSPHERE CORONA',
    subtitle: 'MULTI-LOCK BOMBERS BEFORE THEY LAUNCH SALVOS',
    groups: [
      { delay: 0.2, type: 'bomber', count: 2, formation: 'high-dive' },
      { delay: 2.4, type: 'sniper', count: 3, formation: 'flank-sweep' },
      { delay: 5.4, type: 'gunship', count: 3, formation: 'corridor-wall' },
      { delay: 7.4, type: 'viper', count: 5, formation: 'v-formation' },
    ],
  },
  {
    wave: 4,
    title: 'AFTERBURNER OVERDRIVE',
    subtitle: 'CHAIN 6-LOCK SALVOS FOR ×16 SCORE',
    groups: [
      { delay: 0.2, type: 'bomber', count: 3, formation: 'corridor-wall' },
      { delay: 2.2, type: 'sniper', count: 3, formation: 'high-dive' },
      { delay: 4.8, type: 'gunship', count: 4, formation: 'flank-sweep' },
      { delay: 7.0, type: 'viper', count: 6, formation: 'v-formation' },
    ],
  },
  {
    wave: 5,
    title: 'HYPERION-IX SKY CARRIER',
    subtitle: 'SEVER ALL 4 WING TURRETS TO SHATTER THE CORE',
    boss: {
      name: 'HYPERION-IX FLYING SKY-CARRIER',
      hp: 1550,
      turretHp: 220,
    },
    groups: [
      { delay: 4.5, type: 'viper', count: 4, formation: 'flank-sweep' },
    ],
  },
]);
