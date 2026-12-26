import { ContentPage } from "@/components/ContentPage";
import { Blocks } from "@/components/RichText";
import { networkLabel, pageMetadata, url } from "@/constants/metadata";
import { activeNetworks } from "@/constants/networks";
import { sources } from "@/content/sources";

export const metadata = pageMetadata("/developers");

const example = `{
  "blockHeight": 10964337,
  "spacePledgedBytes": "5720667478556672",
  "blockchainSizeBytes": "457414017024",
  "updatedAt": "2026-12-23T20:39:22.010Z",
  "cached": false,
  "spacePledged": "5.72 PB",
  "blockchainSize": "457.41 GB"
}`;

export default function DevelopersPage() {
  return (
    <ContentPage
      path="/developers"
      answer="AI3 Info serves the latest Autonomys space pledged, chain size and block height as JSON, and the weekly mainnet history as CSV and JSON. The endpoints are free and need no key."
      sources={[sources.sdk]}
      jsonLd={[
        {
          "@type": "WebAPI",
          "@id": `${url}/developers#api`,
          name: "AI3 Info network data API",
          description:
            "Latest Autonomys Network readings and weekly mainnet history.",
          documentation: `${url}/developers`,
          provider: { "@id": `${url}/#author` },
        },
      ]}
    >
      <section aria-labelledby="endpoints">
        <h2 id="endpoints">Which endpoints are available?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: "Public GET endpoints",
                head: ["Path", "Returns"],
                rows: [
                  ...activeNetworks.map((network) => [
                    `\`/api/data/${network.id}\``,
                    `Latest ${networkLabel(network)} reading`,
                  ]),
                  [
                    "`/data/mainnet-history.json`",
                    "Weekly mainnet history as JSON",
                  ],
                  [
                    "`/data/mainnet-history.csv`",
                    "Weekly mainnet history as CSV",
                  ],
                  [
                    "`/data/mainnet-economy.json`",
                    "Weekly [AI3 supply](/supply), [storage fee](/storage-cost) and [stake](/staking) as JSON",
                  ],
                  [
                    "`/data/mainnet-economy.csv`",
                    "The same weekly economy data as CSV",
                  ],
                  ["`/openapi.json`", "OpenAPI 3.1 description of this API"],
                ],
              },
            },
          ]}
        />
      </section>
      <section aria-labelledby="request">
        <h2 id="request">How do you get the latest reading?</h2>
        <pre tabIndex={0}>
          <code>{`curl ${url}/api/data/mainnet`}</code>
        </pre>
        <p>The response looks like this:</p>
        <pre tabIndex={0}>
          <code>{example}</code>
        </pre>
      </section>
      <section aria-labelledby="fields">
        <h2 id="fields">What does each field mean?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: "Fields of a network reading",
                head: ["Field", "Type", "Meaning"],
                rows: [
                  ["`blockHeight`", "number", "Number of the latest block"],
                  [
                    "`spacePledgedBytes`",
                    "string",
                    "Estimated space pledged in bytes. See [how it is measured](/learn/space-pledged).",
                  ],
                  [
                    "`blockchainSizeBytes`",
                    "string",
                    "Archived history in bytes, including recovery data. See [chain size](/learn/blockchain-size).",
                  ],
                  [
                    "`spacePledged`",
                    "string",
                    "Space pledged in decimal units, for display",
                  ],
                  [
                    "`blockchainSize`",
                    "string",
                    "Chain size in decimal units, for display",
                  ],
                  ["`updatedAt`", "string", "ISO 8601 time of the reading"],
                  [
                    "`cached`",
                    "boolean",
                    "True when the chain did not answer and this is the last stored reading",
                  ],
                ],
              },
            },
            "The economy files hold token amounts in whole Shannons, where 1 AI3 is 10^18 Shannons. The [converter](/convert) does the math for a single value. Staking fields are null in the weeks before Auto EVM launched.",
            "Byte values are strings because space pledged can exceed the largest whole number JavaScript stores exactly. Parse them with `BigInt`.",
          ]}
        />
      </section>
      <section aria-labelledby="usage">
        <h2 id="usage">What should you know before using it?</h2>
        <Blocks
          blocks={[
            {
              list: [
                "Ask at most once every 30 seconds. Space pledged only changes about every 3.4 hours.",
                "Call it from a server or script. The API sends no CORS headers, so other websites cannot read it from the browser.",
                "An unknown network returns status 400. If the chain does not answer and nothing is stored, the status is 500 and the readings are not usable.",
                "There is no uptime guarantee. For production use, read the chain directly with the [Auto SDK](https://github.com/autonomys/auto-sdk).",
              ],
            },
          ]}
        />
      </section>
    </ContentPage>
  );
}
