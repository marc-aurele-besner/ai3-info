// What the 3D view shows, in words. The page prints these next to the model,
// and they come from the same plan the cubes are drawn from.
import { TARGET_BLOCK_SECONDS } from "@/constants/protocol";
import { formatInterval } from "@/utils/farming";
import { formatBytes } from "@/utils/storage";
import type { CrownPlan, Week } from "./crown";
import type { CubePlan } from "./cubes";

const count = (value: number) => Math.round(value).toLocaleString("en-US");

export const markLine = ({ unit, pledged }: CubePlan) =>
  `Each cube stands for ${formatBytes(unit)}. All ${count(pledged)} of them form the Autonomys logo.`;

export const jarLine = ({ unit, pledged, chain }: CubePlan) =>
  chain < 1
    ? `The whole chain fills ${Math.max(1, Math.round(chain * 100))}% of a single cube.`
    : `The chain needs ${count(Math.ceil(chain))} cubes of ${formatBytes(unit)}. Farmers have pledged ${count(pledged)}.`;

export const planetLine = ({ unit }: CubePlan) =>
  `A world made of the network’s storage, ${formatBytes(unit)} per cube. Yours land in green, to scale.`;

export function placeLine({ pledged, yours }: CubePlan) {
  const network = `${count(pledged)} blue ${pledged === 1 ? "cube is" : "cubes are"} the network.`;
  return yours
    ? `${network} ${count(yours)} green ${yours === 1 ? "one is" : "ones are"} yours.`
    : `${network} Your storage is smaller than one cube.`;
}

export const timesOver = (pledged: number, chain: number) =>
  pledged >= chain
    ? `The pledged space could hold this chain ${count(pledged / chain)} times over.`
    : `Farmers have pledged less than the chain’s own size: ${formatBytes(pledged)} against ${formatBytes(chain)}.`;

/** "10 February 2025", in UTC so server and browser agree. */
export const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export const crownLine = ({ unit }: CrownPlan) =>
  `Each column on the ring is one week, and each cube in it is about ${formatBytes(unit)}.`;

/** The whole history in two sentences. */
export function crownSummary(weeks: Week[]) {
  const latest = weeks[weeks.length - 1];
  const peak = weeks.reduce((best, week) =>
    week.pledgedBytes > best.pledgedBytes ? week : best,
  );
  const pledged =
    peak === latest
      ? `Farmers have never pledged more than in the latest week: ${formatBytes(latest.pledgedBytes)}.`
      : `Space pledged peaked at ${formatBytes(peak.pledgedBytes)} in the week of ${longDate(peak.date)}, and stood at ${formatBytes(latest.pledgedBytes)} on ${longDate(latest.date)}.`;
  return `${pledged} The chain grew from ${formatBytes(weeks[0].chainBytes)} to ${formatBytes(latest.chainBytes)} in the same time.`;
}

/** How a live reading compares with the latest weekly sample. */
export function changeLine(pledged: number, { date, pledgedBytes }: Week) {
  const change = Math.round((pledged / pledgedBytes - 1) * 100);
  const then = `${formatBytes(pledgedBytes)} on ${longDate(date)}`;
  return change
    ? `${change > 0 ? "Up" : "Down"} ${Math.abs(change)}% from ${then}.`
    : `Level with ${then}.`;
}

/** The next round block number, and how long it should take to get there. */
export function milestoneLine(height: number) {
  const step = height >= 1e6 ? 1e6 : 1e5;
  const next = (Math.floor(height / step) + 1) * step;
  return `At ${TARGET_BLOCK_SECONDS} seconds a block, block ${count(next)} is ${formatInterval((next - height) * TARGET_BLOCK_SECONDS)} away.`;
}
