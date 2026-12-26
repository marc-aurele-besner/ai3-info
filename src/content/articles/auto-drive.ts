import { ai3PerGb, formatAi3, latestEconomy } from "@/utils/economy";
import { formatDate, type Reading } from "@/utils/reading";
import { formatBytes } from "@/utils/storage";
import { sources } from "../sources";
import type { Article } from "../types";

const docs = "https://develop.autonomys.xyz";

export const autoDrive = (reading: Reading): Article => ({
  answer:
    "Sign in at [ai3.storage](https://ai3.storage/), drop a file on the page and Auto Drive writes it to the Autonomys chain. The first 20 MB each month are free. Uploads are public unless you encrypt them, and nobody can delete them from the network afterwards.",
  sections: [
    {
      id: "what-it-is",
      heading: "What is Auto Drive?",
      body: [
        "Auto Drive is a web app and API for storing files on the [Autonomys Network](/learn/autonomys-network). It cuts your file into parts, puts them into blockchain transactions and gives you a **CID**, an identifier calculated from the content. With the CID, anyone can fetch the file.",
        "You do not have to run a node or hold AI3 to use the free tier. Auto Drive is the gateway, and the network behind it stores the data.",
      ],
    },
    {
      id: "upload",
      heading: "How do you upload a file?",
      body: [
        {
          steps: [
            "Open [ai3.storage](https://ai3.storage/) and sign in with Google, Discord, GitHub or a wallet. Each method creates a separate account, and only Google accounts can buy more storage.",
            "Drag a file or folder onto the dashboard.",
            "Choose a password to encrypt it, or upload without encryption. You cannot add encryption to that upload later.",
            "Wait for the upload to finish, then save the CID somewhere safe.",
            "To share it, open the **⋮** menu next to the file, click **Share** and copy the download link.",
          ],
        },
        "Try a small file you would not mind seeing in public first.",
      ],
    },
    {
      id: "price",
      heading: "What is free, and what do you pay for?",
      body: [
        {
          table: {
            caption: "Ways to get Auto Drive upload credits",
            head: ["Option", "What you get", "What you need"],
            rows: [
              ["Free tier", "20 MB of uploads a month", "Any account"],
              [
                "Grant",
                "Extra credits for a project in development",
                "A request to the Autonomys team",
              ],
              [
                "Pay with AI3",
                "The amount you choose",
                "A Google account and AI3 on [Auto EVM](/learn/auto-evm)",
              ],
              [
                "Pay with USDC",
                "The amount you choose",
                "A Google account, USDC on Ethereum mainnet and some ETH for gas",
              ],
            ],
          },
        },
        "An account can hold up to 100 GB of purchased credits, and unused credits expire after 90 days. That limit applies to credits, not to files you have already stored. Buy close to the time you need them.",
        `The price follows the network’s storage fee plus a service fee, so it changes. The network fee alone was ${formatAi3(ai3PerGb(latestEconomy))} per GB on ${formatDate(latestEconomy.date)}. Estimate your own files with the [storage cost calculator](/storage-cost), then check the quote in Auto Drive, which holds its price for 10 minutes.`,
      ],
    },
    {
      id: "privacy",
      heading: "Who can see your files?",
      body: [
        "**Everyone, by default.** Auto Drive warns before you upload that content is visible, searchable and downloadable by anyone. Keeping the link to yourself does not make a file private.",
        "With a password, the file is encrypted on your device with AES-256-GCM before it is sent. The encrypted copy is still public, but it is unreadable without the password. Auto Drive cannot reset that password, so losing it means losing the file.",
        "Encryption covers the content. The name goes along as metadata, so avoid file names that give something away.",
      ],
    },
    {
      id: "permanence",
      heading: "What does permanent mean here?",
      body: [
        "Removing a file hides it from your dashboard and downloads. Its data stays on the network, and neither you nor Autonomys can erase it. Uploading a new version keeps the old one too, and uses credits again.",
        "Permanent describes how the network is built. It is not a contract: the Auto Drive terms do not guarantee uptime, durability or permanence, and they tell you to keep your own backups.",
      ],
    },
    {
      id: "developers",
      heading: "Which option fits developers?",
      body: [
        {
          table: {
            caption: "Ways to use Auto Drive from code or the command line",
            head: ["Tool", "Use it when"],
            rows: [
              [
                `[SDK](${docs}/sdk/auto-drive/overview_setup)`,
                "You write JavaScript or TypeScript. The package is `@autonomys/auto-drive`, and it can encrypt files.",
              ],
              [
                `[REST API](${docs}/sdk/auto-drive/api_reference)`,
                "You use any other language.",
              ],
              [
                `[S3 layer](${docs}/sdk/auto-drive/s3_layer)`,
                "Your app already talks to Amazon S3. Change the endpoint and credentials, and remove calls that create buckets.",
              ],
              [
                `[rclone](${docs}/auto_drive/rclone)`,
                "You want to copy or sync folders from a terminal. Version 1.76.0 and later lists Autonomys as a provider.",
              ],
              [
                `[Gateway](${docs}/sdk/auto-drive/gateway)`,
                "You only need to link to a stored file from a web page.",
              ],
            ],
          },
        },
        "Uploads need an API key, which you create in the **Developers** section of the dashboard. Downloads up to 100 MiB work without one. Larger ones need a key and use download credits.",
      ],
    },
    {
      id: "into-plots",
      heading: "How does a file end up on farmers’ disks?",
      body: [
        {
          steps: [
            "Auto Drive splits the file into parts of up to 64 KiB and sends them to the chain in transactions.",
            "Farmers include those transactions in blocks.",
            "Once a block is 100 blocks deep, it joins the archived history, which is cut into pieces with recovery data added.",
            "Farmers fill their disks with encoded copies of random pieces, yours among them.",
          ],
        },
        `Farmers must hold this history to win blocks, which is why they keep it. That method is called [proof of archival storage](/learn/proof-of-archival-storage). On ${formatDate(reading.asOf)}, farmers had pledged about ${formatBytes(reading.spacePledgedBytes)} for ${formatBytes(reading.blockchainSizeBytes)} of archived history, enough for roughly ${Math.round(reading.spacePledgedBytes / reading.blockchainSizeBytes).toLocaleString("en-US")} copies of each piece on average.`,
      ],
    },
    {
      id: "when-not",
      heading: "When should you not use Auto Drive?",
      body: [
        {
          list: [
            "**Personal data about other people.** You could not honour a later request to erase it.",
            "**Secrets, even encrypted ones.** The encrypted copy stays public for good, so a password that leaks years from now still opens it.",
            "**Files that change often.** Every saved version is stored and paid for again.",
            "**Temporary or very large files.** The fee buys permanent storage, which you do not need for a transfer or a cache.",
            "**Your only copy.** Keep a backup elsewhere.",
          ],
        },
        "It suits finished work that should stay public and unchanged: published research, open datasets, NFT media or release archives. To weigh other networks, see [Autonomys compared with Filecoin, Arweave and Chia](/learn/storage-networks).",
      ],
    },
  ],
  sources: [
    { label: "Autonomys developer docs: Auto Drive", url: `${docs}/auto_drive` },
    {
      label: "Autonomys developer docs: pay with AI3",
      url: `${docs}/auto_drive/pay_with_ai3`,
    },
    {
      label: "Autonomys developer docs: pay with USDC",
      url: `${docs}/auto_drive/pay_with_usdc`,
    },
    {
      label: "Autonomys developer docs: rclone, deletes and versions",
      url: `${docs}/auto_drive/rclone`,
    },
    {
      label: "Autonomys developer docs: file encryption",
      url: `${docs}/sdk/auto-drive/encryption`,
    },
    {
      label: "Auto Drive terms of use",
      url: "https://www.autonomys.xyz/auto-drive-terms-of-use",
    },
    {
      label: "Auto Drive source code",
      url: "https://github.com/autonomys/auto-drive",
    },
    sources.archiving,
    sources.chain,
  ],
});
