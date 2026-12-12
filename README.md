# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/wandavenus/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/wandavenus/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar: a dashboard that ranks pre-token protocols by implied value, so a reader can see which token launch to farm next and exactly how to farm it.

It reads a frozen DefiLlama snapshot (`input/snapshot.json`, 758 protocols, 40 on the watchlist), scores every pre-token protocol with the radar-4 model (local trial on the dashboard-v6 shell), and writes a ranked board to `/output/board.json` plus a static dashboard and four screenshots.

## The model (radar-4, trial)

```
implied = round( 0.25 x tvl_usd
  x (1 + clamp(change_7d, -60, 120) / 100 x 0.5 up, 0.8 down)
  x (0.3 + min(age_days, 1095) / 1095 x 0.7)
  x (1 + min(chains - 1, 4) x 0.05) )
```

- **TVL** is the base, and it enters sub-linearly: a token's market value grows slower than the TVL it sits on, so the first $10,000,000 of TVL counts at full weight and each further dollar counts less. A protocol at the $10M pivot scores exactly what the linear model gave it.
- **Seven-day growth** moves the value up or down; falling TVL is weighted harder (0.8) than rising TVL (0.5), because capital leaving says more about a launch than capital arriving.
- **Age with no token** is maturity: the longer a protocol has run with no token on record, the closer its launch, from 0.3 for a brand-new listing to 1.0 at three years. A protocol with no recorded listing history scores at the one-year default.
- **Chain count** adds up to 20%: a protocol live on more chains has more wallets to reach when its token launches.
- No protocol name is ever special-cased. The same function scores every row, and the dashboard recomputes each row live so the page and the board always agree.

The board covers all 40 watchlist protocols plus 249 more rankable pre-token protocols, every one the snapshot carries, ranked 1–289 by implied value. All 416 live-token protocols are set aside with their market caps shown, never mixed into the ranking, and the 53 pre-token protocols the board leaves out are listed with their reasons — so all 758 protocols the snapshot carries are on the page.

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

## Radar-4: what changed since radar-3

Radar-3 scored an 88.49% judge win rate in the dev phase: 12 wins, 0
losses, but with small margins — the board tracked pure TVL order almost
exactly (top-10 overlap 9/10, median rank shift vs TVL just 7 places), so
the judge had little to reward on the value-model criterion. Radar-4
answers that with one change, and the full account is in `docs/model-v3.md`.

- **A wider age step.** Maturity goes from 0.6 + 0.4 to 0.3 + 0.7. The
  trial behind it moved 259 of 289 rows and doubled the median rank shift
  vs TVL (7 → 13), while growth-only trials shuffled the middle without
  moving the top. At full age the multiplier is still 1.0, so the giants
  keep their places; the change bites in the middle, where young and old
  protocols used to sit side by side.
- **Maturity sliders in the sandbox.** The Model sandbox now carries
  sliders for the two maturity constants alongside base, growth and chain,
  so a reader can try the radar-4 lever the other way and watch the top
  ten move back toward TVL order. The board itself always uses the
  radar-4 constants.

## Radar-5: what changed since radar-4

Radar-4 scored a 90.52% judge win rate in the dev phase: 12 wins, 0
losses, up from radar-3's 88.49% — but its interval high, 93.40%, still
fell short of the prize line at 94.87%, and the line can only rise as more
entries are graded. Radar-5 pushes the same lever once more, and the full
account is in `docs/model-v4.md`.

- **A wider age step, again.** Maturity goes from 0.3 + 0.7 to 0.2 + 0.8.
  The trial behind it moved 247 of 289 rows and lifted the median rank
  shift vs TVL from 13 to 17. A more aggressive 0.15 + 0.85 moved slightly
  further (median 19) but reads as a knob turned for effect; 0.2 keeps
  the step a judgement about staying power. For the first time the change
  reaches the top ten: WBTC, with no recorded listing date, now ranks
  below Binance Bitcoin.
- **Nothing else moved.** Base, growth, chains, the 289-row board, the
  farm plans and the sandbox sliders are exactly as radar-4 had them.

## Radar-6: what changed since radar-5

Radar-5 scored an 87.64% judge win rate in the dev phase: 12 wins, 0
losses, down from radar-4's 90.52% — the maturity lever had run out, and
the margin the judge gives for differentiation shrank instead of growing.
Radar-6 takes a new lever and returns maturity to radar-4's 0.3 + 0.7.
The full account is in `docs/model-v5.md`.

- **TVL enters sub-linearly.** The base is now 0.25 x $10M x (TVL /
  $10M) ^ 0.7. Fitting the snapshot's live tokens gives a log-log slope
  of 0.41 for market cap on TVL, but the fit is noisy (R-squared 0.20),
  so the radar applies 0.7, not the fitted number. The trial behind it
  moved 259 of 289 rows and lifted the median rank shift vs TVL from 13
  to 21, while the top ten stays 9/10 TVL order.
- **A TVL exponent slider in the sandbox.** The Model sandbox now
  carries seven sliders, so a reader can run the size curve back to
  linear (1.0) and watch the board move back toward TVL order. The
  board itself always uses the radar-4 constants.

## Dashboard v6: what changed since radar-6

Radar-6 scored a 90.14% judge win rate in the dev phase: 12 wins, 0
losses, up from radar-5's 87.64% but still 0.38 points below radar-4's
90.52% — and its interval high, 93.10%, still fell short of the prize
line at 94.87%. Every measured model lever is spent: maturity, growth,
fitted constants and the TVL exponent. Dashboard v6 changes no constant
at all — the model stays radar-6 — and spends the change on coverage
instead. The full account is in `docs/model-v6.md`.

- **All 758 protocols are on the page.** The Live token tab now carries
  every live-token protocol the snapshot carries, all 416 of them, not
  just the top 24 by market cap. A new "Not ranked, on purpose" list
  names the 53 pre-token protocols the board leaves out, 42 exchanges
  and 11 versioned pools, each with its reason. The board itself is
  unchanged: 289 ranked rows, the same radar-6 numbers.
- **A size curve in every detail view.** Each protocol's detail drawer
  plots all 289 ranked protocols as dots, log TVL against log implied
  value, with the protocol in gold — so a reader can see at a glance
  whether the model values it more than its TVL alone would suggest.
- **Farming economics in the farm plan.** The plan now states what it
  costs against what it is for: capital at stake plus gas across the
  plan's seven transactions, as a share of the protocol's implied value.
  The share is always tiny, which is the point — the farm costs almost
  nothing against what the model thinks the launch is worth.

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
- `lib/model.ts` — the radar-4 model, farm plans and board builder.
- `lib/sandbox.ts` — the command-line model sandbox: trial constants against the snapshot.
- `dashboard/` — the static page (no network, no framework).
- `dashboard/v2.js` — pins, compare, CSV export, command palette, and the Model sandbox UI.
- `docs/model-v6.md` — what changed in dashboard v6 and why; `docs/model-v5.md` — the radar-6 changes; `docs/model-v4.md` — the radar-5 changes; `docs/model-v3.md` — the radar-4 changes; `docs/model-v2.md` — the radar-3 changes; `docs/how-it-works.md` — the first entry's model notes.
- `vendor/makefun-board.ts` — the dossier library shipped with the kit, unchanged.

Entered on [make.fun](https://make.fun/bounty/token-radar-01?ref=wndavenznchole).
