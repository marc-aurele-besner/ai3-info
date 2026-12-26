import { sources } from "../sources";
import type { Article } from "../types";

export const wallets = (): Article => ({
  answer:
    "To farm or stake AI3 you need an address that starts with `su`, from a Substrate wallet such as SubWallet or Talisman. To use apps on Auto EVM you need an address that starts with `0x`, from an Ethereum wallet such as MetaMask. SubWallet and Talisman can hold both.",
  sections: [
    {
      id: "which-one",
      heading: "Which address do you need?",
      body: [
        {
          table: {
            caption: "Address and wallet for each task",
            head: ["I want to…", "Address", "Wallets that fit"],
            rows: [
              [
                "[Farm AI3](/learn/farming)",
                "`su…`",
                "SubWallet, Talisman, Polkadot.js, FoxWallet",
              ],
              [
                "[Stake AI3](/staking)",
                "`su…`",
                "SubWallet, Talisman, Polkadot.js",
              ],
              [
                "Use an app on [Auto EVM](/learn/auto-evm)",
                "`0x…`",
                "MetaMask, SubWallet, Talisman",
              ],
              [
                "Buy [Auto Drive](/learn/auto-drive) credits with AI3",
                "`0x…`",
                "MetaMask or another Ethereum wallet",
              ],
              [
                "Bridge AI3 to Ethereum or BNB Chain",
                "`0x…`",
                "MetaMask or another Ethereum wallet",
              ],
              [
                "Receive AI3 from someone",
                "Ask which chain they send on",
                "`su…` for the consensus chain, `0x…` for Auto EVM",
              ],
            ],
          },
        },
      ],
    },
    {
      id: "two-types",
      heading: "Why does AI3 have two address types?",
      body: [
        "Autonomys has two places to hold AI3, and each one uses its own address format.",
        {
          list: [
            "**Consensus chain, `su…`.** Farming rewards and stakes live here. The address uses the Substrate format, called SS58, with the Autonomys network number 6094. That number is what makes it start with `su`.",
            "**Auto EVM, `0x…`.** Smart contracts live here. The address has the same format as on Ethereum, so your existing MetaMask address works once you [add the network](/learn/auto-evm).",
          ],
        },
        "The two balances are separate. To move AI3 from one to the other you need a cross-domain transfer, which has a minimum of 1 AI3. It takes about 10 minutes towards Auto EVM and a day or more on the way back. See [how to move AI3](/learn/auto-evm).",
      ],
    },
    {
      id: "compare",
      heading: "Which wallets support AI3?",
      body: [
        {
          table: {
            caption: "Wallets covered by the Autonomys docs",
            head: ["Wallet", "Addresses", "Where it runs", "Good to know"],
            rows: [
              [
                "[SubWallet](https://www.subwallet.app)",
                "`su…` and `0x…`",
                "Browser, Android, iOS",
                "Supports Autonomys Mainnet without setup. Select the AI3 token to copy your address.",
              ],
              [
                "[Talisman](https://talisman.xyz)",
                "`su…` and `0x…`",
                "Browser",
                "Choose “Polkadot / Substrate” for a `su…` account. You may need to add Auto EVM by hand.",
              ],
              [
                "[Polkadot.js](https://polkadot.js.org/extension/)",
                "`su…`",
                "Browser",
                "A basic wallet. It shows a `5…` address until you select Autonomys mainnet.",
              ],
              [
                "[FoxWallet](https://foxwallet.com)",
                "`su…`",
                "Phone only for Autonomys",
                "The browser extension did not support Autonomys when the docs were written.",
              ],
              [
                "[MetaMask](https://metamask.io)",
                "`0x…`",
                "Browser and phone",
                "Works on Auto EVM only. It cannot stake AI3 or receive farming rewards.",
              ],
            ],
          },
        },
        "For a first wallet, SubWallet needs the least setup and can hold both address types. The Autonomys docs say hardware wallets have no official AI3 support yet. All of these wallets are made by other companies, so download them from their own websites.",
      ],
    },
    {
      id: "starts-with-5",
      heading: "Why does my address start with 5?",
      body: [
        "It is probably the right account in a different spelling. A Substrate wallet can write the same public key for many networks, and each network has its own prefix. The generic prefix gives `5…`, Autonomys gives `su…`. This public test account shows both:",
        {
          table: {
            caption: "One key, two spellings (test account, do not send funds)",
            head: ["Format", "Address"],
            rows: [
              [
                "Generic Substrate",
                "`5GrwvaEF5zXb26Fz9rcQpDWS57CtERHpNehXCPcNoHGKutQY`",
              ],
              [
                "Autonomys",
                "`sufsKsx4kZ26i7bJXc1TFguysVzjkzsDtE2VDiCEBY2WjyGAj`",
              ],
            ],
          },
        },
        "Nothing moves when the spelling changes, and the same recovery phrase controls both. In Polkadot.js, open the account menu and change “Allow use on any chain” to “Autonomys mainnet”. If that option is missing, follow the [metadata steps in the docs](https://docs.autonomys.xyz/wallets/polkadot).",
        "An address that starts with `st` comes from an older testnet. You can convert it to `su` at [ss58.org](https://ss58.org).",
      ],
    },
    {
      id: "check",
      heading: "How do you check that an address is right?",
      body: [
        {
          steps: [
            "Look at the start and the length. An Autonomys address begins with `su` and has 49 characters. An Auto EVM address begins with `0x` and has 42.",
            "Copy and paste, then compare the first and last six characters with the original. Never type an address by hand.",
            "Look it up: `su…` on [Subscan](https://autonomys.subscan.io/), `0x…` on the [Auto EVM explorer](https://explorer.auto-evm.mainnet.autonomys.xyz/). A new address can be valid and still show no activity.",
            "Send a small amount first and wait for it to arrive.",
          ],
        },
        "A `su…` address contains a checksum, so wallets can reject most typing mistakes. That does not help if you paste a valid address that belongs to somebody else. The docs warn that cross-domain transfers cannot be reversed.",
      ],
    },
    {
      id: "minimum-balance",
      heading: "Is there a minimum balance?",
      body: [
        "Yes, a tiny one, called the existential deposit. It is 0.00001 AI3 on the consensus chain and 0.000001 AI3 on Auto EVM. An account that falls below it is removed from the chain’s records.",
        "In practice, leave a little more than that in the account so you can always pay a fee.",
      ],
    },
    {
      id: "recovery-phrase",
      heading: "How do you keep your recovery phrase safe?",
      body: [
        "The recovery phrase is the 12 or 24 words your wallet shows when you create it. Anyone who has it can take your AI3, and nobody can restore it for you.",
        {
          list: [
            "Write it on paper or metal and keep it offline. Do not save it as a photo, in email or in cloud storage.",
            "Never give it to anyone. People who offer support in a private message and ask for it are scammers.",
            "Farming software needs only your public address. If a farming app asks for your phrase, stop.",
          ],
        },
      ],
    },
  ],
  sources: [
    {
      label: "Autonomys docs: wallets",
      url: "https://docs.autonomys.xyz/wallets",
    },
    {
      label: "Autonomys docs: staking portal",
      url: "https://docs.autonomys.xyz/staking/staking-portal",
    },
    {
      label: "Autonomys docs: transfer with Subspace Tools",
      url: "https://docs.autonomys.xyz/xdm/subspace-tools",
    },
    {
      label: "Autonomys docs: security guide",
      url: "https://docs.autonomys.xyz/learn/security",
    },
    sources.spaceAcres,
    sources.chronos,
    {
      label: "Polkadot developer docs: accounts and address formats",
      url: "https://developers.polkadot.com/reference/parachains/accounts/",
    },
    {
      label: "SS58 registry of network prefixes",
      url: "https://github.com/paritytech/ss58-registry",
    },
    sources.chain,
  ],
});
