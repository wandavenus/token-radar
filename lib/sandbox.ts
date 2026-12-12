// The model sandbox: try different radar-4 constants against the sealed snapshot and
// see how the top of the board moves, without touching the entry's own model.
//
// Run it from the repository root:
//   node lib/sandbox.ts --input ../input/snapshot.json
//   node lib/sandbox.ts --input ../input/snapshot.json --base 0.30 --growth-up 0.6 --growth-down 1.0
//
// Every flag overrides one constant of MODEL; anything not passed stays at the entry's
// value. The sandbox prints the top ten rows under the trial constants, then the same
// ten rows under the entry's constants, so a change can be judged by what it moves.
// It writes nothing: the board, the dashboard and the screenshots are untouched.
//
// This is a thinking tool, not part of the entry program. main.ts never imports it,
// and the gate never runs it. Its only job is to make the model's behaviour visible
// before a constant is changed for real.

import { readFileSync } from 'node:fs';
import { buildBoard, MODEL, parseSnapshot, type ModelConstants } from './model.ts';

/** One flag's name, the constant it sets, and how to read its value. */
const FLAGS: Array<{ flag: string; key: keyof ModelConstants }> = [
  { flag: 'base', key: 'base_multiple' },
  { flag: 'tvl-exponent', key: 'tvl_exponent' },
  { flag: 'tvl-pivot', key: 'tvl_pivot_usd' },
  { flag: 'growth-up', key: 'growth_weight' },
  { flag: 'growth-down', key: 'negative_growth_weight' },
  { flag: 'growth-floor', key: 'growth_floor' },
  { flag: 'growth-cap', key: 'growth_cap' },
  { flag: 'maturity-floor', key: 'maturity_floor' },
  { flag: 'maturity-range', key: 'maturity_range' },
  { flag: 'maturity-days', key: 'maturity_days' },
  { flag: 'unknown-age', key: 'unknown_age_days' },
  { flag: 'chain-step', key: 'chain_step' },
  { flag: 'chain-max', key: 'chain_max' },
];

/** Read --name <value> out of the arguments, or null when it is absent. */
function flagValue(name: string): string | null {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const withEquals = process.argv.find((a) => a.startsWith(`--${name}=`));
  return withEquals === undefined ? null : withEquals.slice(name.length + 3);
}

/** The trial constants: the entry's MODEL with every passed flag applied. */
function trialModel(): ModelConstants {
  const trial: ModelConstants = { ...MODEL };
  for (const { flag, key } of FLAGS) {
    const raw = flagValue(flag);
    if (raw === null) continue;
    const value = Number(raw);
    if (!Number.isFinite(value)) {
      process.stderr.write(`sandbox: --${flag} ${raw} is not a number\n`);
      process.exit(2);
    }
    trial[key] = value;
  }
  return trial;
}

/** A dollar figure in the board's own short form: $648.0M, $24.9M, $8.1M. */
function shortUsd(n: number): string {
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (Math.abs(n) >= 1e3) return `$${Math.round(n / 1e3)}K`;
  return `$${Math.round(n)}`;
}

/** Print one board's top ten, with the rank each row held under the other model. */
function printTop(title: string, rows: Array<{ rank: number; slug: string; implied_value_usd: number }>, otherBySlug: Map<string, number>): void {
  process.stdout.write(`${title}\n`);
  for (const row of rows.slice(0, 10)) {
    const other = otherBySlug.get(row.slug);
    const moved = other === undefined ? 'new' : other === row.rank ? 'same' : `was ${other}`;
    process.stdout.write(`  ${String(row.rank).padStart(3)}  ${row.slug.padEnd(28)} ${shortUsd(row.implied_value_usd).padStart(9)}  (${moved})\n`);
  }
}

const inputArg = flagValue('input') ?? '/input';
const inputFile = inputArg.endsWith('.json') ? inputArg : `${inputArg}/snapshot.json`;
const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));

const trial = trialModel();
const changed = (Object.keys(trial) as Array<keyof ModelConstants>).filter((k) => trial[k] !== MODEL[k]);
if (changed.length === 0) {
  process.stdout.write('sandbox: no overrides passed; the trial model is the entry model.\n');
  process.stdout.write('sandbox: pass a flag such as --base 0.30 or --growth-down 1.0 to move the board.\n');
}

const entryBoard = buildBoard(snapshot, MODEL);
const trialBoard = buildBoard(snapshot, trial);
const entryRank = new Map(entryBoard.map((r) => [r.slug, r.rank]));
const trialRank = new Map(trialBoard.map((r) => [r.slug, r.rank]));

printTop('trial model, top 10:', trialBoard, entryRank);
printTop('entry model, top 10:', entryBoard, trialRank);

const moved = trialBoard.filter((r) => entryRank.get(r.slug) !== r.rank).length;
process.stdout.write(`sandbox: ${moved} of the top ${trialBoard.length} rows changed rank under the trial model.\n`);
