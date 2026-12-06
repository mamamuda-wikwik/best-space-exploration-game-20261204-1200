// STARLIGHT SALVAGE — screenshot scenes.
// The game reads ?shot=start|play|end (and ?seed=N) from the URL so a
// screenshot run can stage an exact scene: the title screen, a busy
// mid-game moment, or the victory screen. A human player never sees
// these; they exist so the entry's screenshots are real renders of the
// game's own code, taken the same way every time.

import { addLog } from './world.js';

// Parse the shot query. Returns { shot, seed } or null when no shot
// was requested.
export function readShotQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || '1') || 1;
  return { shot, seed };
}

// Stage the title scene: the ship parked near Haven Ring, the title
// overlay on top. Returns the mode to start in.
export function stageStart(game) {
  game.mode = 'title';
  game.ship.x = 2100;
  game.ship.y = 2450;
  game.ship.angle = -Math.PI / 2;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.cam.x = game.ship.x - game.w / 2;
  game.cam.y = game.ship.y - game.h / 2;
}

// Stage a mid-game scene: the ship is surveying Verdant Hollow with
// two worlds already found, cargo in the hold and a lively log, so the
// screenshot shows the ship, a planet, resources and the log at once.
export function stagePlay(game) {
  const { world } = game;
  // Two worlds already surveyed, with their cargo.
  const ember = world.targets.find((t) => t.id === 'ember');
  const zephyr = world.targets.find((t) => t.id === 'zephyr');
  if (ember) {
    ember.surveyed = true;
    world.cargo.ore += 45;
    world.surveyedCount += 1;
  }
  if (zephyr) {
    zephyr.surveyed = true;
    world.surveyedCount += 1;
  }
  world.cargo.crystal += 12;
  game.score = 240;
  // A log that reads like a run in progress.
  addLog(world, 'Surveyed Ember Prime — +45 Ore', 'good');
  addLog(world, 'Surveyed Zephyr — tanks refilled', 'good');
  addLog(world, 'Crystal signal near Cinder Reef', 'info');
  addLog(world, 'Asteroid skimmed the hull — −9', 'bad');
  addLog(world, 'Set course for Verdant Hollow', 'info');
  // The ship sits just off Verdant Hollow, mid-survey, nose to it.
  const verdant = world.targets.find((t) => t.id === 'verdant');
  game.ship.x = verdant.x - 40;
  game.ship.y = verdant.y - 190;
  game.ship.angle = Math.atan2(verdant.y - game.ship.y, verdant.x - game.ship.x);
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.hull = 82;
  game.ship.fuel = 64;
  game.ship.thrusting = true;
  game.ship.surveying = 0.55;
  game.surveyTarget = verdant;
  game.surveyProgress = 0.55;
  game.prompt = 'Press E to survey Verdant Hollow';
  game.navTarget = { x: verdant.x, y: verdant.y, label: 'Verdant Hollow' };
  game.cam.x = game.ship.x - game.w / 2;
  game.cam.y = game.ship.y - game.h / 2;
  game.elapsed = 187;
  game.mode = 'playing';
  game.shotMode = true;
}

// Stage the victory scene: every world surveyed, the hold full, the
// ship home at Haven Ring, the end screen up.
export function stageEnd(game) {
  const { world } = game;
  for (const t of world.targets) t.surveyed = true;
  world.surveyedCount = world.targets.length;
  world.cargo.ore = 80;
  world.cargo.crystal = 85;
  world.cargo.relic = 1;
  game.score = 1480;
  game.elapsed = 342;
  addLog(world, 'Surveyed Ember Prime — +45 Ore', 'good');
  addLog(world, 'Surveyed Verdant Hollow — +40 Crystal', 'good');
  addLog(world, 'Surveyed Glacies — +35 Ore', 'good');
  addLog(world, 'Surveyed Zephyr — tanks refilled', 'good');
  addLog(world, 'Surveyed Cinder Reef — +45 Crystal', 'good');
  addLog(world, 'Recovered the Meridian relic', 'good');
  addLog(world, 'Docked at Haven Ring — sector mapped!', 'good');
  game.ship.x = 2100;
  game.ship.y = 2250;
  game.ship.angle = -Math.PI / 2;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.hull = 88;
  game.ship.fuel = 41;
  game.cam.x = game.ship.x - game.w / 2;
  game.cam.y = game.ship.y - game.h / 2;
  game.mode = 'victory';
  game.shotMode = true;
}
