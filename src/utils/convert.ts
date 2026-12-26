// Pure converters for /convert. Client-safe: takes the block samples as an
// argument, so the browser never downloads the weekly history file.
import {
  PIECE_BYTES,
  PIECES_PER_SECTOR,
  TARGET_BLOCK_SECONDS,
} from "@/constants/protocol";

export type Result<T> =
  | { value: T; error?: undefined }
  | { value?: undefined; error: string };

/** One AI3 is 10^18 Shannons. */
export const AI3_DECIMALS = 18;
const MAX_WHOLE_DIGITS = 30;

/** Splits "1,500.25" into digits. Commas may only separate thousands. */
function parseDecimal(
  text: string,
): Result<{ whole: string; fraction: string }> {
  const trimmed = text.trim().replace(/\s/g, "");
  if (!trimmed) return { error: "Enter a number." };
  if (trimmed.startsWith("-")) return { error: "Enter a positive number." };
  if (/,/.test(trimmed) && !/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(trimmed))
    return {
      error: "Use a point for decimals. Commas only separate thousands.",
    };
  const match = trimmed.replace(/,/g, "").match(/^(\d*)(?:\.(\d*))?$/);
  if (!match || !(match[1] || match[2]))
    return { error: "Use digits only, for example 1.5." };
  const whole = match[1].replace(/^0+(?=\d)/, "") || "0";
  if (whole.length > MAX_WHOLE_DIGITS)
    return { error: `Enter at most ${MAX_WHOLE_DIGITS} digits.` };
  return { value: { whole, fraction: match[2] ?? "" } };
}

/** Exact AI3 to Shannons, as a digit string. */
export function ai3ToShannons(text: string): Result<string> {
  const { value, error } = parseDecimal(text);
  if (!value) return { error };
  const fraction = value.fraction.replace(/0+$/, "");
  if (fraction.length > AI3_DECIMALS)
    return {
      error: `AI3 has at most ${AI3_DECIMALS} decimals. One Shannon is the smallest unit.`,
    };
  const digits = value.whole + fraction.padEnd(AI3_DECIMALS, "0");
  return { value: digits.replace(/^0+(?=\d)/, "") };
}

/** Exact Shannons to AI3, as a decimal string without trailing zeros. */
export function shannonsToAi3(text: string): Result<string> {
  const { value, error } = parseDecimal(text);
  if (!value) return { error };
  if (/[1-9]/.test(value.fraction))
    return { error: "Shannons are whole numbers. Remove the decimals." };
  const digits = value.whole.padStart(AI3_DECIMALS + 1, "0");
  const fraction = digits.slice(-AI3_DECIMALS).replace(/0+$/, "");
  const whole = digits.slice(0, -AI3_DECIMALS);
  return { value: fraction ? `${whole}.${fraction}` : whole };
}

/** Adds thousands separators to a digit string of any length. */
export function groupDigits(digits: string): string {
  const [whole, fraction] = digits.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ",");
  return fraction ? `${grouped}.${fraction}` : grouped;
}

/** Bytes in each storage unit. A sector is 1,000 pieces of 1 MiB. */
export const STORAGE_UNITS = {
  GB: 1e9,
  GiB: 1024 ** 3,
  TB: 1e12,
  TiB: 1024 ** 4,
  PB: 1e15,
  PiB: 1024 ** 5,
  sectors: PIECES_PER_SECTOR * PIECE_BYTES,
} as const;
export type StorageUnit = keyof typeof STORAGE_UNITS;

const MAX_STORAGE_BYTES = 1e21;

/** An amount in one unit, expressed in every unit. */
export function convertStorage(
  text: string,
  from: StorageUnit,
): Result<Record<StorageUnit, number>> {
  const { value, error } = parseDecimal(text);
  if (!value) return { error };
  const bytes =
    Number(`${value.whole}.${value.fraction || "0"}`) * STORAGE_UNITS[from];
  if (bytes < 1) return { error: "Enter an amount above zero." };
  if (bytes > MAX_STORAGE_BYTES)
    return { error: "Enter an amount up to 1,000,000 PB." };
  const units = Object.keys(STORAGE_UNITS) as StorageUnit[];
  return {
    value: Object.fromEntries(
      units.map((unit) => [unit, bytes / STORAGE_UNITS[unit]]),
    ) as Record<StorageUnit, number>,
  };
}

/** A known block and its time in milliseconds since 1970. */
export type BlockSample = readonly [block: number, time: number];

/** Block 1 was produced on 6 November 2024 at 16:21:48 UTC. */
export const FIRST_BLOCK: BlockSample = [
  1,
  Date.parse("2024-11-06T16:21:48.773Z"),
];
export const MAX_BLOCK = 100_000_000;

/** Weekly history as compact samples, starting with block 1. */
export const blockSamples = (
  history: readonly { date: string; block: number }[],
): BlockSample[] => [
  FIRST_BLOCK,
  ...history.map(
    ({ date, block }): BlockSample => [
      block,
      Date.parse(`${date}T00:00:00.000Z`),
    ],
  ),
];

/** `estimate` is true after the last sample, where blocks are projected. */
export type BlockTime = { block: number; time: number; estimate: boolean };

/** Straight line between the two samples around `target`; null after the last. */
function interpolate(
  samples: readonly BlockSample[],
  target: number,
  from: 0 | 1,
): number | null {
  const next = samples.findIndex((sample) => sample[from] >= target);
  if (next < 0) return null;
  const to = from === 0 ? 1 : 0;
  const high = samples[next];
  if (next === 0 || high[from] === target) return high[to];
  const low = samples[next - 1];
  const ratio = (target - low[from]) / (high[from] - low[from]);
  return low[to] + ratio * (high[to] - low[to]);
}

const BLOCK_MS = TARGET_BLOCK_SECONDS * 1000;

/** Time of a mainnet block, from a typed block number. */
export function blockToTime(
  text: string,
  samples: readonly BlockSample[],
): Result<BlockTime> {
  const { value, error } = parseDecimal(text);
  if (!value) return { error };
  if (/[1-9]/.test(value.fraction))
    return { error: "Block numbers are whole numbers." };
  const block = Number(value.whole);
  if (block < 1 || block > MAX_BLOCK)
    return {
      error: `Enter a block from 1 to ${MAX_BLOCK.toLocaleString("en-US")}.`,
    };
  const known = interpolate(samples, block, 0);
  const [lastBlock, lastTime] = samples[samples.length - 1];
  const time = known ?? lastTime + (block - lastBlock) * BLOCK_MS;
  return {
    value: { block, time: Math.round(time), estimate: known === null },
  };
}

/** Mainnet block at a UTC time such as "2026-07-01" or "2026-07-01T12:30". */
export function timeToBlock(
  text: string,
  samples: readonly BlockSample[],
): Result<BlockTime> {
  const match = text
    .trim()
    .match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(?::\d{2})?)?$/);
  const iso = match && `${match[1]}T${match[2] ?? "00:00"}`;
  const time = iso ? Date.parse(`${iso}:00.000Z`) : NaN;
  // The round trip rejects dates that do not exist, such as 30 February.
  if (!iso || !Number.isFinite(time) || isoMinute(time) !== iso)
    return { error: "Enter a full date and time." };
  // The field has no seconds, so accept the whole minute of block 1.
  const start = samples[0][1];
  if (time < start - (start % 60_000))
    return {
      error: "Mainnet started on 6 November 2024 at 16:21 UTC. Enter a later time.",
    };
  const at = Math.max(time, start);
  const known = interpolate(samples, at, 1);
  const [lastBlock, lastTime] = samples[samples.length - 1];
  const block = Math.floor(known ?? lastBlock + (at - lastTime) / BLOCK_MS);
  if (block > MAX_BLOCK)
    return { error: `Enter a date before ${formatUtcDate(maxTime(samples))}.` };
  return { value: { block, time, estimate: known === null } };
}

const maxTime = (samples: readonly BlockSample[]) => {
  const [lastBlock, lastTime] = samples[samples.length - 1];
  return lastTime + (MAX_BLOCK - lastBlock) * BLOCK_MS;
};

/** "2026-12-26T02:33", the value format of a datetime-local field. */
export const isoMinute = (time: number) =>
  new Date(time).toISOString().slice(0, 16);

const formatUtcDate = (time: number) =>
  new Date(time).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/** "26 December 2026, 02:33 UTC", the same on server and client. */
export const formatUtc = (time: number) =>
  `${formatUtcDate(time)}, ${isoMinute(time).slice(11)} UTC`;
