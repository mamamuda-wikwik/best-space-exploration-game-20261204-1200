// STARLIGHT SALVAGE — a small seeded random number generator.
// The sector is built from a seed so a run (and a screenshot) can be
// reproduced exactly: same seed, same stars, same asteroids.

// mulberry32: a tiny, fast seeded PRNG with a good spread.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A helper that hands out the random helpers a module needs from one
// seeded stream, so call order stays deterministic.
export function makeRandom(seed) {
  const next = mulberry32(seed);
  return {
    next,
    // float in [min, max)
    range(min, max) {
      return min + next() * (max - min);
    },
    // integer in [min, max] inclusive
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    // pick one element of an array
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    // true with probability p
    chance(p) {
      return next() < p;
    },
  };
}
