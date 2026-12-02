# Lantern Roof Garden — 14 crops, 4 seasons, 1 night-market rooftop

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/duckey11/best-gardening-game-20261201-2200-r4/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/duckey11/best-gardening-game-20261201-2200-r4/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete 2D gardening game that runs as plain static files — no build step, no network, no accounts. You inherit a rooftop garden above your grandmother's night-market stall: 15 beds plus a little greenhouse, 14 original crops, 4 seasons of 7 days each, a rain barrel that fills when it rains, crows that steal your ripe fruit, and five named neighbours who order exactly what they crave.

## How to play

- **Plant:** pick a seed from the Seed Shop, then click an empty bed.
- **Water:** click a bed with the watering can (key 2). Soil moisture and fertility carry between days — water today and the bed is still damp tomorrow. Rain waters everything for free and refills the rain barrel.
- **Grow:** plants grow overnight through 5 visible stages, each crop with its own silhouette and colour. Each crop pays off on its own schedule (2 to 8 days) and three crops each season sell at a 1.5x seasonal bonus — plant for now, or wait for the season that rewards you.
- **Harvest & sell:** pick ripe crops into the harvest basket, sell them all with the green Sell all button, and deliver neighbours' orders for bonus coins and reputation.
- **Pests:** click the crow to shoo it away, cure aphids with natural spray, post scarecrows, cover beds before a storm, and keep a beehive — bees boost the yield of neighbouring beds.
- **Weather:** a 3-day forecast tells you when rain is coming and when a storm will damage uncovered crops.
- **End Day (Enter):** grows everything overnight and shows a day report. Day 28 is the Harvest Festival: final score, medals (7, from First Harvest to Legendary Gardener), and Play Again.

Keys: 1 hand · 2 watering can · 3 shovel · Enter end day · M mute. Sound and music are synthesized live with WebAudio — no audio files.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static server. Screenshot scenes are deterministic: `?shot=cover|market|storm|title&seed=7`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the kit's `buildDossier`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Running it twice produces byte-identical output.
