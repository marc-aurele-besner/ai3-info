// Samples Autonomys Mainnet once a week (Monday 00:00 UTC) from historical chain
// state and appends the missing weeks to src/data/mainnet-history.json.
// Run with: npm run history:update
//
// Space pledged uses the same formula as spacePledged() in
// @autonomys/auto-consensus: it is derived from the solution range (the farming
// difficulty) stored on-chain, not from a list of farmers.
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { activate } = require("@autonomys/auto-utils");
const { solutionRangeToPieces } = require("@autonomys/auto-consensus");

const FILE = new URL("../src/data/mainnet-history.json", import.meta.url);
const WEEK_MS = 7 * 24 * 3600 * 1000;
// First Monday after the 6 November 2024 launch.
const FIRST_WEEK = Date.parse("2024-11-11T00:00:00Z");
const PIECE_BYTES = 1048576n;
const SEGMENT_BYTES = 256n * PIECE_BYTES;
const CONCURRENCY = 6;

const samples = JSON.parse(await readFile(FILE, "utf8").catch(() => "[]"));
const api = await activate({ networkId: "mainnet" });
const slotProbability = api.consts.subspace.slotProbability
  .toPrimitive()
  .map(BigInt);
const initialRange = BigInt(
  api.consts.subspace.initialSolutionRange.toString(),
);

const stateAt = async (block) =>
  api.at(await api.rpc.chain.getBlockHash(block));
const timeOf = async (block) =>
  Number((await (await stateAt(block)).query.timestamp.now()).toString());

const head = (await api.rpc.chain.getHeader()).number.toNumber();
const headTime = await timeOf(head);
const firstTime = await timeOf(1);

/** Last block produced at or before `target`, by interpolation then bisection. */
async function blockAt(target) {
  let [low, lowTime, high, highTime] = [1, firstTime, head, headTime];
  for (let step = 0; high - low > 1; step++) {
    const ratio =
      step % 2 ? 0.5 : (target - lowTime) / Math.max(1, highTime - lowTime);
    const middle = Math.min(
      high - 1,
      Math.max(low + 1, low + Math.floor((high - low) * ratio)),
    );
    const time = await timeOf(middle);
    if (time <= target) [low, lowTime] = [middle, time];
    else [high, highTime] = [middle, time];
  }
  return low;
}

async function sample(target) {
  const block = await blockAt(target);
  const state = await stateAt(block);
  const range = BigInt(
    (await state.query.subspace.solutionRanges()).toPrimitive().current,
  );
  // Until the first difficulty adjustment the range is a genesis placeholder
  // that says nothing about real storage.
  if (range === initialRange) return null;
  const segments = BigInt(
    (await state.query.subspace.counterForSegmentCommitment()).toString(),
  );
  return {
    date: new Date(target).toISOString().slice(0, 10),
    block,
    spacePledgedBytes: (
      solutionRangeToPieces(range, slotProbability) * PIECE_BYTES
    ).toString(),
    blockchainSizeBytes: (segments * SEGMENT_BYTES).toString(),
  };
}

const known = new Set(samples.map(({ date }) => date));
const targets = [];
for (let week = FIRST_WEEK; week <= headTime; week += WEEK_MS)
  if (!known.has(new Date(week).toISOString().slice(0, 10))) targets.push(week);

const added = [];
for (let i = 0; i < targets.length; i += CONCURRENCY)
  added.push(
    ...(await Promise.all(targets.slice(i, i + CONCURRENCY).map(sample))),
  );

const merged = [...samples, ...added.filter(Boolean)].sort((a, b) =>
  a.date.localeCompare(b.date),
);
await writeFile(
  FILE,
  `[\n${merged.map((row) => `  ${JSON.stringify(row)}`).join(",\n")}\n]\n`,
);
console.log(`Added ${added.filter(Boolean).length} weeks, ${merged.length} total.`);
await api.disconnect();
process.exit(0);
