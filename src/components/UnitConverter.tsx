"use client";

import { type ReactNode, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import {
  ai3ToShannons,
  blockToTime,
  convertStorage,
  formatUtc,
  groupDigits,
  shannonsToAi3,
  STORAGE_UNITS,
  timeToBlock,
  type BlockSample,
  type BlockTime,
  type Result,
  type StorageUnit,
} from "@/utils/convert";

// Amounts here run to 20 digits and more, so the fields use a smaller size
// than the farming calculator and long results may wrap.
const fieldStyle = {
  fontSize: 28,
  letterSpacing: "-0.02em",
  width: "100%",
  // Draws the calendar button of the date field in a light color.
  colorScheme: "dark",
};
const resultStyle = { fontSize: 20, overflowWrap: "anywhere" } as const;

function Field({
  id,
  label,
  type = "text",
  inputMode,
  value,
  error,
  onChange,
  children,
}: {
  id: string;
  label: string;
  type?: "text" | "datetime-local";
  inputMode?: "decimal" | "numeric";
  value: string;
  error?: string;
  onChange: (value: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className="calculator-input">
      <label htmlFor={id}>{label}</label>
      <div className="capacity-value">
        <input
          id={id}
          className="capacity-amount"
          // The date and its AM or PM must fit on a phone.
          style={type === "text" ? fieldStyle : { ...fieldStyle, fontSize: 20 }}
          type={type}
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        {children}
      </div>
      {error && (
        <p className="amount-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function UnitSelect<Unit extends string>({
  label,
  value,
  units,
  onChange,
}: {
  label: string;
  value: Unit;
  units: readonly Unit[];
  onChange: (unit: Unit) => void;
}) {
  return (
    <span className="select-wrap unit-select" style={{ flexShrink: 0 }}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as Unit)}
      >
        {units.map((unit) => (
          <option key={unit}>{unit}</option>
        ))}
      </select>
      <FiChevronDown aria-hidden="true" />
    </span>
  );
}

export function AmountConverter() {
  const [amount, setAmount] = useState("1.5");
  const [unit, setUnit] = useState<"AI3" | "Shannons">("AI3");
  const fromAi3 = unit === "AI3";
  const { value, error } = fromAi3
    ? ai3ToShannons(amount)
    : shannonsToAi3(amount);

  return (
    <section className="calculator" aria-label="AI3 and Shannon converter">
      <Field
        id="token-amount"
        label="Amount"
        inputMode="decimal"
        value={amount}
        error={error}
        onChange={setAmount}
      >
        <UnitSelect
          label="Token unit"
          value={unit}
          units={["AI3", "Shannons"]}
          onChange={setUnit}
        />
      </Field>
      <dl aria-live="polite">
        <div>
          <dt>{fromAi3 ? "Shannons" : "AI3"}</dt>
          <dd style={resultStyle}>{value ? groupDigits(value) : "—"}</dd>
          {value && value.length > 3 && !value.startsWith("0.") && (
            <dd className="calculator-note">
              To copy: <code>{value}</code>
            </dd>
          )}
        </div>
      </dl>
      <p className="calculator-note">
        Exact to the last digit. Nothing is rounded.
      </p>
    </section>
  );
}

const storageUnits = Object.keys(STORAGE_UNITS) as StorageUnit[];

export function StorageConverter() {
  const [amount, setAmount] = useState("2");
  const [unit, setUnit] = useState<StorageUnit>("TB");
  const { value, error } = convertStorage(amount, unit);

  return (
    <section className="calculator" aria-label="Storage unit converter">
      <Field
        id="storage-amount"
        label="Storage size"
        inputMode="decimal"
        value={amount}
        error={error}
        onChange={setAmount}
      >
        <UnitSelect
          label="Storage unit"
          value={unit}
          units={storageUnits}
          onChange={setUnit}
        />
      </Field>
      <dl aria-live="polite">
        {storageUnits
          .filter((other) => other !== unit)
          .map((other) => (
            <div key={other}>
              <dt>{other === "sectors" ? "Full sectors" : other}</dt>
              <dd style={resultStyle}>
                {value
                  ? other === "sectors"
                    ? Math.floor(value.sectors).toLocaleString("en-US")
                    : value[other].toLocaleString("en-US", {
                        maximumSignificantDigits: 7,
                      })
                  : "—"}
              </dd>
            </div>
          ))}
      </dl>
      <p className="calculator-note">
        Rounded to seven digits. Sectors are rounded down, because a farm only
        plots whole ones.
      </p>
    </section>
  );
}

function BlockResult({
  label,
  result,
  launchEnd,
  format,
}: {
  label: string;
  result: Result<BlockTime>;
  /** Block of the first weekly reading. */
  launchEnd: number;
  format: (value: BlockTime) => string;
}) {
  const { value } = result;
  return (
    <dl aria-live="polite">
      <div>
        <dt>{label}</dt>
        <dd style={resultStyle}>{value ? format(value) : "—"}</dd>
        {value && (
          <dd className="calculator-note">
            {value.estimate
              ? "Estimate, at 6 seconds per block after our last reading"
              : value.block > 1 && value.block < launchEnd
                ? "Rough: no weekly readings yet, can be hours off"
                : "Approximate, from weekly on-chain readings"}
          </dd>
        )}
      </div>
    </dl>
  );
}

export function BlockConverter({
  samples,
  initialBlock,
  initialTime,
}: {
  samples: readonly BlockSample[];
  initialBlock: string;
  /** UTC, as "2026-12-21T00:00". */
  initialTime: string;
}) {
  const [block, setBlock] = useState(initialBlock);
  const [time, setTime] = useState(initialTime);
  const byBlock = blockToTime(block, samples);
  const byTime = timeToBlock(time, samples);
  const launchEnd = samples[1][0];

  return (
    <section className="calculator" aria-label="Block and date converter">
      <Field
        id="block-number"
        label="Block number"
        inputMode="numeric"
        value={block}
        error={byBlock.error}
        onChange={setBlock}
      />
      <BlockResult
        label="Date of this block"
        result={byBlock}
        launchEnd={launchEnd}
        format={(value) => formatUtc(value.time)}
      />
      <Field
        id="block-time"
        label="Date and time (UTC)"
        type="datetime-local"
        value={time}
        error={byTime.error}
        onChange={setTime}
      />
      <BlockResult
        label="Block at this time"
        result={byTime}
        launchEnd={launchEnd}
        format={(value) => value.block.toLocaleString("en-US")}
      />
      <p className="calculator-note">
        Autonomys Mainnet only. All times are UTC.
      </p>
    </section>
  );
}
