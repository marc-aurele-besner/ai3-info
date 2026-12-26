// Mainnet's weekly history as a crown of columns around the ring: one column
// per week, one cube per round amount of storage. Pure maths, like cubes.ts.
import { MAX_CUBES } from "./cubes";

/** One weekly sample of the network. */
export type Week = {
  /** ISO day, always a Monday. */
  date: string;
  pledgedBytes: number;
  chainBytes: number;
};

/** The middle of the ring's flat top, where the columns stand. */
export const CROWN_RADIUS = 7.38;
const RING_TOP = 0.2;
/** Distance between two cubes of a column. */
export const CROWN_PITCH = 0.19;
/** Angle left free at the plaque, between the first week and the last. */
const GAP = 0.22;

export type CrownPlan = {
  /** Bytes one cube stands for: 1, 2 or 5 times a power of ten. */
  unit: number;
  /** Cubes in each week's column. Every week keeps at least one. */
  columns: number[];
  /** Index of the week with the most space pledged. */
  peak: number;
};

/** Picks the smallest round cube size that keeps every week drawable. */
export function planCrown(weeks: Week[]): CrownPlan | null {
  if (weeks.length < 2) return null;
  const columnsFor = (unit: number) =>
    weeks.map(({ pledgedBytes }) =>
      Math.max(1, Math.round(pledgedBytes / unit)),
    );
  let unit = 1;
  for (let step = 0; ; step++) {
    unit = [1, 2, 5][step % 3] * 10 ** Math.floor(step / 3);
    const total = weeks.reduce((sum, week) => sum + week.pledgedBytes, 0);
    if (total / unit > MAX_CUBES) continue;
    const columns = columnsFor(unit);
    if (columns.reduce((sum, count) => sum + count, 0) > MAX_CUBES) continue;
    const peak = weeks.reduce(
      (best, week, i) =>
        week.pledgedBytes > weeks[best].pledgedBytes ? i : best,
      0,
    );
    return { unit, columns, peak };
  }
}

/** Where a week stands on the ring. Time runs from the plaque all the way round. */
export const weekAngle = (week: number, weeks: number) =>
  GAP + (week / Math.max(1, weeks - 1)) * (2 * Math.PI - 2 * GAP);

/** How tall a column of this many cubes is, from the middle of the ring. */
export const columnTop = (cubes: number) =>
  RING_TOP + Math.ceil(cubes / 4) * CROWN_PITCH;

/** The place of every cube: x, y, z and the week it belongs to. */
export function crownPlaces({
  columns,
}: CrownPlan): [x: number, y: number, z: number, week: number][] {
  return columns.flatMap((count, week) => {
    const angle = weekAngle(week, columns.length);
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    return Array.from({ length: count }, (_, i) => {
      // Four cubes to a layer: two along the ring, two across it.
      const along = ((i % 2) - 0.5) * CROWN_PITCH;
      const radius =
        CROWN_RADIUS + (Math.floor((i % 4) / 2) - 0.5) * CROWN_PITCH;
      return [
        radius * sin + along * cos,
        RING_TOP + (Math.floor(i / 4) + 0.5) * CROWN_PITCH,
        radius * cos - along * sin,
        week,
      ] as [number, number, number, number];
    });
  });
}
