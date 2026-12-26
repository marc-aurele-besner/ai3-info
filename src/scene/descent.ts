// The flight path. Each chapter of the page has a camera pose, and the scroll
// position blends between neighbours. Pure maths: no DOM and no 3D library.
import { weekAngle } from "./crown";
import {
  type CubePlan,
  drawnCubes,
  PLANET_RADIUS,
  planetCubeSize,
  squarePitch,
  YOUR_DIRECTION,
} from "./cubes";

const allChapters = [
  { id: "arrive", label: "Arrive" },
  { id: "space", label: "Space pledged" },
  { id: "history", label: "Week by week" },
  { id: "chain", label: "Chain size" },
  { id: "blocks", label: "Block height" },
  { id: "sandbox", label: "Your space" },
  { id: "place", label: "Your place" },
  { id: "explore", label: "Explore freely" },
] as const;
export type ChapterId = (typeof allChapters)[number]["id"];
export type Chapter = { id: ChapterId; label: string };

/** The chapters of a page. Only a network with weekly samples has a history. */
export const chaptersFor = (hasHistory: boolean): Chapter[] =>
  allChapters.filter(({ id }) => hasHistory || id !== "history");

/** Below this width, text sits in cards over the lower half of the screen. */
export const NARROW_WIDTH = 860;

type PoseNumbers = {
  /** Camera angle around and above the target, in radians, and its distance. */
  az: number;
  el: number;
  dist: number;
  /** The point it looks at. */
  tx: number;
  ty: number;
  tz: number;
  /** Shifts the picture on screen, as a share of its width and height. */
  ox: number;
  oy: number;
  /** Aspect ratio that must fit. Narrower screens step the camera back. */
  wide: number;
  roll: number;
  /** Tips the ring upright. */
  tilt: number;
  /** How visible the ring, the glass cube and the glow are, from 0 to 1. */
  ring: number;
  glass: number;
  glow: number;
  /** Moves the core away from the ring's centre. */
  cx: number;
  cy: number;
  /** The week the crown has been built up to, as a fractional index. */
  week: number;
};

export type Pose = PoseNumbers & {
  /** Progress through the page's chapters: 0 is the first, 1 the second… */
  f: number;
  /** Fixed model settings. Left out where the visitor's own choices apply. */
  view?: "station";
  spread?: number;
};

const base: PoseNumbers = {
  az: 0,
  el: 0,
  dist: 30,
  tx: 0,
  ty: 0,
  tz: 0,
  ox: 0,
  oy: 0,
  wide: 1.25,
  roll: 0,
  tilt: 0,
  ring: 1,
  glass: 1,
  glow: 1,
  cx: 0,
  cy: 0,
  week: 0,
};
const station = { view: "station", spread: 15 } as const;
type ChapterPose = Omit<Pose, "f">;

const poses: Record<ChapterId, ChapterPose> = {
  arrive: { ...base, ...station, el: 0.3, dist: 34, wide: 1.5, oy: -0.05 },
  space: {
    ...base,
    ...station,
    az: -0.1,
    el: 0.95,
    dist: 35,
    ox: 0.185,
    wide: 1.5,
    glass: 0,
    glow: 0.35,
  },
  // Where the flight around the ring starts. See `around` for the rest of it.
  history: {
    ...base,
    ...station,
    el: 0.17,
    dist: 34.5,
    ty: 1.15,
    wide: 1.5,
    glass: 0,
    glow: 0.3,
  },
  chain: {
    ...base,
    ...station,
    az: 0.62,
    el: 0.3,
    dist: 6.2,
    ox: -0.2,
    wide: 1.4,
    glass: 0,
    ring: 0,
    glow: 0.12,
  },
  blocks: {
    ...base,
    ...station,
    az: 0.84,
    el: 0.15,
    dist: 27,
    tz: 2.5,
    ox: 0.22,
    wide: 1.6,
    tilt: Math.PI / 2,
    glass: 0,
    glow: 0.35,
    roll: 0.05,
  },
  sandbox: {
    ...base,
    ...station,
    az: -0.3,
    el: 0.3,
    dist: 40,
    ox: -0.22,
    wide: 1.6,
    glass: 0,
    glow: 0.5,
    roll: 0.16,
  },
  place: {
    ...base,
    ...station,
    el: 1.5,
    dist: 38,
    ox: 0.2,
    wide: 1.3,
    glass: 0,
    glow: 0.25,
  },
  explore: { ...base, az: 0.2, el: 0.5, dist: 43, wide: 1.4, oy: 0.09 },
};

/** How much width must fit on a phone, where the model fills the upper half. */
const narrowWide: Record<ChapterId, number> = {
  arrive: 1.12,
  space: 1.15,
  history: 0.95,
  chain: 0.58,
  blocks: 1.3,
  sandbox: 1.15,
  place: 1.12,
  explore: 1.12,
};

const clamp = (value: number, low = 0, high = 1) =>
  Math.max(low, Math.min(high, value));
const ease = (value: number) => {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
};

function blend(from: ChapterPose, to: ChapterPose, mix: number): ChapterPose {
  const pose = { ...(mix < 0.5 ? from : to) };
  for (const key of Object.keys(base) as (keyof PoseNumbers)[])
    pose[key] = from[key] * (1 - mix) + to[key] * mix;
  return pose;
}

/** The share of the history chapter that walks through the weeks. */
const WALK = [0.03, 0.84] as const;

/** The week shown at a point of the history chapter, as a fractional index. */
export const weekAt = (inside: number, weeks: number) =>
  clamp((inside - WALK[0]) / (WALK[1] - WALK[0])) * Math.max(0, weeks - 1);

/** The reverse of weekAt, for a slider that scrolls the page. */
export const insideAt = (week: number, weeks: number) =>
  WALK[0] + (week / Math.max(1, weeks - 1)) * (WALK[1] - WALK[0]);

/** How far a chapter has been read while its text is pinned, from 0 to 1. */
export const readTo = ({ top, height }: ChapterBox, viewportHeight: number) =>
  clamp(-top / Math.max(1, height - viewportHeight));

/** The flight around the ring: it follows the weeks, then rises to see them all. */
function around(inside: number, weeks: number, reducedMotion: boolean) {
  const week = weekAt(inside, weeks);
  const rise = reducedMotion ? 1 : ease((inside - 0.8) / 0.2);
  const start = poses.history;
  const angle = reducedMotion ? 0.55 : weekAngle(week, weeks) - 0.2;
  // Ends one full turn on, facing the plaque with the tall early weeks behind.
  const end = reducedMotion ? 0.55 : 2 * Math.PI + 0.3;
  const mix = (from: number, to: number) => from + (to - from) * rise;
  return {
    ...start,
    week,
    az: mix(angle, end),
    el: mix(start.el + 0.06 * Math.sin(inside * Math.PI * 2), 0.5),
    dist: mix(start.dist, 37),
    ty: mix(start.ty, -0.7),
  };
}

export type ChapterBox = {
  /** Distance from the top of the viewport to the chapter's top, in pixels. */
  top: number;
  height: number;
};

export type DescentInput = {
  /** The page's chapters, and where each one is on screen. */
  chapters: Chapter[];
  boxes: ChapterBox[];
  /** How many weekly samples the history chapter shows. */
  weeks: number;
  viewportHeight: number;
  narrow: boolean;
  reducedMotion: boolean;
  /** Set while the visitor is flying to their own cubes. */
  findIn?: CubePlan | null;
};

/** The pose for a scroll position, and the chapter being read. */
export function descend({
  chapters,
  boxes,
  weeks,
  viewportHeight: vh,
  narrow,
  reducedMotion,
  findIn,
}: DescentInput): { chapter: ChapterId; pose: Pose } {
  let at = 0;
  boxes.forEach(({ top }, index) => {
    if (top <= vh * 0.5) at = index;
  });
  let from = at;
  let to = Math.min(at + 1, boxes.length - 1);
  let mix = 0;
  const arriving = (index: number) =>
    ease((vh * 0.95 - boxes[index].top) / (vh * 0.9));
  if (to !== from && boxes[to].top < vh) mix = arriving(to);
  else if (from && boxes[from].top > 0) {
    to = from;
    from -= 1;
    mix = arriving(to);
  }
  // Without motion, cut between chapters instead of flying.
  if (reducedMotion) mix = Math.round(mix);

  const chapter = chapters[at].id;
  const historyAt = chapters.findIndex(({ id }) => id === "history");
  const poseOf = (index: number): ChapterPose => {
    const { id } = chapters[index];
    if (id === "history")
      return around(readTo(boxes[index], vh), weeks, reducedMotion);
    if (historyAt < 0 || index < historyAt) return poses[id];
    // The history flew a full turn, so everything after it carries on from
    // there instead of spinning back.
    return {
      ...poses[id],
      az: poses[id].az + 2 * Math.PI,
      week: weeks - 1,
    };
  };
  const pose: Pose = { ...blend(poseOf(from), poseOf(to), mix), f: from + mix };

  if (!reducedMotion) {
    // Keep drifting while a chapter is read. The drift is 0 at both ends, so
    // chapters join without a jump.
    const inside = readTo(boxes[at], vh);
    const drift = Math.sin(inside * Math.PI);
    if (chapter === "space") {
      pose.az += drift * 0.16;
      pose.el -= drift * 0.08;
      pose.dist -= drift * 3;
    } else if (chapter === "chain") pose.az -= drift * 0.3;
    else if (chapter === "blocks") {
      pose.az -= drift * 0.22;
      pose.dist -= drift * 4;
    } else if (chapter === "sandbox") pose.az += drift * 0.16;
  }

  if (findIn) {
    const turn = historyAt < 0 ? 0 : 2 * Math.PI;
    const { pledged, mine } = drawnCubes(findIn);
    const reach = Math.sqrt(Math.max(1, mine));
    if (chapter === "sandbox") {
      const [x, y, z] = YOUR_DIRECTION;
      const k = PLANET_RADIUS / Math.hypot(x, y, z);
      Object.assign(pose, {
        tx: x * k,
        ty: y * k,
        tz: z * k,
        az: Math.atan2(x, z) + 0.25 + turn,
        el: Math.asin((y * k) / PLANET_RADIUS) + 0.3,
        dist: Math.max(1.5, planetCubeSize(pledged + mine) * reach * 5),
        roll: 0,
      });
    } else if (chapter === "place")
      Object.assign(pose, {
        el: 1.05,
        az: 0.3 + turn,
        dist: Math.max(0.5, squarePitch(pledged + mine) * reach * 6),
      });
  }

  if (narrow) {
    pose.ox = 0;
    pose.oy =
      { explore: 0.14, arrive: -0.02, history: 0.02 }[chapter as string] ?? 0.22;
    pose.wide =
      narrowWide[chapters[from].id] * (1 - mix) +
      narrowWide[chapters[to].id] * mix;
  }
  return { chapter, pose };
}

/** How solid a chapter's text is (0 to 1) and how far it has drifted (-1 to 1). */
export function chapterText(
  { top, height }: ChapterBox,
  { first, last }: { first: boolean; last: boolean },
  vh: number,
  narrow: boolean,
): { opacity: number; shift: number } {
  if (narrow || (last && top < vh * 0.4)) return { opacity: 1, shift: 0 };
  const end = top + height;
  return {
    opacity: clamp(
      Math.min(
        !first ? (vh * 0.55 - top) / (vh * 0.3) : 1,
        (end - vh * 0.55) / (vh * 0.3),
      ),
    ),
    shift: clamp(top > 0 ? top / vh : end < vh ? (end - vh) / vh : 0, -1, 1),
  };
}

/**
 * How much one ctrl + wheel event moves the camera away (above 1) or closer.
 * A trackpad pinch sends many small steps and a mouse sends a few of about 100,
 * so big steps are capped. Opposite steps cancel out.
 */
export function wheelZoom(deltaY: number) {
  return Math.exp(Math.max(-20, Math.min(20, deltaY)) * 0.01);
}

/** Still scenes for pages that have no reading to show. */
export function stillPose(scene: "lost" | "broken", narrow: boolean): Pose {
  const pose: Pose =
    scene === "lost"
      ? // The core has drifted out of the ring.
        {
          ...base,
          view: "station",
          spread: 30,
          f: 0,
          az: -0.25,
          el: 0.42,
          dist: 42,
          ox: 0.16,
          wide: 1.4,
          cx: 8,
          cy: 5,
          glow: 0.5,
        }
      : // The core has come apart.
        {
          ...base,
          view: "station",
          spread: 330,
          f: 0,
          az: 0.5,
          el: 0.25,
          dist: 40,
          ox: 0.16,
          wide: 1.4,
          tilt: 0.5,
          roll: 0.12,
          glass: 0,
          glow: 0.5,
        };
  if (!narrow) return pose;
  return {
    ...pose,
    ox: 0,
    oy: 0.2,
    ...(scene === "lost" ? { cx: 5, cy: 5 } : {}),
  };
}
