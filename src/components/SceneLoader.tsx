"use client";

import dynamic from "next/dynamic";
import { memo } from "react";
import type { SceneProps } from "./Scene";

const Scene = dynamic(() => import("./Scene").then((module) => module.Scene), {
  ssr: false,
  loading: () => (
    <div className="scene">
      <div className="scene-loading" role="status">
        <span className="sr-only">Assembling your observatory…</span>
      </div>
    </div>
  ),
});

// Memoized so the page's once-a-second freshness tick stops here.
export const SceneLoader = memo(function SceneLoader(props: SceneProps) {
  return <Scene {...props} />;
});
