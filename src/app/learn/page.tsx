import { ContentPage, PageCards } from "@/components/ContentPage";
import { pageMetadata, url } from "@/constants/metadata";
import { guidePages } from "@/constants/pages";

export const metadata = pageMetadata("/learn");

const guides = [
  "/learn/autonomys-network",
  "/learn/proof-of-archival-storage",
  "/learn/storage-networks",
];
const farming = [
  "/learn/farming",
  "/learn/farming-rewards",
  "/learn/farming-problems",
  "/calculator",
];
const use = [
  "/learn/wallets",
  "/learn/auto-evm",
  "/learn/auto-drive",
  "/staking",
  "/storage-cost",
];
const numbers = [
  "/learn/space-pledged",
  "/learn/blockchain-size",
  "/learn/block-time",
  "/supply",
  "/convert",
];

export default function LearnPage() {
  return (
    <ContentPage
      path="/learn"
      answer="Autonomys is a blockchain that farmers secure with disk space. These guides explain how it works, how to take part, and how to read the numbers on this site. Each one starts with a short answer and lists its sources."
      jsonLd={[
        {
          "@type": "ItemList",
          "@id": `${url}/learn#guides`,
          itemListElement: guidePages.map((page, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: page.heading,
            url: `${url}${page.path}`,
          })),
        },
      ]}
    >
      <PageCards heading="Start here" paths={guides} />
      <PageCards heading="Farm with your own disk" paths={farming} />
      <PageCards heading="Use AI3 and the network" paths={use} />
      <PageCards heading="Understand the numbers" paths={numbers} />
    </ContentPage>
  );
}
