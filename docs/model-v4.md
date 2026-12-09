# Radar-5: widening the age step again

Radar-5 changes exactly one thing in the model: the maturity multiplier goes
from `0.3 + min(age, 1095) / 1095 x 0.7` to `0.2 + min(age, 1095) / 1095 x 0.8`.
Everything else — base multiple 0.25, growth weights 0.5 up / 0.8 down,
growth clamp -60..120, chain step 0.05 up to 4 extra chains, the 289-row board,
the rotating farm plans, the six sandbox sliders — stays exactly as radar-4
had it.

## Why: radar-4 still sat close to TVL order

Radar-4 scored a 90.52% judge win rate in the dev phase (12 wins, 0 losses),
up from radar-3's 88.49% — but its interval high, 93.40%, still fell short
of the prize line, the 40th-best interval low at 94.87%. The gap narrowed
from 3.06 points to 1.47, and the line can only rise from here as more
entries are graded, so radar-4 on its own is almost certainly screened out
of the final. One more push at the same lever was the only move with a
measured effect behind it.

Measured against the sealed snapshot, radar-4's board still tracked pure TVL
order in the middle:

- top-10 overlap with pure TVL order: 9 of 10
- median absolute rank shift vs TVL order: 13 places
- implied/TVL ratio, p10–p90: 0.089–0.230

## Trials: how far to push the step

Three trial models were run against the snapshot with `lib/sandbox.ts` plus
a differentiation check (rank shift vs pure TVL order, implied/TVL ratio
spread). All trials keep the same 289 rows:

| trial | what changed | rows moved | median shift vs TVL | ratio p10–p90 |
|---|---|---|---|---|
| entry (radar-4) | — | 0/289 | 13 | 0.089–0.230 |
| B1 | maturity 0.2 + 0.8 | 247/289 | 17 | 0.065–0.227 |
| B2 | maturity 0.15 + 0.85 | 256/289 | 19 | 0.054–0.226 |
| B3 | B1 + growth 1.0 / 1.5 | 256/289 | 17 | 0.065–0.213 |

B2 moves the board further on every number, but only a little further than
B1 (median shift 19 vs 17, 256 vs 247 rows), while its floor — a newborn
listing at 0.15, barely a seventh of a three-year-old's age weight — is
harder to defend as a valuation than as a knob turned for effect. B3 shows
growth adding nothing again: the same shifts as B1, so radar-5 takes B1
alone. One lever, one reason, and a floor of 0.2 that still reads as a
judgement about staying power: a protocol that has held its TVL for three
years scores five times the age weight of one listed last month.

## What the wider step means, in numbers

A protocol's age multiplier under radar-5:

- listed yesterday (age 0): 0.20, against 0.30 under radar-4
- one year old (age 365): 0.47, against 0.53
- two years old (age 730): 0.73, against 0.77
- three years or older (age 1095+): 1.00, unchanged

At full age the multiplier is still 1.0, so the giants keep their places.
For the first time, though, the change reaches the top ten. Worked example
from the rebuilt board — WBTC, whose listing date the snapshot does not
carry, so it scores at the 365-day default, against Binance Bitcoin at
about 2.2 years:

- WBTC: maturity 0.467, implied value $845M, rank 4 (was rank 3 at $966M)
- Binance Bitcoin: maturity 0.787, implied value $850M, rank 3 (was rank 4
  at $878M)

A protocol with no recorded listing history now ranks below a younger-but-
dated one of similar size. That is the whole point of the step: age is
evidence, and the absence of a listing date is the absence of that evidence.

## How to run the trials

From the repository root, with the kit snapshot beside it:

```
node lib/sandbox.ts --input ../token-radar-01-kit/token-radar-01-kit/input/snapshot.json --maturity-floor 0.2 --maturity-range 0.8
node lib/sandbox.ts --input ../token-radar-01-kit/token-radar-01-kit/input/snapshot.json --maturity-floor 0.15 --maturity-range 0.85
```

The sandbox prints the trial model's top 10 against the entry model's top
10, then how many of the 289 rows changed rank. It writes nothing: the
board, the dashboard and the screenshots are untouched.

## Verification

```
MAKEFUN_OUTPUT_DIR=out node main.ts --input ../token-radar-01-kit/token-radar-01-kit/input/snapshot.json
```

Expect: 758 protocols, 40 on the watchlist, 289 rows scored (249 early,
24 live set aside); ranks exactly 1..289; implied values non-increasing;
all 40 watchlist slugs present; 7 farm steps per row; dossier under 1.5 MiB
and dashboard source under the 65,536-byte dossier text cap.
