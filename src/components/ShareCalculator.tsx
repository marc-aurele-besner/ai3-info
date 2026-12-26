"use client";

import { useEffect, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import { fetchApiData } from "@/utils/api";
import {
  formatInterval,
  secondsBetweenWins,
  sectorsIn,
} from "@/utils/farming";
import {
  contributionShare,
  formatBytes,
  formatOneIn,
  formatShare,
  storageBytes,
} from "@/utils/storage";

const UNITS = {
  GB: 1e9,
  TB: 1e12,
  PB: 1e15,
  GiB: 1024 ** 3,
  TiB: 1024 ** 4,
} as const;
type Unit = keyof typeof UNITS;

const MAX_BYTES = 1e18;

/** Parses "2", "1,500" or "0.5". Null when it is not a usable amount. */
function parseBytes(text: string, unit: Unit): number | null {
  const cleaned = text.replace(/[,\s]/g, "");
  if (!/^(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  const bytes = Number(cleaned) * UNITS[unit];
  return bytes >= 1e9 && bytes <= MAX_BYTES ? bytes : null;
}

export function ShareCalculator({
  initialPledgedBytes,
  initialDate,
}: {
  initialPledgedBytes: number;
  initialDate: string;
}) {
  const [amount, setAmount] = useState("2");
  const [unit, setUnit] = useState<Unit>("TB");
  const [network, setNetwork] = useState({
    bytes: initialPledgedBytes,
    date: initialDate,
  });

  // The server-rendered reading stays in place if the live one is unavailable.
  useEffect(() => {
    const controller = new AbortController();
    fetchApiData("mainnet", controller.signal)
      .then((data) => {
        const bytes = storageBytes(data.spacePledgedBytes, data.spacePledged);
        if (bytes && data.updatedAt) setNetwork({ bytes, date: data.updatedAt });
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const bytes = parseBytes(amount, unit);
  const share =
    bytes === null ? null : contributionShare(bytes / 1e12, network.bytes);
  const oneIn = share === null ? null : formatOneIn(share);

  return (
    <section className="calculator" aria-label="Farming calculator">
      <div className="calculator-input">
        <label htmlFor="farm-size">Space you could farm</label>
        <div className="capacity-value">
          <input
            id="farm-size"
            className="capacity-amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            size={Math.max(2, amount.length)}
            aria-invalid={bytes === null}
            aria-describedby={bytes === null ? "farm-size-error" : undefined}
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
        {bytes === null ? (
          <p className="amount-error" id="farm-size-error" role="alert">
            Enter an amount between 1 GB and 1,000 PB.
          </p>
        ) : (
          <p className="calculator-note">
            {unit.includes("i")
              ? `Equal to ${formatBytes(bytes)}.`
              : `Equal to ${(bytes / UNITS.TiB).toLocaleString("en-US", { maximumSignificantDigits: 3 })} TiB, the unit Space Acres uses for farm sizes.`}
          </p>
        )}
      </div>
      <dl aria-live="polite">
        <div>
          <dt>Share of the network</dt>
          <dd>{share === null ? "—" : formatShare(share)}</dd>
          {oneIn && <dd className="calculator-note">About {oneIn}</dd>}
        </div>
        <div>
          <dt>One win every</dt>
          <dd>
            {share === null
              ? "—"
              : formatInterval(secondsBetweenWins(share / 100)).replace(
                  "about ",
                  "",
                )}
          </dd>
          <dd className="calculator-note">Average, blocks and votes</dd>
        </div>
        <div>
          <dt>Sectors</dt>
          <dd>
            {bytes === null ? "—" : sectorsIn(bytes).toLocaleString("en-US")}
          </dd>
          <dd className="calculator-note">1,000 pieces each</dd>
        </div>
      </dl>
      <p className="calculator-note">
        Uses {formatBytes(network.bytes)} pledged on Mainnet, read on{" "}
        <time dateTime={network.date}>
          {new Date(network.date).toLocaleDateString("en-GB", {
            dateStyle: "long",
            timeZone: "UTC",
          })}
        </time>
        .
      </p>
    </section>
  );
}
