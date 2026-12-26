"use client";

import { useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import {
  CAPACITY_STEPS,
  CAPACITY_UNITS,
  type CapacityUnit,
  capacityFromPosition,
  formatAmount,
  parseAmount,
  positionFromCapacity,
} from "@/utils/storage";

/** Amount field, slider and presets for the visitor's storage, in TB. */
export function ContributionInput({
  capacity,
  onChange,
}: {
  capacity: number;
  onChange: (terabytes: number) => void;
}) {
  const [unit, setUnit] = useState<CapacityUnit>("TB");
  const [text, setText] = useState(() => formatAmount(capacity, "TB"));
  const [invalid, setInvalid] = useState(false);

  // Slider and presets work in whole TB, so they reset the unit to TB.
  function setInTB(terabytes: number) {
    onChange(terabytes);
    setUnit("TB");
    setText(formatAmount(terabytes, "TB"));
    setInvalid(false);
  }

  return (
    <div className="sandbox-input">
      <label htmlFor="capacity">Your storage contribution</label>
      <div className="capacity-value">
        <input
          className="capacity-amount"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label="Storage amount"
          aria-invalid={invalid}
          aria-describedby={invalid ? "amount-error" : undefined}
          value={text}
          size={Math.max(2, text.length)}
          onChange={(event) => {
            setText(event.target.value);
            const terabytes = parseAmount(event.target.value, unit);
            setInvalid(terabytes === null);
            if (terabytes !== null) onChange(terabytes);
          }}
          onBlur={() => {
            setText(formatAmount(capacity, unit));
            setInvalid(false);
          }}
        />
        <span className="select-wrap unit-select">
          <select
            aria-label="Unit"
            value={unit}
            onChange={(event) => {
              const next = event.target.value as CapacityUnit;
              setUnit(next);
              setText(formatAmount(capacity, next));
              setInvalid(false);
            }}
          >
            {Object.keys(CAPACITY_UNITS).map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
          <FiChevronDown aria-hidden="true" />
        </span>
      </div>
      {invalid && (
        <p className="amount-error" id="amount-error" role="alert">
          Enter an amount between 1 GB and 1,000,000 TB.
        </p>
      )}
      <input
        id="capacity"
        type="range"
        min="0"
        max={CAPACITY_STEPS}
        step="1"
        value={positionFromCapacity(capacity)}
        aria-valuetext={`${formatAmount(capacity, unit)} ${unit}`}
        onChange={(event) => {
          let position = Number(event.target.value);
          // Several positions round to the same TB; keep stepping in the
          // same direction so arrow keys always change the value.
          const direction = Math.sign(
            position - positionFromCapacity(capacity),
          );
          while (
            direction !== 0 &&
            capacityFromPosition(position) === capacity &&
            position > 0 &&
            position < CAPACITY_STEPS
          )
            position += direction;
          setInTB(capacityFromPosition(position));
        }}
      />
      <div className="range-labels">
        <span>1 TB</span>
        <span>32 TB</span>
        <span>1,024 TB</span>
      </div>
      <div className="presets">
        {[1, 10, 100, 1000].map((value) => (
          <button
            key={value}
            aria-pressed={capacity === value}
            onClick={() => setInTB(value)}
          >
            {value.toLocaleString("en-US")} TB
          </button>
        ))}
      </div>
    </div>
  );
}
