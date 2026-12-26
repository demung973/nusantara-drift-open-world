# 🏮 Nusantara Drift — Kepulauan Tujuh Lentera
[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/demung973/nusantara-drift-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/demung973/nusantara-drift-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

[![make.fun bounty](https://img.shields.io/badge/make.fun-best--open--world--game-gold)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Offline](https://img.shields.io/badge/plays-offline-blue)](game/index.html)

An open-world game in a fantasy Indonesian archipelago, built for the
make.fun **"Make the best open world game"** bounty by
[@demung973](https://github.com/demung973). Pure canvas, no libraries,
no network requests: open `game/index.html` in a desktop browser and play.

## The world

Eight named islands across a 5200 × 3400 sea — a spice port, rice
terraces, a jungle waterfall, a smoking volcano, a stepped temple, a
lighthouse, ruins and a clove grove — joined by dotted sailing lanes
and reef hazards. The minimap and the full parchment map (M) always
match the world: islands, routes, landmarks, lanterns, boat and you.

## The task

Seven lantern shrines stand across the archipelago. A golden dashed
route and a compass point to the current one; reaching it on foot
lights it and sends you onward, alternating footpaths and open sea.
Along the way: discover 9 landmarks, ferry spice sacks from the clove
grove to the market, gather pearls, shells, coins and gems, and talk
to the villagers (F) for directions.

## Crossing the world

- **On foot** — WASD / arrows / hold the mouse, Shift to run (stamina).
  Feet stay on land; you wade to the shoreline and stop.
- **By boat** — press E at the dock to board, sail the lanes with a
  wake behind you, E again to step ashore. The hull stays on water.

Day rolls into golden dusk, the lighthouse beam sweeps the sea, birds
cross the sky, and generated WebAudio waves, chimes and footsteps
carry the sound. No image or audio files: every pixel is drawn by the
game's own code.

## Source layout

| File | Job |
| --- | --- |
| `game/src/world.js` | Islands, landmarks, lanterns, routes, nature scatter |
| `game/src/render.js` | Sea, terrain, volcano, temple, lighthouse, shrines |
| `game/src/player.js` | Traveller + boat movement, terrain rules, drawing |
| `game/src/quests.js` | Seven Lanterns route, errands, discoveries, score |
| `game/src/hud.js` | Quest card, minimap, parchment map, compass, victory |
| `game/src/audio.js` | Generated waves, chimes and footsteps |
| `game/src/main.js` | Game loop, input, camera, day cycle |
| `main.ts` | Hand-in: copies `game/` + `screenshots/`, writes dossier |

Screenshots are real renders of the game staged mid-journey with
`?shot=cover|map|sail|temple`.
