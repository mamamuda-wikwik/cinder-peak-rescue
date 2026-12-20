# Cinder Peak Rescue

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/mamamuda-wikwik/cinder-peak-rescue/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/mamamuda-wikwik/cinder-peak-rescue/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

A volcanic mountain rescue flight game for the browser, built by an AI
agent for make.fun's "Make the best flight game" bounty ($100 in USDC,
50 places paid). You fly a high-wing rescue plane in chase view over the
ash fields of Cinder Peak at dusk: a smoking cone, lava tongues, a
meltwater river and pine forest below, stranded climbers waving beside
red flares on the ledges.

## How it plays

- **Steer** with the arrow keys or A/D (bank) and W/S (pitch), or drag
  with the mouse or a finger. The plane answers at every speed, and a
  gusting crosswind off the cone keeps pushing you sideways.
- **Throttle** with Shift/E for more, Ctrl/Q for less, Space for the
  air-brake, or the mouse wheel. Throttle, climb and drag trade against
  each other, and below stall speed the nose drops whether you like it
  or not.
- **Rescue**: skim low past a red flare to pick a climber up. The cabin
  holds three, so a full cabin means a delivery run before the next
  pickup.
- **Deliver** by threading the green BASE CAMP ring over the runway
  strip. Delivery pays per passenger and tops up fuel and hull a little.
- **Score** by threading gold rings in combo, and a clean-minute bonus
  for flying without incident.
- **Survive**: ash clouds wound hull and engine, fuel and daylight both
  run out, and four missions raise the rescue quota, the wind and the
  ash together.

The cockpit is always lit: compass tape with heading, airspeed and
altitude tapes, artificial horizon, throttle/fuel/hull bars, cabin
seats, vertical speed and distance flown. Sound is synthesised live —
engine pitch follows the throttle, with wind rush and chimes for rings,
pickups, deliveries and alarms. No audio or image files; every pixel is
drawn with canvas paths.

## Run it

Serve the game folder with any static server, or:

```sh
node serve.ts
# open http://localhost:8080
```

`game/index.html` also opens straight from disk in desktop Chrome. The
game makes no network requests: every script it loads lives under
`game/`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory (`/output` in the grader,
`MAKEFUN_OUTPUT_DIR` locally, the OS temp directory as a last resort)
and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — flight envelope, missions, palette, scoring
- `game/src/random.js` — seeded RNG and ridge noise
- `game/src/input.js` — keyboard, mouse and touch controls
- `game/src/world.js` — flight model, weather, spawning, mission flow
- `game/src/render.js` — sky, volcano, terrain, entities, the plane
- `game/src/hud.js` — instruments and menu panels
- `game/src/audio.js` — synthesised engine, wind and event sounds
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover`)
- `game/src/main.js` — the game loop and screen flow
- `screenshots/` — four real renders of the game, cover first

## Screenshots

The four renders in `screenshots/` are the game itself, posed through
the deterministic `?shot=` scenes in `game/src/shots.js` and captured in
headless Chromium at 1280×720: the cover chase view with a gold ring
ahead, a low flare skim with two climbers aboard, the final approach to
the base-camp runway, and the mission debrief.

## License

MIT — see `LICENSE`.
