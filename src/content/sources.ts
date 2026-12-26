import type { Source } from "./types";

const academy = "https://academy.autonomys.xyz/autonomys-network";

export const sources = {
  farmingDocs: {
    label: "Autonomys docs: getting started with farming",
    url: "https://docs.autonomys.xyz/farming/intro",
  },
  spaceAcres: {
    label: "Autonomys docs: install Space Acres",
    url: "https://docs.autonomys.xyz/farming/space-acres/install",
  },
  faq: {
    label: "Autonomys docs: FAQ",
    url: "https://docs.autonomys.xyz/learn/faq",
  },
  chronos: {
    label: "Autonomys docs: Chronos testnet",
    url: "https://docs.autonomys.xyz/farming/cli/testnet",
  },
  timekeeping: {
    label: "Autonomys docs: timekeeping",
    url: "https://docs.autonomys.xyz/timekeeping",
  },
  consensus: {
    label: "Autonomys Academy: Subspace Protocol consensus",
    url: `${academy}/consensus`,
  },
  archiving: {
    label: "Autonomys Academy: archiving",
    url: `${academy}/consensus/proof-of-archival-storage/archiving`,
  },
  plotting: {
    label: "Autonomys Academy: plotting",
    url: `${academy}/consensus/proof-of-archival-storage/plotting`,
  },
  farming: {
    label: "Autonomys Academy: farming",
    url: `${academy}/consensus/proof-of-archival-storage/farming`,
  },
  proofOfTime: {
    label: "Autonomys Academy: proof of time",
    url: `${academy}/consensus/proof-of-time`,
  },
  terminology: {
    label: "Autonomys Academy: terminology",
    url: `${academy}/terminology`,
  },
  rewards: {
    label: "Autonomys Academy: rewards and fees",
    url: `${academy}/rewards-and-fees`,
  },
  sdk: {
    label: "Auto SDK source code",
    url: "https://github.com/autonomys/auto-sdk",
  },
  chain: {
    label: "Autonomys Mainnet state, read through the public RPC",
    url: "https://autonomys.subscan.io/",
  },
} satisfies Record<string, Source>;
