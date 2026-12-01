// Deterministic Mulberry32 PRNG so gameplay and staged showcase shots stay reproducible.

export function createSeededRandom(seed = 4207) {
  let state = (seed >>> 0) || 1;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(min, max) {
    return min + (max - min) * next();
  }

  function int(min, maxInclusive) {
    return Math.floor(range(min, maxInclusive + 1));
  }

  function pick(items) {
    return items[Math.floor(next() * items.length)];
  }

  function setSeed(newSeed) {
    state = (newSeed >>> 0) || 1;
  }

  return { next, range, int, pick, setSeed };
}
