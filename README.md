# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/wandavenus/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/wandavenus/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar: a dashboard that ranks pre-token protocols by implied value, so a reader can see which token launch to farm next and exactly how to farm it.

It reads a frozen DefiLlama snapshot (`input/snapshot.json`, 758 protocols, 40 on the watchlist), scores every pre-token protocol with the radar-2 model, and writes a ranked board to `/output/board.json` plus a static dashboard and three screenshots.

## The model (radar-2)

```
implied = round( tvl_usd x 0.25
  x (1 + clamp(change_7d, -60, 120) / 100 x 0.5 up, 0.8 down)
  x (0.6 + min(age_days, 1095) / 1095 x 0.4)
  x (1 + min(chains - 1, 4) x 0.05) )
```

- **TVL** is the base: a bigger protocol has more to distribute.
- **Seven-day growth** moves the value up or down; falling TVL is weighted harder (0.8) than rising TVL (0.5), because capital leaving says more about a launch than capital arriving.
- **Age with no token** is maturity: the longer a protocol has run with no token on record, the closer its launch.
- **Chain count** adds up to 20%: a protocol live on more chains has more wallets to reach when its token launches.
- No protocol name is ever special-cased. The same function scores every row, and the dashboard recomputes each row live so the page and the board always agree.

The board covers all 40 watchlist protocols plus 160 early pre-token protocols below the $50M floor, ranked 1–200 by implied value. The 24 live-token protocols are set aside with their market caps shown, never mixed into the ranking.

## Farm plans

Every row carries a 7-step farm plan derived from that protocol's own record: its category decides the action, its first chain decides the gas cost, its TVL decides the capital ($50–$250), its age decides the hold (30–60 days), and its seven-day trend decides what to watch. Each step states its cost and its time.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Requires Node.js 22.18 or later, standard library only. It writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` to the output directory.

## Screenshots

1. `1-board.png` — the ranked board.
2. `2-detail.png` — one protocol's detail view: model breakdown and farm plan.
3. `3-filtered.png` — the board filtered to the Lending category.

## Source

- `main.ts` — entrypoint: reads the snapshot, writes the board, dashboard, screenshots and dossier.
- `lib/model.ts` — the radar-2 model, farm plans and board builder.
- `dashboard/` — the static page (no network, no framework).
- `vendor/makefun-board.ts` — the dossier library shipped with the kit, unchanged.

Entered on [make.fun](https://make.fun/bounty/token-radar-01?ref=wndavenznchole).
