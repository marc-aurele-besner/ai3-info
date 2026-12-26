import {
  PIECE_BYTES,
  PIECES_PER_SECTOR,
  SOLUTIONS_PER_BLOCK,
  TARGET_BLOCK_SECONDS,
} from "@/constants/protocol";

/** Whole sectors that fit in the given space, before farm metadata. */
export const sectorsIn = (bytes: number) =>
  Math.floor(bytes / (PIECES_PER_SECTOR * PIECE_BYTES));

/**
 * Average seconds between wins for a share (0–1) of the network. Every block
 * carries one block solution and nine expected votes, and each piece has the
 * same chance of providing one.
 */
export const secondsBetweenWins = (share: number) =>
  TARGET_BLOCK_SECONDS / (SOLUTIONS_PER_BLOCK * share);

/** "about 57 minutes", "about 3.7 days", … */
export function formatInterval(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "Unavailable";
  const units: [number, string][] = [
    [365.25 * 86400, "year"],
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
    [1, "second"],
  ];
  const [size, name] =
    units.find(([length]) => seconds >= length) ?? units[units.length - 1];
  const value = Number((seconds / size).toPrecision(2));
  return `about ${value.toLocaleString("en-US")} ${name}${value === 1 ? "" : "s"}`;
}
