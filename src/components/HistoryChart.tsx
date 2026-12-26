"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatBytes } from "@/utils/storage";

// Named instead of passed in: server pages cannot hand a function to the browser.
const formats = {
  bytes: formatBytes,
  ai3: (value: number) =>
    `${value.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 })} AI3`,
};

type Point = { date: string; value: number };

const day = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });

/** A round axis maximum with four even steps above zero. */
function axisSteps(max: number): number[] {
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((n) => n * power >= rough)! * power;
  return [0, 1, 2, 3, 4].map((n) => n * step);
}

/** Weekly line chart. A table on the same page should hold the readings too. */
export function HistoryChart({
  label,
  points,
  unit = "bytes",
}: {
  label: string;
  points: Point[];
  unit?: keyof typeof formats;
}) {
  const format = formats[unit];
  const [active, setActive] = useState<number | null>(null);
  const steps = axisSteps(Math.max(...points.map(({ value }) => value)));
  const top = steps[steps.length - 1];
  const start = Date.parse(points[0].date);
  const span = Date.parse(points[points.length - 1].date) - start;
  // Percentages of the plot area, shared by the SVG and the HTML labels.
  const x = (point: Point) => ((Date.parse(point.date) - start) / span) * 100;
  const y = (value: number) => 100 - (value / top) * 100;
  const line = points
    .map((point, i) => `${i ? "L" : "M"}${x(point).toFixed(2)} ${y(point.value).toFixed(2)}`)
    .join("");
  const years = points.filter(
    (point, i) => i > 0 && point.date.slice(0, 4) !== points[i - 1].date.slice(0, 4),
  );
  const last = points[points.length - 1];
  const shown = active === null ? null : points[active];
  const marker = shown ?? last;

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const target = ((event.clientX - box.left) / box.width) * 100;
    let nearest = 0;
    points.forEach((point, i) => {
      if (Math.abs(x(point) - target) < Math.abs(x(points[nearest]) - target))
        nearest = i;
    });
    setActive(nearest);
  }

  function onKeyDown(event: KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move) return;
    event.preventDefault();
    setActive((current) =>
      Math.min(
        points.length - 1,
        Math.max(0, (current ?? points.length - 1) + move),
      ),
    );
  }

  return (
    <figure className="history-chart">
      <figcaption>
        <span>{label}</span>
        <strong>{format(marker.value)}</strong>
        <span>
          {day(marker.date, { day: "numeric", month: "short", year: "numeric" })}
        </span>
      </figcaption>
      <div
        className="chart-plot"
        role="slider"
        tabIndex={0}
        aria-label={`${label} by week`}
        aria-valuemin={0}
        aria-valuemax={points.length - 1}
        aria-valuenow={active ?? points.length - 1}
        aria-valuetext={`${format(marker.value)}, ${day(marker.date, { dateStyle: "long" })}`}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerMove}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
      >
        {steps.map((step) => (
          <span key={step} className="chart-grid" style={{ top: `${y(step)}%` }}>
            <span>{format(step)}</span>
          </span>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="chart-area" d={`${line}L100 100L0 100Z`} />
          <path className="chart-line" d={line} />
        </svg>
        {shown && (
          <span className="chart-crosshair" style={{ left: `${x(shown)}%` }} />
        )}
        <span
          className="chart-dot"
          style={{ left: `${x(marker)}%`, top: `${y(marker.value)}%` }}
        />
        {years.map((point) => (
          <span
            key={point.date}
            className="chart-year"
            style={{ left: `${x(point)}%` }}
          >
            {point.date.slice(0, 4)}
          </span>
        ))}
      </div>
    </figure>
  );
}
