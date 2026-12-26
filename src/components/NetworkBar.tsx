"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { FiCheck, FiChevronDown, FiCopy, FiRefreshCw } from "react-icons/fi";
import { formatAge, useNow } from "@/utils/hooks";

type Props = {
  networkId: string;
  networks: { id: string; name: string }[];
  status: string;
  /** Whether the reading is live, rather than cached, sample or missing. */
  live: boolean;
  updatedAt?: string;
  loading: boolean;
  demo: boolean;
  onDemo: (demo: boolean) => void;
  onRefresh: () => void;
  /** Notices about the current reading. */
  children: ReactNode;
};

/** Network, connection and sharing controls that stay in reach while scrolling. */
export function NetworkBar({
  networkId,
  networks,
  status,
  live,
  updatedAt,
  loading,
  demo,
  onDemo,
  onRefresh,
  children,
}: Props) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const parsed = updatedAt ? Date.parse(updatedAt) : NaN;
  const updatedMs = Number.isFinite(parsed) ? parsed : null;
  // Ticks outside the role="status" region so it is not announced every second.
  const now = useNow(1000, updatedMs !== null);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/space/${networkId}`,
      );
      setCopied(true);
      setCopyError(false);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError(true);
    }
  }

  return (
    <div className="network-bar">
      <div className="network-controls">
        <div className="network-picker">
          <label className="sr-only" htmlFor="network">
            You’re exploring
          </label>
          <span className="select-wrap">
            <select
              id="network"
              value={networkId}
              onChange={(event) => router.push(`/space/${event.target.value}`)}
            >
              {networks.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <FiChevronDown aria-hidden="true" />
          </span>
        </div>
        <div className="connection">
          <span className={`status-dot ${live ? "" : "muted"}`} />
          <span role="status">{status}</span>
          {now !== null && updatedMs !== null && (
            <time
              className="freshness"
              dateTime={updatedAt}
              title={new Date(updatedMs).toLocaleString()}
            >
              Updated {formatAge(now - updatedMs)}
            </time>
          )}
          <button
            className="icon-button"
            onClick={onRefresh}
            disabled={loading || demo}
            aria-label="Refresh network data"
          >
            <FiRefreshCw className={loading && !demo ? "spinning" : ""} />
          </button>
        </div>
        <button className="text-button" onClick={() => onDemo(!demo)}>
          {demo ? "Return to live data" : "Explore sample data"}
        </button>
        <button className="text-button share-link" onClick={copyLink}>
          {copied ? (
            <FiCheck aria-hidden="true" />
          ) : (
            <FiCopy aria-hidden="true" />
          )}
          <span>{copied ? "Link copied" : "Copy link"}</span>
        </button>
        <span className="sr-only" role="status">
          {copied ? "Network link copied" : ""}
        </span>
      </div>
      <div className="notices">
        {copyError && (
          <div className="notice" role="status">
            Copy this network URL from your browser’s address bar.
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
