import { ContentPage } from "@/components/ContentPage";
import { Blocks } from "@/components/RichText";
import {
  AmountConverter,
  BlockConverter,
  StorageConverter,
} from "@/components/UnitConverter";
import { TARGET_BLOCK_SECONDS } from "@/constants/protocol";
import { githubUrl, pageMetadata, url } from "@/constants/metadata";
import { getPage } from "@/constants/pages";
import { sources } from "@/content/sources";
import {
  ai3ToShannons,
  blockSamples,
  blockToTime,
  convertStorage,
  formatUtc,
  groupDigits,
  isoMinute,
} from "@/utils/convert";
import { latestEconomy } from "@/utils/economy";
import { formatDate, mainnetHistory } from "@/utils/reading";

export const metadata = pageMetadata("/convert");

const samples = blockSamples(mainnetHistory);
const [firstBlock, firstTime] = samples[1];
const [lastBlock, lastTime] = samples[samples.length - 1];

const amounts: [string, string][] = [
  ["0.000000000000000001", "The smallest amount"],
  ["0.000001", "Minimum balance on Auto EVM"],
  ["0.00001", "Minimum balance on the consensus chain"],
  ["0.001", ""],
  ["1", "Minimum cross-domain transfer"],
  ["100", "Minimum stake to run an operator"],
  ["1000", ""],
];

const drives = ["500 GB", "1 TB", "2 TB", "4 TB", "8 TB", "16 TB", "100 TB", "1 PB"];

// Every million up to the next two after the latest reading, then 20 million.
const nextMillion = Math.floor(lastBlock / 1e6) + 2;
const roundBlocks = [
  1,
  ...Array.from({ length: nextMillion }, (_, index) => (index + 1) * 1e6),
  Math.ceil((nextMillion + 1) / 10) * 1e7,
];

const significant = (value: number) =>
  value.toLocaleString("en-US", { maximumSignificantDigits: 4 });

const averageSeconds =
  (lastTime - firstTime) / 1000 / (lastBlock - firstBlock);
/** Minutes a projection falls behind for each day ahead. */
const driftMinutes = (averageSeconds / TARGET_BLOCK_SECONDS - 1) * 1440;

export default function ConvertPage() {
  return (
    <ContentPage
      path="/convert"
      answer="One AI3 is 10^18 Shannons, 1 TB is about 0.909 TiB, and Autonomys Mainnet adds a block about every 6 seconds. Type an amount, a storage size, a block number or a date below to convert it."
      sources={[
        sources.chain,
        sources.plotting,
        {
          label: "Autonomys developer docs: wrapping AI3 (Shannons)",
          url: "https://develop.autonomys.xyz/evm/wrapping_ai3",
        },
        {
          label: "Autonomys docs: transfer with Subspace Tools",
          url: "https://docs.autonomys.xyz/xdm/subspace-tools",
        },
      ]}
      jsonLd={[
        {
          "@type": "WebApplication",
          "@id": `${url}/convert#app`,
          name: "Autonomys unit and block converter",
          url: `${url}/convert`,
          description: getPage("/convert").description,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any (web browser)",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          author: { "@id": `${url}/#author` },
          codeRepository: githubUrl,
        },
      ]}
    >
      <nav aria-label="On this page" className="toc">
        <ul>
          <li>
            <a href="#shannons">How many Shannons are in one AI3?</a>
          </li>
          <li>
            <a href="#storage">How do you convert TB to TiB and sectors?</a>
          </li>
          <li>
            <a href="#blocks">What date was an Autonomys block?</a>
          </li>
          <li>
            <a href="#accuracy">How accurate are the block dates?</a>
          </li>
        </ul>
      </nav>

      <section aria-labelledby="shannons">
        <h2 id="shannons">How many Shannons are in one AI3?</h2>
        <Blocks
          blocks={[
            "One AI3 is 1,000,000,000,000,000,000 Shannons, a 1 followed by 18 zeros. The Shannon is to AI3 what the wei is to ETH.",
          ]}
        />
        <AmountConverter />
        <div style={{ marginTop: 24 }}>
          <Blocks
            blocks={[
              "You need Shannons when you call a contract, or send a transaction by hand in Polkadot.js Apps. Enter the number without commas, and count the zeros before you sign.",
              {
                table: {
                  caption: "Common AI3 amounts in Shannons",
                  head: ["AI3", "Shannons", "Where you meet it"],
                  rows: amounts.map(([ai3, use]) => [
                    groupDigits(ai3),
                    groupDigits(ai3ToShannons(ai3).value ?? ""),
                    use || "—",
                  ]),
                },
              },
              `The chain also sets its storage fee in Shannons: ${groupDigits(latestEconomy.byteFee)} per byte on ${formatDate(latestEconomy.date)}. The [storage cost page](/storage-cost) turns that into a price for your file.`,
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="storage">
        <h2 id="storage">How do you convert TB to TiB and sectors?</h2>
        <Blocks
          blocks={[
            "Multiply TB by 0.9095 to get TiB. Drive makers count in powers of 1,000 (GB, TB, PB), while a lot of software counts in powers of 1,024 (GiB, TiB, PiB). The drive is the same size, only the unit changes.",
          ]}
        />
        <StorageConverter />
        <div style={{ marginTop: 24 }}>
          <Blocks
            blocks={[
              {
                table: {
                  caption: "Drive sizes in TiB and full sectors",
                  head: ["Drive", "TiB", "Full sectors"],
                  rows: drives.map((label) => {
                    const [amount, unit] = label.split(" ");
                    const { value } = convertStorage(
                      amount,
                      unit as "GB" | "TB" | "PB",
                    );
                    return [
                      label,
                      value ? significant(value.TiB) : "—",
                      value
                        ? Math.floor(value.sectors).toLocaleString("en-US")
                        : "—",
                    ];
                  }),
                },
              },
              "A sector is the unit a farmer plots: 1,000 pieces of 1 MiB, or about 1.05 GB. A real farm holds slightly fewer sectors than the table shows, because it also stores metadata. The [farming calculator](/calculator) shows what your space means for your share of the network.",
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="blocks">
        <h2 id="blocks">What date was an Autonomys block?</h2>
        <Blocks
          blocks={[
            "Enter a Mainnet block number to get its date, or a date to get its block. Anything after our last weekly reading is an estimate.",
          ]}
        />
        <BlockConverter
          samples={samples}
          initialBlock="10,000,000"
          initialTime={isoMinute(lastTime)}
        />
        <div style={{ marginTop: 24 }}>
          <Blocks
            blocks={[
              {
                table: {
                  caption: "Round Autonomys Mainnet block numbers and dates",
                  head: ["Block", "Date", "Type"],
                  rows: roundBlocks.map((block) => {
                    const { value } = blockToTime(String(block), samples);
                    return [
                      block.toLocaleString("en-US"),
                      value ? formatUtc(value.time) : "—",
                      block === 1
                        ? "Exact"
                        : value?.estimate
                          ? "Estimate"
                          : "Approximate",
                    ];
                  }),
                },
              },
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="accuracy">
        <h2 id="accuracy">How accurate are the block dates?</h2>
        <Blocks
          blocks={[
            {
              list: [
                `**From ${formatDate(mainnetHistory[0].date)} to ${formatDate(mainnetHistory[mainnetHistory.length - 1].date)}:** usually within about an hour. We know the block at the start of each week from the [mainnet history](/history) and draw a straight line between two weeks. Eight real blocks we checked were between 1 and 63 minutes off.`,
                "**Before that:** rough. Block production was uneven in the first days after launch, and block 100,000 comes out 9 hours early.",
                `**After the last reading:** an estimate at ${TARGET_BLOCK_SECONDS} seconds per block. Mainnet has averaged ${averageSeconds.toFixed(2)} seconds, so real blocks tend to arrive later, by about ${Math.round(driftMinutes)} minutes for every day ahead. See [Autonomys block time](/learn/block-time).`,
              ],
            },
            "For the exact time of a past block, look it up on [Subscan](https://autonomys.subscan.io/). Use the exact time for tax records or anything else where minutes matter.",
          ]}
        />
      </section>
    </ContentPage>
  );
}
