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
  type EconomySample,
} from "@/utils/economy";
import { formatDate } from "@/utils/reading";

export const metadata = pageMetadata("/supply");

const GENESIS_AI3 = 650e6;
const REWARDS_AI3 = 350e6;

const first = mainnetEconomy[0];
const last = latestEconomy;
const consensus = (sample: EconomySample) => toAi3(sample.consensusSupply);
const evm = (sample: EconomySample) => toAi3(sample.domainSupply);
const rewardsLeft = (sample: EconomySample) => toAi3(sample.remainingRewards);
const issued = (sample: EconomySample) => REWARDS_AI3 - rewardsLeft(sample);
/** Genesis and issued rewards that no chain total contains. */
const missing = (sample: EconomySample) =>
  GENESIS_AI3 + issued(sample) - totalSupply(sample);

const millions = (amount: number) => (amount / 1e6).toFixed(2);
const percent = (part: number, whole: number) =>
  `${((part / whole) * 100).toFixed(1)}%`;

// Recent pace: rewards issued over the last 13 weekly steps, about a quarter.
const PACE_WEEKS = 13;
const paceStart = mainnetEconomy[mainnetEconomy.length - 1 - PACE_WEEKS];
const weeklyPace = (issued(last) - issued(paceStart)) / PACE_WEEKS;

// The largest weekly move to Auto EVM, and the two samples before it.
const moveEnd = mainnetEconomy.reduce(
  (best, sample, index) =>
    index > 0 &&
    evm(sample) - evm(mainnetEconomy[index - 1]) >
      evm(mainnetEconomy[best]) - evm(mainnetEconomy[best - 1])
      ? index
      : best,
  1,
);
const move = mainnetEconomy.slice(Math.max(0, moveEnd - 2), moveEnd + 1);
const moved = move[move.length - 1];

// The first weekly sample of every month, newest first.
const monthly = mainnetEconomy
  .filter(
    (sample, index) =>
      sample.date.slice(0, 7) !== mainnetEconomy[index - 1]?.date.slice(0, 7),
  )
  .reverse();

const pageSources = [
  sources.chain,
  {
    label: "Subspace source code: mainnet genesis settings",
    url: "https://github.com/autonomys/subspace/blob/main/crates/subspace-node/src/chain_spec.rs",
  },
  {
    label: "Subspace source code: staking rewards (pallet-domains)",
    url: "https://github.com/autonomys/subspace/blob/main/crates/pallet-domains/src/staking_epoch.rs",
  },
  sources.rewards,
];

export default function SupplyPage() {
  const total = totalSupply(last);
  return (
    <ContentPage
      path="/supply"
      answer={`The total supply of AI3 was ${formatAi3(total)} on ${formatDate(last.date)}. Of that, ${percent(evm(last), total)} was on Auto EVM and ${percent(consensus(last), total)} on the consensus chain. Another ${formatAi3(rewardsLeft(last))} is reserved for farming rewards and does not exist yet.`}
      sources={pageSources}
      jsonLd={[
        {
          "@type": "Dataset",
          "@id": `${url}/supply#dataset`,
          name: "Autonomys Mainnet AI3 supply, rewards, storage fee and staking, weekly",
          description: getPage("/supply").description,
          url: `${url}/supply`,
          creator: { "@id": `${url}/#author` },
          license: `${githubUrl}/blob/main/LICENSE`,
          isAccessibleForFree: true,
          dateModified: last.date,
          temporalCoverage: `${first.date}/${last.date}`,
          variableMeasured: [
            "AI3 on the consensus chain (Shannons)",
            "AI3 on domains (Shannons)",
            "Farming rewards left to issue (Shannons)",
            "Storage fee per byte (Shannons)",
            "AI3 staked (Shannons)",
            "Number of operators",
            "Number of stakers",
            "Block height",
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
      <section aria-labelledby="where">
        <h2 id="where">Where are the tokens?</h2>
        <Blocks
          blocks={[
            "AI3 lives on two connected chains. The consensus chain is where farmers earn rewards and operators stake. [Auto EVM](/learn/auto-evm) runs Ethereum-style smart contracts. A token is on one chain at a time, so the two balances add up to the total.",
            {
              table: {
                caption: `AI3 supply on ${formatDate(last.date)}`,
                head: ["", "AI3 (millions)", "Share of total"],
                rows: [
                  [
                    "Consensus chain",
                    millions(consensus(last)),
                    percent(consensus(last), total),
                  ],
                  ["Auto EVM", millions(evm(last)), percent(evm(last), total)],
                  ["**Total supply**", `**${millions(total)}**`, "**100%**"],
                ],
              },
            },
          ]}
        />
        <HistoryChart
          label="Total AI3 supply"
          unit="ai3"
          points={mainnetEconomy.map((sample) => ({
            date: sample.date,
            value: totalSupply(sample),
          }))}
        />
      </section>
      <section aria-labelledby="rewards">
        <h2 id="rewards">How many AI3 can there be?</h2>
        <Blocks
          blocks={[
            `Mainnet started with 650 million AI3 and set aside 350 million for farming rewards. Together that makes 1 billion. The reward code cannot issue more than the reserve holds.`,
            `By ${formatDate(last.date)}, farmers had been issued ${formatAi3(issued(last))}, or ${percent(issued(last), REWARDS_AI3)} of the reserve. Over the ${PACE_WEEKS} weeks before that, the pace was about ${formatAi3(weeklyPace)} a week.`,
            "Do not divide what is left by that pace to find an end date: the reward per win falls over time. See the [reward schedule](/learn/farming-rewards#schedule).",
          ]}
        />
      </section>
      <section aria-labelledby="auto-evm">
        <h2 id="auto-evm">When did most AI3 move to Auto EVM?</h2>
        <Blocks
          blocks={[
            `In two weeks. Between ${formatDate(move[0].date)} and ${formatDate(moved.date)}, the Auto EVM balance went from ${formatAi3(evm(move[0]))} to ${formatAi3(evm(moved))}. Over the same two weeks the consensus chain fell from ${formatAi3(consensus(move[0]))} to ${formatAi3(consensus(moved))}, while the total rose by only ${formatAi3(totalSupply(moved) - totalSupply(move[0]))}. Existing tokens changed chain; they were not newly created.`,
          ]}
        />
        <HistoryChart
          label="AI3 on Auto EVM"
          unit="ai3"
          points={mainnetEconomy.map((sample) => ({
            date: sample.date,
            value: evm(sample),
          }))}
        />
        <Blocks
          blocks={[
            `The balance has since come down to ${formatAi3(evm(last))}. Weekly totals show that the tokens moved, not who moved them or why.`,
          ]}
        />
      </section>
      <section aria-labelledby="circulating">
        <h2 id="circulating">Is total supply the same as circulating supply?</h2>
        <Blocks
          blocks={[
            "No. Total supply counts every AI3 that exists on either chain, including tokens that are [staked](/staking), locked or never moved. Circulating supply tries to count only the tokens that can trade freely.",
            "This page does not give a circulating figure. Chain totals do not say who controls an account, which tokens fall under a vesting agreement or how many sit on an exchange. If another site quotes a circulating supply, check which accounts it leaves out.",
          ]}
        />
      </section>
      <section aria-labelledby="difference">
        <h2 id="difference">Why is the total lower than genesis plus rewards?</h2>
        <Blocks
          blocks={[
            `Add the 650 million from genesis to the rewards issued so far and you get ${formatAi3(GENESIS_AI3 + issued(last))}. That is ${formatAi3(missing(last))} more than the two chains hold. The difference is staking rewards that are owed but not yet created.`,
            "Fees paid on Auto EVM leave its balance and are credited to staking pools. The operator’s tax is created on the consensus chain straight away. The rest only adds to the value of the pool, and those tokens are created when a staker completes a withdrawal. Until then, neither chain total includes them.",
            "We compared the difference with the rewards owed to stakers at four blocks between January and December 2026. After adding transfers still on their way between the chains, they matched to within 0.01 AI3 each time.",
          ]}
        />
      </section>
      <section aria-labelledby="table">
        <h2 id="table">AI3 supply by month</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption:
                  "First weekly reading of each month in millions of AI3, newest first",
                head: [
                  "Date",
                  "Total supply",
                  "Consensus chain",
                  "Auto EVM",
                  "Rewards left",
                ],
                rows: monthly.map((sample) => [
                  formatDate(sample.date),
                  millions(totalSupply(sample)),
                  millions(consensus(sample)),
                  millions(evm(sample)),
                  millions(rewardsLeft(sample)),
                ]),
              },
            },
          ]}
        />
      </section>
      <section aria-labelledby="download">
        <h2 id="download">Download the data</h2>
        <ul>
          <li>
            <a href="/data/mainnet-economy.csv">Weekly supply data as CSV</a>
          </li>
          <li>
            <a href="/data/mainnet-economy.json">Weekly supply data as JSON</a>
          </li>
        </ul>
        <Blocks
          blocks={[
            `The files hold ${mainnetEconomy.length} weekly samples from ${formatDate(first.date)} to ${formatDate(last.date)}, with the storage fee and staking totals too. Amounts are in Shannons: 1 AI3 is 10^18 Shannons, and the [converter](/convert) translates them. The data is free to use under the project’s [MIT license](${githubUrl}/blob/main/LICENSE).`,
            `To cite this page: “AI3 token supply”, AI3 Info, ${url}/supply.`,
          ]}
        />
      </section>
      <section aria-labelledby="method">
        <h2 id="method">How is the supply measured?</h2>
        <Blocks
          blocks={[
            `A [script in our repository](${githubUrl}/blob/main/scripts/update-economy.mjs) reads the last mainnet block of each week. It takes the token issuance of the consensus chain, the balance that chain records for each domain, and the rewards left to issue. Auto EVM is the only domain so far.`,
            "Tokens in transit between the chains at that moment are in neither balance, so a single week can read slightly low.",
          ]}
        />
      </section>
    </ContentPage>
  );
}
