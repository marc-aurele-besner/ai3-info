// Shared by the notes in the network page's chapters and the page's FAQPage JSON-LD,
// so the structured data always matches what readers see.

export type FieldNote = {
  question: string;
  answer: string;
  /** Where to read more, shown under the answer. */
  link: { href: string; label: string };
};

export const fieldNotes = (count: number): FieldNote[] => [
  {
    question: "What am I looking at?",
    answer: `A playful model of the selected network’s totals. On the way down, every cube stands for the same amount of storage, except in the weekly history, which has its own scale. Here, the ${count} cells are equal visual portions, not real farmers, locations, or a measure of decentralization. Select a reading, then inspect a cell to connect the model to the numbers.`,
    link: { href: "/about", label: "See where the data comes from" },
  },
  {
    question: "What is space pledged on Autonomys?",
    answer:
      "Space pledged is the estimated disk space farming on the Autonomys Network. It is calculated from the on-chain farming difficulty, so it changes about every 3.4 hours. Farmers use the space to store pieces of the blockchain’s history, which is how the network is secured.",
    link: {
      href: "/learn/space-pledged",
      label: "Read how space pledged is measured",
    },
  },
  {
    question: "Why pledge storage?",
    answer:
      "Autonomys uses proof of archival storage. Farmers contribute disk space to store pieces of the network’s history and participate in consensus. This sandbox compares capacity; actual farming depends on plotting, hardware, and network conditions.",
    link: { href: "/learn/farming", label: "Read how to farm AI3" },
  },
  {
    question: "Why is the chain size larger than the data on the chain?",
    answer:
      "The chain size counts archived segments, and half of every segment is recovery data. The network can rebuild a segment from half of its pieces. The original history is therefore about half of the size shown.",
    link: {
      href: "/learn/blockchain-size",
      label: "Read what the chain size counts",
    },
  },
  {
    question: "How fresh are these numbers?",
    answer:
      "While this tab is visible, we request a reading every 30 seconds. The API may serve cached readings. If a request fails, the last successful reading stays visible and is labeled. Sample data never updates and is not network activity.",
    link: { href: "/history", label: "See the weekly history" },
  },
];
