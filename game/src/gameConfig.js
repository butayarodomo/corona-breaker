// Game constants, Gilded Solar Foundry color hierarchy, player tuning, and wave table.

export const ARENA_CONFIG = Object.freeze({
  radius: 26,
  playRadius: 23.6,
  deckThickness: 1.5,
  pylonCount: 8,
  cameraFov: 44,
  cameraHeight: 31,
  cameraBackZ: 24.5,
  cameraLeadFactor: 0.22,
});

export const PALETTE = Object.freeze({
  // Deep cool slate environment keeps bright hero & hostile bullets unmistakably readable
  bgAbyss: 0x090e1a,
  deckSlate: 0x162033,
  deckTrim: 0x26354d,
  gildedBronze: 0xd99b38,
  obsidianArmor: 0x1d222e,

  // Player: crisp ceramic ivory + cobalt + electric cyan
  heroCeramic: 0xf2f6ff,
  heroCobalt: 0x1b66f5,
  heroCyan: 0x2cf6ff,

  // Hostile hierarchy: warm coral, solar amber, acid lime, plasma violet
  enemyCoral: 0xff3358,
  enemyAmber: 0xffb82e,
  enemyLime: 0x7eff3b,
  enemyViolet: 0xd45cff,
  bossGold: 0xf0aa34,
  bossCrimson: 0xe6294f,
  shardGold: 0xffd24c,
});

export const PLAYER_CONFIG = Object.freeze({
  moveSpeed: 18.5,
  accel: 85,
  drag: 11,
  dashSpeed: 42,
  dashDuration: 0.16,
  dashCooldown: 0.95,
  fireInterval: 0.085,
  boltSpeed: 54,
  boltDamage: 14,
  hitRadius: 0.62,
  grazeRadius: 2.35,
  invulnDuration: 1.65,
  startLives: 3,
  maxLives: 5,
  startCredits: 3,
});

export const SCORING_CONFIG = Object.freeze({
  grazePoints: 120,
  grazeCoronaGain: 7.5,
  killCoronaGain: 4.0,
  shardPoints: 250,
  shardCoronaGain: 1.8,
  maxMultiplier: 16,
  chainDecaySec: 4.5,
  oneUpInterval: 50000,
  waveClearBonus: 1500,
});

export const WAVE_DEFINITIONS = Object.freeze([
  {
    wave: 1,
    title: 'SOLAR IGNITION',
    subtitle: 'GRAZE ENEMY FIRE TO CHARGE CORONA BURST',
    groups: [
      { delay: 0.0, type: 'dart', count: 4, formation: 'arc' },
      { delay: 2.8, type: 'bastion', count: 2, formation: 'flank' },
      { delay: 5.5, type: 'dart', count: 6, formation: 'pincer' },
    ],
  },
  {
    wave: 2,
    title: 'CROSSFIRE FOUNDRY',
    subtitle: 'WATCH LANCER TELEGRAPH LANES',
    groups: [
      { delay: 0.3, type: 'bastion', count: 3, formation: 'arc' },
      { delay: 2.5, type: 'lancer', count: 2, formation: 'corners' },
      { delay: 6.0, type: 'dart', count: 7, formation: 'ring' },
    ],
  },
  {
    wave: 3,
    title: 'PRISM VORTEX',
    subtitle: 'WEAVERS BEND SPIRAL VOLLEYS',
    groups: [
      { delay: 0.3, type: 'weaver', count: 2, formation: 'flank' },
      { delay: 2.0, type: 'lancer', count: 3, formation: 'arc' },
      { delay: 5.5, type: 'bastion', count: 3, formation: 'pincer' },
      { delay: 7.5, type: 'dart', count: 6, formation: 'ring' },
    ],
  },
  {
    wave: 4,
    title: 'CRUCIBLE SURGE',
    subtitle: 'CHAIN GRAZES FOR x16 OVERDRIVE',
    groups: [
      { delay: 0.2, type: 'weaver', count: 3, formation: 'arc' },
      { delay: 2.2, type: 'bastion', count: 4, formation: 'corners' },
      { delay: 5.0, type: 'lancer', count: 3, formation: 'flank' },
      { delay: 7.2, type: 'dart', count: 8, formation: 'ring' },
    ],
  },
  {
    wave: 5,
    title: 'HYPERION-IX DREADNOUGHT',
    subtitle: 'SEVER ALL 4 WING TURRETS TO EXPOSE CORE',
    boss: {
      name: 'HYPERION-IX SOLAR DREADNOUGHT',
      hp: 1400,
      turretHp: 210,
    },
    groups: [
      { delay: 5.0, type: 'dart', count: 4, formation: 'flank' },
    ],
  },
]);
