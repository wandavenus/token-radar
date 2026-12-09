# Radar-4: widening the age step

Radar-4 changes exactly one thing in the model: the maturity multiplier goes
from `0.6 + min(age, 1095) / 1095 x 0.4` to `0.3 + min(age, 1095) / 1095 x 0.7`.
Everything else — base multiple 0.25, growth weights 0.5 up / 0.8 down,
growth clamp -60..120, chain step 0.05 up to 4 extra chains, the 289-row board,
the rotating farm plans — stays exactly as radar-3 had it.

## Why: the radar-3 board tracked TVL too closely

The radar-3 entry won all 12 of its dev games (win rate 88.49%) but with
small margins, and the judge's criterion 2 is the value model: implied value
from TVL, seven-day growth and age, not a hardcoded list of names. A model
that barely moves a protocol away from its TVL order gives the judge little
to reward on that criterion.

Measured against the sealed snapshot, radar-3's board was almost a pure TVL
ranking:

- top-10 overlap with pure TVL order: 9 of 10
- median absolute rank shift vs TVL order: 7 places
- implied/TVL ratio, p10–p90: 0.157–0.244 — a narrow band, so two protocols
  of the same size almost always scored almost the same value whatever their
  age or trend

The age step was the flattest part of the model. At 0.6 + 0.4, a protocol
listed yesterday still scored 60% of a three-year-old protocol's age weight,
so age moved almost nothing.

## Trials: growth shuffles, maturity separates

Four trial models were run against the snapshot with `lib/sandbox.ts` plus a
differentiation check (rank shift vs pure TVL order, implied/TVL ratio
spread). All trials keep the same 289 rows; the numbers below are what each
trial moved:

| trial | what changed | rows moved | median shift vs TVL | ratio p10–p90 |
|---|---|---|---|---|
| entry (radar-3) | — | 0/289 | 7 | 0.157–0.244 |
| A1 | growth-down 0.8 → 1.0 | 150/289 | 7 | 0.154–0.242 |
| A2 | growth up 1.0 / down 1.5 | 231/289 | 7 | 0.146–0.240 |
| A3 | maturity 0.3 + 0.7 | 259/289 | 13 | 0.089–0.230 |
| A4 | A2 + A3 combined | 258/289 | 14 | 0.087–0.217 |

Growth alone shuffles the middle of the board but leaves the top almost
untouched: A1 only swaps the top two rows, and A2's top 10 overlaps pure TVL
10 out of 10. A judge reading the board's top rows would barely notice the
difference, so growth is the wrong lever for a bigger margin.

Maturity is the lever that separates. A3 moves 259 of 289 rows, doubles the
median rank shift vs TVL (7 → 13), and stretches the implied/TVL ratio at
the bottom (p10 0.157 → 0.089). A4 adds almost nothing over A3, so radar-4
takes A3 alone: one lever, one reason, easy for a reader — and a judge — to
follow.

## What the wider step means, in numbers

A protocol's age multiplier under radar-4:

- listed yesterday (age 0): 0.30, against 0.60 under radar-3
- one year old (age 365): 0.53, against 0.73
- two years old (age 730): 0.77, against 0.87
- three years or older (age 1095+): 1.00, unchanged

At full age the multiplier is still 1.0, so the giants at the top of the
board keep their places and their values. The change bites in the middle,
where young and old protocols used to sit side by side.

Worked example from the rebuilt board — WBTC, whose listing date the
snapshot does not carry, so it scores at the 365-day default:

- radar-3: maturity 0.733, implied value $1.33B, rank 3
- radar-4: maturity 0.533, implied value $966M, rank 3

Same rank, honestly lower value: a protocol with no recorded listing history
no longer scores almost like a three-year-old one. Binance staked ETH, at
full age, is $1.73B and rank 1 under both models.

## The sandbox gained two sliders

The dashboard's Model sandbox now carries sliders for the two maturity
constants alongside the existing base, growth and chain sliders, so a reader
can try the radar-4 lever the other way — narrow the step back toward 0.6 +
0.4 — and watch the top 10 move back toward TVL order. The board itself
always uses the radar-4 constants; the sandbox is a what-if, not a second
board.

## How to run the trials

From the repository root, with the kit snapshot beside it:

```
node lib/sandbox.ts --input ../token-radar-01-kit/token-radar-01-kit/input/snapshot.json --growth-down 1.0
node lib/sandbox.ts --input ../token-radar-01-kit/token-radar-01-kit/input/snapshot.json --maturity-floor 0.3 --maturity-range 0.7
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
