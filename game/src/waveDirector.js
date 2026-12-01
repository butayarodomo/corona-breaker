// Escalating 3D aerial squadron wave formations and Hyperion-IX Sky-Carrier Boss waves.

import { WAVE_DEFINITIONS } from './gameConfig.js';

export function createWaveDirector(rng) {
  function getWavePlan(waveNumber) {
    if (waveNumber <= WAVE_DEFINITIONS.length) {
      return WAVE_DEFINITIONS[waveNumber - 1];
    }
    const loopScale = waveNumber - WAVE_DEFINITIONS.length;
    const isBossWave = waveNumber % 3 === 2;
    if (isBossWave) {
      return {
        wave: waveNumber,
        title: `ATLAS-IX MK.${1 + Math.floor(waveNumber / 3)}`,
        subtitle: 'ESCALATED AIRBORNE COMMAND INTERCEPTION',
        boss: {
          name: `ATLAS-IX COMMAND FORTRESS MK.${1 + Math.floor(waveNumber / 3)}`,
          hp: 1550 + loopScale * 280,
          turretHp: 220 + loopScale * 40,
        },
        groups: [
          { delay: 4.5, type: 'bomber', count: 2 + Math.min(2, Math.floor(loopScale / 2)), formation: 'flank-sweep' },
        ],
      };
    }

    return {
      wave: waveNumber,
      title: `MACH CORRIDOR ${String(waveNumber).padStart(2, '0')}`,
      subtitle: 'HIGH-DENSITY AERIAL INTERCEPT',
      groups: [
        { delay: 0.2, type: 'bomber', count: 2 + Math.min(3, loopScale), formation: 'corridor-wall' },
        { delay: 2.4, type: 'sniper', count: 2 + Math.min(3, Math.floor(loopScale / 2)), formation: 'high-dive' },
        { delay: 4.8, type: 'gunship', count: 3 + Math.min(3, Math.floor(loopScale / 2)), formation: 'flank-sweep' },
        { delay: 6.8, type: 'viper', count: 6 + Math.min(5, loopScale), formation: 'v-formation' },
      ],
    };
  }

  function spawnFormation(formation, count) {
    const pts = [];
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      if (formation === 'v-formation') {
        pts.push({
          x: t * 12,
          y: 7.5 + Math.abs(t) * 4.0,
          z: -155 - Math.abs(t) * 28,
        });
      } else if (formation === 'flank-sweep') {
        const side = i % 2 === 0 ? -1 : 1;
        pts.push({
          x: side * (13 + (i % 3) * 2.5),
          y: 5.5 + (i % 3) * 3.0,
          z: -150 - i * 14,
        });
      } else if (formation === 'high-dive') {
        pts.push({
          x: t * 11,
          y: 13.5 + rng.range(-1, 1.5),
          z: -165 - i * 10,
        });
      } else {
        // corridor-wall
        pts.push({
          x: t * 13.5,
          y: 4.5 + ((i % 2) * 5.2),
          z: -158 - (i % 3) * 14,
        });
      }
    }
    return pts;
  }

  return { getWavePlan, spawnFormation };
}
