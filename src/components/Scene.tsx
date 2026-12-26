"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Week } from "@/scene/crown";
import { Stage, type StageSettings } from "@/scene/stage";

export type SceneProps = {
  settings: StageSettings;
  /** Weekly samples, for networks that have them. */
  weeks?: Week[];
  onSelect: (cell: number | null) => void;
  /** Hands over the running 3D view, and null when it goes away. */
  onStage: (stage: Stage | null) => void;
};

export function Scene({ settings, weeks, onSelect, onStage }: SceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const latest = useRef(settings);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">(
    "loading",
  );

  useEffect(() => {
    let current: Stage;
    try {
      current = new Stage(
        host.current!,
        {
          onSelect,
          onReady: () => setState("ready"),
          onLost: () => setState("unavailable"),
        },
        weeks,
      );
    } catch {
      // No WebGL on this device.
      setState("unavailable");
      return;
    }
    stage.current = current;
    current.configure(latest.current);
    onStage(current);
    return () => {
      onStage(null);
      stage.current = null;
      current.dispose();
    };
  }, [weeks, onSelect, onStage]);

  useEffect(() => {
    latest.current = settings;
    stage.current?.configure(settings);
  }, [settings]);

  return (
    <div className="scene" data-state={state}>
      <div
        ref={host}
        className="scene-viewport"
        role="group"
        aria-label="Interactive storage model. Drag to orbit, pinch or use the buttons to zoom. Equivalent controls and data follow the model."
        hidden={state === "unavailable"}
      />
      {state === "loading" && (
        <div className="scene-loading" role="status">
          <span className="sr-only">Loading network models…</span>
        </div>
      )}
      {state === "unavailable" && (
        <div className="scene-fallback">
          <Image
            src="/images/ring-poster.webp"
            alt="The Autonomys ring with its glowing core"
            width={1079}
            height={439}
            priority
          />
          <div>
            <strong>Your observatory, in 2D.</strong>
            <p>
              3D isn’t available on this device. Every reading and the storage
              sandbox still work.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
