// Every indexable page except the network pages. The sitemap, footer, learn hub,
// llms.txt, share images and page metadata all read this list, so a page added
// here is linked and listed everywhere. Change `updated` when the content of a
// page changes in a way a returning reader would care about.
export type SitePage = {
  path: string;
  /** Short label for navigation and breadcrumbs. */
  label: string;
  /** Title tag, without the site name. */
  title: string;
  heading: string;
  description: string;
  updated: string;
  related: string[];
};

export const published = "2026-12-23";

export const pages = [
  {
    path: "/networks",
    label: "Networks",
    title: "Autonomys Networks: Mainnet vs Chronos Testnet",
    heading: "Autonomys networks compared",
    description:
      "Compare Autonomys Mainnet and the Chronos testnet: latest space pledged, chain size and block height, tokens, RPC endpoints and block explorers.",
    updated: "2026-12-23",
    related: ["/history", "/learn/autonomys-network", "/developers"],
  },
  {
    path: "/history",
    label: "History",
    title: "Autonomys Space Pledged History & Chart",
    heading: "Autonomys space pledged history",
    description:
      "Weekly Autonomys Mainnet space pledged and blockchain size since the November 2024 launch, read from on-chain state. Chart, monthly table, CSV and JSON.",
    updated: "2026-12-23",
    related: ["/learn/space-pledged", "/learn/blockchain-size", "/calculator"],
  },
  {
    path: "/calculator",
    label: "Calculator",
    title: "Autonomys Farming Calculator: Network Share",
    heading: "Autonomys farming calculator",
    description:
      "Enter your SSD space in TB or TiB to see your share of Autonomys Mainnet, how many sectors it holds and how often it should win a block or vote.",
    updated: "2026-12-23",
    related: ["/learn/farming", "/learn/space-pledged", "/history"],
  },
  {
    path: "/learn",
    label: "Learn",
    title: "Learn Autonomys: Farming, Storage & Consensus",
    heading: "Learn how Autonomys works",
    description:
      "Short, sourced guides to the Autonomys Network: what it is, how farming works, how space pledged is measured, and what the chain size numbers mean.",
    updated: "2026-12-23",
    related: ["/glossary", "/calculator", "/history"],
  },
  {
    path: "/learn/autonomys-network",
    label: "What is Autonomys?",
    title: "What Is the Autonomys Network (AI3)?",
    heading: "What is the Autonomys Network?",
    description:
      "Autonomys is a blockchain secured by disk space. Learn what AI3 is, who runs the network, when mainnet launched and how Autonomys relates to Subspace.",
    updated: "2026-12-23",
    related: [
      "/learn/proof-of-archival-storage",
      "/learn/farming",
      "/networks",
    ],
  },
  {
    path: "/learn/space-pledged",
    label: "Space pledged",
    title: "What Is Space Pledged & How Is It Measured?",
    heading: "What is space pledged, and how is it measured?",
    description:
      "Space pledged estimates the disk space farming on Autonomys. See the formula, a worked example with a real reading, and why the number moves in steps.",
    updated: "2026-12-23",
    related: ["/history", "/calculator", "/learn/block-time"],
  },
  {
    path: "/learn/proof-of-archival-storage",
    label: "Proof of archival storage",
    title: "Proof of Archival Storage (PoAS) Explained",
    heading: "How proof of archival storage works",
    description:
      "Proof of archival storage lets farmers win blocks by storing blockchain history. See the three phases and how it compares with PoW, PoS and PoC.",
    updated: "2026-12-23",
    related: ["/learn/farming", "/learn/blockchain-size", "/glossary"],
  },
  {
    path: "/learn/farming",
    label: "How to farm",
    title: "How to Farm AI3: Requirements & Setup",
    heading: "How to farm AI3 on Autonomys",
    description:
      "What you need to farm AI3: SSD, CPU, RAM and OS requirements, Space Acres compared with the CLI, setup steps and what to expect while plotting.",
    updated: "2026-12-23",
    related: [
      "/calculator",
      "/learn/proof-of-archival-storage",
      "/learn/space-pledged",
    ],
  },
  {
    path: "/learn/blockchain-size",
    label: "Blockchain size",
    title: "How Big Is the Autonomys Blockchain?",
    heading: "How big is the Autonomys blockchain?",
    description:
      "The reported Autonomys chain size counts archived segments, and half of each is recovery data. See what the number includes and how it has grown.",
    updated: "2026-12-23",
    related: [
      "/history",
      "/learn/proof-of-archival-storage",
      "/learn/space-pledged",
    ],
  },
  {
    path: "/learn/block-time",
    label: "Block time",
    title: "Autonomys Block Time, Eras & Milestones",
    heading: "Autonomys block time, eras and milestones",
    description:
      "Autonomys targets one block every 6 seconds. See measured block times by year, how long an era lasts, and the block heights of key milestones.",
    updated: "2026-12-23",
    related: ["/learn/space-pledged", "/networks", "/history"],
  },
  {
    path: "/glossary",
    label: "Glossary",
    title: "Autonomys Glossary: Farming & Storage Terms",
    heading: "Autonomys glossary",
    description:
      "Plain definitions of Autonomys terms: archiving, plot, sector, piece, segment, solution range, era, farmer, operator, timekeeper, Shannon and more.",
    updated: "2026-12-23",
    related: [
      "/learn/autonomys-network",
      "/learn/proof-of-archival-storage",
      "/learn/farming",
    ],
  },
  {
    path: "/developers",
    label: "Data API",
    title: "Autonomys Network Data API (Free JSON)",
    heading: "Autonomys network data API",
    description:
      "Free JSON endpoints for Autonomys space pledged, blockchain size and block height, plus weekly mainnet history as CSV and JSON. No API key needed.",
    updated: "2026-12-23",
    related: ["/networks", "/history", "/about"],
  },
  {
    path: "/about",
    label: "About",
    title: "About AI3 Info: Data Sources & Method",
    heading: "About AI3 Info",
    description:
      "Who builds AI3 Info, where its Autonomys readings come from, how each number is calculated, and what the site cannot tell you.",
    updated: "2026-12-23",
    related: ["/developers", "/learn/space-pledged", "/networks"],
  },
] satisfies SitePage[];

export type PagePath = (typeof pages)[number]["path"];

export function getPage(path: string): SitePage {
  const page = pages.find((entry) => entry.path === path);
  if (!page) throw new Error(`No page registered for ${path}`);
  return page;
}

export const guidePages: SitePage[] = pages.filter((page) =>
  page.path.startsWith("/learn/"),
);
