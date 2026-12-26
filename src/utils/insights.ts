// What the weekly mainnet samples say, as pure functions: every helper takes the
// samples (oldest first) as an argument, so nothing here pulls the history file
// into a client bundle.
import type { HistorySample } from "./reading";

const DAY_MS = 86400 * 1000;
const pledged = (sample: HistorySample) => Number(sample.spacePledgedBytes);
const size = (sample: HistorySample) => Number(sample.blockchainSizeBytes);

export const percentChange = (from: number, to: number) => (to / from - 1) * 100;

/** "+3.4%", "−16.6%" or "0%", with a real minus sign. */
export function formatChange(percent: number): string {
  const rounded = Math.round(Math.abs(percent) * 10) / 10;
  if (rounded === 0) return "0%";
  return `${percent < 0 ? "−" : "+"}${rounded.toLocaleString("en-US", { minimumFractionDigits: 1 })}%`;
}

export type Change = {
  from: HistorySample;
  to: HistorySample;
  pledgedPercent: number;
  chainPercent: number;
  chainAddedBytes: number;
};

/**
 * The latest sample against the one exactly `weeks` earlier. Looks the sample up
 * by date, so a missing week gives null instead of a comparison with the wrong one.
 */
export function changeSince(
  samples: HistorySample[],
  weeks: number,
): Change | null {
  const to = samples[samples.length - 1];
  const date = new Date(Date.parse(to.date) - weeks * 7 * DAY_MS)
    .toISOString()
    .slice(0, 10);
  const from = samples.find((sample) => sample.date === date);
  return from
    ? {
        from,
        to,
        pledgedPercent: percentChange(pledged(from), pledged(to)),
        chainPercent: percentChange(size(from), size(to)),
        chainAddedBytes: size(to) - size(from),
      }
    : null;
}

/**
 * The samples from the end of the launch ramp-up on. At first every reading beat
 * the one before, so the ramp-up ends at the last sample before the first weekly
 * fall. Without a fall there is nothing after the ramp-up yet.
 */
export function afterRampUp(samples: HistorySample[]): HistorySample[] {
  const firstFall = samples.findIndex(
    (sample, i) => i > 0 && pledged(sample) < pledged(samples[i - 1]),
  );
  return firstFall < 0 ? [] : samples.slice(firstFall - 1);
}

export type WeeklyMove = {
  from: HistorySample;
  to: HistorySample;
  percent: number;
  /** Blocks produced between the two samples. */
  blocks: number;
};

/** The largest weekly rises and falls in space pledged, biggest first, without the launch ramp-up. */
export function largestMoves(
  samples: HistorySample[],
  count: number,
): { rises: WeeklyMove[]; falls: WeeklyMove[] } {
  const settled = afterRampUp(samples);
  const moves = settled.slice(1).map((to, i) => ({
    from: settled[i],
    to,
    percent: percentChange(pledged(settled[i]), pledged(to)),
    blocks: to.block - settled[i].block,
  }));
  moves.sort((a, b) => b.percent - a.percent);
  return {
    rises: moves.filter(({ percent }) => percent > 0).slice(0, count),
    falls: moves
      .filter(({ percent }) => percent < 0)
      .reverse()
      .slice(0, count),
  };
}

export type YearSummary = {
  year: string;
  first: HistorySample;
  last: HistorySample;
  high: HistorySample;
  low: HistorySample;
  /** Change in space pledged from the first to the last sample of the year. */
  pledgedPercent: number;
  /**
   * Growth since the last sample of the year before, so the years add up to the
   * whole series. The first year counts from its own first sample.
   */
  chainAddedBytes: number;
};

/** One summary per calendar year. The first and the last year can be incomplete. */
export function yearSummaries(samples: HistorySample[]): YearSummary[] {
  const years = [...new Set(samples.map(({ date }) => date.slice(0, 4)))];
  let before = samples[0];
  return years.map((year) => {
    const own = samples.filter(({ date }) => date.startsWith(year));
    const [first, last] = [own[0], own[own.length - 1]];
    const chainAddedBytes = size(last) - size(before);
    before = last;
    return {
      year,
      first,
      last,
      high: own.reduce((a, b) => (pledged(b) > pledged(a) ? b : a)),
      low: own.reduce((a, b) => (pledged(b) < pledged(a) ? b : a)),
      pledgedPercent: percentChange(pledged(first), pledged(last)),
      chainAddedBytes,
    };
  });
}
