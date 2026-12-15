# Miss Primm's Glasshouse, 1897

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/kimikuman12/glasshouse-1897/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/kimikuman12/glasshouse-1897/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

The same Victorian botanical glasshouse **before and after the great storm of
1897**. Miss Primm stands mid-prune in both panels, shears in one hand and a
potted fern in the other, while the weather rearranges her world around her:
a roof pane cracks, the orchid blooms, the tortoise ambles off, the umbrella
opens itself, her straw boater becomes a sou'wester, the watering can tips,
the teapot starts steaming, a robin takes shelter, the lantern is lit, the
fern flowers, a puddle spreads, and the sunflower turns to face the storm.
Find what the weather rearranged — click either panel to ring a difference.

## What's inside (exact counts)

- **100 scenes** across **7 glasshouse wings** — Palm House, Orchid Wing,
  Fern Grotto, Cactus Court, Waterlily Tank, Herb Spiral, Winter Orangery —
  each wing with its own palette and signature planting.
- **5–12 differences per scene** (seeded generation from a catalogue of 12
  story events; scene 1 is the full 10-difference storm).
- **6 modes**: Ledger (story), Timed (90 seconds a scene), Master (no hints),
  Daily (one seeded storm a day), Reverse (ring 5 things that stayed the
  same), Marathon (10 scenes back to back).
- **12 gardener ranks**, from Seedling to Miss Primm Herself.
- Hints (gold rings, −40), wrong clicks cost 25 and break your streak,
  streak bonuses, a zoom lens, keyboard play, optional WebAudio chimes,
  progress saved in localStorage. No assets, no network: every leaf, pane
  and tortoise is painted by the game's own code.

## Play

Open `game/index.html` in a browser, or serve the folder:

```sh
npx serve game        # or any static server
```

Entry harness (what the grader runs):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Regenerate the screenshots from the game's own painting code (Node stdlib
rasterizer, no browser needed):

```sh
node tools/render-shots.mjs
```

## Controls

| Input | Action |
|---|---|
| Click / tap either panel | Ring a difference |
| Arrow keys + Enter (Tab swaps panel) | Keyboard ringing |
| H | Hint (not in Master mode) |
| Z | Zoom lens |
| N | Next scene |
| 1–6 | Ledger / Timed / Master / Daily / Reverse / Marathon |
| M | Seven-wings map |
| L | Ledger of ranks and modes |

## Layout

- `game/` — the static game (`index.html` + `src/*.js`, ES modules, offline)
- `main.ts` — entry harness: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via the vendored make.fun library
- `vendor/makefun-game.ts` — vendored make.fun dossier library (unchanged)
- `screenshots/` — 4 PNGs rendered by `tools/render-shots.mjs` executing the
  same painting code the browser runs
- `shots.json` — screenshot states (`?shot=hero|wings|orchid|ledger`)

MIT licensed. Built for the make.fun best-spot-the-difference-game bounty.
