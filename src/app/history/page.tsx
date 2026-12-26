import { ContentPage } from "@/components/ContentPage";
import { HistoryChart } from "@/components/HistoryChart";
import { Blocks } from "@/components/RichText";
import { githubUrl, pageMetadata, url } from "@/constants/metadata";
import { getPage } from "@/constants/pages";
import { TARGET_BLOCK_SECONDS } from "@/constants/protocol";
import { peakSample } from "@/content/guides";
import { sources } from "@/content/sources";
import {
  afterRampUp,
  changeSince,
  formatChange,
  largestMoves,
  yearSummaries,
} from "@/utils/insights";
import { formatDate, mainnetHistory } from "@/utils/reading";
import { formatBytes } from "@/utils/storage";

export const metadata = pageMetadata("/history");

const first = mainnetHistory[0];
const last = mainnetHistory[mainnetHistory.length - 1];
const pledged = (sample: typeof first) => Number(sample.spacePledgedBytes);
const size = (sample: typeof first) => Number(sample.blockchainSizeBytes);
/** Keeps a value and its unit on one line in narrow columns. */
const unbroken = (text: string) => text.replace(" ", "\u00a0");

// The first weekly sample of every month, newest first.
const monthly = mainnetHistory
  .filter(
    (sample, index) =>
      sample.date.slice(0, 7) !== mainnetHistory[index - 1]?.date.slice(0, 7),
  )
  .reverse();

const recent: [string, number][] = [
  ["1 week earlier", 1],
  ["4 weeks earlier", 4],
  ["1 year earlier", 52],
];
const recentRows = recent.flatMap(([label, weeks]) => {
  const change = changeSince(mainnetHistory, weeks);
  return change
    ? [
        [
          `${label}, ${formatDate(change.from.date)}`,
          unbroken(formatBytes(pledged(change.from))),
          formatChange(change.pledgedPercent),
          unbroken(formatBytes(size(change.from))),
          `+${unbroken(formatBytes(change.chainAddedBytes))}`,
        ],
      ]
    : [];
});

const years = yearSummaries(mainnetHistory);
const range = (from: typeof first, to: typeof first) =>
  `${unbroken(formatBytes(pledged(from)))} to ${unbroken(formatBytes(pledged(to)))}`;

const { rises, falls } = largestMoves(mainnetHistory, 3);
const moves = [...rises, ...falls].sort((a, b) =>
  a.to.date.localeCompare(b.to.date),
);
const settled = afterRampUp(mainnetHistory)[0];
const blocksPerWeek = (7 * 86400) / TARGET_BLOCK_SECONDS;

export default function HistoryPage() {
  const drop = (1 - pledged(last) / pledged(peakSample)) * 100;
  return (
    <ContentPage
      path="/history"
      answer={`Space pledged on Autonomys Mainnet peaked at ${formatBytes(pledged(peakSample))} in the week of ${formatDate(peakSample.date)}. On ${formatDate(last.date)} it was ${formatBytes(pledged(last))}, ${drop.toFixed(0)}% below that peak. Over the same period the archived chain grew from ${formatBytes(size(peakSample))} to ${formatBytes(size(last))}.`}
      sources={[sources.chain, sources.sdk, sources.farming]}
      jsonLd={[
        {
          "@type": "Dataset",
          "@id": `${url}/history#dataset`,
          name: "Autonomys Mainnet space pledged and chain size, weekly",
          description: getPage("/history").description,
          url: `${url}/history`,
          creator: { "@id": `${url}/#author` },
          license: `${githubUrl}/blob/main/LICENSE`,
          isAccessibleForFree: true,
          dateModified: last.date,
          temporalCoverage: `${first.date}/${last.date}`,
          variableMeasured: [
            "Space pledged (bytes)",
            "Archived chain size (bytes)",
            "Block height",
          ],
          measurementTechnique:
            "Weekly reads of historical chain state. Space pledged is derived from the solution range.",
          distribution: [
            {
              "@type": "DataDownload",
              encodingFormat: "text/csv",
              contentUrl: `${url}/data/mainnet-history.csv`,
            },
            {
              "@type": "DataDownload",
              encodingFormat: "application/json",
              contentUrl: `${url}/data/mainnet-history.json`,
            },
          ],
        },
      ]}
    >
      <section aria-labelledby="recent">
        <h2 id="recent">What changed recently?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: "The latest weekly reading compared with earlier ones",
                head: [
                  "Reading",
                  "Space pledged",
                  "Change since then",
                  "Chain size",
                  "Added since then",
                ],
                rows: [
                  [
                    `Latest, ${formatDate(last.date)}`,
                    unbroken(formatBytes(pledged(last))),
                    "",
                    unbroken(formatBytes(size(last))),
                    "",
                  ],
                  ...recentRows,
                ],
              },
            },
            "These are weekly readings. The chain size only grows, because archived history is never removed. For the newest reading of space pledged, open the [mainnet page](/space/mainnet).",
          ]}
        />
      </section>
      <section aria-labelledby="space-pledged">
        <h2 id="space-pledged">Space pledged by week</h2>
        <HistoryChart
          label="Space pledged"
          points={mainnetHistory.map((sample) => ({
            date: sample.date,
            value: pledged(sample),
          }))}
        />
        <Blocks
          blocks={[
            "Each point is one reading, taken at 00:00 UTC on Monday. The estimate follows the farming difficulty, so a short dip can mean slow block production instead of farmers leaving. Read [how space pledged is measured](/learn/space-pledged).",
          ]}
        />
      </section>
      <section aria-labelledby="chain-size">
        <h2 id="chain-size">Chain size by week</h2>
        <HistoryChart
          label="Chain size"
          points={mainnetHistory.map((sample) => ({
            date: sample.date,
            value: size(sample),
          }))}
        />
        <Blocks
          blocks={[
            "This is archived history, including recovery data. The original blocks take up half of it. See [what the chain size counts](/learn/blockchain-size).",
          ]}
        />
      </section>
      <section aria-labelledby="years">
        <h2 id="years">How did each year go?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: "Space pledged and chain growth by calendar year",
                head: [
                  "Year",
                  "First to last reading",
                  "Change",
                  "Highest",
                  "Lowest",
                  "Chain growth",
                ],
                rows: years.map((year) => [
                  year.year,
                  range(year.first, year.last),
                  formatChange(year.pledgedPercent),
                  unbroken(formatBytes(pledged(year.high))),
                  unbroken(formatBytes(pledged(year.low))),
                  unbroken(formatBytes(year.chainAddedBytes)),
                ]),
              },
            },
            `The ${years[0].year} row starts with our first reading on ${formatDate(first.date)}, soon after launch, when space pledged was still rising every week. The ${years[years.length - 1].year} row ends with the latest reading on ${formatDate(last.date)}.`,
          ]}
        />
      </section>
      <section aria-labelledby="moves">
        <h2 id="moves">Which weeks moved the most?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: "Largest weekly rises and falls in space pledged",
                head: ["Week ending", "Change", "Space pledged", "Blocks"],
                rows: moves.map((move) => [
                  formatDate(move.to.date),
                  formatChange(move.percent),
                  range(move.from, move.to),
                  move.blocks.toLocaleString("en-US"),
                ]),
              },
            },
            `A sharp fall does not prove that farmers left. The estimate follows the farming difficulty, and the difficulty also drops when blocks arrive slowly. At the 6-second target a week has ${blocksPerWeek.toLocaleString("en-US")} blocks, so compare the last column with that. The data cannot tell you the cause of a move, but a level that holds for several weeks says more than one reading.`,
            `A fall of 50% takes a rise of 100% to undo, so rises look larger than falls. The table leaves out the weeks before ${formatDate(settled.date)}, when every reading was higher than the one before.`,
          ]}
        />
      </section>
      <section aria-labelledby="table">
        <h2 id="table">Monthly readings</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: "First weekly reading of each month, newest first",
                head: ["Date", "Block", "Space pledged", "Chain size"],
                rows: monthly.map((sample) => [
                  formatDate(sample.date),
                  sample.block.toLocaleString("en-US"),
                  unbroken(formatBytes(pledged(sample))),
                  unbroken(formatBytes(size(sample))),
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
            <a href="/data/mainnet-history.csv">Weekly history as CSV</a>
          </li>
          <li>
            <a href="/data/mainnet-history.json">Weekly history as JSON</a>
          </li>
        </ul>
        <Blocks
          blocks={[
            `The files hold ${mainnetHistory.length} weekly samples from ${formatDate(first.date)} to ${formatDate(last.date)}, with exact byte values and the block each one came from. They are free to use under the project’s [MIT license](${githubUrl}/blob/main/LICENSE).`,
            `To cite this page: “Autonomys space pledged history”, AI3 Info, ${url}/history.`,
          ]}
        />
      </section>
      <section aria-labelledby="method">
        <h2 id="method">How was this history made?</h2>
        <Blocks
          blocks={[
            `A [script in our repository](${githubUrl}/blob/main/scripts/update-history.mjs) finds the last mainnet block of each week, then reads the solution range and the number of archived segments stored at that block. You can run it to check every value.`,
            `The series starts on ${formatDate(first.date)}. Before that, the chain still used its placeholder starting difficulty, which says nothing about real storage.`,
          ]}
        />
      </section>
    </ContentPage>
  );
}
