// STARLIGHT SALVAGE — configuration.
// Every number the game tunes lives here: the ship, the sector, the
// survey targets and the win condition. Nothing in this file is a copy
// of another game; the names, colours and values are this game's own.

export const WORLD = {
  size: 4200, // the sector is a square, 4200 x 4200 world units
  starLayers: 3,
};

export const SHIP = {
  radius: 14,
  thrust: 260, // acceleration, units / s^2
  turn: 3.4, // radians / s
  maxSpeed: 320,
  brake: 200, // deceleration when braking
  drag: 0.35, // gentle space drag so the ship settles
  maxHull: 100,
  maxFuel: 100,
  fuelDrain: 2.6, // fuel per second of thrust
  pulseCost: 5, // fuel for one repulsor pulse
  pulseRadius: 170,
  pulseCooldown: 1.6, // seconds
  surveyRange: 150, // must be this close to a target to survey it
  surveyTime: 1.6, // seconds a survey takes
  dockRange: 130, // distance to dock at a station
};

export const WIN = {
  targets: 6, // survey all six worlds, then return home
};

// The six survey targets. Each has a home in the sector, a colour, a
// resource it yields and a short line the log prints when it is found.
export const TARGETS = [
  {
    id: 'ember',
    name: 'Ember Prime',
    kind: 'planet',
    x: 3200, y: 900,
    radius: 92,
    colour: '#e2583e', dark: '#7a2413', glow: '#ff7a4d',
    resource: 'ore', amount: 45,
    blurb: 'a lava world, its rivers of molten rock rich in ore',
  },
  {
    id: 'verdant',
    name: 'Verdant Hollow',
    kind: 'planet',
    x: 900, y: 3100,
    radius: 84,
    colour: '#3fae6a', dark: '#14532b', glow: '#6fe39a',
    resource: 'crystal', amount: 40,
    blurb: 'a jungle world hiding crystal groves under its canopy',
  },
  {
    id: 'glacies',
    name: 'Glacies',
    kind: 'planet',
    x: 3300, y: 3300,
    radius: 78,
    colour: '#9fd8ef', dark: '#2c5f7a', glow: '#cfeeff',
    resource: 'ore', amount: 35,
    blurb: 'an ice world, its glaciers veined with bright ore',
  },
  {
    id: 'zephyr',
    name: 'Zephyr',
    kind: 'planet',
    x: 800, y: 800,
    radius: 110,
    colour: '#d9a05b', dark: '#6e4a1e', glow: '#f2c078',
    resource: 'fuel', amount: 50,
    blurb: 'a gas giant whose clouds refine into clean fuel',
  },
  {
    id: 'cinder',
    name: 'Cinder Reef',
    kind: 'planet',
    x: 2100, y: 1900,
    radius: 70,
    colour: '#b08bd9', dark: '#4c2a72', glow: '#cda6f2',
    resource: 'crystal', amount: 45,
    blurb: 'a shattered moon, its shards glittering with crystal',
  },
  {
    id: 'meridian',
    name: 'Derelict Meridian',
    kind: 'derelict',
    x: 2100, y: 3400,
    radius: 64,
    colour: '#c9a86a', dark: '#5c4a26', glow: '#ffe1a1',
    resource: 'relic', amount: 1,
    blurb: 'a dead freighter, its vault still holding one relic',
  },
];

// Stations. Haven Ring is home: dock to repair and to finish the run.
// Waystation K-7 sells fuel for ore.
export const STATIONS = [
  {
    id: 'haven',
    name: 'Haven Ring',
    x: 2100, y: 2100,
    radius: 86,
    colour: '#4dd0e1', dark: '#0e5561', glow: '#8feefb',
    role: 'home',
  },
  {
    id: 'waystation',
    name: 'Waystation K-7',
    x: 3500, y: 2100,
    radius: 60,
    colour: '#f2b705', dark: '#7a5a00', glow: '#ffd94d',
    role: 'fuel',
  },
];

export const ASTEROIDS = {
  count: 26,
  minRadius: 14,
  maxRadius: 42,
  minSpeed: 12,
  maxSpeed: 46,
  damage: 9, // hull lost per hit
  knockback: 150,
};

export const RESOURCES = {
  ore: { label: 'Ore', colour: '#e2583e', value: 1 },
  crystal: { label: 'Crystal', colour: '#b08bd9', value: 3 },
  relic: { label: 'Relic', colour: '#f2b705', value: 25 },
  fuel: { label: 'Fuel', colour: '#4dd0e1', value: 0 }, // fuel refills the tank, it is not cargo
};

export const SCORE = {
  perSurvey: 100,
  perResourceValue: 10, // points per unit of cargo value delivered
  timeBonusPerSecond: 2, // bonus for finishing fast, up to a cap
  timeBonusCap: 600,
  distressPenalty: 50,
};

export const KEYS = {
  thrust: ['KeyW', 'ArrowUp'],
  brake: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  survey: ['KeyE'],
  pulse: ['Space'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  start: ['Enter'],
  restart: ['KeyR'],
};
