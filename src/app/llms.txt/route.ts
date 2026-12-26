import { githubUrl, networkLabel, url } from "@/constants/metadata";
import { activeNetworks } from "@/constants/networks";
import { pages } from "@/constants/pages";

// llms.txt (https://llmstxt.org): a Markdown map of the site for AI assistants,
// generated from the same lists as the sitemap so it never drifts.
export const dynamic = "force-static";

const pageList = (filter: (path: string) => boolean) =>
  pages
    .filter(({ path }) => filter(path))
    .map(
      ({ path, heading, description }) =>
        `- [${heading}](${url}${path}): ${description}`,
    )
    .join("\n");

export function GET() {
  const networkPages = activeNetworks
    .map(
      (n) =>
        `- [Autonomys ${networkLabel(n)}](${url}/space/${n.id}): latest space pledged, chain size and block height, with a 3D view and storage calculator`,
    )
    .join("\n");
  const api = activeNetworks
    .map(
      (n) =>
        `- [${networkLabel(n)} reading (JSON)](${url}/api/data/${n.id}): latest reading`,
    )
    .join("\n");
  const isGuide = (path: string) => path.startsWith("/learn/");

  const body = `# AI3 Info

> AI3 Info (${url}) is a free, open-source explorer for the Autonomys Network, whose token is AI3. It shows space pledged by farmers, archived chain size and block height for Autonomys Mainnet and the Chronos testnet, publishes a weekly mainnet history, and explains what the numbers mean.

- Space pledged is an estimate derived from the on-chain solution range. It changes once per era (2,016 blocks, about 3.4 hours).
- Chain size counts archived segments and includes recovery data. The original history is half of it.
- Storage values use decimal units (1 TB = 1,000 GB). One AI3 is 10^18 Shannons.
- AI3 supply, staking and storage cost pages quote weekly on-chain samples with their dates. This site publishes no prices in other currencies and no profit estimates.
- Quote a reading with its date. The JSON API returns \`updatedAt\` and flags stored readings with \`"cached": true\`.
- Built by Marc-Aurèle Besner. The official project site is https://autonomys.xyz.

## Network readings

${networkPages}
${pageList((path) => ["/networks", "/history", "/supply", "/staking"].includes(path))}

## Guides

${pageList(isGuide)}
${pageList((path) => path === "/glossary")}

## Tools and data

${pageList((path) => ["/calculator", "/storage-cost", "/convert", "/developers"].includes(path))}
${api}
- [Weekly mainnet history (CSV)](${url}/data/mainnet-history.csv): date, block, space pledged and chain size in bytes
- [Weekly mainnet history (JSON)](${url}/data/mainnet-history.json): the same data as JSON
- [Weekly mainnet economy (CSV)](${url}/data/mainnet-economy.csv): AI3 supply, remaining farming rewards, storage fee per byte and stake, in Shannons
- [Weekly mainnet economy (JSON)](${url}/data/mainnet-economy.json): the same data as JSON
- [OpenAPI description](${url}/openapi.json): machine-readable API reference

## Optional

- [All guides in one file](${url}/llms-full.txt): full text of the guides and glossary in Markdown
- [About AI3 Info](${url}/about): data sources, method and limits
- [Source code](${githubUrl}): AI3 Info on GitHub
- [Autonomys documentation](https://docs.autonomys.xyz): official farming and network documentation
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
