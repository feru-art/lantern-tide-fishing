# lantern-tide-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/feru-art/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/feru-art/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lantern Tide** — a fishing game at first light. Charge your cast from the
lantern dock, read the bobber (small dips are nibbles — wait for the splash),
strike, then work the tension needle: hold to reel, release before the red,
and answer each species' fight pattern. Three spots (Lantern Pier, Reed Cove,
Deep Channel) and a turning day (dawn, midday, dusk, night) change who bites;
eight species fill the logbook, today's order pays a bonus, and the gear shop
sells a longer rod, a smoother reel and a glow lure that change the cast, the
tension zone and the rare-fish odds. Keyboard and mouse, no build step, no
network: static files under `game/`.

## Run it

```sh
node serve.ts
# then open http://localhost:8080/
```

Hand in / verify the dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it plays

- **Cast** — hold SPACE or mouse to charge, release to cast. The dotted arc
  and landing ring show where the bobber will fall; farther casts reach
  rarer fish.
- **Read the bite** — a fish shadow circles the bobber (its size is a clue),
  nibbles dip it gently, and the real bite is a splash, a ring and a shout.
  Strike early and you scare it; strike late and it spits the hook.
- **Fight** — hold to reel, release to bleed tension. Surgers lunge, runners
  dash, divers drag deep; keep the needle out of the red or the line snaps.
- **The day** — every catch is counted and sold into the logbook rail: fish
  today, coins, today's order, who bites when, the species log, the shop.
  Spots switch with 1·2·3 or the tabs; gear buys with click or Q·W·E.

## Layout

- `game/index.html` + `game/src/style.css` — page frame.
- `game/src/main.js` — game loop: cast, bite, fight, landing, HUD.
- `game/src/species.js` — the eight fish: data, habitats, silhouettes.
- `game/src/world.js` — sky, water, dock, angler, lanterns.
- `game/src/panel.js` — logbook rail: order, forecast, log, shop, spots.
- `game/src/audio.js` — WebAudio cast, nibble, bite, reel and landing sounds.
- `main.ts` — copies `game/` + `screenshots/` to the output and writes
  `dossier.json` with the kit's `buildDossier` (`vendor/makefun-game.ts`).
- `screenshots/` — four renders of the game itself; the first is the cover.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
