# STARLIGHT SALVAGE — a space exploration game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mamamuda-wikwik/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mamamuda-wikwik/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original space exploration game for the make.fun competition
**"Make the best space exploration game"** ($175, 50 paid places).

## The game

**STARLIGHT SALVAGE** puts you at the helm of the salvage ship SS Kestrel
in the Shattered Belt, a star sector with six worlds worth reaching. Fly
with the keyboard, pick targets with the mouse, survey planets for ore,
crystal and relics, mind your fuel and hull, and bring the Kestrel home
to Haven Ring.

- **Fly:** W thrusts, A/D steers, S brakes. The ship has real momentum,
  so plan your burns — and watch the asteroids.
- **Survey:** fly close to a world and hold E. Each survey takes a
  moment and fills the hold: Ember Prime's ore, Verdant Hollow's
  crystal, Zephyr's fuel, and one relic in the derelict Meridian.
- **Survive:** thrust burns fuel, asteroids cost hull. Dock at Haven
  Ring to repair, at Waystation K-7 to refuel. Space fires a repulsor
  pulse that shoves rocks away. Run dry and the distress beacon answers
  once, at a price.
- **Win:** survey all six worlds, then dock at Haven Ring. The faster
  you finish, the bigger the time bonus.
- **See it all:** hull and fuel bars, a cargo manifest with its value,
  a live sector minimap, a ship's log of everything found, and a
  navigation arrow that points at your target. Sound is synthesized
  live with WebAudio — no audio files.

## Play it

Serve `game/` with any static server and open it in a desktop browser:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

No build step, no network request: every file the game loads lives
under `game/`, and the sounds are generated in code.

## Files

- `main.ts` — the grader entrypoint (Node 22, standard library only):
  copies `game/` and `screenshots/` to `/output` (or
  `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the vendored
  make.fun library. The output directory falls back to the OS temp
  directory, never to the working directory.
- `vendor/makefun-game.ts` — the make.fun dossier library, copied from
  the competition kit unchanged.
- `game/index.html` — the page; opens in desktop Chrome and plays.
- `game/src/config.js` — the ship, the sector, the six worlds and the
  two stations, all tuned in one place.
- `game/src/main.js` — the game loop, physics, survey, docking,
  collisions, scoring and the win/lose flow.
- `game/src/render.js` — everything drawn on one canvas: starfield,
  planets, the ship, particles and the whole HUD.
- `game/src/world.js` — the seeded sector: stars, nebulae, asteroids,
  cargo and the ship's log.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — WebAudio sound, synthesized, no audio files.
- `game/src/shots.js` — the `?shot=start|play|end` scenes used for
  the screenshots.
- `game/src/random.js` — a seeded PRNG so a run is reproducible.
- `screenshots/` — three real renders of the game's own code:
  `1-start.jpg` (title), `2-play.jpg` (mid-survey), `3-end.jpg`
  (victory).
- `shots.json` — the shot list used to take the screenshots.

## Controls

| Key | Action |
| --- | ------ |
| W / ↑ | Thrust |
| A / D · ← / → | Steer |
| S / ↓ | Brake |
| E (hold) | Survey a nearby world |
| Space | Repulsor pulse (pushes asteroids away, costs fuel) |
| Click a world | Set it as your navigation target |
| P / Esc | Pause |
| M | Mute |
| Enter | Launch · R | Fly again |

## License

MIT. See `LICENSE`.
