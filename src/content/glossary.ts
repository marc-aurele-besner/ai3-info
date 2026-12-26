import { sources } from "./sources";

export type Term = { id: string; term: string; definition: string };

// Definitions support inline [links](/path).
export const glossary: Term[] = [
  {
    id: "ai3",
    term: "AI3",
    definition:
      "The native token of the Autonomys Network. Farmers receive it for blocks and votes, and users pay fees with it. See [what Autonomys is](/learn/autonomys-network).",
  },
  {
    id: "archived-history",
    term: "Archived history",
    definition:
      "Consensus chain blocks that have been converted into pieces and stored by farmers. Its size is the [chain size](/learn/blockchain-size) shown on this site.",
  },
  {
    id: "archiving",
    term: "Archiving",
    definition:
      "The process that turns blocks into archived history once they are 100 blocks deep. It adds recovery data and a commitment that lets anyone verify each piece.",
  },
  {
    id: "block-height",
    term: "Block height",
    definition:
      "The number of the latest block. It rises by one with every block, about every [6 seconds](/learn/block-time).",
  },
  {
    id: "chronos",
    term: "Chronos",
    definition:
      "The permanent Autonomys testnet, started in October 2024. Its tAI3 tokens are for testing. [Compare it with mainnet](/networks).",
  },
  {
    id: "domain",
    term: "Domain",
    definition:
      "A separate execution environment, such as Auto EVM, that relies on the Autonomys consensus chain for security and data availability.",
  },
  {
    id: "dsn",
    term: "Distributed storage network (DSN)",
    definition:
      "The network of farmers that stores pieces of archived history and serves them on request.",
  },
  {
    id: "era",
    term: "Era",
    definition:
      "A period of 2,016 blocks, about 3.4 hours. The solution range is adjusted when an era ends.",
  },
  {
    id: "farmer",
    term: "Farmer",
    definition:
      "Someone who pledges SSD space, stores pieces of archived history and uses them to produce blocks and votes. See [how to farm AI3](/learn/farming).",
  },
  {
    id: "nominator",
    term: "Nominator",
    definition:
      "An AI3 holder who stakes tokens with an operator and receives part of that operator’s fees.",
  },
  {
    id: "operator",
    term: "Operator",
    definition:
      "Someone who stakes AI3 and provides compute to execute transactions on a domain.",
  },
  {
    id: "piece",
    term: "Piece",
    definition:
      "The unit of archived history: a record of about 1 MiB, its commitment, and a witness that shows it belongs to the chain.",
  },
  {
    id: "plot",
    term: "Plot",
    definition:
      "The encoded pieces a farmer keeps on disk. A plot is made of sectors. Creating it is called plotting.",
  },
  {
    id: "proof-of-archival-storage",
    term: "Proof of archival storage (PoAS)",
    definition:
      "The consensus method Autonomys uses. Farmers win blocks by proving they store the chain’s history. [Read the full explanation](/learn/proof-of-archival-storage).",
  },
  {
    id: "proof-of-time",
    term: "Proof of time (PoT)",
    definition:
      "A chain of sequential computations that proves time has passed. It produces the unpredictable challenges farmers answer, and it prevents attackers from quickly rewriting history.",
  },
  {
    id: "replotting",
    term: "Replotting",
    definition:
      "Replacing an expired sector with a new selection of pieces, so recent history is stored as widely as old history.",
  },
  {
    id: "sector",
    term: "Sector",
    definition:
      "A set of 1,000 encoded pieces, about 1 GiB. Farms are plotted, audited and replaced one sector at a time.",
  },
  {
    id: "segment",
    term: "Segment",
    definition:
      "A group of 256 pieces: 128 with source history and 128 with recovery data. The chain grows by one segment at a time.",
  },
  {
    id: "shannon",
    term: "Shannon",
    definition:
      "The smallest unit of AI3. One AI3 is 10^18 Shannons. It is named after the mathematician Claude Shannon.",
  },
  {
    id: "slot",
    term: "Slot",
    definition:
      "A step of the proof-of-time chain, about one second. Each slot has one challenge, and one slot in six produces a block on average.",
  },
  {
    id: "solution-range",
    term: "Solution range",
    definition:
      "The farming difficulty. A stored chunk wins when it falls within this distance of the challenge. A smaller range means more space on the network, which is how [space pledged is measured](/learn/space-pledged).",
  },
  {
    id: "space-acres",
    term: "Space Acres",
    definition:
      "The desktop app for farming on Autonomys, available for Windows, macOS and Linux.",
  },
  {
    id: "space-pledged",
    term: "Space pledged",
    definition:
      "The estimated disk space farming on the network, calculated from the solution range. See [its history](/history).",
  },
  {
    id: "subspace",
    term: "Subspace Protocol",
    definition:
      "The protocol that defines Autonomys consensus and storage. The name also appears in node software and RPC addresses.",
  },
  {
    id: "timekeeper",
    term: "Timekeeper",
    definition:
      "A node with a very fast CPU that runs the proof-of-time chain. The network needs at least one honest timekeeper online to produce blocks.",
  },
  {
    id: "vote",
    term: "Vote",
    definition:
      "A solution that is good enough to support a block but not to produce one. The protocol expects nine votes per block, and each earns a reward.",
  },
];

export const glossarySources = [
  sources.terminology,
  sources.consensus,
  sources.farming,
  sources.timekeeping,
];
