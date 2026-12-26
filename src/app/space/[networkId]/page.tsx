import { JsonLd } from "@/components/JsonLd";
import { Observatory } from "@/components/Observatory";
import { fieldNotes } from "@/constants/faq";
import {
  images,
  metadata as metadataConstants,
  networkDescription,
  networkJsonLd,
  networkLabel,
  networkTitle,
  url,
} from "@/constants/metadata";
import { publicNetworks } from "@/constants/networks";
import type { NetworkIdParam } from "@/types/app";
import { mainnetHistory } from "@/utils/reading";
import { getNetworkSnapshot } from "@/utils/snapshot";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

// Re-render the prerendered HTML periodically so the server-side snapshot of
// network readings stays reasonably fresh for crawlers.
export const revalidate = 300;

export const generateMetadata = async ({
  params,
}: {
  params: Promise<NetworkIdParam>;
}): Promise<Metadata> => {
  const { networkId } = await params;
  const network = publicNetworks.find((n) => n.id === networkId);
  if (!network) return {};
  const title = networkTitle(network);
  const description = networkDescription(network);
  const pageUrl = `${url}/space/${networkId}`;
  const image = {
    ...images,
    url: `${pageUrl}/image`,
    secureUrl: `${pageUrl}/image`,
    alt: `Autonomys ${networkLabel(network)} network readings on AI3 Info`,
  };
  return {
    title,
    description,
    // A deprecated network has no reading to offer someone arriving from search.
    ...(network.deprecated ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      ...metadataConstants.openGraph,
      title,
      description,
      url: pageUrl,
      images: image,
    },
    twitter: {
      ...metadataConstants.twitter,
      title,
      description,
      images: image,
    },
    alternates: {
      ...metadataConstants.alternates,
      canonical: pageUrl,
    },
  };
};

export const dynamicParams = false;

export async function generateStaticParams() {
  return publicNetworks.map((n) => ({ networkId: n.id }));
}

const weeks = mainnetHistory.map((sample) => ({
  date: sample.date,
  pledgedBytes: Number(sample.spacePledgedBytes),
  chainBytes: Number(sample.blockchainSizeBytes),
}));

export default async function Home({
  params,
}: {
  params: Promise<NetworkIdParam>;
}) {
  const { networkId } = await params;
  const network = publicNetworks.find((n) => n.id === networkId);
  if (!network) {
    notFound();
  }
  const snapshot = await getNetworkSnapshot(networkId);
  const jsonLd = networkJsonLd(network, fieldNotes(64), snapshot?.updatedAt);

  return (
    <>
      <JsonLd data={jsonLd} />
      <Observatory
        key={networkId}
        networkId={networkId}
        networks={publicNetworks.map((network) => ({
          id: network.id,
          name: networkLabel(network),
          deprecated: network.deprecated,
        }))}
        initialData={snapshot}
        weeks={networkId === "mainnet" ? weeks : undefined}
      />
    </>
  );
}
