import economy from "@/data/mainnet-economy.json";

export type EconomySample = (typeof economy)[number];

/** Weekly mainnet supply, storage price and staking samples, oldest first. */
export const mainnetEconomy: EconomySample[] = economy;
export const latestEconomy = economy[economy.length - 1];

/** Whole Shannons as AI3. Precise enough for display, not for accounting. */
export const toAi3 = (shannons: string | bigint | number) =>
  Number(shannons) / 1e18;

/** All AI3 that exist: the consensus chain plus everything moved to domains. */
export const totalSupply = (sample: EconomySample) =>
  toAi3(sample.consensusSupply) + toAi3(sample.domainSupply);

/** Storage fee for one gigabyte (10^9 bytes), in AI3. */
export const ai3PerGb = (sample: EconomySample) => toAi3(sample.byteFee) * 1e9;

/** "46.87 million AI3", "3,288 AI3", "0.424 AI3", … */
export function formatAi3(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) return "Unavailable";
  if (amount >= 1e6)
    return `${(amount / 1e6).toLocaleString("en-US", { maximumFractionDigits: 2 })} million AI3`;
  return `${amount.toLocaleString("en-US", amount >= 1000 ? { maximumFractionDigits: 0 } : { maximumSignificantDigits: 3 })} AI3`;
}
