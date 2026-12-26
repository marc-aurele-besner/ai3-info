import { formatInterval, secondsBetweenWins } from "@/utils/farming";
import { formatDate, type Reading } from "@/utils/reading";
import { formatBytes } from "@/utils/storage";
import { sources } from "../sources";
import type { Article } from "../types";

const page = "/learn/farming-problems";

/** Farm sizes in the waiting-time table, in bytes. */
const FARM_SIZES = [100e9, 500e9, 1e12, 4e12];

export const farmingProblems = (reading: Reading): Article => {
  // The farm is already plotted, so the network total includes it.
  const averageGap = (bytes: number) =>
    secondsBetweenWins(bytes / reading.spacePledgedBytes);
  // Waiting times are close to exponential: P(gap > t) = exp(-t / average).
  const gapExceededBy = (bytes: number, chance: number) =>
    averageGap(bytes) * Math.log(1 / chance);
  const beyondTriple = Math.round(Math.exp(-3) * 100);

  return {
    answer: `First check that the node is synced, has peers and that plotting has finished, because a farm wins nothing until its node is synced. Then compare your wait with the odds: with ${formatBytes(reading.spacePledgedBytes)} pledged on ${formatDate(reading.asOf)}, a fully plotted 1 TB farm wins a block or vote every ${formatInterval(averageGap(1e12)).replace("about ", "")} on average. Do not wipe a farm or a node until you know [what you would lose](${page}#wipe).`,
    sections: [
      {
        id: "symptoms",
        heading: "What does your symptom mean?",
        body: [
          {
            table: {
              caption: "Farming symptoms, likely causes and what to try first",
              head: ["Symptom", "Likely cause", "Try first"],
              rows: [
                [
                  "No rewards",
                  "Node not synced, plotting not finished, slow disk, or bad luck",
                  `Compare your wait with [the normal gaps](${page}#unlucky)`,
                ],
                [
                  "No peers, or far fewer than 40",
                  "Firewall, router or internet provider",
                  `[Open ports 30333 and 30433](${page}#no-peers)`,
                ],
                [
                  "Node stuck or syncing slowly",
                  "Few peers, a stalled download or a slow disk",
                  `[Restart the node](${page}#node-sync)`,
                ],
                [
                  "Plotting is slow",
                  "CPU plotting, or pieces arriving slowly",
                  `[Check whether a GPU is in use](${page}#slow-plotting)`,
                ],
                [
                  "New sectors do not plot after an upgrade",
                  "The October 2026 release waits for the next archived segment",
                  "Wait up to about 17 hours",
                ],
                [
                  "The farm or app does not start",
                  "Full disk, port in use, or a farm from another network",
                  `Look up [the error text](${page}#error-messages)`,
                ],
              ],
            },
          },
          "Install the latest version before anything else. On 26 December 2026 that was [Space Acres 0.2.25](https://github.com/autonomys/space-acres/releases) or [mainnet-2026-12-06](https://github.com/autonomys/subspace/releases) for the command line (CLI). In the commands below, replace `./subspace-node` and `./subspace-farmer` with the names of the files you downloaded.",
        ],
      },
      {
        id: "unlucky",
        heading: "Is it broken or just unlucky?",
        body: [
          `Wins are random, so gaps vary a lot. About ${beyondTriple}% of gaps last more than three times the average. The table assumes a synced node, a fully plotted farm and the network size on ${formatDate(reading.asOf)}.`,
          {
            table: {
              caption: "How long a healthy farm can go without a win",
              head: [
                "Plotted space",
                "Average gap",
                "1 gap in 20 is longer than",
                "1 gap in 1,000 is longer than",
              ],
              rows: FARM_SIZES.map((bytes) => [
                formatBytes(bytes),
                formatInterval(averageGap(bytes)),
                formatInterval(gapExceededBy(bytes, 1 / 20)),
                formatInterval(gapExceededBy(bytes, 1 / 1000)),
              ]),
            },
          },
          "Inside the third column, keep waiting. Past the last column, look for a fault. A half-plotted farm waits twice as long. For other sizes, use the [calculator](/calculator).",
        ],
      },
      {
        id: "no-rewards",
        heading: "Why are there no rewards?",
        body: [
          {
            steps: [
              "Check the node. Space Acres must say **Synced**. If the farm says “Waiting for node to sync”, it cannot win yet.",
              "Check the plot. Only plotted sectors can win, so “Initial plotting 10%” means a tenth of the chances.",
              "Check the reward address on [Subscan](https://autonomys.subscan.io). Rewards arrive on the consensus chain, not in an Auto EVM account. See [how rewards work](/learn/farming-rewards).",
              "Check the speed. A farmer has about 4 seconds to find and prove a solution. In Space Acres, hover over the icons beside the farm to see missed challenges and proving time. On the CLI, search the log for `Proving for solution skipped due to farming time limit`. It means a winning ticket was found too late.",
              "On the CLI, measure a slow farm with `./subspace-farmer benchmark prove <PATH_TO_FARM>`.",
            ],
          },
          "Hard drives are not supported, even with caching or RAID, because proving needs many fast random reads. The fix is an SSD.",
        ],
      },
      {
        id: "no-peers",
        heading: "Why does the node have no peers?",
        body: [
          "The documentation treats 40 or more peers as healthy. `Idle (0 peers)` in the log means no connection at all.",
          {
            steps: [
              "Allow the app through the firewall on your computer.",
              "Forward TCP ports 30333 and 30433 on the router to your computer. The CLI farmer also uses 30533.",
              "With the software running, test each port at [canyouseeme.org](https://canyouseeme.org). A port always shows as closed when the software is off.",
              "Compare the router’s WAN address with your public IP address. If they differ, your provider shares one address between customers (CGNAT). Ask for a public address, or use IPv6.",
              "Still at zero? Forwarding only helps others reach you. Your node must also be able to connect out. A maintainer’s advice in [one such case](https://github.com/autonomys/space-acres/issues/110) was to try another machine on the same network, then ask the internet provider about blocking.",
            ],
          },
          "Never open port 9944, the node’s control port (RPC), to the internet. If your whole home network drops out during sync, use a cable instead of Wi-Fi, and leave **Faster networking** off, because it adds load on the router.",
        ],
      },
      {
        id: "node-sync",
        heading: "Why will the node not sync?",
        body: [
          "A first sync takes from a few hours up to a day. If the block number stops moving:",
          {
            steps: [
              `Check the [peer count](${page}#no-peers) and the free space on the node’s drive. The node needs about 100 GiB.`,
              "Restart the node. The developers have seen downloads from the storage network [get stuck](https://github.com/autonomys/subspace/issues/2729) and finish within minutes after a restart.",
              `If the node has been off for more than a few days, or its database is damaged, a fresh sync can be quicker. **This deletes the node database**, so read [what you lose](${page}#wipe) first. In Space Acres, open the configuration, select **Migrate...** next to the node path, then **Reset and resync in place**. On the CLI, stop the node and run \`./subspace-node wipe <BASE_PATH>\`.`,
            ],
          },
          "Snap sync, the fast method, is already the default. The documentation also suggests `--sync warp`, but the current node rejects it with `Unsupported sync type: use full or snap`.",
        ],
      },
      {
        id: "slow-plotting",
        heading: "Why is plotting slow?",
        body: [
          "Plotting is the heavy part of farming. The documentation puts one sector (about 1 GB) at under two minutes on many modern CPUs and under five seconds on a fast GPU.",
          {
            list: [
              "**GPU not used:** since October 2026 the software plots through Vulkan on NVIDIA, AMD and Intel GPUs, on Windows and Linux. If GPU setup fails, Space Acres uses the CPU. Update the graphics driver and check the log. On the CLI, run `./subspace-farmer list-gpus`, then choose with `--gpus 0`. Older guides mention `--cuda-gpus`, which no longer exists.",
              "**CPU idle between sectors:** the farmer is waiting for data. Check your peers first. A strong router can handle higher `--out-connections` and `--pending-out-connections` values on the CLI farmer, or **Faster networking** in Space Acres.",
              "**Computer hot or unusable:** turn on **Reduce plotting CPU load** in the advanced settings. Plotting then starts on half the cores.",
              "**Progress seems frozen:** large farms can pause and resume without help. Restart the farmer if nothing changes. Finished sectors are kept.",
            ],
          },
        ],
      },
      {
        id: "error-messages",
        heading: "What does the error message mean?",
        body: [
          {
            table: {
              caption: "Common farming errors and fixes",
              head: ["Message", "Meaning", "Fix"],
              rows: [
                [
                  "`Failed to store piece in cache, there was no space`",
                  "The farm drive is full",
                  "Check that the right drive is mounted, then free space or reduce the farm size. A smaller farm loses the sectors that no longer fit.",
                ],
                [
                  "`Can't preallocate plot file, probably not enough space on disk`",
                  "The farm size is larger than the free space",
                  "Enter a smaller size, and check GB, GiB and TB",
                ],
                [
                  "`Address already in use`",
                  "Another program, such as a second node, uses the port",
                  "Close it, or change the port in the settings, router and firewall",
                ],
                [
                  "`Farm is likely already in use`",
                  "Another farmer has the folder open, or it is on a network drive",
                  "Close the other farmer and use a local SSD. Network drives (NFS) are [not supported](https://github.com/autonomys/subspace/issues/2582).",
                ],
                [
                  "`Genesis hash of farm … is different`",
                  "The farm was made on another network, such as a testnet",
                  "Connect it to the right network. It cannot be converted.",
                ],
                [
                  "`UnexpectedMetadataVersion(1)`",
                  "You went back to a version older than October 2026",
                  "Install the latest version again. The older one would need a full replot.",
                ],
                [
                  "No output at all on Windows",
                  "A Microsoft component is missing",
                  "Install the latest [Visual C++ Redistributable](https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist)",
                ],
              ],
            },
          },
          "After a crash or disk error, `./subspace-farmer scrub --dry-run <PATH_TO_FARM>` checks a farm without changing it. Without `--dry-run`, it repairs the farm by marking damaged sectors as expired, so they are plotted again.",
        ],
      },
      {
        id: "safe-to-ignore",
        heading: "Which warnings can you ignore?",
        body: [
          {
            list: [
              "`telemetry: ❌ Error while dialing`: only the statistics server is affected.",
              "`Proof of time chain reorg happened`: two valid blocks competed. It resolves itself.",
              "`Proof of time chain was extended from block import`: normal operation.",
              "`Error when syncing blocks from DSN … Not enough (127/128) pieces`: the node tries again on its own.",
            ],
          },
        ],
      },
      {
        id: "wipe",
        heading: "What do you lose if you wipe or delete data?",
        body: [
          "Wiping rarely fixes a farm, and an upgrade does not need it unless the release notes say so. AI3 already paid to your reward address is on the chain, so none of these steps touch it.",
          {
            table: {
              caption: "What each destructive step deletes",
              head: ["Step", "Deleted", "Cost to you"],
              rows: [
                [
                  "Reset the node in Space Acres",
                  "The node database",
                  "No wins until the node has synced again. Plots stay.",
                ],
                [
                  "`subspace-node wipe`",
                  "The `db`, `network` and `domains` folders",
                  "The same, and an archive node must sync all history again. **Operators also lose the signing key** kept in `domains`, so back up the `keystore` folder first.",
                ],
                [
                  "`subspace-farmer wipe`",
                  "The plot, its cache, metadata and farm identity",
                  "All plotting work. It cannot be undone.",
                ],
                [
                  "`docker compose down -v`",
                  "The Docker volumes of the node and the farmer",
                  "Both of the above",
                ],
              ],
            },
          },
        ],
      },
      {
        id: "get-help",
        heading: "Where can you get help?",
        body: [
          "Search the [Autonomys forum](https://forum.autonomys.xyz) or ask on the [Autonomys Discord](https://autonomys.xyz/discord). Include your version, operating system, farm size, peer count and logs. In Space Acres, choose **Show logs in file manager** from the menu. Nobody needs your recovery phrase to fix a farm, so never share it.",
        ],
      },
    ],
    sources: [
      {
        label: "Autonomys docs: common problems",
        url: "https://docs.autonomys.xyz/farming/common-problems",
      },
      {
        label: "Autonomys docs: connectivity issues",
        url: "https://docs.autonomys.xyz/network/connectivity-issues",
      },
      {
        label: "Autonomys docs: ports for Space Acres",
        url: "https://docs.autonomys.xyz/network/port-config/space-acres",
      },
      {
        label: "Autonomys docs: ports for the CLI",
        url: "https://docs.autonomys.xyz/network/port-config/cli",
      },
      {
        label: "Autonomys docs: CLI tips and tricks",
        url: "https://docs.autonomys.xyz/farming/cli/tips",
      },
      {
        label: "Autonomys docs: GPU plotter",
        url: "https://docs.autonomys.xyz/farming/guides/gpu-plotter",
      },
      sources.farmingDocs,
      sources.spaceAcres,
      {
        label: "Space Acres releases and release notes",
        url: "https://github.com/autonomys/space-acres/releases",
      },
      {
        label: "Autonomys node and farmer: source code and releases",
        url: "https://github.com/autonomys/subspace",
      },
      sources.chain,
    ],
  };
};
