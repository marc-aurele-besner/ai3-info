// What the 3D view shows, in words. The page prints these next to the model,
// and they come from the same plan the cubes are drawn from.
import { formatBytes } from "@/utils/storage";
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
