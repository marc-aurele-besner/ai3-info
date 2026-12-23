import history from "@/data/mainnet-history.json";
import { getNetworkSnapshot } from "./snapshot";
import { storageBytes } from "./storage";

export type Reading = {
  spacePledgedBytes: number;
  blockchainSizeBytes: number;
  blockHeight: number;
  /** ISO timestamp of the reading. */
  asOf: string;
};

export type HistorySample = (typeof history)[number];
export const mainnetHistory: HistorySample[] = history;

/**
 * Server-only: the newest stored mainnet reading. Falls back to the last
 * committed weekly sample, so guides always quote a real, dated number.
 */
export async function getMainnetReading(): Promise<Reading> {
  const last = mainnetHistory[mainnetHistory.length - 1];
  const fallback: Reading = {
    spacePledgedBytes: Number(last.spacePledgedBytes),
    blockchainSizeBytes: Number(last.blockchainSizeBytes),
    blockHeight: last.block,
    asOf: `${last.date}T00:00:00.000Z`,
  };
  const snapshot = await getNetworkSnapshot("mainnet");
  if (!snapshot?.updatedAt || snapshot.blockHeight < fallback.blockHeight)
    return fallback;
  const pledged = storageBytes(
    snapshot.spacePledgedBytes,
    snapshot.spacePledged,
  );
  const size = storageBytes(
    snapshot.blockchainSizeBytes,
    snapshot.blockchainSize,
  );
  if (!pledged || !size) return fallback;
  return {
    spacePledgedBytes: pledged,
    blockchainSizeBytes: size,
    blockHeight: snapshot.blockHeight,
    asOf: snapshot.updatedAt,
  };
}

/** "23 December 2026", always in UTC so server and client agree. */
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
