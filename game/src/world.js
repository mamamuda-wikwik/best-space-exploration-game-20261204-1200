// STARLIGHT SALVAGE — the sector.
// Builds the starfield, the asteroids and the survey targets from a
// seed, and keeps the mutable state of a run: what has been surveyed,
// what the ship carries, and what the log has recorded.

import { ASTEROIDS, STATIONS, TARGETS, WORLD } from './config.js';
import { makeRandom } from './random.js';

// Build a fresh sector from a seed. Planets and stations sit where the
// config puts them; the stars and asteroids are seeded so a run is
// reproducible.
export function buildWorld(seed) {
  const rng = makeRandom(seed);

  // Three parallax star layers: far stars are dim and slow, near stars
  // are bright and move more with the camera.
  const stars = [];
  for (let layer = 0; layer < WORLD.starLayers; layer++) {
    const count = [150, 110, 70][layer];
    const depth = [0.25, 0.5, 0.85][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng.range(0, WORLD.size),
        y: rng.range(0, WORLD.size),
        r: rng.range(0.6, 1.4 + layer * 0.7),
        depth,
        twinkle: rng.range(0, Math.PI * 2),
      });
    }
  }

  // A few soft nebula blobs for colour, placed far apart.
  const nebulae = [
    { x: 700, y: 1800, r: 620, colour: 'rgba(88, 60, 160, 0.28)' },
    { x: 3400, y: 1200, r: 540, colour: 'rgba(20, 110, 130, 0.26)' },
    { x: 1800, y: 3600, r: 580, colour: 'rgba(160, 60, 90, 0.24)' },
    { x: 3600, y: 3600, r: 460, colour: 'rgba(40, 90, 160, 0.24)' },
  ];

  // Asteroids drift in the open space between the worlds. They never
  // spawn on top of a planet, a station, or the ship's start.
  const keepOut = [
    ...TARGETS.map((t) => ({ x: t.x, y: t.y, r: t.radius + 170 })),
    ...STATIONS.map((s) => ({ x: s.x, y: s.y, r: s.radius + 170 })),
    { x: 2100, y: 2450, r: 260 }, // the ship's launch point
  ];
  const asteroids = [];
  let guard = 0;
  while (asteroids.length < ASTEROIDS.count && guard < 4000) {
    guard++;
    const x = rng.range(120, WORLD.size - 120);
    const y = rng.range(120, WORLD.size - 120);
    if (keepOut.some((k) => Math.hypot(x - k.x, y - k.y) < k.r)) continue;
    const angle = rng.range(0, Math.PI * 2);
    const speed = rng.range(ASTEROIDS.minSpeed, ASTEROIDS.maxSpeed);
    const radius = rng.range(ASTEROIDS.minRadius, ASTEROIDS.maxRadius);
    const points = [];
    const n = rng.int(7, 10);
    for (let i = 0; i < n; i++) {
      points.push(rng.range(0.72, 1.18));
    }
    asteroids.push({
      x, y, radius,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      rot: rng.range(0, Math.PI * 2),
      rotSpeed: rng.range(-0.5, 0.5),
      points,
      seed: rng.range(0, 1000),
    });
  }

  // Targets carry their surveyed flag; stations carry a dock timer.
  const targets = TARGETS.map((t) => ({ ...t, surveyed: false }));
  const stations = STATIONS.map((s) => ({ ...s, docked: false }));

  return {
    seed,
    stars,
    nebulae,
    asteroids,
    targets,
    stations,
    // Cargo the ship is carrying right now.
    cargo: { ore: 0, crystal: 0, relic: 0 },
    // Log lines, newest last. Each is { time, text, kind }.
    log: [],
    surveyedCount: 0,
    delivered: false,
    distressUsed: false,
  };
}

// Cargo value in points: ore 1, crystal 3, relic 25.
export function cargoValue(cargo) {
  return cargo.ore * 1 + cargo.crystal * 3 + cargo.relic * 25;
}

// Add a line to the run log. The log keeps the last 60 lines.
export function addLog(world, text, kind = 'info') {
  world.log.push({ time: Date.now(), text, kind });
  if (world.log.length > 60) world.log.splice(0, world.log.length - 60);
}

// The nearest survey target within range of a point, or null.
export function nearestTarget(world, x, y, range) {
  let best = null;
  let bestD = Infinity;
  for (const t of world.targets) {
    if (t.surveyed) continue;
    const d = Math.hypot(t.x - x, t.y - y) - t.radius;
    if (d < range && d < bestD) {
      best = t;
      bestD = d;
    }
  }
  return best;
}

// The nearest station within docking range of a point, or null.
export function nearestStation(world, x, y, range) {
  for (const s of world.stations) {
    const d = Math.hypot(s.x - x, s.y - y) - s.radius;
    if (d < range) return s;
  }
  return null;
}
