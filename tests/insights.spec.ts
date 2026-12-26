import { expect, test } from "@playwright/test";
import history from "../src/data/mainnet-history.json";
import {
  afterRampUp,
  changeSince,
  formatChange,
  largestMoves,
  yearSummaries,
} from "../src/utils/insights";

const week = (date: string, pledged: number, size = 1, block = 1) => ({
  date,
  block,
  spacePledgedBytes: String(pledged),
  blockchainSizeBytes: String(size),
});

test("changes are formatted with a sign and rounded", () => {
  expect(formatChange(-16.55)).toBe("−16.6%");
  expect(formatChange(3)).toBe("+3.0%");
  expect(formatChange(0.04)).toBe("0%");
});

test("a change needs the exact earlier week", () => {
  const samples = [week("2026-01-05", 100, 10), week("2026-01-19", 50, 14)];
  expect(changeSince(samples, 1)).toBeNull();
  expect(changeSince(samples, 2)).toMatchObject({
    pledgedPercent: -50,
    chainAddedBytes: 4,
  });
});

test("largest moves skip the launch ramp-up", () => {
  expect(afterRampUp([week("2026-01-05", 1), week("2026-01-12", 2)])).toEqual([]);
  const { rises, falls } = largestMoves(
    [
      week("2026-01-05", 1),
      week("2026-01-12", 100),
      week("2026-01-19", 80),
      week("2026-01-26", 120),
    ],
    3,
  );
  expect(rises.map(({ percent }) => Math.round(percent))).toEqual([50]);
  expect(falls.map(({ percent }) => Math.round(percent))).toEqual([-20]);
});

test("yearly chain growth adds up to the whole series", () => {
  const added = yearSummaries(history).reduce(
    (sum, year) => sum + year.chainAddedBytes,
    0,
  );
  expect(added).toBe(
    Number(history[history.length - 1].blockchainSizeBytes) -
      Number(history[0].blockchainSizeBytes),
  );
});
