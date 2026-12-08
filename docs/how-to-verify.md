# How to verify this entry

This entry is built to be checked, not trusted. Every claim the dashboard
makes can be confirmed from the files in this repository, with the standard
library and a browser, and nothing else. This note lists the checks in the
order a sceptical reader would run them.

## The board against the snapshot

The board is `board.json` in the build output, and the snapshot is the
sealed `input/snapshot.json` the kit ships. Three properties are the whole
gate, and all three can be read off the files directly.

First, coverage. The watchlist is the `watchlist` array at the top of the
snapshot, forty slugs. Every one of them must appear in the board, and the
board carries 289 rows: the forty watchlist slugs plus every other
rankable pre-token protocol the snapshot carries. A protocol is rankable
when its record shows no token at all, no market cap, no CoinGecko id, no
symbol, and it is neither an exchange nor a versioned pool. Count the
board's rows, count the watchlist slugs inside it, and the coverage is
settled without running anything.

Second, order. Ranks run exactly 1 to 289, each once, and the implied
value never rises as the rank ascends. The first row carries the largest
implied value in the board and the last row the smallest, and no two rows
share one value across the whole board. Any spreadsheet that can sort a
column can confirm this from `board.json` alone.

Third, farm plans. Every row carries seven steps, and every step is
between 20 and 600 characters once its cost and time are attached. The
steps are generated from each row's own record, never copied from a list:
the category picks the action and the weekly rotation, the first chain
picks the gas, the TVL picks the capital, the age picks the hold, and
the seven-day trend picks the size. Pick any row, read its record in the
snapshot, and the plan follows from it.

## The dashboard against the board

The dashboard is a static page: `dashboard/index.html` with its
stylesheet, its two scripts, and the `data.js` the build writes beside
it. It fetches nothing and calls no network address, which is the point:
everything it shows is in the files, so the page and the board cannot
drift apart silently.

Open the board view and pick any row. The detail drawer shows the
protocol's TVL, seven-day growth, age, and all three multipliers, then
the implied value, then a line that says the page recomputed the row and
whether the recomputation matches the number `board.json` carries. That
line is the check: the page runs the same arithmetic as the model, from
the same snapshot figures, and says so in public. If the data were stale,
the drawer would say the numbers differ.

The Model sandbox is the same check at the level of the constants. Its
four sliders are the base multiple, the rising-TVL weight, the falling-TVL
weight, and the chain step, and moving one recomputes the top ten on the
spot. At the default positions the sandbox top ten is the board top ten,
row for row, which is the visible proof that the sandbox and the board
share one function. Move a slider and the table shows which rows move and
by how far, with the board rank beside the new rank.

The Compare view, the pins, the CSV download, and the command palette
are conveniences, and each one can be checked the same way: pin three
protocols and the Compare tab shows their figures side by side, with no
figure that is not already in the board; download the CSV and its rows
are the filtered board in the order the table shows; press Ctrl+K, type
a name, and the first match opens the same drawer the row opens.

## The dossier against the caps

The build writes `dossier.json` last, from the dashboard and the
screenshots, and the build refuses to finish when a cap is broken. The
text of the dossier holds the dashboard's source and must stay under
65,536 bytes; the four screenshots must each stay under 512 KiB, with
the long side at most 1440 pixels and the short side at least 800; the
whole dossier must stay under 1.5 MiB. Rebuilding from a clean output
directory and watching the build print its summary is the check: the
program reports the row count, the file counts, and the dossier it
wrote, and any refusal names the file that broke the cap.

The screenshots are the board, a detail drawer, the Model sandbox with
its recomputed top ten, and the Compare view with three protocols
pinned. Each one is taken from a fresh page at its own hash, because a
page navigated between hashes keeps its old state, and a screenshot
taken that way would show the wrong view. The hash for each shot is the
address of the view it shows, so any of the four can be reproduced by
opening the same address.

## The entry against the rules

The entry fee is none, the licence is MIT, and the repository is public
with the make.fun badge in its README. The model never special-cases a
protocol by name: one function scores every row, the same function the
dashboard recomputes live, and the farm plans are derived from each
row's own record. Nothing in the dashboard, the board, or the dossier
reaches the network. What the entry claims is what the snapshot says,
and the snapshot is frozen: the figures are DefiLlama's as of the date
the dashboard names, and the dashboard names it.
