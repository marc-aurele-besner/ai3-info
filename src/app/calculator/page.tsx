import { ContentPage } from "@/components/ContentPage";
import { Blocks } from "@/components/RichText";
import { ShareCalculator } from "@/components/ShareCalculator";
import { githubUrl, pageMetadata, url } from "@/constants/metadata";
import { getPage } from "@/constants/pages";
import { sources } from "@/content/sources";
import {
  formatInterval,
  secondsBetweenWins,
  sectorsIn,
} from "@/utils/farming";
import { formatDate, getMainnetReading } from "@/utils/reading";
import { contributionShare, formatBytes, formatShare } from "@/utils/storage";

export const revalidate = 300;
export const metadata = pageMetadata("/calculator");

const sizes: [string, number][] = [
  ["500 GB", 0.5],
  ["1 TB", 1],
  ["2 TB", 2],
  ["4 TB", 4],
  ["8 TB", 8],
  ["16 TB", 16],
  ["100 TB", 100],
  ["1 PB", 1000],
];

export default async function CalculatorPage() {
  const reading = await getMainnetReading();
  const date = formatDate(reading.asOf);
  return (
    <ContentPage
      path="/calculator"
      answer="Enter the SSD space you could farm to see your share of Autonomys Mainnet and how often a farm that size wins on average. The calculator does not predict AI3 amounts or profit."
      sources={[sources.farming, sources.rewards, sources.sdk]}
      jsonLd={[
        {
          "@type": "WebApplication",
          "@id": `${url}/calculator#app`,
          name: "Autonomys farming calculator",
          url: `${url}/calculator`,
          description: getPage("/calculator").description,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any (web browser)",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          author: { "@id": `${url}/#author` },
          codeRepository: githubUrl,
        },
      ]}
    >
      <ShareCalculator
        initialPledgedBytes={reading.spacePledgedBytes}
        initialDate={reading.asOf}
      />
      <section aria-labelledby="common-sizes">
        <h2 id="common-sizes">What share do common SSD sizes give you?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: `Share and average time between wins with ${formatBytes(reading.spacePledgedBytes)} pledged (${date})`,
                head: ["Farm size", "Network share", "Sectors", "One win every"],
                rows: sizes.map(([label, terabytes]) => {
                  const share = contributionShare(
                    terabytes,
                    reading.spacePledgedBytes,
                  );
                  return [
                    label,
                    formatShare(share),
                    sectorsIn(terabytes * 1e12).toLocaleString("en-US"),
                    formatInterval(secondsBetweenWins(share / 100)),
                  ];
                }),
              },
            },
          ]}
        />
      </section>
      <section aria-labelledby="formula">
        <h2 id="formula">How does the calculator work?</h2>
        <Blocks
          blocks={[
            {
              list: [
                "**Share** = your space ÷ (network space + your space).",
                "**Sectors** = your space ÷ 1,000 MiB, rounded down.",
                "**Time between wins** = 6 seconds ÷ (10 × your share).",
              ],
            },
            "The 10 is one block plus the nine votes the protocol expects with it. Both pay the farmer. For the amounts, see [how farming rewards work](/learn/farming-rewards). The network space comes from the latest reading of [space pledged](/learn/space-pledged).",
          ]}
        />
      </section>
      <section aria-labelledby="limits">
        <h2 id="limits">Why might your farm win less often?</h2>
        <Blocks
          blocks={[
            {
              list: [
                "Only plotted sectors count. A new farm wins less until plotting ends.",
                "Farm files need a little space for metadata, so not every byte holds pieces.",
                "Wins are random. A small farm can go several times longer than the average without one, then win twice in a row.",
                "Downtime, a slow SSD or a late proof means missed wins.",
                "The network changes. If more space joins, your share shrinks.",
              ],
            },
            "If your farm never wins, or stops winning, look up the symptom in [common farming problems](/learn/farming-problems).",
            "Ready to try it? Read [how to farm AI3](/learn/farming) for the hardware requirements and setup steps.",
          ]}
        />
      </section>
    </ContentPage>
  );
}
