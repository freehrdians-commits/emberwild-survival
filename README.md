# Emberwild — Survive the Long Night

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/freehrdians-commits/emberwild-survival/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/freehrdians-commits/emberwild-survival/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

A complete 2D survival game that runs offline in a desktop browser from static files. You are a lone survivor on a wild island: gather wood, stone, berries and fiber by day, build a campfire, a shelter and a torch, cook meals, and hold off the wolves that hunt every night. Health, hunger, warmth and stamina are all on the line — survive as many nights as you can.

## Play

Serve `game/` with any static server (or `node serve.ts`) and open `game/index.html` in desktop Chrome.

- **WASD / arrows** — move
- **E** — gather / chop / mine the nearest tree, rock, bush or grass
- **Space / click** — swing the axe at wolves
- **F** — eat berries
- **1** — build a campfire (5 wood, 3 stone): warmth and light
- **2** — build a shelter (8 wood, 4 fiber): safety from the cold
- **3** — light a torch (2 wood, 1 fiber)
- **4** — cook a meal at a campfire (3 berries): +45 food, +10 health
- **P** — pause, **R** — restart

One day lasts 100 seconds: dawn, day, dusk, then night, when wolves spawn and the cold bites. Stay near fire or shelter, keep your hunger up, and each dawn you survive scores 100 points.

## Layout

- `game/index.html` — the page, canvas only, no network requests
- `game/src/config.js` — all tuning numbers in one place
- `game/src/random.js` — seeded generator for the world and the screenshot scenes
- `game/src/world.js` — island generation, gathering, crafting, wolves, survival simulation
- `game/src/render.js` — canvas drawing, day/night sky and firelight, HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files
- `game/src/shots.js` — deterministic staged scenes behind `?shot=start|play|night`
- `game/src/main.js` — game loop, camera, title / play / game-over screens
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — three real renders of the game's own code

Original art, sounds and names throughout — nothing copied from a commercial game.
