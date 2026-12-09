# Dashboard v6: all 758 protocols on the page

Dashboard v6 changes no model constant. The model stays radar-6, and the
board is the same 289 rows with the same numbers. What changes is coverage:
the dashboard now shows every protocol the snapshot carries, and every
detail view carries a size curve and a farming-economics line.

## Why the model did not move

Four model levers were measured, and all four are spent:

- **Maturity.** Radar-4 widened the age step to 0.3 + 0.7 and gained 2.0
  points (88.49% to 90.52%). Radar-5 widened it again to 0.2 + 0.8 and
  lost 2.9 points (90.52% to 87.64%). The lever is done.
- **Growth.** Sandbox trials shuffle the middle of the board without
  moving the top, and the snapshot's own live tokens show no signal:
  median market cap over TVL does not rise or fall with the seven-day
  change in any band with more than a handful of rows.
- **Fitted constants.** An OLS of log market cap on log TVL, seven-day
  change, log age and chain count over the snapshot's 95 live tokens
  with a listing date gives R-squared 0.20, a negative age coefficient
  and residuals spanning a factor of 6.7. Fitting constants to this
  data is fitting noise.
- **TVL exponent.** Radar-6 applied the fitted log-log slope
  conservatively as 0.7 and scored 90.14%, 0.38 points below radar-4.
  The exponent is the only change radar-6 made, and it is spent too.

One more candidate was tested for v6 and rejected: **per-category
multiples.** Grouping the 129 live tokens with a market cap into
super-groups, the medians do separate — Bridge 0.99, DEX 0.34, Yield
0.17, Lending 0.13, Staking and liquid staking 0.03, Derivatives 1.52 —
but the ranges overlap so heavily that no factor can be defended:
Bridge runs p25–p75 0.195–1.527, Staking 0.015–0.186, Lending
0.033–1.027, DEX 0.068–1.754, with only 14–18 rows per group. A Bridge
protocol at its 25th percentile is worth the same multiple as a Staking
protocol at its 75th, so a 30x Bridge-versus-Staking factor would be a
number invented from medians, not a valuation. The model keeps one
function for every protocol.

## The coverage gap

The snapshot carries 758 protocols:

| Group | Count | Shown before v6 |
|---|---:|---:|
| Rankable pre-token (the board) | 289 | 289 |
| Live-token (already trades) | 416 | 24, top by market cap |
| Pre-token, not rankable | 53 | 0 |
| **Total** | **758** | **313** |

445 protocols the snapshot knows were invisible. The 53 not-rankable
pre-token protocols split into 42 exchanges and 11 versioned pools:
an exchange is not a token launch to farm, and a versioned pool — a
name ending in a release marker like V2 or 3.0 — is one release of
another protocol, not a protocol of its own. Both groups are real
entries in the snapshot, so v6 lists them instead of hiding them.

What v6 changes, in code:

- `lib/model.ts`: `liveRows` returns every live-token protocol, all
  416, sorted by market cap with the no-market-cap rows after the
  ones that have one; the old 24-row cap is gone, and with it the
  exclusion of exchange tokens from the live list. A new
  `excludedRows` returns the 53 pre-token protocols the board does
  not rank, each with its reason, largest TVL first. `buildRadar`
  carries both lists into `data.js`, so the page renders them from
  the same dataset as the board.
- `dashboard/app.js`: the Live token tab renders the full live list
  and, below it, a "Not ranked, on purpose" table with the 53
  excluded protocols and their reasons. The lede gains a fifth fact,
  "Not ranked, with reason: 53", and its copy now says nothing the
  snapshot knows is hidden.
- The board, the farm plans, the sandbox and the model panel are
  unchanged. The ranked board is still 289 rows, ranks 1–289,
  implied values non-increasing, all 40 watchlist slugs covered.

## The size curve

Every detail drawer now plots the size curve: all 289 ranked protocols
as dots, log TVL on the horizontal axis against log implied value on
the vertical, with the protocol in gold. The curve is the model made
visible — the sub-linear TVL base means the dots bend, and a dot above
the pack is a protocol the model values more than its TVL alone would
suggest. The plot is drawn from the same `data.js` rows as the board,
so the picture and the numbers cannot disagree.

## Farming economics

The farm plan now states what it costs against what it is for. A plan
spends seven transactions — one to set up, one to deposit, four weekly
motions, one to withdraw — at the gas price of the protocol's first
chain, plus the capital at stake (halved while the seven-day trend
falls, as before). The detail view adds the two up and shows the total
as a share of the protocol's implied value.

Worked example, Binance staked ETH, rank 1: first chain Ethereum, so
gas is $5 a transaction and $35 across the plan; TVL above $5B sets
capital at $250, halved to $125 because its TVL fell 14.31% in seven
days. Total $160 against an implied value of $238,098,321 — less than
0.01%. The share is always tiny, which is the point: the farm costs
almost nothing against what the model thinks the launch is worth, and
a reader can now see that arithmetic instead of taking it on trust.

## Verification

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

The build reports 758 protocols, 40 on the watchlist, 289 rows scored
(249 early, 416 live set aside). Checks: 289 rows, ranks exactly
1–289, implied values non-increasing, all 40 watchlist slugs covered,
7 farm steps per row, dossier under 1.5 MiB and dossier text under
65,536 bytes. The dashboard renders with no network, and the four
screenshots are taken fresh with the Playwright script in `/tmp/pw`.
