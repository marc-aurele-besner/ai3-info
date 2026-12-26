// How storage becomes cubes. Pure maths with no 3D library, so the page can
// describe the model in words, server-side, using the same numbers it draws.

/** The most cubes the 3D view can draw. */
export const MAX_CUBES = 7600;
/** Radius of the planet and side of the square the cubes form. */
export const PLANET_RADIUS = 3.7;
export const SQUARE_SIDE = 3.83;
/** Direction from the planet's centre to where your own cubes land. */
export const YOUR_DIRECTION = [0, 0.3, 1] as const;

export type CubePlan = {
  /** Bytes one cube stands for: a power of ten, 1 TB on mainnet today. */
  unit: number;
  /** Cubes for the space farmers have pledged. */
  pledged: number;
  /** The chain's size in cubes, usually a fraction of one. */
  chain: number;
  /** Cubes for the visitor's own storage. */
  yours: number;
};

/**
 * Picks the smallest round cube size that keeps everything drawable.
 * Pass `yours` only where the visitor's storage is part of the picture.
 */
export function planCubes(
  pledgedBytes: number | null,
  chainBytes: number | null,
  yours = 0,
): CubePlan | null {
  if (!pledgedBytes || pledgedBytes <= 0) return null;
  const chain = chainBytes ?? 0;
  const unitFor = (total: number) => {
    let unit = 1;
    while (total / unit > 7400) unit *= 10;
    return unit;
  };
  const unit = Math.max(
    unitFor(Math.max(pledgedBytes, chain)),
    unitFor(pledgedBytes + yours),
  );
  return {
    unit,
    pledged: Math.max(1, Math.round(pledgedBytes / unit)),
    chain: chain / unit,
    yours: Math.round(yours / unit),
  };
}

/** Cubes actually drawn, within MAX_CUBES. */
export function drawnCubes({ pledged, chain, yours }: CubePlan) {
  // Only when the chain is larger than the pledged space does it need more.
  const extra = Math.max(
    0,
    Math.min(MAX_CUBES - pledged, Math.ceil(chain) - pledged),
  );
  const mine = Math.min(MAX_CUBES - pledged - extra, yours);
  return { pledged, extra, mine, total: pledged + extra + mine };
}

export function planetCubeSize(count: number): number {
  return Math.sqrt((4 * Math.PI * PLANET_RADIUS ** 2) / count) * 0.8;
}

export function squarePitch(count: number): number {
  return SQUARE_SIDE / Math.ceil(Math.sqrt(count));
}

/**
 * The Autonomys mark centred on 0 with radius 1: three caps of a circle around
 * a triangle. z points down the page. The cube shader draws the same shape.
 */
export function insideMark(x: number, z: number): boolean {
  const edge = Math.max(z, 0.866 * x - 0.5 * z, -0.866 * x - 0.5 * z);
  return x * x + z * z < 1 && (edge > 0.69 || edge < 0.27);
}

export type MarkLayout = {
  pitch: number;
  layers: number;
  cells: [x: number, z: number][];
};

const layouts = new Map<number, MarkLayout>();

/**
 * Rows of evenly spaced cubes fitted to the mark, so its slanted edges stay
 * clean. Finds the largest spacing that still has room for `count` cubes.
 */
export function markLayout(count: number): MarkLayout {
  const known = layouts.get(count);
  if (known) return known;
  const layers = count > 1500 ? 3 : count > 500 ? 2 : 1;
  const rows = (pitch: number) => {
    const cells: [number, number][] = [];
    const rowCount = Math.floor(2 / pitch);
    for (let row = 0; row < rowCount; row++) {
      const z = (row - (rowCount - 1) / 2) * pitch;
      let from: number | null = null;
      for (let x = -1; x <= 1.004; x += 0.004) {
        const inside = insideMark(x, z);
        if (inside && from === null) from = x;
        if (!inside && from !== null) {
          const length = x - from;
          const fits = Math.floor(length / pitch + 0.2);
          for (let i = 0; i < fits; i++)
            cells.push([from + ((i + 0.5) * length) / fits, z]);
          from = null;
        }
      }
    }
    return cells;
  };
  let best: MarkLayout = { pitch: 0.7, layers: 1, cells: [[0, 0]] };
  let low = 0.012;
  let high = 0.7;
  for (let step = 0; step < 18; step++) {
    const pitch = (low + high) / 2;
    const cells = rows(pitch);
    if (cells.length * layers >= count) {
      low = pitch;
      best = { pitch, layers, cells };
    } else high = pitch;
  }
  layouts.set(count, best);
  return best;
}
