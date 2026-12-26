"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { FiArrowRight } from "react-icons/fi";
import { planCrown, type Week } from "@/scene/crown";
import { insideAt, readTo, weekAt } from "@/scene/descent";
import { crownLine, crownSummary, longDate } from "@/scene/story";
import { contributionShare, formatBytes, formatOneIn } from "@/utils/storage";

/** The space pledged every week, as the outline of an area from 0 to 100. */
function outline(weeks: Week[]) {
  const top = Math.max(...weeks.map(({ pledgedBytes }) => pledgedBytes));
  const points = weeks.map(
    ({ pledgedBytes }, i) =>
      `${((i / (weeks.length - 1)) * 100).toFixed(2)} ${(100 - (pledgedBytes / top) * 96).toFixed(2)}`,
  );
  return `M0 100L${points.join("L")}L100 100Z`;
}

/**
 * Mainnet's weekly history. Scrolling walks through the weeks while the model
 * builds one column for each, and the slider scrolls the page.
 */
export function HistoryChapter({
  weeks,
  capacity,
}: {
  weeks: Week[];
  /** The visitor's storage in TB, compared with every week. */
  capacity: number;
}) {
  const section = useRef<HTMLElement>(null);
  const last = weeks.length - 1;
  // The latest week until the page scrolls, also without JavaScript.
  const [index, setIndex] = useState(last);
  const path = useMemo(() => outline(weeks), [weeks]);
  const plan = useMemo(() => planCrown(weeks), [weeks]);
  const week = weeks[index];

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const box = section.current!.getBoundingClientRect();
      setIndex(Math.round(weekAt(readTo(box, innerHeight), last + 1)));
    };
    const queue = () => {
      frame ||= requestAnimationFrame(read);
    };
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [last]);

  function goTo(next: number) {
    // At once, or quick key presses would all start from the same week.
    setIndex(next);
    const { top, height } = section.current!.getBoundingClientRect();
    window.scrollTo({
      top:
        window.scrollY +
        top +
        insideAt(next, last + 1) * (height - window.innerHeight),
      behavior: "instant",
    });
  }

  const share = formatOneIn(contributionShare(capacity, week.pledgedBytes));
  return (
    <section
      className="chapter history"
      id="history"
      ref={section}
      data-chapter
    >
      <div className="chapter-pin">
        <div className="history-top">
          <h2 className="big">Mainnet, week by week</h2>
          <div>
            <p>{crownSummary(weeks)}</p>
            {plan && <p className="in-3d">{crownLine(plan)}</p>}
            <Link href="/history" className="text-link">
              See the full history <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="history-dock">
          <dl>
            <div>
              <dt>Week of</dt>
              <dd>{longDate(week.date)}</dd>
            </div>
            <div>
              <dt>Space pledged</dt>
              <dd>{formatBytes(week.pledgedBytes)}</dd>
            </div>
            <div>
              <dt>Chain size</dt>
              <dd>{formatBytes(week.chainBytes)}</dd>
            </div>
            <div>
              <dt>Share of {formatBytes(capacity * 1e12)}</dt>
              <dd className="yours">{share ?? "Most of it"}</dd>
            </div>
          </dl>
          <div
            className="week-scrubber"
            style={{ "--at": index / last } as CSSProperties}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <path d={path} />
            </svg>
            <svg
              className="reached"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden
            >
              <path d={path} />
            </svg>
            <input
              type="range"
              aria-label="Week"
              min="0"
              max={last}
              value={index}
              aria-valuetext={`Week of ${longDate(week.date)}: ${formatBytes(week.pledgedBytes)} pledged`}
              onChange={(event) => goTo(Number(event.target.value))}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
