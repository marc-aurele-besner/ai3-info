// Samples AI3 supply, rewards, storage price and staking on Autonomys Mainnet at
// the same weekly blocks as src/data/mainnet-history.json, and appends the
// missing weeks to src/data/mainnet-economy.json.
// Runs as the second half of: npm run history:update
//
// Amounts are whole Shannons (1 AI3 = 10^18) as strings. Fields that did not
// exist yet at a block, such as staking before domains launched, are null.
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { activate } = require("@autonomys/auto-utils");

const HISTORY = new URL("../src/data/mainnet-history.json", import.meta.url);
const FILE = new URL("../src/data/mainnet-economy.json", import.meta.url);
const CONCURRENCY = 10;

const history = JSON.parse(await readFile(HISTORY, "utf8"));
const samples = JSON.parse(await readFile(FILE, "utf8").catch(() => "[]"));
const api = await activate({ networkId: "mainnet" });
const digits = (codec) => BigInt(codec.toString()).toString();

async function sample({ date, block }) {
  const state = await api.at(await api.rpc.chain.getBlockHash(block));
  const { balances, rewards, transactionFees, transporter, domains } =
    state.query;
  const [issuance, remaining, fee, domainBalances, staking, deposits] =
    await Promise.all([
      balances.totalIssuance(),
      rewards.remainingIssuance(),
      transactionFees.transactionByteFee(),
      transporter.domainBalances.entries(),
      domains.domainStakingSummary.entries(),
      domains.deposits.entries(),
    ]);
  const summaries = staking.map(([, value]) => value.toJSON());
  const active = deposits.filter(([, value]) => {
    const { known, pending } = value.toJSON();
    return BigInt(known.shares) > 0n || pending !== null;
  });
  return {
    date,
    block,
    // Tokens held on the consensus chain, and tokens moved to domains.
    consensusSupply: digits(issuance),
    domainSupply: domainBalances
      .reduce((sum, [, value]) => sum + BigInt(value.toString()), 0n)
      .toString(),
    remainingRewards: digits(remaining),
    byteFee: digits(fee.current),
    staked: summaries.length
      ? summaries
          .reduce((sum, value) => sum + BigInt(value.currentTotalStake), 0n)
          .toString()
      : null,
    operators: summaries.length
      ? summaries.reduce(
          (sum, value) => sum + Object.keys(value.currentOperators).length,
          0,
        )
      : null,
    // Operator and account pairs with a stake, operators’ own stake included.
    stakers: summaries.length ? active.length : null,
  };
}

const known = new Set(samples.map(({ date }) => date));
const missing = history.filter(({ date }) => !known.has(date));

// Every batch is saved, so an interrupted run continues where it stopped.
for (let i = 0; i < missing.length; i += CONCURRENCY) {
  const [first, ...rest] = missing.slice(i, i + CONCURRENCY);
  // The first read caches the runtime metadata the rest of the batch shares.
  samples.push(await sample(first), ...(await Promise.all(rest.map(sample))));
  samples.sort((a, b) => a.date.localeCompare(b.date));
  await writeFile(
    FILE,
    `[\n${samples.map((row) => `  ${JSON.stringify(row)}`).join(",\n")}\n]\n`,
  );
}

console.log(`Added ${missing.length} weeks, ${samples.length} total.`);
await api.disconnect();
process.exit(0);
