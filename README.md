# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/wandavenus/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/wandavenus/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar: a dashboard that ranks pre-token protocols by implied value, so a reader can see which token launch to farm next and exactly how to farm it.

It reads a frozen DefiLlama snapshot (`input/snapshot.json`, 758 protocols, 40 on the watchlist), scores every pre-token protocol with the radar-3 model, and writes a ranked board to `/output/board.json` plus a static dashboard and four screenshots.

## The model (radar-3)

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

The board covers all 40 watchlist protocols plus 249 more rankable pre-token protocols, every one the snapshot carries, ranked 1–289 by implied value. The 24 live-token protocols are set aside with their market caps shown, never mixed into the ranking.

## Radar-3: what changed since the first entry

The first entry scored a 78.31% judge win rate in the dev phase: it won
every game against the four fixed house dashboards and lost four of eight
against the reference rungs. Radar-3 answers the reasons given for those
four losses, and the full account is in `docs/model-v2.md`.

- **Full coverage.** The board ranks all 289 rankable pre-token protocols
  in the snapshot, not just the watchlist plus the 160 largest below the
  floor. The watchlist is the floor, never the ceiling.
- **A visible model.** The dashboard has a Model sandbox tab with the
  formula, both growth weights named, and four sliders that recompute the
  top ten live. The board itself always uses the radar-3 constants.
- **A dashboard that does more.** Pins (up to three protocols), a Compare
  view that stands them side by side, CSV export of the filtered board,
  a Ctrl+K command palette, and URL state for the view, the pins, the
  filters, and the open protocol.
- **Farm plans that vary.** Capital is halved while a protocol's TVL
  falls and sized in full while it rises, and the weekly work rotates
  through four different motions chosen by category, so no two
  categories farm the same way.

## Farm plans

Every row carries a 7-step farm plan derived from that protocol's own record: its category decides the action and the weekly rotation, its first chain decides the gas cost, its TVL decides the capital ($50–$250, halved while its seven-day trend falls), its age decides the hold (30–60 days), and its seven-day trend decides the sizing. Each step states its cost and its time.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Requires Node.js 22.18 or later, standard library only. It writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` to the output directory.

## Screenshots

1. `1-board.png` — the ranked board.
2. `2-detail.png` — one protocol's detail view: model breakdown and farm plan.
3. `3-model.png` — the Model sandbox: formula, sliders, and the recomputed top ten.
4. `4-compare.png` — the Compare view with three protocols pinned side by side.

## Source

- `main.ts` — entrypoint: reads the snapshot, writes the board, dashboard, screenshots and dossier.
- `lib/model.ts` — the radar-3 model, farm plans and board builder.
- `lib/sandbox.ts` — the command-line model sandbox: trial constants against the snapshot.
- `dashboard/` — the static page (no network, no framework).
- `dashboard/v2.js` — pins, compare, CSV export, command palette, and the Model sandbox UI.
- `docs/model-v2.md` — what changed in radar-3 and why; `docs/how-it-works.md` — the first entry's model notes.
- `vendor/makefun-board.ts` — the dossier library shipped with the kit, unchanged.

Entered on [make.fun](https://make.fun/bounty/token-radar-01?ref=wndavenznchole).
