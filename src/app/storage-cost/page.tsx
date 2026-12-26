import { ContentPage } from "@/components/ContentPage";
import { HistoryChart } from "@/components/HistoryChart";
import { Blocks } from "@/components/RichText";
import {
  StorageCostCalculator,
  type StorageRate,
} from "@/components/StorageCostCalculator";
import { githubUrl, pageMetadata, url } from "@/constants/metadata";
import { getPage } from "@/constants/pages";
import { sources } from "@/content/sources";
import {
  ai3PerGb,
  formatAi3,
  latestEconomy as latest,
  mainnetEconomy,
  toAi3,
  totalSupply,
  type EconomySample,
} from "@/utils/economy";
import { formatDate, mainnetHistory } from "@/utils/reading";
import { formatBytes } from "@/utils/storage";

export const metadata = pageMetadata("/storage-cost");

/** transactionFees.minReplicationFactor on Mainnet. */
const MIN_COPIES = 25;

const lowest = mainnetEconomy.reduce((a, b) =>
  ai3PerGb(b) < ai3PerGb(a) ? b : a,
);
const highest = mainnetEconomy.reduce((a, b) =>
  ai3PerGb(b) > ai3PerGb(a) ? b : a,
);
const yearAgo = mainnetEconomy[mainnetEconomy.length - 53];

const history = new Map(mainnetHistory.map((sample) => [sample.date, sample]));
const pledged = (date: string) => Number(history.get(date)!.spacePledgedBytes);
const chainSize = (date: string) =>
  Number(history.get(date)!.blockchainSizeBytes);

/** The fee per GB that today's formula gives for a stored week. */
const currentRule = (sample: EconomySample) =>
  (totalSupply(sample) /
    (pledged(sample.date) / MIN_COPIES - chainSize(sample.date))) *
  1e9;

const whole = (value: number) =>
  value.toLocaleString("en-US", { maximumFractionDigits: 0 });
/** Keeps a value and its unit on one line in narrow columns. */
const unbroken = (text: string) => text.replaceAll(" ", "\u00a0");
const price = (sample: EconomySample) => unbroken(formatAi3(ai3PerGb(sample)));

const rate = (label: string, sample: EconomySample): StorageRate => ({
  label,
  date: formatDate(sample.date),
  ai3PerGb: ai3PerGb(sample),
});
const rates = [
  rate(highest === latest ? "Latest week, the highest so far" : "Latest week", latest),
  highest === latest
    ? rate("A year earlier", yearAgo)
    : rate("Highest week", highest),
  rate("Lowest week", lowest),
];

const sizes: [string, number][] = [
  ["1 KB (a short text)", 1e3],
  ["100 KB (a document)", 1e5],
  ["1 MB (a compressed photo)", 1e6],
  ["20 MB (Auto Drive’s free month)", 2e7],
  ["100 MB (a short video)", 1e8],
  ["1 GB", 1e9],
  ["10 GB", 1e10],
];

// transactionFees constants read at block 10,996,000 on 26 December 2026.
const example = {
  supply: 696370723.6117428,
  pledged: 5305990022422272,
  history: 467120455680,
};
const exampleFree = example.pledged / MIN_COPIES - example.history;
const exampleFee = (example.supply * 1e18) / exampleFree;

const quarterOf = ({ date }: EconomySample) =>
  `${date.slice(0, 4)} Q${Math.ceil(Number(date.slice(5, 7)) / 3)}`;
const quarters = [...new Set(mainnetEconomy.map(quarterOf))]
  .reverse()
  .map((quarter) => {
    const weeks = mainnetEconomy.filter((s) => quarterOf(s) === quarter);
    const byPrice = [...weeks].sort((a, b) => ai3PerGb(a) - ai3PerGb(b));
    const last = weeks[weeks.length - 1];
    return [
      quarter,
      price(byPrice[0]),
      price(byPrice[byPrice.length - 1]),
      price(last),
      unbroken(formatBytes(pledged(last.date))),
    ];
  });

// The weeks around the change of formula on 30 July 2026.
const week = (date: string) => mainnetEconomy.find((s) => s.date === date)!;
const beforeMove = week("2026-06-01");
const afterMove = week("2026-06-15");
const beforeUpgrade = week("2026-07-27");
const afterUpgrade = week("2026-08-03");
const movedAi3 =
  toAi3(afterMove.domainSupply) - toAi3(beforeMove.domainSupply);

export default function StorageCostPage() {
  return (
    <ContentPage
      path="/storage-cost"
      answer={`Storing 1 GB on Autonomys Mainnet cost ${formatAi3(ai3PerGb(latest))} in storage fees on ${formatDate(latest.date)}, the latest weekly reading. That is ${formatAi3(ai3PerGb(latest) / 1000)} per MB. The network charges the fee once, when your data enters a block, and the rate changes with the space farmers pledge.`}
      sources={[
        sources.rewards,
        {
          label: "Autonomys source code: transaction fees pallet",
          url: "https://github.com/autonomys/subspace/blob/main/crates/pallet-transaction-fees/src/lib.rs",
        },
        {
          label: "Autonomys source code: storage cost priced off all AI3",
          url: "https://github.com/autonomys/subspace/commit/67d005fcfd67fa139563706b253efbcdf47c7042",
        },
        {
          label: "Autonomys developer docs: Auto Drive credit price",
          url: "https://develop.autonomys.xyz/sdk/auto-drive/pay_with_ai3",
        },
        sources.chain,
      ]}
      jsonLd={[
        {
          "@type": "WebApplication",
          "@id": `${url}/storage-cost#app`,
          name: "Autonomys storage cost calculator",
          url: `${url}/storage-cost`,
          description: getPage("/storage-cost").description,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any (web browser)",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          author: { "@id": `${url}/#author` },
          codeRepository: githubUrl,
        },
      ]}
    >
      <StorageCostCalculator rates={rates} />
      <section aria-labelledby="common-sizes">
        <h2 id="common-sizes">What do common file sizes cost?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: "Storage fee by size, at three weekly rates",
                head: ["Size", ...rates.map(({ date }) => date)],
                rows: sizes.map(([label, bytes]) => [
                  label,
                  ...rates.map((entry) =>
                    unbroken(formatAi3((bytes / 1e9) * entry.ai3PerGb)),
                  ),
                ]),
              },
            },
            `The lowest weekly rate on record is from ${formatDate(lowest.date)}. The rate moves between weekly readings too: at block 10,996,000 on 26 December 2026, 1 GB cost ${formatAi3((exampleFee * 1e9) / 1e18)}.`,
          ]}
        />
      </section>
      <section aria-labelledby="one-payment">
        <h2 id="one-payment">Is it a one-time payment?</h2>
        <Blocks
          blocks={[
            "Yes, for the network’s storage fee. It is part of the fee of the transaction that carries your data, and the farmer who produces the block receives it. The protocol has no rent or renewal charge for data already on the chain.",
            "The data then becomes part of the [archived history](/learn/blockchain-size) that farmers store to win blocks. You cannot delete it to get the fee back.",
          ]}
        />
      </section>
      <section aria-labelledby="formula">
        <h2 id="formula">How is the storage fee calculated?</h2>
        <Blocks
          blocks={[
            "The chain works out a new fee per byte at the end of every block:",
            {
              list: [
                "`free space = space pledged ÷ 25 − history size`",
                "`fee per byte = total AI3 supply ÷ free space`",
              ],
            },
            "The 25 is the minimum number of copies the protocol wants of everything it stores. So 25 TB of farming space counts as room for 1 TB of data, and the history already stored comes off that.",
            {
              table: {
                caption: "Worked example at block 10,996,000, 26 December 2026",
                head: ["Step", "Value"],
                rows: [
                  ["Total supply", `${whole(example.supply)} AI3`],
                  ["Space pledged", `${whole(example.pledged)} bytes`],
                  ["Divided by 25", `${whole(example.pledged / MIN_COPIES)} bytes`],
                  ["History size", `${whole(example.history)} bytes`],
                  ["Free space", `${whole(exampleFree)} bytes`],
                  ["Fee per byte", `${whole(exampleFee)} Shannons`],
                  ["Fee per GB", formatAi3((exampleFee * 1e9) / 1e18)],
                ],
              },
            },
            "One AI3 is 10^18 Shannons. The [converter](/convert) switches between them.",
          ]}
        />
      </section>
      <section aria-labelledby="price-history">
        <h2 id="price-history">How has the price per GB changed?</h2>
        <HistoryChart
          label="Storage fee per GB"
          unit="ai3"
          points={mainnetEconomy.map((sample) => ({
            date: sample.date,
            value: ai3PerGb(sample),
          }))}
        />
        <Blocks
          blocks={[
            `When farmers leave, free space shrinks and each byte costs more. Between ${formatDate(yearAgo.date)} and ${formatDate(latest.date)}, [space pledged](/learn/space-pledged) fell from ${formatBytes(pledged(yearAgo.date))} to ${formatBytes(pledged(latest.date))}, and the price of 1 GB rose from ${formatAi3(ai3PerGb(yearAgo))} to ${formatAi3(ai3PerGb(latest))}. It works the other way too: more farming space makes storage cheaper.`,
            {
              table: {
                caption: `Storage fee per GB by quarter, from weekly readings between ${formatDate(mainnetEconomy[0].date)} and ${formatDate(latest.date)}`,
                head: [
                  "Quarter",
                  "Lowest week",
                  "Highest week",
                  "Last week",
                  "Space pledged, last week",
                ],
                rows: quarters,
              },
            },
          ]}
        />
        <p>
          Download every week as{" "}
          <a href="/data/mainnet-economy.csv">CSV</a> or{" "}
          <a href="/data/mainnet-economy.json">JSON</a>.
        </p>
      </section>
      <section aria-labelledby="summer-2026">
        <h2 id="summer-2026">Why was storage so cheap in June and July 2026?</h2>
        <Blocks
          blocks={[
            `The formula left out most of the supply. At the time it counted only AI3 on the consensus chain. Between ${formatDate(beforeMove.date)} and ${formatDate(afterMove.date)}, about ${formatAi3(movedAi3)} moved to domains, the layer where [Auto EVM](/learn/auto-evm) runs, and stopped counting. The fee dropped although space pledged barely changed.`,
            "A runtime upgrade in block 8,907,820 on 30 July 2026 (spec version 11) made the formula count all AI3. Two blocks later, the fee per GB had gone from 398 to 1,919 AI3.",
            {
              table: {
                caption: "The fee per GB before and after the upgrade",
                head: [
                  "Week",
                  "Actual fee",
                  "Fee under the current formula",
                  "Space pledged",
                ],
                rows: [beforeMove, afterMove, beforeUpgrade, afterUpgrade].map(
                  (sample) => [
                    formatDate(sample.date),
                    price(sample),
                    unbroken(formatAi3(currentRule(sample))),
                    unbroken(formatBytes(pledged(sample.date))),
                  ],
                ),
              },
            },
          ]}
        />
      </section>
      <section aria-labelledby="not-included">
        <h2 id="not-included">What does this number leave out?</h2>
        <Blocks
          blocks={[
            {
              list: [
                "**Compute fees.** Every transaction also pays for the work of processing it. For plain data this is tiny next to the storage fee.",
                "**Transaction overhead.** A large file is split across many transactions, and each one adds a signature and other bytes you pay for. On 26 December 2026 the chain quoted 11% above the raw fee for 1 KiB of data, and 0.2% above it for 64 KiB.",
                "**Auto Drive’s own price.** The upload service [Auto Drive](/learn/auto-drive) sells credits at the network fee plus a service fee. On 26 December 2026 it quoted 3,946 AI3 per GB, 1.2 times the network fee at that moment. It also has a free tier of 20 MB a month.",
              ],
            },
            "For an upload through Auto Drive, use the quote on its purchase page. For your own transactions, ask the chain for a fee estimate just before you send them.",
          ]}
        />
      </section>
    </ContentPage>
  );
}
