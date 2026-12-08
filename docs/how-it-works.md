# How Token Radar works

Token Radar ranks pre-token protocols by implied value: an estimate of what a
protocol's token would be worth if it launched, built only from the figures in
the sealed DefiLlama snapshot. This note explains the model, works one row
through it by hand, and shows how to run the entry and how to test a change
before making it.

## The snapshot

Every run reads the same frozen snapshot: 758 protocols, taken from DefiLlama
on 2026-11-14, each with exactly ten fields (slug, name, category, chains,
TVL in whole dollars, seven-day change in percent, market cap, first-listed
date, CoinGecko id, symbol). The snapshot is read-only and sealed: the model
never fetches anything live, and two runs on the same snapshot give the same
board.

The snapshot also names a watchlist of 40 protocols. Those are the floor,
never the ceiling: every watchlist protocol appears on the board, and the
radar adds 160 more pre-token protocols below the $50M watchlist floor, chosen
by TVL. The board therefore has 200 rows. The 24 live-token protocols are set
aside with their market caps shown; they are never ranked.

A protocol counts as pre-token when its entry records no token at all: no
market cap, no CoinGecko id, no symbol. Say "records no token", never "has
no token": the snapshot is the only evidence the entry has.

## The model (radar-2)

```
implied = round( tvl_usd x 0.25
  x (1 + clamp(change_7d, -60, 120) / 100 x 0.5 up, 0.8 down)
  x (0.6 + min(age_days, 1095) / 1095 x 0.4)
  x (1 + min(chains - 1, 4) x 0.05) )
```

Four ideas, in the order they matter:

1. **TVL is the base.** A protocol with more value locked has more to
   distribute when its token launches, so implied value starts at a quarter
   of TVL. A quarter, not the whole TVL: a launch rarely prices the whole
   locked value into the token on day one.
2. **Seven-day growth moves the value, and falls count more than rises.**
   Growth is clamped to -60%..+120% so one wild week cannot decide the
   board. Rising TVL is weighted 0.5 and falling TVL 0.8, because capital
   leaving in a week says more about a launch than capital arriving: a
   protocol bleeding TVL is less likely to launch well, and a protocol
   gaining TVL is already partly priced by the crowd watching it.
3. **Age with no token is maturity.** Age is the time since the protocol
   was first listed, the best record of how long it has run with no token.
   The multiplier runs from 0.6 for a brand-new protocol to 1.0 for one
   listed three years or more: the longer it has run without a token, the
   closer its launch. A protocol with no listed date is treated as 365
   days old, the middle of the range, rather than as new or as ancient.
4. **Chain count is reach.** A protocol live on more chains has more
   wallets to reach when its token launches, so each extra chain up to
   four adds 5%, for a maximum of 20%. The cap matters: without it, a
   protocol sprayed across twenty chains would outrank a focused one on
   distribution alone.

No protocol name is ever special-cased. The same function scores every row,
and the dashboard recomputes each row live from the same figures, so the
page and the board always agree. If they ever disagree, the data is stale.

## A worked example: Steakhouse Financial, rank 1

The board's top row is Steakhouse Financial, a Risk Curators protocol on
11 chains. Its snapshot figures:

- TVL: $2,753,981,495
- Seven-day change: -2.1935%
- Age: 543 days since first listed
- Chains: 11 (Base, Ethereum, Robinhood Chain, Arbitrum, Solana, Monad,
  Arc, Katana, Polygon, Unichain, Corn)

Through the model:

- Base: $2,753,981,495 x 0.25 = $688,495,374
- Growth: -2.1935% is a fall, so the weight is 0.8.
  Multiplier: 1 + (-2.1935 / 100 x 0.8) = 0.9825
- Maturity: 0.6 + (543 / 1095 x 0.4) = 0.7984
- Chains: 1 + (min(11 - 1, 4) x 0.05) = 1.20

Implied value: $688,495,374 x 0.9825 x 0.7984 x 1.20 = $648,022,815,
the figure the board carries. The growth penalty is small here because
the fall is small; a protocol down 30% in a week would lose nearly a
quarter of its implied value to the growth term alone.

## The farm plans

Every row carries a seven-step farm plan, derived from that protocol's own
record rather than written by hand:

- The **action** follows the category: a lending protocol gets a supply
  step, a DEX gets a liquidity step, a bridge gets a bridging step, and so
  on through staking, perpetuals, prediction, vaults, stables, RWA and
  insurance. An unknown category gets a plain deposit step.
- The **capital** follows TVL: $250 for protocols over $5B, $150 over $1B,
  $100 over $100M, $50 below that.
- The **gas** follows the first chain: about $0.05 on Solana, $0.50 on
  Base, Arbitrum, Optimism, Unichain or World Chain, $0.30 on BSC, BNB,
  Polygon or Avalanche, $5 on Ethereum, $2 anywhere else.
- The **hold** follows age: 60 days for protocols younger than 180 days,
  45 days under a year, 30 days beyond that, so younger protocols get a
  longer qualifying window.
- The **watch step** follows the seven-day trend: it quotes the protocol's
  own rise or fall and says a falling trend is a reason to shrink the
  position, not to add to it.

Each step states its cost and its time. Nothing in a plan asks the reader
to pay to claim, to trust a link outside the protocol's own page, or to
believe a number the snapshot does not carry.

## Running the entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Requires Node.js 22.18 or later, standard library only. It writes
`board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json`
to the output directory, and refuses to write a board the gate would
refuse (missing watchlist rows, broken ranks, rising implied values,
farm steps outside 20..600 characters).

## Testing a change: the sandbox

`lib/sandbox.ts` tries different model constants against the snapshot
without touching the entry:

```sh
node lib/sandbox.ts --input <snapshot.json> --base 0.30 --growth-down 1.0
```

It prints the top ten under the trial constants next to the top ten
under the entry's constants, and counts how many rows changed rank.
A change that moves the top of the board a lot for a small constant
change is a fragile change; a change that moves nothing is a dead one.
Only a change that moves the board in a direction the snapshot's own
figures justify is worth making for real, by editing `MODEL` in
`lib/model.ts` and rebuilding.

## The dashboard

`dashboard/` is a static page with no network and no framework. It reads
`data.js` beside it and renders the ranked board with search, category
and chain filters, a watchlist-only toggle, a pre-token / live-token
switch, sortable columns, and a detail drawer per protocol showing the
model's own inputs, the page's recomputation of the row, and the farm
plan. The three screenshots in `screenshots/` are renders of that page:
the board, one detail view, and one filtered view.

## What the sandbox showed

Two trial runs are worth knowing before anyone tunes the model:

- Raising the base multiple from 0.25 to 0.30 scales every implied value
  by the same factor and moves no rank at all: the base is a common
  factor, so it sets the size of the numbers, never their order. The
  entry's 0.25 is a judgement about launch pricing, not a ranking lever.
- The growth-down weight is the liveliest constant. Raising it punishes
  falling protocols harder and lets steady risers climb past them; the
  top ten still holds together, but the middle of the board reshuffles.
  That is why it is set at 0.8 rather than at parity with the 0.5
  growth-up weight: the asymmetry is the model's whole point about
  capital leaving, and the sandbox is where its size was checked.
