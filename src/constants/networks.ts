import { networks } from "@autonomys/auto-utils";

/** Networks with a page, in SDK order. Local development networks are left out. */
export const publicNetworks = networks
  .filter((network) => network.isLocalhost === undefined)
  .map(({ id, name, isDeprecated, rpcUrls, explorer }) => ({
    id,
    name,
    deprecated: isDeprecated === true,
    rpcUrl: rpcUrls[0],
    explorerUrl: explorer[0]?.url,
  }));

/**
 * Networks the SDK still supports. Deprecated ones keep a page for old links,
 * but it is noindex and left out of the sitemap, llms.txt and API docs because
 * it has no reading to show.
 */
export const activeNetworks = publicNetworks.filter(
  (network) => !network.deprecated,
);
