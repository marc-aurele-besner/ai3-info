import { sources } from "../sources";
import type { Article } from "../types";

// Settings checked on 26 December 2026: eth_chainId on both RPC URLs, a GET on
// both explorers, and symbol() on every token contract below.
export const autoEvm = (): Article => ({
  answer:
    "Add Auto EVM to MetaMask with chain ID 870, RPC URL `https://auto-evm.mainnet.autonomys.xyz/ws` and currency symbol AI3. Then move AI3 over from the consensus chain with a cross-domain transfer, which takes about 10 minutes. The way back takes a day or more.",
  sections: [
    {
      id: "network-settings",
      heading: "What are the Auto EVM network settings?",
      body: [
        "Auto EVM is the smart contract chain of the Autonomys Network. It runs Ethereum contracts, uses `0x…` addresses and charges gas in AI3. Copy these values into any Ethereum wallet:",
        {
          table: {
            caption: "Auto EVM settings, checked on 26 December 2026",
            head: ["Setting", "Mainnet", "Chronos testnet"],
            rows: [
              ["Network name", "Autonomys EVM", "Autonomys EVM (Chronos)"],
              ["Chain ID", "`870`", "`8700`"],
              [
                "RPC URL",
                "`https://auto-evm.mainnet.autonomys.xyz/ws`",
                "`https://auto-evm.chronos.autonomys.xyz/ws`",
              ],
              ["Currency symbol", "AI3", "tAI3"],
              [
                "Block explorer",
                "[explorer.auto-evm.mainnet.autonomys.xyz](https://explorer.auto-evm.mainnet.autonomys.xyz/)",
                "[explorer.auto-evm.chronos.autonomys.xyz](https://explorer.auto-evm.chronos.autonomys.xyz/)",
              ],
            ],
          },
        },
        "The network name is only a label, so you can pick your own. The `/ws` ending belongs in the URL even though it starts with `https`. Some guides list chain ID 490000 for the testnet. That number belonged to Taurus, a testnet that has been retired.",
      ],
    },
    {
      id: "metamask",
      heading: "How do you add Auto EVM to MetaMask?",
      body: [
        {
          steps: [
            "Open the network list in MetaMask and choose to add a network manually.",
            "Enter the name, RPC URL, chain ID, symbol and explorer from the table above, then save.",
            "Switch to the new network. Your address stays the same as on Ethereum.",
          ],
        },
        "To skip the typing, open the [Subspace Tools wrap page](https://subspace.tools/wrap/) and use its “Add network” button. If MetaMask reports a different chain ID, check the URL: the mainnet RPC answers 870.",
      ],
    },
    {
      id: "move-ai3",
      heading: "How do you move AI3 to Auto EVM?",
      body: [
        "AI3 lives on two chains. Farming rewards and staking use the consensus chain, while apps use Auto EVM. A **cross-domain transfer**, or XDM, moves AI3 between them. The Autonomys docs recommend the Subspace Tools sender:",
        {
          steps: [
            "Open [subspace.tools/xdm/send](https://subspace.tools/xdm/send) and select Mainnet, then “Consensus to Auto EVM”.",
            "Connect the wallet that holds your AI3 on the consensus chain: SubWallet, Talisman or Polkadot.js.",
            "Paste the `0x…` address that should receive the AI3, and enter at least 1 AI3, the minimum.",
            "Check the address again, because a transfer cannot be reversed. Then confirm and sign.",
            "Follow the progress on the status page that opens.",
          ],
        },
        "To go back, choose “Auto EVM to Consensus”, connect MetaMask, and paste your `su…` address. If you are unsure which address is which, read [wallets and addresses](/learn/wallets).",
        {
          table: {
            caption: "How long a cross-domain transfer takes",
            head: ["Direction", "Wait", "Time in the docs"],
            rows: [
              [
                "Consensus chain to Auto EVM",
                "100 blocks",
                "About 10 minutes",
              ],
              [
                "Auto EVM to consensus chain",
                "14,400 Auto EVM blocks",
                "About 1 day",
              ],
            ],
          },
        },
        "Plan for more than a day on the way back. Auto EVM does not produce a block for every consensus block: the 14,400 blocks before our check on 26 December 2026 took 31 hours. The wait gives the network time to challenge a false result.",
        "Keep a little AI3 on the sending side for the fee. A cross-domain transfer is charged at five times the normal weight because it also pays for the work on the other chain.",
      ],
    },
    {
      id: "wai3",
      heading: "What is WAI3?",
      body: [
        "Native AI3 on Auto EVM works like ETH on Ethereum: it pays gas, but it is not an ERC-20 token. Many contracts, such as decentralized exchanges, only accept ERC-20 tokens. WAI3 is the ERC-20 version, always exchanged 1:1 with AI3.",
        "Wrap or unwrap at [subspace.tools/wrap](https://subspace.tools/wrap/). You pay only gas. Do not wrap everything, because unwrapping also needs native AI3 for gas. The mainnet contract is `0x7ba06C7374566c68495f7e4690093521F6B991bb`.",
      ],
    },
    {
      id: "bridge",
      heading: "How do you bridge AI3 to Ethereum, BNB Chain or Solana?",
      body: [
        "Use the [official Autonomys bridge](https://bridge.mainnet.autonomys.xyz/). It starts from Auto EVM, so AI3 on the consensus chain needs a cross-domain transfer first. Going the other way, you pay the fee in ETH, BNB or SOL.",
        "Import the token by its contract address to see it in your wallet, and compare every character. A token with the right name can still be a fake.",
        {
          table: {
            caption: "Bridged AI3 on other networks",
            head: ["Network", "Symbol", "Contract address"],
            rows: [
              [
                "Ethereum",
                "WAI3",
                "[0x363FCa95F23E10C76ef793D62d92d39e89d83AC1](https://etherscan.io/address/0x363FCa95F23E10C76ef793D62d92d39e89d83AC1)",
              ],
              [
                "BNB Chain",
                "AI3",
                "[0x220375118d0600a8fce7bf1aad5fcf2ae6ed069b](https://bscscan.com/token/0x220375118d0600a8fce7bf1aad5fcf2ae6ed069b)",
              ],
              [
                "Solana",
                "AI3",
                "[veS2vDmcRY1Bd1zsC1TLiG85rXSwz119UCZAvNZBt7n](https://solscan.io/token/veS2vDmcRY1Bd1zsC1TLiG85rXSwz119UCZAvNZBt7n)",
              ],
            ],
          },
        },
      ],
    },
    {
      id: "differences",
      heading: "How does Auto EVM differ from Ethereum?",
      body: [
        {
          list: [
            "**Minimum balance.** An account needs at least 0.000001 AI3, called the existential deposit. Accounts that fall below it are removed. A contract that holds AI3 cannot be emptied completely.",
            "**Storage fee.** A transaction that changes state pays gas plus a fee for storing its data on the consensus chain. The fee grows with the size of the call data, and the explorer does not show it separately.",
            "**Gas estimates.** `eth_estimateGas` may miss part of the storage fee. If a transaction fails, raise the gas limit.",
            "**No tips.** The docs advise against adding a tip to speed up a transaction. It can lead to paying some fees twice.",
          ],
        },
        "**For Solidity developers:** the docs list Istanbul and London as the supported EVM versions, so `london` is the safe compiler setting. The mainnet node already runs newer instructions: `PUSH0`, `MCOPY` and `TLOAD` all worked in our read-only test on 26 December 2026. Test on Chronos before you rely on them. The [developer page](/developers) covers reading network data.",
      ],
    },
  ],
  sources: [
    {
      label: "Autonomys developer docs: Auto EVM",
      url: "https://develop.autonomys.xyz/evm/introduction",
    },
    {
      label: "Autonomys developer docs: balances and fees on Auto EVM",
      url: "https://develop.autonomys.xyz/evm/transaction_fees",
    },
    {
      label: "Autonomys docs: transfer with Subspace Tools",
      url: "https://docs.autonomys.xyz/xdm/subspace-tools",
    },
    {
      label: "Autonomys docs: cross-domain messaging, timing and fees",
      url: "https://docs.autonomys.xyz/xdm/substrate-portal",
    },
    {
      label: "Autonomys docs: wrap and unwrap AI3",
      url: "https://docs.autonomys.xyz/wrap",
    },
    {
      label: "Autonomys docs: bridge",
      url: "https://docs.autonomys.xyz/bridge",
    },
    sources.sdk,
  ],
});
