import { ContentPage } from "@/components/ContentPage";
import { Blocks } from "@/components/RichText";
import { networkLabel, pageMetadata } from "@/constants/metadata";
import { activeNetworks, publicNetworks } from "@/constants/networks";
import { sources } from "@/content/sources";
import { formatDate, getMainnetReading } from "@/utils/reading";
import { getNetworkSnapshot } from "@/utils/snapshot";
import { formatBytes } from "@/utils/storage";

export const revalidate = 300;
export const metadata = pageMetadata("/networks");

const facts: Record<string, { purpose: string; token: string; start: string }> =
  {
    mainnet: {
      purpose: "Real transactions, storage and farming rewards",
      token: "AI3",
      start: "6 November 2024",
    },
    chronos: {
      purpose: "Permanent testnet for trying software without real value",
      token: "tAI3 (no market value)",
      start: "October 2024",
    },
  };

export default async function NetworksPage() {
  const reading = await getMainnetReading();
  const columns = await Promise.all(
    activeNetworks.map(async (network) => {
      const snapshot = await getNetworkSnapshot(network.id);
      const open = `[Open the latest reading](/space/${network.id})`;
      const isMainnet = network.id === "mainnet";
      return {
        label: networkLabel(network),
        purpose: facts[network.id]?.purpose ?? "—",
        token: facts[network.id]?.token ?? "—",
        start: facts[network.id]?.start ?? "—",
        pledged: isMainnet
          ? formatBytes(reading.spacePledgedBytes)
          : (snapshot?.spacePledged ?? open),
        size: isMainnet
          ? formatBytes(reading.blockchainSizeBytes)
          : (snapshot?.blockchainSize ?? open),
        height: isMainnet
          ? reading.blockHeight.toLocaleString("en-US")
          : (snapshot?.blockHeight.toLocaleString("en-US") ?? open),
        date: isMainnet
          ? formatDate(reading.asOf)
          : snapshot?.updatedAt
            ? formatDate(snapshot.updatedAt)
            : "—",
        rpc: `\`${network.rpcUrl}\``,
        explorer: network.explorerUrl
          ? `[Subscan](${network.explorerUrl})`
          : "—",
        page: `[${networkLabel(network)} in 3D](/space/${network.id})`,
      };
    }),
  );
  const row = (label: string, key: keyof (typeof columns)[number]) => [
    label,
    ...columns.map((column) => column[key]),
  ];
  const head = ["", ...columns.map(({ label }) => label)];
  const deprecated = publicNetworks.filter((network) => network.deprecated);

  return (
    <ContentPage
      path="/networks"
      answer="Autonomys has two active public networks. Mainnet carries real AI3 and farming rewards. Chronos is the permanent testnet, where you can try the same software with test tokens. Both use the same consensus settings."
      sources={[sources.chronos, sources.faq, sources.sdk]}
    >
      <section aria-labelledby="readings">
        <h2 id="readings">How do their latest readings compare?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: "Latest stored readings by network",
                head,
                rows: [
                  row("Space pledged", "pledged"),
                  row("Chain size", "size"),
                  row("Block height", "height"),
                  row("Reading date", "date"),
                  row("Explore", "page"),
                ],
              },
            },
            "A testnet needs little storage because nobody earns real rewards there. Read [how space pledged is measured](/learn/space-pledged) before you compare these numbers with another source.",
          ]}
        />
      </section>
      <section aria-labelledby="differences">
        <h2 id="differences">What is different between Mainnet and Chronos?</h2>
        <Blocks
          blocks={[
            {
              table: {
                caption: "Network purpose, token and access",
                head,
                rows: [
                  row("Purpose", "purpose"),
                  row("Token", "token"),
                  row("Started", "start"),
                  row("RPC endpoint", "rpc"),
                  row("Block explorer", "explorer"),
                ],
              },
            },
            "Space Acres works with Mainnet only. To farm on Chronos, use the command line tools with `--chain chronos`.",
          ]}
        />
      </section>
      <section aria-labelledby="same">
        <h2 id="same">What is the same on both?</h2>
        <Blocks
          blocks={[
            {
              list: [
                "One block every 6 seconds on average. See [block time](/learn/block-time).",
                "One difficulty adjustment every 2,016 blocks.",
                "1,000 pieces per sector.",
                "Tokens with 18 decimals, and addresses with the prefix 6094 (they start with `su`).",
              ],
            },
          ]}
        />
      </section>
      {deprecated.length > 0 && (
        <section aria-labelledby="taurus">
          <h2 id="taurus">What happened to {deprecated.map(networkLabel).join(" and ")}?</h2>
          <Blocks
            blocks={[
              `The Auto SDK marks ${deprecated.map(networkLabel).join(" and ")} as deprecated. Its page on this site stays online for old links, but it may not return a reading. Use Chronos for testing.`,
            ]}
          />
        </section>
      )}
    </ContentPage>
  );
}
