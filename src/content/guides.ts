import {
  ERA_BLOCKS,
  SEGMENT_BYTES,
  TARGET_BLOCK_SECONDS,
} from "@/constants/protocol";
import {
  formatDate,
  mainnetHistory,
  type HistorySample,
  type Reading,
} from "@/utils/reading";
import { formatBytes } from "@/utils/storage";
import { autoDrive } from "./articles/auto-drive";
import { autoEvm } from "./articles/auto-evm";
import { farmingProblems } from "./articles/farming-problems";
import { farmingRewards } from "./articles/farming-rewards";
import { storageNetworks } from "./articles/storage-networks";
import { wallets } from "./articles/wallets";
import { sources } from "./sources";
import type { Article } from "./types";

const count = (value: number, digits = 0) =>
  value.toLocaleString("en-US", { maximumFractionDigits: digits });

export const peakSample = mainnetHistory.reduce((best, sample) =>
  Number(sample.spacePledgedBytes) > Number(best.spacePledgedBytes)
    ? sample
    : best,
);

/** Average block time between the first and last weekly sample of each year. */
function blockTimeRows(): string[][] {
  const byYear = new Map<string, HistorySample[]>();
  for (const sample of mainnetHistory) {
    const year = sample.date.slice(0, 4);
    byYear.set(year, [...(byYear.get(year) ?? []), sample]);
  }
  return [...byYear.values()]
    .filter((samples) => samples.length > 1)
    .map((samples) => {
      const [first, last] = [samples[0], samples[samples.length - 1]];
      const seconds =
        (Date.parse(last.date) - Date.parse(first.date)) /
        1000 /
        (last.block - first.block);
      return [
        `${formatDate(first.date)} to ${formatDate(last.date)}`,
        count(last.block - first.block),
        `${seconds.toFixed(2)} s`,
      ];
    });
}

const eraHours = (ERA_BLOCKS * TARGET_BLOCK_SECONDS) / 3600;

export const guides: Record<string, (reading: Reading) => Article> = {
  "/learn/autonomys-network": (reading) => ({
    answer:
      "The Autonomys Network is a public blockchain secured by disk space. People called farmers store pieces of the chain’s history on SSDs and use them to win the right to produce blocks. Its token is AI3, and its mainnet launched on 6 November 2024.",
    sections: [
      {
        id: "what-is-ai3",
        heading: "What is AI3?",
        body: [
          "AI3 is the native token of the Autonomys Network. Farmers receive it for producing blocks and votes, and users spend it on transaction and storage fees. One AI3 divides into 10^18 units called Shannons. The [supply page](/supply) shows how many AI3 exist. Testnets use a separate token, tAI3, for testing.",
          "“AI3” also appears in “AI3.0”, the project’s name for decentralized, human-centric AI. AI3.info, this website, is a network explorer. It is not the token or the official project site, which is [autonomys.xyz](https://autonomys.xyz).",
        ],
      },
      {
        id: "who-runs-it",
        heading: "Who runs the network?",
        body: [
          "Four roles keep Autonomys working:",
          {
            table: {
              caption: "Roles on the Autonomys Network",
              head: ["Role", "What they contribute", "What they do"],
              rows: [
                [
                  "Farmer",
                  "SSD space",
                  "Stores archived history, produces blocks and votes. See [how to farm](/learn/farming).",
                ],
                [
                  "Timekeeper",
                  "A very fast CPU",
                  "Runs the proof-of-time chain that sets the pace of block challenges.",
                ],
                [
                  "Operator",
                  "Compute and staked AI3",
                  "Executes transactions on domains such as [Auto EVM](/learn/auto-evm).",
                ],
                [
                  "Nominator",
                  "Staked AI3",
                  "Backs an operator’s stake in exchange for part of its fees. See [AI3 staking](/staking).",
                ],
              ],
            },
          },
          "Farming and execution are separate. A farmer orders transactions and stores data without running every smart contract, so farming needs only ordinary hardware.",
        ],
      },
      {
        id: "consensus",
        heading: "How does Autonomys reach consensus?",
        body: [
          "Autonomys uses [proof of archival storage](/learn/proof-of-archival-storage). A farmer’s chance to produce the next block grows with the amount of archived chain history stored on disk. The network does not ask farmers to burn electricity on puzzles, and it does not pick block producers by stake.",
          `The reading from ${formatDate(reading.asOf)} estimates ${formatBytes(reading.spacePledgedBytes)} of [space pledged](/learn/space-pledged) at block ${count(reading.blockHeight)}. The [mainnet page](/space/mainnet) shows the latest reading.`,
        ],
      },
      {
        id: "timeline",
        heading: "When did Autonomys launch?",
        body: [
          {
            table: {
              caption: "Autonomys Mainnet milestones",
              head: ["Date", "Milestone", "Block"],
              rows: [
                ["6 November 2024", "Mainnet launch (Phase-1)", "1"],
                [
                  "16 July 2025",
                  "AI3 transfers enabled (Phase-2)",
                  "3,585,226",
                ],
              ],
            },
          },
        ],
      },
      {
        id: "subspace",
        heading: "Is Autonomys the same as Subspace?",
        body: [
          "Autonomys runs the Subspace Protocol, so both names are still in use. You will see Subspace in the node software (`subspace-node` and `subspace-farmer`), in some RPC addresses, and in the Subspace Foundation, which activated token transfers.",
        ],
      },
    ],
    sources: [
      sources.terminology,
      sources.consensus,
      sources.rewards,
      sources.faq,
      sources.timekeeping,
    ],
  }),

  "/learn/space-pledged": (reading) => {
    const segments = reading.blockchainSizeBytes / SEGMENT_BYTES;
    const copies = reading.spacePledgedBytes / reading.blockchainSizeBytes;
    return {
      answer: `Space pledged is an estimate of the disk space farming on the Autonomys Network. Nobody reports it: it is calculated from the farming difficulty stored on-chain. On ${formatDate(reading.asOf)}, Autonomys Mainnet had about ${formatBytes(reading.spacePledgedBytes)} pledged.`,
      sections: [
        {
          id: "how-it-is-measured",
          heading: "How is space pledged measured?",
          body: [
            "Every block challenge has a **solution range**: how close a stored chunk must be to the challenge to win. More space on the network means more winning chunks, so the protocol narrows the range to keep blocks about 6 seconds apart. Reading that range backwards gives the space needed to produce it.",
            "The Auto SDK, which this site uses, calculates:",
            {
              list: [
                "`pieces = (2^64 ÷ 6) ÷ 32,768 × 65,536 ÷ solution range`",
                "`space pledged = pieces × 1 MiB`",
              ],
            },
            "The 6 comes from the slot probability of 1 in 6. A challenge arrives every second, and on average one in six produces a block. The other two numbers are the chunks in a record and the buckets in a sector.",
            "**Worked example.** At block 10,964,368 on 23 December 2026, the mainnet solution range was 1,127,072,041. The formula gives 5,455,653,647 pieces, or 5.72 PB.",
          ],
        },
        {
          id: "why-it-moves",
          heading: "Why does the number move in steps?",
          body: [
            `The solution range changes once per era, every ${count(ERA_BLOCKS)} blocks. At 6 seconds per block that is about ${count(eraHours, 1)} hours. Between two adjustments the reading stays the same even if farmers join or leave.`,
            "The adjustment also uses the time the last era took. If blocks arrive slowly, for example during an incident or a software upgrade, the estimate drops even when no disk has left. A single low reading is weak evidence. Look at several weeks in the [space pledged history](/history).",
          ],
        },
        {
          id: "pledged-vs-stored",
          heading: "Is space pledged the same as data stored?",
          body: [
            `No. The archived history is ${formatBytes(reading.blockchainSizeBytes)} (${count(segments)} segments), far less than the space pledged. Farmers fill their disks with many encoded copies of the same history. Dividing one by the other gives about ${count(Number(copies.toPrecision(3)))} copies of each piece on average.`,
            "The protocol’s fee formula assumes a minimum of 25 copies when it sets [what storage costs](/storage-cost). See [how big the blockchain is](/learn/blockchain-size) for what the history includes.",
          ],
        },
        {
          id: "why-it-matters",
          heading: "Why does space pledged matter?",
          body: [
            {
              list: [
                "**Security.** An attacker needs to compete with the space honest farmers hold.",
                "**Farming odds.** Your chance of winning is your share of the total. The [farming calculator](/calculator) shows it for your disks.",
                "**Storage fees.** The fee for storing data depends on how much space the network has available.",
              ],
            },
          ],
        },
        {
          id: "units",
          heading: "TB or TiB: which units does this site use?",
          body: [
            "This site shows decimal units: 1 TB is 1,000 GB and 1 PB is 1,000 TB. Farming software often uses binary units, where 1 TiB is about 1.0995 TB. The same network reads as 5.72 PB or 5.08 PiB, so check the unit before comparing two sources. The [converter](/convert) switches between them.",
          ],
        },
      ],
      sources: [
        sources.farming,
        sources.plotting,
        sources.rewards,
        sources.sdk,
        sources.chain,
      ],
    };
  },

  "/learn/proof-of-archival-storage": () => ({
    answer:
      "Proof of archival storage (PoAS) is a consensus method where the right to produce a block depends on how much of the blockchain’s own history you store. Autonomys farmers prove they hold encoded pieces of that history, so the same disk space secures the chain and preserves its data.",
    sections: [
      {
        id: "three-phases",
        heading: "What are the three phases of PoAS?",
        body: [
          {
            steps: [
              "**Archiving.** Once a block is 100 blocks deep, it joins the archived history. Each 128 MiB of history becomes a segment of 256 pieces, and half of those pieces are recovery data.",
              "**Plotting.** A farmer downloads a random selection of 1,000 pieces per sector, about 1 GiB, and masks them with data unique to that farmer. This turns shared history into a copy nobody else can claim.",
              "**Farming.** A new challenge arrives every second. The farmer reads a small part of each sector, under 32 KiB, and looks for a chunk close enough to the challenge. A match lets the farmer produce a block or a vote.",
            ],
          },
        ],
      },
      {
        id: "comparison",
        heading: "How does PoAS compare with PoW, PoS and PoC?",
        body: [
          {
            table: {
              caption: "Consensus methods by the resource that wins blocks",
              head: [
                "Method",
                "Resource",
                "What the resource holds or does",
                "Example",
              ],
              rows: [
                [
                  "Proof of work",
                  "Computation",
                  "Repeats hash puzzles",
                  "Bitcoin",
                ],
                ["Proof of stake", "Locked tokens", "Backs votes", "Ethereum"],
                [
                  "Proof of capacity (or space)",
                  "Disk space",
                  "Holds randomly generated data",
                  "Chia",
                ],
                [
                  "Proof of archival storage",
                  "Disk space",
                  "Holds the blockchain’s history",
                  "Autonomys",
                ],
              ],
            },
          },
          "The main difference from proof of capacity is what fills the disk. PoAS farmers store useful data, so the incentive to farm is also an incentive to keep the chain’s history available. For what users of each network can do, see [Autonomys compared with Filecoin, Arweave and Chia](/learn/storage-networks).",
        ],
      },
      {
        id: "cheating",
        heading: "What stops a farmer from faking storage?",
        body: [
          {
            list: [
              "**Sharing one copy.** Each farmer’s pieces are masked with a value tied to that farmer, so one copy cannot back several identities.",
              "**Plotting on demand.** Masking needs a lot of memory bandwidth. Recomputing it for every challenge costs more than keeping the plot on disk.",
              "**Rewriting history.** A separate [proof-of-time](/glossary#proof-of-time) chain shows that real time passed between blocks, so an attacker cannot quickly rebuild a long alternative chain.",
            ],
          },
        ],
      },
      {
        id: "replotting",
        heading: "Why do farmers replot?",
        body: [
          "New history has to be stored as widely as old history. Each sector therefore expires at a random point before the chain’s history has grown to four times its size when the sector was plotted. The farmer then replaces that sector with a fresh selection of pieces. Sectors expire one at a time, so farming continues during replotting.",
        ],
      },
      {
        id: "why-ssd",
        heading: "Why does farming need an SSD?",
        body: [
          "Every challenge triggers a small random read in every sector. Hard drives are too slow at random reads, and the Autonomys documentation lists them as not supported, even with caching or RAID. See the [farming requirements](/learn/farming#requirements).",
        ],
      },
    ],
    sources: [
      sources.consensus,
      sources.archiving,
      sources.plotting,
      sources.farming,
      sources.proofOfTime,
    ],
  }),

  "/learn/farming": (reading) => ({
    answer:
      "To farm AI3 you need a computer with a 4-core CPU, 8 GB of RAM, a reliable SSD with at least 100 GiB for the node and 100 GiB for the farm, a stable internet connection and a Substrate wallet address. Most people start with Space Acres, the desktop app for Windows, macOS and Linux.",
    sections: [
      {
        id: "requirements",
        heading: "What hardware do you need?",
        body: [
          {
            table: {
              caption: "Autonomys farming requirements",
              head: ["Part", "Minimum", "Recommended"],
              rows: [
                ["CPU", "4 cores", "Intel Core i7-6700 or equivalent"],
                ["RAM", "8 GB", "16 GB or more"],
                ["Node storage", "100 GiB SSD", "256 GB SSD"],
                ["Farm storage", "100 GiB SSD", "As much SSD space as you can spare"],
                [
                  "Internet",
                  "Stable connection",
                  "Stable connection with no data cap",
                ],
              ],
            },
          },
          "Hard drives are not supported. A mid-range SATA or NVMe SSD from a known brand is enough. A GPU is optional: a supported one speeds up plotting, but farming itself does not use it.",
        ],
      },
      {
        id: "space-acres-or-cli",
        heading: "Should you use Space Acres or the CLI?",
        body: [
          {
            table: {
              caption: "Space Acres compared with the command line tools",
              head: ["", "Space Acres", "CLI"],
              rows: [
                ["Best for", "First farm, one computer", "Servers and large farms"],
                ["Interface", "Desktop app", "Terminal"],
                ["Farming clusters", "No", "Yes"],
                ["Works on Chronos testnet", "No", "Yes"],
                ["Ubuntu", "24.04 or newer", "22.04 or newer"],
                ["Windows", "11", "11"],
                [
                  "macOS",
                  "26 (Tahoe) or newer, Apple Silicon only",
                  "14 (Sonoma) or newer",
                ],
              ],
            },
          },
          "These are the minimum versions with official support. Check the [official requirements](https://docs.autonomys.xyz/farming/intro) before you buy hardware, because they change with new releases.",
        ],
      },
      {
        id: "setup",
        heading: "How do you set up a farm with Space Acres?",
        body: [
          {
            steps: [
              "Create a wallet with a Substrate address ([which wallets fit](/learn/wallets)). This is where rewards arrive. Keep the recovery phrase offline and never share it.",
              "Download Space Acres from the [official installation guide](https://docs.autonomys.xyz/farming/space-acres/install).",
              "Choose a folder for the node, enter your reward address, then choose a folder and size for your farm.",
              "Forward ports 30333 and 30433 on your router so other nodes can reach yours.",
              "Select **Start**. The app syncs the chain, then plots your farm. This takes from hours to days, depending on your hardware and farm size.",
              "Leave the computer running. When plotting ends, CPU use drops and the dashboard shows rewards and the estimated time until the next one.",
            ],
          },
          "If the farm has no peers, will not sync or shows no rewards, see [how to fix common farming problems](/learn/farming-problems).",
        ],
      },
      {
        id: "how-often",
        heading: "How often does a farm win?",
        body: [
          "Wins are random, but the average follows your share of the network. A block carries one block reward and about nine vote rewards, so there are around ten chances to win every 6 seconds across all farmers.",
          `With ${formatBytes(reading.spacePledgedBytes)} pledged (${formatDate(reading.asOf)}), you can estimate your average time between wins in the [farming calculator](/calculator). It does not predict the AI3 amount: the protocol reduces rewards over time, and block rewards also depend on demand for block space. See [how farming rewards work](/learn/farming-rewards).`,
        ],
      },
      {
        id: "ssd-wear",
        heading: "Will farming wear out an SSD?",
        body: [
          "Plotting writes the whole farm once, and replotting rewrites expired sectors over time. The Autonomys Academy estimates that a 1 TB farm started at launch rewrites about 6.2 TB on average by the time the history reaches 10 TiB. Consumer 1 TB SSDs are commonly rated for 300 to 600 TB of writes.",
        ],
      },
    ],
    sources: [
      sources.farmingDocs,
      sources.spaceAcres,
      sources.chronos,
      sources.plotting,
      sources.rewards,
    ],
  }),

  "/learn/blockchain-size": (reading) => {
    const segments = reading.blockchainSizeBytes / SEGMENT_BYTES;
    const first = mainnetHistory[0];
    const last = mainnetHistory[mainnetHistory.length - 1];
    const yearAgo = mainnetHistory[mainnetHistory.length - 53];
    const growth =
      Number(last.blockchainSizeBytes) - Number(yearAgo.blockchainSizeBytes);
    return {
      answer: `Autonomys Mainnet reports a chain size of ${formatBytes(reading.blockchainSizeBytes)} as of ${formatDate(reading.asOf)}. That number is archived history, and half of it is recovery data. The original blocks take up about ${formatBytes(reading.blockchainSizeBytes / 2)}.`,
      sections: [
        {
          id: "what-it-counts",
          heading: "What does the chain size count?",
          body: [
            `Autonomys archives its history in segments. The chain stores one commitment per segment, and the reported size is the number of commitments multiplied by 256 MiB. The latest reading is ${count(segments)} segments.`,
            {
              table: {
                caption: "What one archived segment contains",
                head: ["Part", "Pieces", "Size"],
                rows: [
                  ["Source history", "128", "128 MiB"],
                  ["Recovery (parity) data", "128", "128 MiB"],
                  ["Total", "256", "256 MiB, or 268.4 MB"],
                ],
              },
            },
            "The recovery data lets the network rebuild any segment from half of its pieces.",
          ],
        },
        {
          id: "growth",
          heading: "How fast is it growing?",
          body: [
            `It grew by ${formatBytes(growth)} between ${formatDate(yearAgo.date)} and ${formatDate(last.date)}. On ${formatDate(first.date)}, soon after launch, it was ${formatBytes(Number(first.blockchainSizeBytes))}, because the network was seeded with useful data at genesis.`,
            "Growth depends on how much data people write to the chain, for example by [storing files with Auto Drive](/learn/auto-drive), so it is not steady. The [history page](/history) has the full series.",
          ],
        },
        {
          id: "recent-blocks",
          heading: "Does it include the newest blocks?",
          body: [
            "No. A block is archived once it is 100 blocks deep, about 10 minutes, and a segment is only written when 128 MiB of history is ready. The reported size therefore moves in steps of 268.4 MB and stays slightly behind the head of the chain.",
          ],
        },
        {
          id: "disk-needed",
          heading: "Do you need that much disk to run a node?",
          body: [
            "No. Farmers share the archive between them, so no single computer has to hold all of it. The documentation asks for 100 GiB of SSD space for a farming node, plus the space you choose to farm. See [how to farm AI3](/learn/farming).",
          ],
        },
      ],
      sources: [sources.archiving, sources.farmingDocs, sources.sdk, sources.chain],
    };
  },

  "/learn/block-time": (reading) => ({
    answer: `Autonomys targets one block every 6 seconds, or about 14,400 blocks a day. Measured over whole years, mainnet has averaged slightly more than 6 seconds. It had reached block ${count(reading.blockHeight)} by ${formatDate(reading.asOf)}.`,
    sections: [
      {
        id: "measured",
        heading: "What is the measured block time?",
        body: [
          "These averages come from the weekly block heights in our [mainnet history](/history).",
          {
            table: {
              caption: "Average Autonomys Mainnet block time",
              head: ["Period", "Blocks", "Average"],
              rows: blockTimeRows(),
            },
          },
        ],
      },
      {
        id: "why-six",
        heading: "Why are blocks about 6 seconds apart?",
        body: [
          "The proof-of-time chain divides time into slots of about one second, and each slot carries a new challenge. The difficulty is set so that one slot in six produces a block on average. Winning is random, so some blocks arrive one second apart and others take much longer.",
        ],
      },
      {
        id: "intervals",
        heading: "How long are Autonomys block intervals?",
        body: [
          {
            table: {
              caption: "Protocol intervals at the 6-second target",
              head: ["Interval", "Blocks", "Time"],
              rows: [
                ["Archiving depth", "100", "10 minutes"],
                [
                  "Era (one difficulty adjustment)",
                  count(ERA_BLOCKS),
                  `${count(eraHours, 1)} hours`,
                ],
                ["Day", "14,400", "24 hours"],
                ["Week", "100,800", "7 days"],
                ["Year", "5,259,600", "365.25 days"],
              ],
            },
          },
          "The era matters most when you read [space pledged](/learn/space-pledged), because that estimate only changes when an era ends. To turn any block number into a date, use the [block converter](/convert).",
        ],
      },
      {
        id: "milestones",
        heading: "Which block heights mark a milestone?",
        body: [
          {
            table: {
              caption: "Autonomys Mainnet blocks and dates",
              head: ["Block", "Date (UTC)", "What happened"],
              rows: [
                ["1", "6 November 2024, 16:21", "Mainnet starts"],
                [
                  "3,585,226",
                  "16 July 2025, 16:23",
                  "AI3 transfers are enabled",
                ],
                [
                  count(peakSample.block),
                  formatDate(peakSample.date),
                  `Highest weekly space pledged reading: ${formatBytes(Number(peakSample.spacePledgedBytes))}`,
                ],
              ],
            },
          },
        ],
      },
    ],
    sources: [
      sources.farming,
      sources.proofOfTime,
      sources.archiving,
      sources.faq,
      sources.chain,
    ],
  }),

  "/learn/farming-rewards": farmingRewards,
  "/learn/farming-problems": farmingProblems,
  "/learn/auto-drive": autoDrive,
  "/learn/auto-evm": autoEvm,
  "/learn/wallets": wallets,
  "/learn/storage-networks": storageNetworks,
};
