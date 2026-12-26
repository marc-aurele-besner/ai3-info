import { ContentPage } from "@/components/ContentPage";
import { Blocks } from "@/components/RichText";
import { githubUrl, pageMetadata } from "@/constants/metadata";
import { sources } from "@/content/sources";

export const metadata = pageMetadata("/about");

export default function AboutPage() {
  return (
    <ContentPage
      path="/about"
      answer="AI3 Info is a free, open-source explorer for the Autonomys Network. It shows space pledged, chain size and block height in 3D, and explains what those numbers mean. Marc-Aurèle Besner builds and maintains it for the Autonomys community."
      sources={[sources.sdk, sources.chain, sources.farmingDocs]}
    >
      <section aria-labelledby="data">
        <h2 id="data">Where do the readings come from?</h2>
        <Blocks
          blocks={[
            "Every number comes from the Autonomys chain itself, through public RPC endpoints and the official Auto SDK.",
            {
              table: {
                caption: "How each reading is produced",
                head: ["Reading", "Source", "Good to know"],
                rows: [
                  [
                    "Space pledged",
                    "Calculated from the on-chain solution range",
                    "An estimate that changes once per era. [Read the method](/learn/space-pledged).",
                  ],
                  [
                    "Chain size",
                    "Number of archived segments × 256 MiB",
                    "Half is recovery data. [Read the details](/learn/blockchain-size).",
                  ],
                  [
                    "Block height",
                    "Header of the latest block",
                    "Not yet archived or final when shown.",
                  ],
                  [
                    "Weekly history",
                    "The same values at one block per week",
                    "Added in batches. [See the history](/history).",
                  ],
                  [
                    "Supply, stake and storage fee",
                    "Token, staking and fee state at the same weekly blocks",
                    "See [supply](/supply), [staking](/staking) and [storage cost](/storage-cost).",
                  ],
                ],
              },
            },
          ]}
        />
      </section>
      <section aria-labelledby="freshness">
        <h2 id="freshness">How fresh are the numbers?</h2>
        <Blocks
          blocks={[
            "Network pages ask for a new reading every 30 seconds while the tab is visible. If the chain does not answer, the last reading stays on screen with a “cached” label and its age. Guides and tables quote a stored reading and always show its date.",
          ]}
        />
      </section>
      <section aria-labelledby="limits">
        <h2 id="limits">What can this site not tell you?</h2>
        <Blocks
          blocks={[
            {
              list: [
                "How many farmers there are, who they are or where they live. The 3D cells are equal portions of a total, not people.",
                "How much AI3 you will earn, or whether farming pays for your hardware.",
                "Token prices or investment advice.",
              ],
            },
          ]}
        />
      </section>
      <section aria-labelledby="official">
        <h2 id="official">Is this the official Autonomys website?</h2>
        <Blocks
          blocks={[
            "No. The official project site is [autonomys.xyz](https://autonomys.xyz), and the official documentation is at [docs.autonomys.xyz](https://docs.autonomys.xyz). AI3 Info never asks for a wallet, a recovery phrase or a payment.",
          ]}
        />
      </section>
      <section aria-labelledby="contribute">
        <h2 id="contribute">How do you report a mistake?</h2>
        <Blocks
          blocks={[
            `Open an issue on [GitHub](${githubUrl}/issues). The code, the guides and the history data are all in that repository under the MIT license.`,
          ]}
        />
      </section>
    </ContentPage>
  );
}
