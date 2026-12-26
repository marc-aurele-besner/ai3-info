"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { CubePlan } from "./cubes";
import {
  type Chapter,
  type ChapterId,
  chapterText,
  descend,
  NARROW_WIDTH,
  readTo,
} from "./descent";
import type { Stage } from "./stage";

/** Scrolling this far, in pixels, leaves the close-up of your own cubes. */
const LEAVE_CLOSE_UP = 60;

/**
 * Ties the page's scroll position to the 3D camera and to how solid each
 * chapter's text is. Chapters are the `[data-chapter]` sections inside `film`.
 */
export function useDescent(
  film: RefObject<HTMLElement | null>,
  {
    chapters,
    weeks,
    reducedMotion,
    findIn,
    onLeaveCloseUp,
  }: {
    /** The chapters inside `film`, in order. */
    chapters: Chapter[];
    /** How many weekly samples the history chapter shows. */
    weeks: number;
    reducedMotion: boolean;
    /** Set while the visitor is looking at their own cubes up close. */
    findIn: CubePlan | null;
    onLeaveCloseUp: () => void;
  },
) {
  const [chapter, setChapter] = useState<ChapterId>("arrive");
  const stage = useRef<Stage | null>(null);
  const update = useRef(() => {});

  useEffect(() => {
    const root = film.current;
    if (!root) return;
    const sections = [
      ...root.querySelectorAll<HTMLElement>("[data-chapter]"),
    ];
    const start = window.scrollY;
    let frame = 0;

    const apply = () => {
      frame = 0;
      const viewportHeight = window.innerHeight;
      const narrow = window.innerWidth < NARROW_WIDTH;
      const boxes = sections.map((section) => {
        const { top, height } = section.getBoundingClientRect();
        return { top, height };
      });
      boxes.forEach((box, index) => {
        const { opacity, shift } = chapterText(
          box,
          { first: !index, last: index === boxes.length - 1 },
          viewportHeight,
          narrow,
        );
        sections[index].style.setProperty("--solid", opacity.toFixed(3));
        sections[index].style.setProperty("--shift", shift.toFixed(3));
        sections[index].style.setProperty(
          "--read",
          readTo(box, viewportHeight).toFixed(3),
        );
      });
      root.style.setProperty(
        "--away",
        Math.max(0, Math.min(1, -boxes[0].top / (viewportHeight * 0.9))).toFixed(3),
      );
      const next = descend({
        chapters,
        boxes,
        weeks,
        viewportHeight,
        narrow,
        reducedMotion,
        findIn,
      });
      setChapter(next.chapter);
      stage.current?.setPose(next.pose, next.chapter !== "explore");
      if (findIn && Math.abs(window.scrollY - start) > LEAVE_CLOSE_UP)
        onLeaveCloseUp();
    };
    const queue = () => {
      frame ||= requestAnimationFrame(apply);
    };
    update.current = apply;
    apply();
    window.addEventListener("scroll", queue, { passive: true });
    // Also covers text that changes the height of a chapter on phones.
    const resize = new ResizeObserver(queue);
    resize.observe(root);
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      resize.disconnect();
    };
  }, [film, chapters, weeks, reducedMotion, findIn, onLeaveCloseUp]);

  const attach = useCallback((next: Stage | null) => {
    stage.current = next;
    if (next) update.current();
  }, []);

  return { chapter, stage, attach };
}
