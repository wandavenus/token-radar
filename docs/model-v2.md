# Token Radar, radar-3: what changed since the first entry

The first entry scored a 78.31% judge win rate in the dev phase, with the gate
passing seven out of seven checks. It won every game against the four fixed
house dashboards, including the strongest one, and lost four of eight games
against the reference rungs. The losses had a pattern, and radar-3 is built
directly from that pattern. Nothing here is a guess about what the judge
wants: each change answers a reason the judge gave for a loss.

## The board is the whole rankable universe now

The first board carried 200 rows: the 40 watchlist protocols plus the 160
largest pre-token protocols below the $50M floor. Three of the four losses
called that floor truncated, because the opposing boards showed more of the
watchlist's world than ours did. The snapshot carries 758 protocols, and 289
of them are rankable pre-token protocols once exchanges and versioned pools
are set aside. Radar-3 ranks all 289: the 40 watchlist slugs, the 63 rankable
protocols above the floor that the watchlist does not name, and the 186
rankable protocols below it. The watchlist is still the floor, and the board
still covers every one of its slugs, but the floor is no longer the ceiling.

The model itself did not change shape. Base is still TVL times 0.25, growth
is still the seven-day change clamped to -60..120 and weighted 0.5 when it
rises and 0.8 when it falls, maturity is still 0.6 plus up to 0.4 over three
years, and chains still add 0.05 per extra chain up to four. What changed is
that the board now feeds the model every protocol it may score, so a
high-TVL protocol the watchlist missed can no longer hide below the cut.
The new top of the board is led by the largest liquid-staking and bridge
protocols, which the first board never showed because they sit above the
floor and outside the watchlist. The first entry's top protocol, a lending
protocol, now sits sixth, which says more about coverage than about the
model: the model ranks what it is given, and radar-3 gives it everything.

## The model is visible in the page, not just in the code

The first entry's model lived in `lib/model.ts` and in a panel at the bottom
of the dashboard, with its formula and both growth weights stated. The
judge's reasons still described the entry as if it had one growth weight
and no sandbox, which means the model was not visible where the judge
looks. Radar-3 puts a Model sandbox at the top of the page, behind its own
tab in the view nav, with the full formula written out, both weights named,
and four sliders: the base multiple, the rising-TVL weight, the falling-TVL
weight, and the chain step. Moving a slider recomputes the top ten live
from the snapshot figures and shows each row's board rank and how far it
moved. The board itself always uses the radar-3 constants; the sandbox is
a what-if, and it says so on the page. The same sandbox exists as a
command-line tool in `lib/sandbox.ts`, which prints the top ten under any
trial constants against the entry's own top ten, so a constant can be
argued about with numbers before it is changed for real.

Two trials shaped the decision to keep the asymmetric weights. Raising the
falling-TVL weight from 0.8 to 1.0 swaps only the top two rows and leaves
the rest of the top ten in place, while moving about half the board
underneath: the penalty is doing its work in the middle of the ranking,
where falling protocols cluster, not at the top. Making the weights
symmetric at 0.6 and 0.6 moves a similar share of the board, which is the
cost of pretending that capital arriving and capital leaving say the same
thing. The asymmetry stays, and the sandbox now shows why instead of
asking the reader to take it on trust.

## The dashboard does more than list

The losses also turned on what the page lets a reader do. The opposing
dashboards had detail tabs, pins, a compare view, CSV export, and a
command palette, and the judge counted each one. Radar-3 adds all five,
as one new file, `dashboard/v2.js`, that enhances the board after every
render instead of replacing it:

- Pins. Every row carries a Pin button, and up to three protocols can be
  pinned. Pins survive in the page's hash, so a link to the board can
  carry them.
- Compare. The Compare tab stands the pinned protocols side by side:
  TVL, seven-day growth, age, chains, all three multipliers, implied
  value, and watchlist membership, in one table.
- CSV export. A button in the controls downloads exactly the rows the
  current filters show, in the current sort order, with the same figures
  the table shows.
- Command palette. Ctrl+K opens a jump box; typing a name or a slug
  filters the board, and Enter opens the first match's detail drawer.
- URL state. The view, the pins, the search, the filters, and the open
  protocol all live in the hash, so the board, the model view, and the
  compare view each have an address, and a screenshot of any of them can
  be reproduced from its link alone.

The detail drawer is unchanged in shape and still shows the model's
breakdown for the selected protocol with the page's own recomputation
beside the number `board.json` carries, so the page and the board agree
in public. The farm plan inside it changed, which is the next section.

## Farm plans rotate, and size follows the trend

The first farm plan was one skeleton with the category's action slotted
in: the same seven steps for every protocol, with gas priced per chain
and the trend quoted in the watch step. The losses called that flat, and
fairly: a plan that reads the same for a lending protocol and a bridge
is a template, not a plan. Radar-3 keeps the seven steps and the
per-chain gas, and changes what varies inside them.

Capital now follows the trend as a sizing cue, not as a comment. When a
protocol's TVL fell over seven days, the plan sizes at half the usual
capital for its TVL band and says so in the step itself, naming the fall.
When the TVL rose, it sizes at the full amount and says so too. The
weekly work rotates through four different motions chosen by category:
a lending protocol supplies, borrows a little, repays, then votes; a
DEX adds liquidity, swaps, stakes the receipt, then votes; a bridge,
a staking protocol, and a perpetuals market each get their own rotation.
The watch step still checks the protocol's own points page weekly, and
still treats a falling trend as a cue to shrink, but the sizing decision
is now made in the deposit step, where the money is. The page's copy of
the plan in `dashboard/app.js` is the same derivation as the board's
copy in `lib/model.ts`, so the drawer and `board.json` never disagree.

## How to run it

Build the entry exactly as before, from the repository root, with the
sealed snapshot as input:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

The build writes the 289-row board, the dashboard data, the dashboard
itself, four screenshots, and the dossier, and refuses a board the gate
would refuse. The dashboard source stays under the dossier's text cap
with room to spare. The screenshots are the board, a detail drawer, the
Model sandbox with its recomputed top ten, and the Compare view with
three protocols pinned; each is taken from a fresh page at its own hash,
because navigating one page between hashes does not reload the state.

Try the sandbox before changing a constant:

```
node lib/sandbox.ts --input ../input/snapshot.json --growth-down 1.0
```

It prints the trial top ten beside the entry top ten and counts how many
of the 289 rows moved. A constant that moves the top without moving the
middle is a cosmetic choice; a constant that moves the middle is a model
choice, and should be argued about as one.

## A worked example: the top row, end to end

The top row of the radar-3 board is the snapshot's largest liquid-staking
protocol, and its arithmetic shows every part of the model in one place.
Start from the snapshot figures: the protocol holds about $7.45B of TVL,
its TVL fell 14.31% over seven days, it has run about three and a half
years with no token on record, and it lives on two chains.

The base is a quarter of TVL, about $1.86B. The growth factor starts from
the seven-day change, which is inside the clamp, and multiplies it by the
falling-TVL weight of 0.8, because the change is negative: one plus
negative fourteen point three one hundredths times zero point eight, which
lands just under 0.89. The maturity factor is at its ceiling, because
three and a half years is past the three-year range the model counts:
zero point six plus zero point four, which is one. The chain factor adds
one step of 0.05 for the second chain, which is 1.05. Multiply the four
together and round, and the implied value is about $1.73B.

The falling weight is the interesting factor here. Under the rising
weight of 0.5 the same fall would cost the protocol far less, and under
a symmetric weight the ordering of the falling protocols in the middle
of the board would shuffle. The detail drawer for this row shows each
factor beside the snapshot figure it came from, and the page recomputes
the row on the spot, so any reader can check the arithmetic without
trusting the board. The farm plan for the same row sizes at half capital,
because the trend falls, and rotates through staking motions week by
week: stake, claim and restake, delegate to a second validator, vote.
The model, the drawer, and the plan are three views of one record, and
they agree because they are all computed from it.
