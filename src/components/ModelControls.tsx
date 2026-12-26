"use client";

import {
  FiBox,
  FiCircle,
  FiMinus,
  FiPause,
  FiPlay,
  FiPlus,
  FiRotateCcw,
  FiTarget,
} from "react-icons/fi";
import type { Metric, StageSettings } from "@/scene/stage";
import { formatBytes } from "@/utils/storage";

type Props = {
  settings: StageSettings;
  /** Cells in the current view. */
  count: number;
  metrics: Record<Metric, string>;
  onChange: (
    change: Partial<
      Pick<
        StageSettings,
        "view" | "layout" | "metric" | "spread" | "playing" | "selected"
      >
    >,
  ) => void;
  onReset: () => void;
  onZoom: (factor: number) => void;
};

/** Every way to play with the model, usable without touching the 3D view. */
export function ModelControls({
  settings,
  count,
  metrics,
  onChange,
  onReset,
  onZoom,
}: Props) {
  const { view, layout, metric, spread, selected, reading } = settings;
  const playing = settings.playing && !settings.reducedMotion;
  const bytes =
    metric === "space"
      ? reading?.pledgedBytes
      : metric === "chain"
        ? reading?.chainBytes
        : null;

  return (
    <>
      <div className="model-row">
        <div
          className="segmented"
          role="group"
          aria-label="Reading shown on the model"
        >
          {(["space", "chain", "blocks"] as const).map((key) => (
            <button
              key={key}
              aria-pressed={metric === key}
              onClick={() => onChange({ metric: key })}
            >
              {metrics[key]}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="Scene view">
          <button
            aria-pressed={view === "station"}
            onClick={() => onChange({ view: "station", selected: null })}
          >
            Network space
          </button>
          <button
            aria-pressed={view === "storage"}
            onClick={() => onChange({ view: "storage", selected: null })}
          >
            Storage lab
          </button>
        </div>
        {view === "storage" && (
          <div
            className="segmented"
            role="group"
            aria-label="Model arrangement"
          >
            <button
              aria-pressed={layout === "globe"}
              onClick={() => onChange({ layout: "globe" })}
            >
              <FiCircle aria-hidden="true" /> Orbit
            </button>
            <button
              aria-pressed={layout === "grid"}
              onClick={() => onChange({ layout: "grid" })}
            >
              <FiBox aria-hidden="true" /> Lattice
            </button>
          </div>
        )}
        <div className="scene-actions">
          <button
            className="icon-button"
            aria-label={playing ? "Pause rotation" : "Resume rotation"}
            disabled={settings.reducedMotion}
            onClick={() => onChange({ playing: !settings.playing })}
          >
            {playing ? <FiPause /> : <FiPlay />}
          </button>
          <button
            className="icon-button"
            aria-label="Reset view"
            onClick={onReset}
          >
            <FiRotateCcw />
          </button>
          <button
            className="icon-button"
            aria-label="Zoom out"
            onClick={() => onZoom(1.2)}
          >
            <FiMinus />
          </button>
          <button
            className="icon-button"
            aria-label="Zoom in"
            onClick={() => onZoom(1 / 1.2)}
          >
            <FiPlus />
          </button>
        </div>
        <label className="spread-control" htmlFor="spread">
          Spread apart
          <input
            id="spread"
            type="range"
            min="0"
            max="100"
            value={spread}
            onChange={(event) =>
              onChange({ spread: Number(event.target.value) })
            }
          />
        </label>
      </div>
      <div className="cell-inspector">
        <span className="cell-swatch" />
        <div>
          <strong>
            {selected !== null
              ? `Cell ${String(selected + 1).padStart(3, "0")}`
              : "Every little piece matters"}
          </strong>
          <p>
            {selected === null
              ? `Tap one of the ${count} symbolic cells to inspect its share, or use the button to explore with your keyboard.`
              : bytes != null
                ? `Represents ${formatBytes(bytes / count)} of ${metrics[metric].toLowerCase()}. Cells are equal portions, not individual farmers.`
                : "A symbolic part of the network. Select a storage metric to see the amount it represents."}
          </p>
        </div>
        <button
          className="text-button"
          onClick={() =>
            onChange({ selected: selected === null ? 0 : (selected + 1) % count })
          }
        >
          {selected === null ? "Inspect a cell" : "Next cell"}{" "}
          <FiTarget aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
