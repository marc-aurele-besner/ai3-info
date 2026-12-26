import { ContentPage } from "@/components/ContentPage";
import { HistoryChart } from "@/components/HistoryChart";
import { Blocks } from "@/components/RichText";
import { githubUrl, pageMetadata, url } from "@/constants/metadata";
import { getPage } from "@/constants/pages";
import { sources } from "@/content/sources";
import {
  formatAi3,
  latestEconomy,
  mainnetEconomy,
  toAi3,
  totalSupply,
} from "@/utils/economy";
import { formatDate } from "@/utils/reading";

export const metadata = pageMetadata("/staking");

// Operator state read from Mainnet at one finalized block. Amounts are Shannons.
// `storageFund` is the free balance of the operator's bundle storage fund, cut to
// three decimals of an AI3.
const snapshot = {
  date: "2026-12-25",
  block: 10991371,
  positions: 459,
  accounts: 302,
  operators: [
    {
      id: 0,
      registered: "2025-08-04",
      stake: "24695579772793557154266527",
      shares: "19900178580292503364432433",
      storageDeposit: "5584395627963261307994858",
      storageFund: "5569574876000000000000000",
    },
    {
      id: 1,
      registered: "2025-08-04",
      stake: "10646143795437340974249009",
      shares: "8638754422117220093674604",
      storageDeposit: "2364008525860106822052998",
      storageFund: "2356783620000000000000000",
    },
    {
      id: 2,
      registered: "2025-09-02",
      stake: "5049814469136865064188888",
      shares: "4122581429824928758064592",
      storageDeposit: "1124672080471470088880701",
      storageFund: "1121098604000000000000000",
    },
    {
      id: 3,
      registered: "2025-09-03",
      stake: "6477716091117332105538205",
      shares: "5271194646885950034008330",
      storageDeposit: "1490439016293662736152484",
      storageFund: "1487010827000000000000000",
    },
  ],
};

const pallet =
  "https://github.com/autonomys/subspace/blob/runtime-mainnet-2026-12-16/crates/pallet-domains/src";
const portal = "https://staking.autonomys.xyz/";
const portalGuide = "https://docs.autonomys.xyz/staking/staking-portal";
const stakingDocs = "https://docs.autonomys.xyz/staking/intro";

// Domains, and staking with them, did not exist in the first weekly samples.
const weekly = mainnetEconomy.flatMap((sample) =>
  sample.staked === null
    ? []
    : [{ ...sample, value: toAi3(sample.staked) }],
);
const first = weekly[0];
const last = weekly[weekly.length - 1];
const shareOfSupply = (last.value / totalSupply(latestEconomy)) * 100;

// The first weekly sample of every month, newest first.
const monthly = weekly
  .filter(
    (sample, index) =>
      sample.date.slice(0, 7) !== weekly[index - 1]?.date.slice(0, 7),
  )
  .reverse();

const { operators } = snapshot;
const sum = (key: "stake" | "storageDeposit") =>
  operators.reduce((total, operator) => total + toAi3(operator[key]), 0);
const snapshotStake = sum("stake");
/** AI3 that one share is worth. Every operator started at exactly 1. */
const sharePrice = ({ stake, shares }: (typeof operators)[number]) =>
  toAi3(stake) / toAi3(shares);
const stakeShare = ({ stake }: (typeof operators)[number]) =>
  `${((toAi3(stake) / snapshotStake) * 100).toFixed(1)}%`;

// What 100 AI3 deposited when operator 0 registered was worth at the snapshot:
// 80 bought shares, 20 went to the storage fund.
const oldest = operators[0];
const stakedPart = 80 * sharePrice(oldest);
const reservePart =
  (20 * toAi3(oldest.storageFund)) / toAi3(oldest.storageDeposit);
/** What each storage fund held, as a percentage of what was paid into it. */
const reserveRatios = operators.map(
  ({ storageFund, storageDeposit }) =>
    (toAi3(storageFund) / toAi3(storageDeposit)) * 100,
);

const snapshotDate = formatDate(snapshot.date);
/** Keeps a value and its unit on one line in narrow columns. */
const unbroken = (text: string) => text.replaceAll(" ", "\u00a0");

export default function StakingPage() {
  return (
    <ContentPage
      path="/staking"
      answer={`On ${formatDate(last.date)}, ${formatAi3(last.value)} was staked on Autonomys Mainnet, equal to ${shareOfSupply.toFixed(1)}% of the [total supply](/supply). It is spread over ${last.operators} operators, which run [Auto EVM](/learn/auto-evm). You can back one of them from 5 AI3, and a withdrawal currently takes about 31 hours.`}
      sources={[
        sources.chain,
        { label: "Autonomys docs: staking", url: stakingDocs },
        { label: "Autonomys docs: Staking Portal guide", url: portalGuide },
        {
          label: "Mainnet runtime source: deposits, withdrawals and shares",
          url: `${pallet}/staking.rs`,
        },
        {
          label: "Mainnet runtime source: epochs, rewards and slashing",
          url: `${pallet}/staking_epoch.rs`,
        },
      ]}
      jsonLd={[
        {
          "@type": "Dataset",
          "@id": `${url}/staking#dataset`,
          name: "Autonomys Mainnet AI3 staked, weekly",
          description: getPage("/staking").description,
          url: `${url}/staking`,
          creator: { "@id": `${url}/#author` },
          license: `${githubUrl}/blob/main/LICENSE`,
          isAccessibleForFree: true,
          dateModified: last.date,
          temporalCoverage: `${first.date}/${last.date}`,
          variableMeasured: [
            "AI3 staked (Shannons)",
            "Operators",
            "Staking positions",
          ],
          measurementTechnique: "Weekly reads of historical chain state.",
          distribution: [
            {
              "@type": "DataDownload",
              encodingFormat: "text/csv",
              contentUrl: `${url}/data/mainnet-economy.csv`,
            },
            {
              "@type": "DataDownload",
              encodingFormat: "application/json",
              contentUrl: `${url}/data/mainnet-economy.json`,
            },
          ],
        },
      ]}
    >
      <section aria-labelledby="stake-by-week">
        <h2 id="stake-by-week">How much AI3 is staked?</h2>
        <HistoryChart
          label="AI3 staked"
          unit="ai3"
          points={weekly.map(({ date, value }) => ({ date, value }))}
        />
        <Blocks
          blocks={[
            `The chart starts on ${formatDate(first.date)}, the first weekly reading after staking opened. It counts active stake only. Operators also held ${formatAi3(sum("storageDeposit"))} of stakers’ deposits as a storage reserve on ${snapshotDate}, explained [below](/staking#rules).`,
            {
              table: {
                caption: "First weekly reading of each month, newest first",
                head: ["Date", "AI3 staked", "Operators", "Positions"],
                rows: monthly.map((sample) => [
                  unbroken(formatDate(sample.date)),
                  unbroken(formatAi3(sample.value)),
                  String(sample.operators),
                  String(sample.stakers),
                ]),
              },
            },
            `A position is one account staking with one operator, so it is not a count of people. On ${snapshotDate} there were ${snapshot.positions} positions held by ${snapshot.accounts} accounts, including each operator’s own stake. New deposits count at once. A position drops out as soon as its owner asks to withdraw all of it.`,
          ]}
        />
      </section>
      <section aria-labelledby="operators">
        <h2 id="operators">Which operators hold the stake?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: `Operators on Autonomys Mainnet, ${snapshotDate}`,
                head: [
                  "Operator ID",
                  "Stake",
                  "Share of stake",
                  "Nomination tax",
                  "Minimum first stake",
                ],
                rows: operators.map((operator) => [
                  String(operator.id),
                  unbroken(formatAi3(toAi3(operator.stake))),
                  stakeShare(operator),
                  "5%",
                  unbroken("5 AI3"),
                ]),
              },
            },
            "The nomination tax is the operator’s cut of the fees before the rest goes to its stakers. All four charge the same, so tax and minimum stake do not separate them today.",
          ]}
        />
      </section>
      <section aria-labelledby="who-can-operate">
        <h2 id="who-can-operate">Can anyone run an operator?</h2>
        <Blocks
          blocks={[
            `Not on Mainnet today. Auto EVM keeps a list of accounts allowed to register an operator. On ${snapshotDate} it held four accounts, the same four that own the operators above. The [Autonomys docs](${stakingDocs}) say that only Autonomys Labs and the Subspace Foundation run operators, and that community access will come to the Chronos testnet first.`,
            "Staking with an operator is open to anyone. If you want to run hardware yourself, [farming](/learn/farming) needs no permission.",
          ]}
        />
      </section>
      <section aria-labelledby="rules">
        <h2 id="rules">What are the staking rules?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: `Staking rules on Mainnet, ${snapshotDate}`,
                head: ["Rule", "Value", "What it means"],
                rows: [
                  [
                    "Minimum first stake",
                    unbroken("5 AI3"),
                    "Set by each operator. The protocol allows no less than 1 AI3. You can add smaller amounts later.",
                  ],
                  [
                    "Minimum operator stake",
                    unbroken("100 AI3"),
                    "Applies to the account that registers an operator.",
                  ],
                  [
                    "Storage reserve",
                    "20% of each deposit",
                    "Pays for the data the operator publishes. It earns no fees. You get your share of the fund back when you withdraw.",
                  ],
                  [
                    "Stake epoch",
                    "100 domain blocks, about 13 minutes",
                    "Deposits and withdrawals take effect when an epoch ends.",
                  ],
                  [
                    "Withdrawal lock",
                    "14,400 domain blocks, about 31 hours",
                    "Counted from the request. After it, you claim the funds in a second transaction.",
                  ],
                ],
              },
            },
            "The docs give the lock as about one day and the epoch as about 10 minutes. We measured the actual pace: between 21 and 25 December 2026, Auto EVM made a block every 7.8 seconds on average. Slower blocks mean a longer wait.",
          ]}
        />
      </section>
      <section aria-labelledby="how-to-stake">
        <h2 id="how-to-stake">How do you stake AI3?</h2>
        <Blocks
          blocks={[
            {
              steps: [
                "**Get AI3 on the consensus chain.** Staking does not work from MetaMask. You need a Substrate wallet such as SubWallet or Talisman. See [which wallet and address to use](/learn/wallets).",
                `**Connect to the portal.** Open the official [Staking Portal](${portal}) and connect your wallet.`,
                "**Pick an operator and an amount.** Leave some AI3 unstaked for transaction fees. The form shows how the deposit splits into 80% stake and 20% reserve.",
                "**Sign the transaction.** The stake is pending until the epoch ends, then it starts to earn.",
                "**To leave, request a withdrawal,** in part or in full. If less than the operator’s minimum would remain, the whole position is withdrawn.",
                "**Claim after the lock.** The AI3 does not return to your free balance until you sign this second transaction.",
              ],
            },
            `The [official guide](${portalGuide}) shows every screen.`,
          ]}
        />
      </section>
      <section aria-labelledby="earnings">
        <h2 id="earnings">What do stakers earn?</h2>
        <Blocks
          blocks={[
            "Stakers earn a share of the execution fees that Auto EVM users pay. This is not newly issued AI3: the reserve for new tokens pays [farming rewards](/learn/farming-rewards), not staking. When a block is confirmed, its fees go to the operators that processed it. Each operator takes its tax, and the rest is added to the pool.",
            "Nothing arrives in your wallet along the way. Your deposit buys shares of the pool, and fees raise the AI3 value of each share. One share was worth exactly 1 AI3 when each operator registered:",
            {
              table: {
                caption: "Measured value of one share, after nomination tax",
                head: [
                  "Operator",
                  "Registered at 1 AI3 per share",
                  `Value on ${snapshotDate}`,
                ],
                rows: operators.map((operator) => [
                  `Operator ${operator.id}`,
                  formatDate(operator.registered),
                  unbroken(`${sharePrice(operator).toFixed(3)} AI3`),
                ]),
              },
            },
            `Only 80% of a deposit buys shares. For example, 100 AI3 deposited with operator 0 on ${formatDate(oldest.registered)} stood at about ${(stakedPart + reservePart).toFixed(1)} AI3 on ${snapshotDate}: ${stakedPart.toFixed(1)} in stake and ${reservePart.toFixed(1)} in the reserve. This is a record of past fees, not a forecast. Fees depend on how much Auto EVM is used, and each staker’s part shrinks when more AI3 is staked.`,
          ]}
        />
      </section>
      <section aria-labelledby="risks">
        <h2 id="risks">What can you lose?</h2>
        <Blocks
          blocks={[
            {
              list: [
                "**Slashing.** If an operator publishes an invalid bundle or a false execution result, the protocol takes the pool’s stake, not only the operator’s own. That includes withdrawals still in the lock and the storage reserve. Only a deposit that has not become active yet is returned.",
                `**The reserve can shrink.** It pays for data first and is refilled by user fees later. On ${snapshotDate} the four funds held between ${Math.min(...reserveRatios).toFixed(1)}% and ${Math.max(...reserveRatios).toFixed(1)}% of what stakers had put in.`,
                "**You cannot leave at once.** The price of AI3 can move during the lock.",
              ],
            },
            `No operator had been slashed by ${snapshotDate}: the chain had registered four in total, and all four were still active.`,
          ]}
        />
      </section>
      <section aria-labelledby="data">
        <h2 id="data">Where do these numbers come from?</h2>
        <Blocks
          blocks={[
            `A [script in our repository](${githubUrl}/blob/main/scripts/update-economy.mjs) reads the staking state at one Mainnet block per week. The operator figures are a separate reading at block ${snapshot.block.toLocaleString("en-US")} on ${snapshotDate}. A share’s value is the operator’s total stake divided by its total shares.`,
          ]}
        />
        <ul>
          <li>
            <a href="/data/mainnet-economy.csv">Weekly staking data as CSV</a>
          </li>
          <li>
            <a href="/data/mainnet-economy.json">Weekly staking data as JSON</a>
          </li>
        </ul>
        <Blocks
          blocks={[
            "Both files also hold weekly supply and storage fee readings. Amounts are in Shannons: 1 AI3 is 10^18 Shannons. This page is information, not investment advice.",
          ]}
        />
      </section>
    </ContentPage>
  );
}
