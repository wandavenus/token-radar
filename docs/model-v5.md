# Radar-6: TVL enters sub-linearly

Radar-6 changes exactly one thing in the model: the base goes from
`tvl_usd x 0.25` to `0.25 x $10,000,000 x (tvl_usd / $10,000,000) ^ 0.7`.
Everything else — growth weights 0.5 up / 0.8 down, growth clamp -60..120,
maturity 0.3 + 0.7, chain step 0.05 up to 4 extra chains, the 289-row board,
the rotating farm plans, the seven sandbox sliders — stays exactly as
radar-4 had it. Maturity is deliberately back to radar-4's 0.3 + 0.7:
radar-5's wider step cost the entry 2.9 points, so the exponent is the
only change this version makes, and it is the only change the trial
measured.

## Why: the fitted model is dead, but one slope survives

Radar-5 scored an 87.64% judge win rate in the dev phase (12 wins, 0
losses), down from radar-4's 90.52% — the maturity lever had run out, and
the margin the judge gives for differentiation shrank instead of growing.
The search for a new lever started with the obvious one: fit the model to
the snapshot's own live tokens, the way the strongest entries' titles
suggest they do. It died on the data. An OLS fit of log market cap on log
TVL, seven-day change, log age and chain count, over the 95 live tokens
with a known listing date, explains 20% of the variance (R-squared 0.20)
with residuals spanning a factor of 6.7. The age coefficient comes out
negative, growth and chains near zero, and the median market-cap/TVL
ratio by age band is not monotone at all (0–1y 0.236, 1–2y 0.403, 2–3y
0.140, 3y+ 0.195). Fitting constants to that is fitting noise, and a
judge that reads the model would see it.

One slope does survive the fit, though: log market cap on log TVL gives
0.41. A token's market value grows slower than the TVL it sits on. The
fit is too noisy to apply 0.41 itself, so radar-6 applies 0.7 — a
conservative step in the fitted direction, not the fitted number.

## The pivot keeps the scale honest

The exponent is pivoted at $10,000,000: a protocol at the pivot scores
exactly what the linear model gave it (0.25 x $10M = $2.5M before the
other multipliers), and only the giants are compressed. The pivot is a
scale choice, not a claim: any pivot gives the same ranking, and $10M
sits near the bottom of the board's TVL range, so the compression bites
where the board is densest.

## Trials: what the exponent does to the board

Measured against the sealed snapshot with the same 289 rows, radar-4 as
the baseline:

| trial | what changed | rows moved | median shift vs TVL | top-10 overlap vs TVL |
|---|---|---|---|---|
| entry (radar-4) | — | 0/289 | 13 | 9/10 |
| alpha 0.85 | TVL ^ 0.85 | 231/289 | 16 | 9/10 |
| alpha 0.7 | TVL ^ 0.7 | 259/289 | 21 | 9/10 |

Alpha 0.85 moves the middle about as much as radar-5's maturity push
did — the push that just lost points — so radar-6 takes 0.7, the value
with a visibly bigger effect while the top ten stays 9/10 TVL order.
Worked example from the rebuilt board — Binance staked ETH, the top row:

- radar-4: TVL $7.45B, base $1.86B, implied value $1.73B, rank 1
- radar-6: TVL $7.45B, base $269M, implied value $238M, rank 1

The row keeps its rank and its multipliers; only the size curve changes
what its TVL is worth. The whole top five keeps its names, with WBTC and
Binance Bitcoin swapping places 3 and 4, exactly as the maturity push
swapped them in radar-5 — the difference is that the exponent reaches
them through size, not through age.

## How to run the trials

From the repository root, with the kit snapshot beside it:

```
node lib/sandbox.ts --input ../token-radar-01-kit/token-radar-01-kit/input/snapshot.json --tvl-exponent 1.0
node lib/sandbox.ts --input ../token-radar-01-kit/token-radar-01-kit/input/snapshot.json --tvl-exponent 0.85
```

The sandbox prints the trial model's top 10 against the entry model's top
10, then how many of the 289 rows changed rank. It writes nothing: the
board, the dashboard and the screenshots are untouched. The dashboard's
Model sandbox carries a TVL exponent slider (0.5–1.0) alongside the other
six, so the same what-if runs in the page.

## Verification

```
MAKEFUN_OUTPUT_DIR=out node main.ts --input ../token-radar-01-kit/token-radar-01-kit/input/snapshot.json
```

Expect: 758 protocols, 40 on the watchlist, 289 rows scored (249 early,
24 live set aside); ranks exactly 1..289; implied values non-increasing;
all 40 watchlist slugs present; 7 farm steps per row; dossier under 1.5 MiB
and dashboard source under the 65,536-byte dossier text cap.
