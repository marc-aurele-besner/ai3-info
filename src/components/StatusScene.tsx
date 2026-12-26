"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { NARROW_WIDTH, stillPose } from "@/scene/descent";
import type { Stage, StageSettings } from "@/scene/stage";
import { usePrefersReducedMotion } from "@/utils/hooks";
import { SceneLoader } from "./SceneLoader";

const ignoreSelection = () => {};

/** The ring on its own, for pages that have no reading to show. */
export function StatusScene({ scene }: { scene: "lost" | "broken" }) {
  const reducedMotion = usePrefersReducedMotion();
  const stage = useRef<Stage | null>(null);
  const settings = useMemo<StageSettings>(
    () => ({
      view: "station",
      layout: "globe",
      metric: "space",
      spread: 15,
      playing: true,
      reducedMotion,
      selected: null,
      contribution: 0,
      reading: null,
    }),
    [reducedMotion],
  );
  const aim = useCallback(
    () =>
      stage.current?.setPose(
        stillPose(scene, window.innerWidth < NARROW_WIDTH),
        true,
      ),
    [scene],
  );
  const attach = useCallback(
    (next: Stage | null) => {
      stage.current = next;
      aim();
    },
    [aim],
  );
  useEffect(() => {
    window.addEventListener("resize", aim);
    return () => window.removeEventListener("resize", aim);
  }, [aim]);

  return (
    <SceneLoader
      settings={settings}
      onSelect={ignoreSelection}
      onStage={attach}
    />
  );
}
