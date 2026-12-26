import { url } from "@/constants/metadata";
import { activeNetworks } from "@/constants/networks";
import { pages } from "@/constants/pages";
import { getNetworkSnapshot } from "@/utils/snapshot";
import type { MetadataRoute } from "next";

export const revalidate = 3600;

// "/" permanently redirects to /space/mainnet, so only canonical URLs are
// listed. A network page's lastmod is the time of its stored reading; without
// one it is left out rather than guessed.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const networkEntries = await Promise.all(
    activeNetworks.map(async ({ id }) => {
      const snapshot = await getNetworkSnapshot(id);
      return {
        url: `${url}/space/${id}`,
        ...(snapshot?.updatedAt ? { lastModified: snapshot.updatedAt } : {}),
      };
    }),
  );
  return [
    ...networkEntries,
    ...pages.map(({ path, updated }) => ({
      url: `${url}${path}`,
      lastModified: updated,
    })),
  ];
}
