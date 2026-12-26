import { ai3PerGb, formatAi3, mainnetEconomy } from "@/utils/economy";
import { formatDate, mainnetHistory, type Reading } from "@/utils/reading";
import { formatBytes } from "@/utils/storage";
import { sources } from "../sources";
import type { Article } from "../types";

export const storageNetworks = (reading: Reading): Article => {
  const peak = mainnetHistory.reduce((best, sample) =>
    Number(sample.spacePledgedBytes) > Number(best.spacePledgedBytes)
      ? sample
      : best,
  );
  const copies = Number(
    (reading.spacePledgedBytes / reading.blockchainSizeBytes).toPrecision(2),
  );
  const now = mainnetEconomy[mainnetEconomy.length - 1];
  const yearAgo = mainnetEconomy.findLast(
    (sample) => Date.parse(now.date) - Date.parse(sample.date) >= 364 * 864e5,
  );

  return {
    answer:
      "All four networks reward people for disk space, but only three of them store your files. Autonomys and Arweave charge once and aim to keep data permanently, Filecoin charges for as long as you store, and Chia fills disks with generated data that only secures its chain. Autonomys is the newest, and it is still a small network.",
    sections: [
      {
        id: "comparison",
        heading: "How do the four networks compare?",
        body: [
          {
            table: {
              caption: "Autonomys, Filecoin, Arweave and Chia side by side",
              head: ["", "Autonomys", "Filecoin", "Arweave", "Chia"],
              rows: [
                [
                  "What fills the disk",
                  "Encoded pieces of the chain’s history, which includes uploaded files",
                  "Customer data, or random data that only adds capacity",
                  "Copies of everything ever uploaded",
                  "Plots: files of generated hashes",
                ],
                [
                  "What you can store",
                  "Files, through [Auto Drive](/learn/auto-drive)",
                  "Files that you read often, or archives of 1 TiB or more",
                  "Files, web pages and apps",
                  "No files. DataLayer puts a hash on the chain while the data stays on your own computer",
                ],
                [
                  "How you pay",
                  "One fee per upload, paid directly or with prepaid Auto Drive credits",
                  "A deposit that pays providers over time, or a deal with a fixed term",
                  "One payment into a storage endowment",
                  "There is no storage to pay for",
                ],
                [
                  "How long data should last",
                  "Permanently, as part of the archived chain",
                  "While you keep paying, or until the deal ends",
                  "Permanently. The fee covers 200 years at today’s cost",
                  "Does not apply",
                ],
                [
                  "Who earns block rewards",
                  "Farmers, for proving they hold pieces of history",
                  "Providers with at least 10 TiB of sealed storage, whether or not it holds customer data",
                  "Miners, for proving they hold copies of the data",
                  "Farmers, for finding a proof in a plot",
                ],
                [
                  "Disk type for providers",
                  "SSD only, from 100 GiB for the farm plus 100 GiB for the node",
                  "Hard disks from 10 TiB, plus SSD. Sealing also needs GPUs and up to 1 TiB of RAM",
                  "Hard disks, plus an SSD for the node",
                  "Hard disks work. The smallest plot is about 108 GB",
                ],
                [
                  "Smart contracts",
                  "Yes, Solidity on [Auto EVM](/learn/auto-evm)",
                  "Yes, Solidity on the Filecoin EVM runtime",
                  "Not in the base protocol. Separate platforms build on top",
                  "Yes, in Chialisp",
                ],
                [
                  "Mainnet launch",
                  "6 November 2024",
                  "15 October 2020",
                  "8 June 2018",
                  "19 March 2021",
                ],
              ],
            },
          },
          "The networks also reach agreement in different ways. [Proof of archival storage](/learn/proof-of-archival-storage) explains the method Autonomys uses and how it differs from the others.",
        ],
      },
      {
        id: "store-files",
        heading: "Which one should you use to store files?",
        body: [
          {
            list: [
              "**Data you may want to delete, or need for a limited time:** Filecoin. You can remove files from its standard “warm” storage and stop paying. If your deposit runs out, providers may remove your data.",
              "**Terabytes of backups or research data:** Filecoin’s archival storage is made for sets of 1 TiB or more, with terms of six months or longer.",
              "**A public record or website that should stay online for good:** Arweave. The network has run since 2018, and its paper explains how your one payment is meant to pay miners over time.",
              "**Permanent files used by apps on the same network:** Autonomys. Auto Drive stores the files and Auto EVM runs the contracts. Test it with your own files first.",
              "**No files, just a chain secured by disk space:** Chia.",
            ],
          },
          "On all three storage networks, treat uploads as public and encrypt private files first. On Autonomys and Arweave you cannot count on removing a file later. Keep your own copy of anything you cannot afford to lose.",
        ],
      },
      {
        id: "provide-space",
        heading: "Which one suits your spare disk space?",
        body: [
          {
            list: [
              "**A spare SSD:** Autonomys. Any amount above the minimum can win, and no AI3 has to be locked up. See the [requirements](/learn/farming#requirements).",
              "**Spare hard disks:** Chia, or Arweave if you have many. Autonomys does not support hard disks. Chia plans a new plot format that will make every farmer replot, and does not expect to finalize it until 2027.",
              "**Many large hard disks:** Arweave pays best per disk when a miner, or a group, holds the whole dataset. Its guide counted 103 partitions of 3.6 TB in November 2025. Smaller miners can join a pool.",
              "**A server and the skills to run it:** Filecoin. Warm storage earns customer payments but no block rewards. Block rewards need sealed storage, special hardware and FIL locked as a pledge.",
            ],
          },
          "More space means more chances to earn on each network, but none of them promises an income.",
        ],
      },
      {
        id: "weaknesses",
        heading: "What are the weak points of Autonomys?",
        body: [
          {
            list: [
              `**It is small.** Farmers had pledged an estimated ${formatBytes(reading.spacePledgedBytes)} on ${formatDate(reading.asOf)}. The highest weekly reading was ${formatBytes(Number(peak.spacePledgedBytes))} on ${formatDate(peak.date)}. Less space makes a network cheaper to attack and leaves fewer copies of the data, although the pledged space still equals about ${copies.toLocaleString("en-US")} times the archived history.`,
              `**The storage fee moves.** The protocol raises it when farmers remove space or the history grows.${yearAgo ? ` One gigabyte cost ${formatAi3(ai3PerGb(now))} on ${formatDate(now.date)}, against ${formatAi3(ai3PerGb(yearAgo))} on ${formatDate(yearAgo.date)}.` : ""} You pay the fee once, so later changes do not affect files already stored. See [storage cost](/storage-cost).`,
              `**Few operators run its smart contract layer.** Auto EVM had ${now.operators} [operators](/staking) in total on ${formatDate(now.date)}.`,
              "**It has the shortest record.** “Permanent” is a design goal on any network, and Autonomys has had the least time to prove it.",
              "**Auto Drive has limits.** You can hold at most 100 GB of purchased storage credits per account, and unused credits expire after 90 days.",
            ],
          },
          "This page does not rank the others by size, because each network measures its space differently.",
        ],
      },
      {
        id: "recent-changes",
        heading: "What changed recently?",
        body: [
          "Older comparisons may be out of date. On 19 October 2026 Filecoin’s Solstice upgrade ended Filecoin Plus, which had given extra weight to verified customer data. New sealed storage now counts the same with or without customer data. Chia’s new plot format has no activation date yet. We read every source below in December 2026.",
        ],
      },
    ],
    sources: [
      {
        label: "Autonomys docs: FAQ, with the mainnet launch date",
        url: sources.faq.url,
      },
      sources.farmingDocs,
      sources.archiving,
      sources.chain,
      {
        label: "Autonomys developer docs: Auto Drive",
        url: "https://develop.autonomys.xyz/auto_drive",
      },
      {
        label: "Autonomys developer docs: Auto Drive credit limits",
        url: "https://develop.autonomys.xyz/auto_drive/pay_with_usdc",
      },
      {
        label: "Filecoin docs: storage options",
        url: "https://docs.filecoin.io/get-started/choose-a-storage-option",
      },
      {
        label: "Filecoin docs: payments and runway",
        url: "https://docs.filecoin.io/core-concepts/payments-and-runway",
      },
      {
        label: "Filecoin docs: how storage providers earn",
        url: "https://docs.filecoin.io/provide-storage/how-storage-providers-earn",
      },
      {
        label: "Filecoin docs: provider requirements",
        url: "https://docs.filecoin.io/provide-storage/requirements",
      },
      {
        label: "Filecoin docs: committed capacity",
        url: "https://docs.filecoin.io/protocol/committed-capacity",
      },
      {
        label: "Filecoin docs: Mainnet, with the launch block",
        url: "https://docs.filecoin.io/protocol/networks/mainnet",
      },
      {
        label: "Filecoin docs: Filecoin Virtual Machine",
        url: "https://docs.filecoin.io/protocol/fvm",
      },
      {
        label: "Arweave lightpaper (December 2023)",
        url: "https://www.arweave.org/files/arweave-lightpaper.pdf",
      },
      {
        label: "Arweave docs: mining hardware guide",
        url: "https://docs.arweave.org/developers/mining/readme/hardware",
      },
      {
        label: "Arweave’s first block, with its timestamp",
        url: "https://arweave.net/block/height/0",
      },
      {
        label: "Chia docs: introduction, with the launch date",
        url: "https://docs.chia.net/chia-blockchain/introduction/",
      },
      {
        label: "Chia docs: farming overview",
        url: "https://docs.chia.net/farming-overview/",
      },
      {
        label: "Chia docs: storage workload of farming",
        url: "https://docs.chia.net/chia-blockchain/resources/chia-farming-workload/",
      },
      {
        label: "Chia docs: DataLayer",
        url: "https://docs.chia.net/guides/datalayer-user-guide/",
      },
      {
        label: "Chia docs: new Proof of Space format",
        url: "https://docs.chia.net/chia-blockchain/consensus/proof-of-space-2.0/new-proof-introduction/",
      },
    ],
  };
};
