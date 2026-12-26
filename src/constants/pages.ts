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
  /** Set when the page is newer than the first set of pages. */
  published?: string;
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
      "Weekly Autonomys Mainnet space pledged and blockchain size since November 2024: recent changes, yearly summary, largest moves, charts, CSV and JSON.",
    updated: "2026-12-26",
    related: ["/learn/space-pledged", "/learn/blockchain-size", "/calculator"],
  },
  {
    path: "/supply",
    label: "AI3 supply",
    title: "AI3 Supply: Total, On-Chain Split & History",
    heading: "AI3 token supply",
    description:
      "How many AI3 exist, how many sit on the consensus chain and on Auto EVM, and how much is left for farming rewards. Weekly on-chain data since November 2024.",
    updated: "2026-12-26",
    published: "2026-12-26",
    related: ["/learn/farming-rewards", "/staking", "/history"],
  },
  {
    path: "/staking",
    label: "Staking",
    title: "AI3 Staking Stats: Operators, Stake & Rules",
    heading: "AI3 staking: operators, stake and rules",
    description:
      "How much AI3 is staked on Autonomys, which operators hold it, their nomination tax and minimum stake, and how long a withdrawal takes. Read on-chain.",
    updated: "2026-12-26",
    published: "2026-12-26",
    related: ["/supply", "/learn/auto-evm", "/learn/autonomys-network"],
  },
  {
    path: "/storage-cost",
    label: "Storage cost",
    title: "Autonomys Storage Cost Calculator (AI3 per GB)",
    heading: "What does it cost to store data on Autonomys?",
    description:
      "Enter a file size to see the AI3 storage fee on Autonomys Mainnet at the latest weekly rate, with the fee formula and the price per GB by week since launch.",
    updated: "2026-12-26",
    published: "2026-12-26",
    related: ["/learn/auto-drive", "/learn/space-pledged", "/learn/storage-networks"],
  },
  {
    path: "/calculator",
    label: "Calculator",
    title: "Autonomys Farming Calculator: Network Share",
    heading: "Autonomys farming calculator",
    description:
      "Enter your SSD space in TB or TiB to see your share of Autonomys Mainnet, how many sectors it holds and how often it should win a block or vote.",
    updated: "2026-12-26",
    related: ["/learn/farming", "/learn/space-pledged", "/history"],
  },
  {
    path: "/convert",
    label: "Converter",
    title: "AI3 to Shannon, TB to TiB & Block Date Converter",
    heading: "Autonomys unit and block converter",
    description:
      "Convert AI3 to Shannons, TB to TiB and sectors, and an Autonomys Mainnet block number to its date or a date to its block. Free, in your browser.",
    updated: "2026-12-26",
    published: "2026-12-26",
    related: ["/calculator", "/learn/block-time", "/glossary"],
  },
  {
    path: "/learn",
    label: "Learn",
    title: "Learn Autonomys: Farming, Storage & Consensus",
    heading: "Learn how Autonomys works",
    description:
      "Short, sourced guides to the Autonomys Network: what it is, how farming works, how space pledged is measured, and what the chain size numbers mean.",
    updated: "2026-12-26",
    related: ["/glossary", "/calculator", "/history"],
  },
  {
    path: "/learn/autonomys-network",
    label: "What is Autonomys?",
    title: "What Is the Autonomys Network (AI3)?",
    heading: "What is the Autonomys Network?",
    description:
      "Autonomys is a blockchain secured by disk space. Learn what AI3 is, who runs the network, when mainnet launched and how Autonomys relates to Subspace.",
    updated: "2026-12-26",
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
    updated: "2026-12-26",
    related: ["/history", "/calculator", "/learn/block-time"],
  },
  {
    path: "/learn/proof-of-archival-storage",
    label: "Proof of archival storage",
    title: "Proof of Archival Storage (PoAS) Explained",
    heading: "How proof of archival storage works",
    description:
      "Proof of archival storage lets farmers win blocks by storing blockchain history. See the three phases and how it compares with PoW, PoS and PoC.",
    updated: "2026-12-26",
    related: ["/learn/farming", "/learn/blockchain-size", "/glossary"],
  },
  {
    path: "/learn/farming",
    label: "How to farm",
    title: "How to Farm AI3: Requirements & Setup",
    heading: "How to farm AI3 on Autonomys",
    description:
      "What you need to farm AI3: SSD, CPU, RAM and OS requirements, Space Acres compared with the CLI, setup steps and what to expect while plotting.",
    updated: "2026-12-26",
    related: [
      "/calculator",
      "/learn/proof-of-archival-storage",
      "/learn/space-pledged",
    ],
  },
  {
    path: "/learn/farming-rewards",
    label: "Farming rewards",
    title: "AI3 Farming Rewards: Blocks, Votes & Schedule",
    heading: "How do AI3 farming rewards work?",
    description:
      "What Autonomys farmers earn for blocks and votes, why the amount per win falls over time, and the full on-chain reward schedule with dates.",
    updated: "2026-12-26",
    published: "2026-12-26",
    related: ["/calculator", "/supply", "/learn/farming"],
  },
  {
    path: "/learn/farming-problems",
    label: "Fix farming problems",
    title: "Autonomys Farming Problems & How to Fix Them",
    heading: "How to fix common Autonomys farming problems",
    description:
      "No rewards, no peers, slow plotting or a node that will not sync? Match the symptom to its cause and fix it, for Space Acres and the command line.",
    updated: "2026-12-26",
    published: "2026-12-26",
    related: ["/learn/farming", "/learn/farming-rewards", "/calculator"],
  },
  {
    path: "/learn/blockchain-size",
    label: "Blockchain size",
    title: "How Big Is the Autonomys Blockchain?",
    heading: "How big is the Autonomys blockchain?",
    description:
      "The reported Autonomys chain size counts archived segments, and half of each is recovery data. See what the number includes and how it has grown.",
    updated: "2026-12-26",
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
    updated: "2026-12-26",
    related: ["/learn/space-pledged", "/networks", "/history"],
  },
  {
    path: "/learn/auto-drive",
    label: "Auto Drive",
    title: "Auto Drive: Permanent Storage on Autonomys",
    heading: "How to store files on Autonomys with Auto Drive",
    description:
      "Auto Drive writes files to the Autonomys chain for good. See how uploads work, what the free tier includes, what is public, and when not to use it.",
    updated: "2026-12-26",
    published: "2026-12-26",
    related: ["/storage-cost", "/learn/storage-networks", "/learn/blockchain-size"],
  },
  {
    path: "/learn/auto-evm",
    label: "Auto EVM",
    title: "Auto EVM: Chain ID, RPC & How to Move AI3",
    heading: "How to use Auto EVM on Autonomys",
    description:
      "Auto EVM network settings for MetaMask: chain ID 870, RPC URL and explorer. Plus how to move AI3 from the consensus chain and what differs from Ethereum.",
    updated: "2026-12-26",
    published: "2026-12-26",
    related: ["/learn/wallets", "/staking", "/developers"],
  },
  {
    path: "/learn/wallets",
    label: "Wallets and addresses",
    title: "Autonomys Wallets & AI3 Address Formats",
    heading: "Which wallet and address do you need for AI3?",
    description:
      "AI3 uses two address types: su… on the consensus chain and 0x… on Auto EVM. See which one you need for farming, staking and apps, and which wallets fit.",
    updated: "2026-12-26",
    published: "2026-12-26",
    related: ["/learn/auto-evm", "/learn/farming", "/staking"],
  },
  {
    path: "/learn/storage-networks",
    label: "Storage networks compared",
    title: "Autonomys vs Filecoin, Arweave & Chia Compared",
    heading: "Autonomys compared with Filecoin, Arweave and Chia",
    description:
      "Four networks that use disk space, compared on what they store, how you pay, how long data lasts and what hardware providers need. With sources.",
    updated: "2026-12-26",
    published: "2026-12-26",
    related: ["/learn/proof-of-archival-storage", "/storage-cost", "/learn/auto-drive"],
  },
  {
    path: "/glossary",
    label: "Glossary",
    title: "Autonomys Glossary: Farming & Storage Terms",
    heading: "Autonomys glossary",
    description:
      "Plain definitions of Autonomys terms: archiving, plot, sector, piece, segment, solution range, era, farmer, operator, timekeeper, Shannon and more.",
    updated: "2026-12-26",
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
      "Free JSON for Autonomys space pledged, chain size and block height, plus weekly CSV and JSON files with supply, storage fees and stake. No API key.",
    updated: "2026-12-26",
    related: ["/networks", "/history", "/about"],
  },
  {
    path: "/about",
    label: "About",
    title: "About AI3 Info: Data Sources & Method",
    heading: "About AI3 Info",
    description:
      "Who builds AI3 Info, where its Autonomys readings come from, how each number is calculated, and what the site cannot tell you.",
    updated: "2026-12-26",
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
