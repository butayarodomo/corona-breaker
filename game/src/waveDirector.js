// Escalating wave choreographer and endless pattern scaling.

import { ARENA_CONFIG, WAVE_DEFINITIONS } from './gameConfig.js';

export function createWaveDirector(rng) {
  function getWavePlan(waveNumber) {
    if (waveNumber <= WAVE_DEFINITIONS.length) {
      return WAVE_DEFINITIONS[waveNumber - 1];
    }
    // Endless mastery waves after Wave 5, with Dreadnought Boss returning every 3rd wave
    const loopScale = waveNumber - WAVE_DEFINITIONS.length;
    const isBossWave = waveNumber % 3 === 2;
    if (isBossWave) {
      return {
        wave: waveNumber,
        title: `HYPERION-IX MK.${1 + Math.floor(waveNumber / 3)}`,
        subtitle: 'ESCALATED SOLAR DREADNOUGHT ENGAGED',
        boss: {
          name: `HYPERION-IX MK.${1 + Math.floor(waveNumber / 3)}`,
          hp: 1400 + loopScale * 260,
          turretHp: 210 + loopScale * 40,
        },
        groups: [
          { delay: 4.5, type: 'weaver', count: 2 + Math.min(3, Math.floor(loopScale / 2)), formation: 'flank' },
        ],
      };
    }

    return {
      wave: waveNumber,
      title: `OVERDRIVE SECTOR ${String(waveNumber).padStart(2, '0')}`,
      subtitle: 'HIGH-DENSITY GRAZE MATRIX',
      groups: [
        { delay: 0.3, type: 'weaver', count: 2 + Math.min(4, loopScale), formation: 'arc' },
        { delay: 2.4, type: 'bastion', count: 3 + Math.min(3, Math.floor(loopScale / 2)), formation: 'corners' },
        { delay: 4.6, type: 'lancer', count: 2 + Math.min(3, Math.floor(loopScale / 2)), formation: 'flank' },
        { delay: 6.8, type: 'dart', count: 7 + Math.min(6, loopScale), formation: 'ring' },
      ],
    };
  }

  function spawnPositions(formation, count) {
    const r = ARENA_CONFIG.playRadius - 2.2;
    const positions = [];
    for (let i = 0; i < count; i += 1) {
      let angle = 0;
      if (formation === 'arc') {
        const span = Math.PI * 0.9;
        angle = -Math.PI / 2 - span / 2 + (count === 1 ? span / 2 : (i / (count - 1)) * span);
      } else if (formation === 'flank') {
        angle = i % 2 === 0 ? Math.PI * 0.12 : Math.PI * 0.88;
        if (i >= 2) angle += (i % 2 === 0 ? -0.35 : 0.35);
      } else if (formation === 'corners') {
        angle = ((i % 4) * Math.PI) / 2 + Math.PI / 4;
      } else if (formation === 'pincer') {
        angle = (i < count / 2 ? -0.35 : Math.PI + 0.35) + (rng.next() - 0.5) * 0.3;
      } else {
        angle = (i / count) * Math.PI * 2 + rng.range(-0.1, 0.1);
      }
      positions.push({
        x: Math.cos(angle) * r,
        z: Math.sin(angle) * r,
      });
    }
    return positions;
  }

  return { getWavePlan, spawnPositions };
}
