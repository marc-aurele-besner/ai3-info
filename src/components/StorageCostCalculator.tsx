"use client";

import { useState } from "react";
import { FiChevronDown } from "react-icons/fi";

const UNITS = { KB: 1e3, MB: 1e6, GB: 1e9 } as const;
type Unit = keyof typeof UNITS;

const MAX_BYTES = 1e12;

/** A weekly storage fee to compare with. `ai3PerGb` is for 10^9 bytes. */
export type StorageRate = {
  label: string;
  /** Already formatted, e.g. "21 December 2026". */
  date: string;
  ai3PerGb: number;
};

/** Parses "2", "1,500" or "0.5" into bytes, or says what to change. */
function parseSize(text: string, unit: Unit): number | string {
  const cleaned = text.trim();
  if (!cleaned) return "Enter a file size, such as 5 or 1.5.";
  // Commas only count as thousands separators, so "1,5" is not read as 15.
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d*)?$/.test(cleaned) || cleaned === ".")
    return "Use digits only, with a point for decimals, such as 1.5.";
  const bytes = Number(cleaned.replaceAll(",", "")) * UNITS[unit];
  if (bytes < 1) return "Enter a size of at least 1 byte (0.001 KB).";
  if (bytes > MAX_BYTES) return "Enter a size of 1,000 GB or less.";
  return bytes;
}

// Not formatAi3 from utils/economy: that file would add the weekly data to the
// browser bundle.
const formatFee = (ai3: number) =>
  `${ai3.toLocaleString("en-US", ai3 >= 1000 ? { maximumFractionDigits: 0 } : { maximumSignificantDigits: 3 })} AI3`;

export function StorageCostCalculator({ rates }: { rates: StorageRate[] }) {
  const [amount, setAmount] = useState("100");
  const [unit, setUnit] = useState<Unit>("MB");

  const size = parseSize(amount, unit);
  const error = typeof size === "string" ? size : null;

  return (
    <section className="calculator" aria-label="Storage cost calculator">
      <div className="calculator-input">
        <label htmlFor="file-size">Size of your data</label>
        <div className="capacity-value">
          <input
            id="file-size"
            className="capacity-amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            size={Math.max(2, amount.length)}
            aria-invalid={error !== null}
            aria-describedby={error ? "file-size-error" : undefined}
            onChange={(event) => setAmount(event.target.value)}
          />
          <span className="select-wrap unit-select">
            <select
              aria-label="Unit"
              value={unit}
              onChange={(event) => setUnit(event.target.value as Unit)}
            >
              {Object.keys(UNITS).map((key) => (
                <option key={key}>{key}</option>
              ))}
            </select>
            <FiChevronDown aria-hidden="true" />
          </span>
        </div>
        {error ? (
          <p className="amount-error" id="file-size-error" role="alert">
            {error}
          </p>
        ) : (
          <p className="calculator-note">
            {Math.round(Number(size)).toLocaleString("en-US")} bytes. One MB is
            1,000,000 bytes.
          </p>
        )}
      </div>
      <dl aria-live="polite">
        {rates.map((rate) => (
          <div key={rate.label}>
            <dt>{rate.label}</dt>
            <dd>
              {typeof size === "string"
                ? "—"
                : formatFee((size / 1e9) * rate.ai3PerGb)}
            </dd>
            <dd className="calculator-note">{rate.date}</dd>
          </div>
        ))}
      </dl>
      <p className="calculator-note">
        On-chain storage fee only, at weekly Mainnet readings. The rate changes
        with every block, so check it again before you pay.
      </p>
    </section>
  );
}
