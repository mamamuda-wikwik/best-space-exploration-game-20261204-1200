// STARLIGHT SALVAGE — the game itself.
// A salvage pilot charts a sector: fly the Kestrel, survey six
// worlds, mind fuel and hull, and bring her home to Haven Ring.
// Keyboard flies, the mouse picks a target, E surveys, Space pulses.

import { ASTEROIDS, KEYS, RESOURCES, SCORE, SHIP, STATIONS, WIN, WORLD } from './config.js';
import { addLog, buildWorld, cargoValue, nearestStation, nearestTarget } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawGame } from './render.js';
import { readShotQuery, stageEnd, stagePlay, stageStart } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const input = createInput(canvas);
const audio = createAudio();

function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || '');
  if (seed > 0) return Math.floor(seed);
  return 10000 + Math.floor(Math.random() * 90000);
}

function launchPoint() {
  return { x: 2100, y: 2450 };
}

// ---- Game state ----

const game = {
  w: window.innerWidth,
  h: window.innerHeight,
  world: null,
  ship: null,
  cam: { x: 0, y: 0, shake: 0 },
  mode: 'title', // title | playing | paused | over | victory
  time: 0,
  elapsed: 0,
  score: 0,
  surveyTarget: null,
  surveyProgress: 0,
  surveyTick: 0,
  navTarget: null,
  pulse: null,
  pulseCooldown: 0,
  invuln: 0,
  particles: [],
  toast: null,
  toastAlpha: 0,
  toastTimer: 0,
  prompt: null,
  muted: false,
  shotMode: false,
  endAt: 0,
  emptyFuelTimer: 0,
  lowFuelWarned: false,
  dockedAt: null,
  dockLogged: false,
};

function reset(seed) {
  const world = buildWorld(seed);
  const start = launchPoint();
  game.world = world;
  game.ship = {
    x: start.x, y: start.y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    hull: SHIP.maxHull,
    fuel: SHIP.maxFuel,
    thrusting: false,
    surveying: 0,
  };
  game.cam.x = start.x - game.w / 2;
  game.cam.y = start.y - game.h / 2;
  game.cam.shake = 0;
  game.mode = 'title';
  game.time = 0;
  game.elapsed = 0;
  game.score = 0;
  game.surveyTarget = null;
  game.surveyProgress = 0;
  game.navTarget = null;
  game.pulse = null;
  game.pulseCooldown = 0;
  game.invuln = 0;
  game.particles = [];
  game.toast = null;
  game.toastAlpha = 0;
  game.prompt = null;
  game.shotMode = false;
  game.endAt = 0;
  game.emptyFuelTimer = 0;
  game.lowFuelWarned = false;
  game.dockedAt = null;
  game.dockLogged = false;
  addLog(world, 'Launch from Haven Ring — the Belt is yours.', 'info');
  addLog(world, 'Survey 6 worlds, then bring the Kestrel home.', 'info');
  setStatus('Starlight Salvage. Press Enter to launch.');
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function resize() {
  game.w = window.innerWidth;
  game.h = window.innerHeight;
  canvas.width = game.w;
  canvas.height = game.h;
}
window.addEventListener('resize', resize);
resize();

// ---- Particles ----

function burst(x, y, colour, count, speed, size) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    game.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.6,
      maxLife: 1.1,
      size: size * (0.6 + Math.random() * 0.8),
      colour,
    });
  }
}

function exhaust() {
  const s = game.ship;
  const bx = s.x - Math.cos(s.angle) * 16;
  const by = s.y - Math.sin(s.angle) * 16;
  game.particles.push({
    x: bx + (Math.random() - 0.5) * 6,
    y: by + (Math.random() - 0.5) * 6,
    vx: -Math.cos(s.angle) * 90 + (Math.random() - 0.5) * 40,
    vy: -Math.sin(s.angle) * 90 + (Math.random() - 0.5) * 40,
    life: 0.35 + Math.random() * 0.25,
    maxLife: 0.6,
    size: 2.5 + Math.random() * 2,
    colour: Math.random() < 0.5 ? '#ffb347' : '#ff7a3d',
  });
}

function updateParticles(dt) {
  const ps = game.particles;
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.6 * dt;
    p.vy *= 1 - 1.6 * dt;
    p.life -= dt;
    if (p.life <= 0) ps.splice(i, 1);
  }
  if (ps.length > 400) ps.splice(0, ps.length - 400);
}

function toast(text, seconds = 2.4) {
  game.toast = text;
  game.toastAlpha = 1;
  game.toastTimer = seconds;
}

// ---- Survey ----

function completeSurvey(target) {
  const { world } = game;
  target.surveyed = true;
  world.surveyedCount += 1;
  const res = RESOURCES[target.resource];
  if (target.resource === 'fuel') {
    game.ship.fuel = Math.min(SHIP.maxFuel, game.ship.fuel + target.amount);
    addLog(world, `Surveyed ${target.name} — tanks refilled (+${target.amount} fuel)`, 'good');
  } else {
    world.cargo[target.resource] += target.amount;
    addLog(world, `Surveyed ${target.name} — +${target.amount} ${res.label}`, 'good');
  }
  game.score += SCORE.perSurvey + (target.resource === 'fuel' ? 0 : target.amount * res.value);
  audio.survey();
  burst(target.x, target.y, '#7dff9e', 26, 120, 3);
  burst(game.ship.x, game.ship.y, '#7dff9e', 14, 90, 2.5);
  toast(`Surveyed ${target.name}!  (${world.surveyedCount}/${WIN.targets})`);
  setStatus(`Surveyed ${target.name}. ${world.surveyedCount} of ${WIN.targets} worlds found.`);
  game.surveyTarget = null;
  game.surveyProgress = 0;
  game.ship.surveying = 0;
}

// ---- Update ----

function update(dt) {
  const { world, ship } = game;
  game.elapsed += dt;

  // Steering.
  if (input.left) ship.angle -= SHIP.turn * dt;
  if (input.right) ship.angle += SHIP.turn * dt;

  // Thrust (needs fuel).
  const wantThrust = input.thrust && ship.fuel > 0;
  ship.thrusting = wantThrust;
  if (wantThrust) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelDrain * dt);
    exhaust();
    exhaust();
  }
  audio.setThrust(wantThrust && game.mode === 'playing');

  // Brake.
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 0) {
      const dec = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * dec;
      ship.vy -= (ship.vy / speed) * dec;
    }
  }

  // Drag and speed cap.
  ship.vx *= 1 - SHIP.drag * dt;
  ship.vy *= 1 - SHIP.drag * dt;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft bounce at the sector edge.
  const m = 60;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.size - m) { ship.x = WORLD.size - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.size - m) { ship.y = WORLD.size - m; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Repulsor pulse.
  game.pulseCooldown = Math.max(0, game.pulseCooldown - dt);
  if (input.pulse && game.pulseCooldown <= 0 && ship.fuel >= SHIP.pulseCost) {
    ship.fuel -= SHIP.pulseCost;
    game.pulseCooldown = SHIP.pulseCooldown;
    game.pulse = { x: ship.x, y: ship.y, r: SHIP.pulseRadius, t: 0 };
    audio.pulse();
    for (const a of world.asteroids) {
      const d = Math.hypot(a.x - ship.x, a.y - ship.y);
      if (d < SHIP.pulseRadius + a.radius) {
        const push = 260;
        const nx = (a.x - ship.x) / (d || 1);
        const ny = (a.y - ship.y) / (d || 1);
        a.vx += nx * push;
        a.vy += ny * push;
      }
    }
  }
  if (game.pulse) {
    game.pulse.t += dt * 2.2;
    if (game.pulse.t >= 1) game.pulse = null;
  }

  // Survey: hold E near an unsurveyed world.
  const near = nearestTarget(world, ship.x, ship.y, SHIP.surveyRange);
  if (near) {
    game.surveyTarget = near;
    if (input.survey) {
      game.surveyProgress += dt / SHIP.surveyTime;
      ship.surveying = game.surveyProgress;
      game.surveyTick += dt;
      if (game.surveyTick > 0.4) {
        game.surveyTick = 0;
        audio.tick();
        burst(near.x, near.y, '#7dff9e', 3, 40, 2);
      }
      if (game.surveyProgress >= 1) completeSurvey(near);
    } else {
      ship.surveying = 0;
    }
    game.prompt = `Press E to survey ${near.name}`;
  } else {
    game.surveyTarget = null;
    game.surveyProgress = 0;
    ship.surveying = 0;
  }

  // Docking at stations.
  const station = nearestStation(world, ship.x, ship.y, SHIP.dockRange);
  game.dockedAt = station;
  if (station) {
    if (!game.dockLogged) {
      game.dockLogged = true;
      audio.dock();
      addLog(world, `Docked at ${station.name}.`, 'info');
    }
    if (station.role === 'home') {
      if (ship.hull < SHIP.maxHull) {
        ship.hull = Math.min(SHIP.maxHull, ship.hull + 9 * dt);
      }
      game.prompt = 'Docked at Haven Ring — repairing…';
      if (world.surveyedCount >= WIN.targets && !world.delivered) {
        world.delivered = true;
        const timeBonus = Math.max(0, Math.min(SCORE.timeBonusCap, SCORE.timeBonusCap - Math.floor(game.elapsed) * SCORE.timeBonusPerSecond));
        game.score += timeBonus;
        game.mode = 'victory';
        game.endAt = game.time;
        audio.victory();
        audio.setThrust(false);
        burst(ship.x, ship.y, '#ffd94d', 40, 160, 3);
        setStatus(`Sector mapped! Final score ${game.score}.`);
      }
    } else if (station.role === 'fuel') {
      if (ship.fuel < SHIP.maxFuel) {
        ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + 22 * dt);
      }
      game.prompt = 'Docked at Waystation K-7 — refuelling…';
    }
  } else {
    game.dockLogged = false;
    if (!near) game.prompt = null;
  }

  // Fuel empty: after a short drift, the distress beacon refills a
  // little fuel once per run, at a score cost.
  if (ship.fuel <= 0) {
    game.emptyFuelTimer += dt;
    if (game.emptyFuelTimer > 3 && !world.distressUsed) {
      world.distressUsed = true;
      ship.fuel = 30;
      game.score = Math.max(0, game.score - SCORE.distressPenalty);
      audio.beacon();
      addLog(world, 'Distress beacon answered — +30 fuel, −50 score', 'bad');
      toast('Distress beacon answered — +30 fuel');
    }
  } else {
    game.emptyFuelTimer = 0;
  }
  if (ship.fuel < 25 && !game.lowFuelWarned) {
    game.lowFuelWarned = true;
    toast('Fuel low — find Zephyr or Waystation K-7');
  }
  if (ship.fuel > 30) game.lowFuelWarned = false;

  // Asteroids drift, wrap, and hurt on impact.
  game.invuln = Math.max(0, game.invuln - dt);
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.rotSpeed * dt;
    if (a.x < -60) a.x = WORLD.size + 60;
    if (a.x > WORLD.size + 60) a.x = -60;
    if (a.y < -60) a.y = WORLD.size + 60;
    if (a.y > WORLD.size + 60) a.y = -60;
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.radius + SHIP.radius - 4 && game.invuln <= 0 && game.mode === 'playing') {
      ship.hull -= ASTEROIDS.damage;
      game.invuln = 1.1;
      game.cam.shake = 14;
      audio.hit();
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx += nx * ASTEROIDS.knockback;
      ship.vy += ny * ASTEROIDS.knockback;
      burst(ship.x, ship.y, '#ff8a7a', 18, 140, 3);
      addLog(world, `Asteroid strike — hull −${ASTEROIDS.damage}`, 'bad');
      if (ship.hull <= 0) {
        ship.hull = 0;
        game.mode = 'over';
        game.endAt = game.time;
        audio.setThrust(false);
        audio.gameOver();
        burst(ship.x, ship.y, '#ffb347', 46, 200, 4);
        burst(ship.x, ship.y, '#ff5a4d', 30, 150, 3);
        setStatus('Ship lost. Press R to fly again.');
      }
    }
  }

  updateParticles(dt);

  // Camera follows the ship with a little lookahead.
  const lookX = ship.x + ship.vx * 0.25;
  const lookY = ship.y + ship.vy * 0.25;
  const tx = lookX - game.w / 2;
  const ty = lookY - game.h / 2;
  game.cam.x += (tx - game.cam.x) * Math.min(1, 5 * dt);
  game.cam.y += (ty - game.cam.y) * Math.min(1, 5 * dt);
  game.cam.x = Math.max(0, Math.min(WORLD.size - game.w, game.cam.x));
  game.cam.y = Math.max(0, Math.min(WORLD.size - game.h, game.cam.y));
  game.cam.shake = Math.max(0, game.cam.shake - 30 * dt);

  // Toast fade.
  if (game.toastTimer > 0) {
    game.toastTimer -= dt;
    game.toastAlpha = Math.max(0, game.toastTimer / 0.6);
    if (game.toastTimer <= 0) game.toast = null;
  }
}

// ---- Input handling per mode ----

function handleClick() {
  const click = input.takeClick();
  if (!click) return false;
  audio.unlock();
  if (game.mode === 'title') {
    startRun();
    return true;
  }
  if ((game.mode === 'over' || game.mode === 'victory') && game.time - game.endAt > 0.8) {
    startRun();
    return true;
  }
  if (game.mode !== 'playing') return false;
  // Pick a world near the click as the nav target.
  const wx = click.x + game.cam.x;
  const wy = click.y + game.cam.y;
  let best = null;
  let bestD = 260;
  for (const t of game.world.targets) {
    const d = Math.hypot(t.x - wx, t.y - wy);
    if (d < bestD) { best = t; bestD = d; }
  }
  for (const s of game.world.stations) {
    const d = Math.hypot(s.x - wx, s.y - wy);
    if (d < bestD) { best = s; bestD = d; }
  }
  if (best) {
    game.navTarget = { x: best.x, y: best.y, label: best.name };
    addLog(game.world, `Course set for ${best.name}.`, 'info');
  } else {
    game.navTarget = null;
  }
  return true;
}

function handleKeys() {
  if (input.takeKey('KeyM')) {
    game.muted = audio.toggleMute();
  }
  if (game.mode === 'title') {
    if (input.takeKey('Enter') || input.takeAnyKey()) {
      audio.unlock();
      startRun();
    }
    return;
  }
  if (game.mode === 'playing') {
    if (input.takeKey('KeyP') || input.takeKey('Escape')) {
      game.mode = 'paused';
      audio.setThrust(false);
      setStatus('Paused. Press P to resume.');
    }
    return;
  }
  if (game.mode === 'paused') {
    if (input.takeKey('KeyP') || input.takeKey('Escape') || input.takeKey('Enter')) {
      game.mode = 'playing';
      setStatus('Resumed.');
    }
    if (input.takeKey('KeyR')) startRun();
    return;
  }
  if (game.mode === 'over' || game.mode === 'victory') {
    if (input.takeKey('KeyR') || input.takeKey('Enter')) startRun();
  }
}

function startRun() {
  const seed = 10000 + Math.floor(Math.random() * 90000);
  reset(seed);
  game.mode = 'playing';
  audio.unlock();
  setStatus('Flying. Survey 6 worlds, then return to Haven Ring.');
}

// ---- Main loop ----

let last = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (t - last) / 1000 || 0));
  last = t;
  game.time += dt;

  if (!game.shotMode) {
    handleClick();
    handleKeys();
    if (game.mode === 'playing') update(dt);
    else if (game.mode === 'title') {
      // The title drifts gently so the backdrop feels alive.
      game.cam.x = 2100 - game.w / 2 + Math.sin(game.time * 0.05) * 60;
      game.cam.y = 2100 - game.h / 2 + Math.cos(game.time * 0.04) * 40;
    }
  }

  drawGame(ctx, game);
}

// ---- Boot ----

reset(seedFromUrl());

// Screenshot scenes stage a fixed state and freeze the simulation.
const shot = readShotQuery();
if (shot) {
  if (shot.shot === 'start') stageStart(game);
  else if (shot.shot === 'play') stagePlay(game);
  else if (shot.shot === 'end') stageEnd(game);
  game.shotMode = true;
}

requestAnimationFrame(frame);
