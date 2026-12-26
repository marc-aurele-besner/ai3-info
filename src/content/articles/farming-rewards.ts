import { TARGET_BLOCK_SECONDS } from "@/constants/protocol";
import { latestEconomy, mainnetEconomy, toAi3 } from "@/utils/economy";
import { formatDate, type Reading } from "@/utils/reading";
import { sources } from "../sources";
import type { Article } from "../types";

// rewards.proposerSubsidyPoints of Mainnet, read on 26 December 2026.
// rewards.voterSubsidyPoints holds the same values.
const schedule = [
  { block: 213697, ai3: 0.454545454545455 },
  { block: 10725697, ai3: 0.423672207997007 },
  { block: 26493697, ai3: 0.333635878252228 },
  { block: 42261697, ai3: 0.262825353875519 },
  { block: 58029697, ai3: 0.207116053874914 },
  { block: 73797697, ai3: 0.16327226287783 },
  { block: 94821697, ai3: 0.118963574070561 },
  { block: 121101697, ai3: 0.0801532458466422 },
  { block: 150009697, ai3: 0.0519715229981312 },
  { block: 184173697, ai3: 0.0311927144953599 },
  { block: 220965697, ai3: 0.0180331146984273 },
];

/** rewards.proposerTaxOnVotes: the block producer’s cut of each vote reward. */
const VOTE_TAX = 0.1;
const EXPECTED_VOTES = 9;
/** Bytes per block open to normal transactions (system.blockLength). */
const NORMAL_BLOCK_BYTES = 3_932_160;
const BLOCKS_PER_YEAR = (365 * 86400) / TARGET_BLOCK_SECONDS;

/** Scheduled AI3 per win, as pallet-rewards interpolates it between points. */
function scheduledReward(block: number): number {
  const next = schedule.findIndex((point) => point.block > block);
  if (next === 0) return 0;
  if (next === -1) return schedule[schedule.length - 1].ai3;
  const [from, to] = [schedule[next - 1], schedule[next]];
  return (
    from.ai3 -
    ((from.ai3 - to.ai3) * (block - from.block)) / (to.block - from.block)
  );
}

/** Past blocks are placed between weekly samples, future ones at 6 seconds each. */
function blockDate(block: number, reading: Reading): string {
  const next = mainnetEconomy.findIndex((sample) => sample.block >= block);
  if (next > 0) {
    const [from, to] = [mainnetEconomy[next - 1], mainnetEconomy[next]];
    const [start, end] = [Date.parse(from.date), Date.parse(to.date)];
    const progress = (block - from.block) / (to.block - from.block);
    return new Date(start + (end - start) * progress).toISOString();
  }
  return new Date(
    Date.parse(reading.asOf) +
      (block - reading.blockHeight) * TARGET_BLOCK_SECONDS * 1000,
  ).toISOString();
}

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const amount = (ai3: number) => `${ai3.toFixed(4)} AI3`;
const count = (value: number) => value.toLocaleString("en-US");

const palletRewards = {
  label: "Subspace source code: pallet-rewards",
  url: "https://github.com/autonomys/subspace/blob/main/crates/pallet-rewards/src/lib.rs",
};
const palletFees = {
  label: "Subspace source code: pallet-transaction-fees",
  url: "https://github.com/autonomys/subspace/blob/main/crates/pallet-transaction-fees/src/lib.rs",
};

export const farmingRewards = (reading: Reading): Article => {
  const now = scheduledReward(reading.blockHeight);
  const vote = now * (1 - VOTE_TAX);
  const tax = now * VOTE_TAX;
  const start = schedule[0];
  const yearDrop =
    (1 - scheduledReward(reading.blockHeight + BLOCKS_PER_YEAR) / now) * 100;
  const fullBlockFee = toAi3(latestEconomy.byteFee) * NORMAL_BLOCK_BYTES;
  const before = mainnetEconomy.filter(({ block }) => block < start.block).at(-1)!;
  const after = mainnetEconomy.find(({ block }) => block >= start.block)!;

  return {
    answer: `Farmers earn newly issued AI3 in two ways: by producing a block or by casting a winning vote. At block ${count(reading.blockHeight)} (${formatDate(reading.asOf)}), a vote pays the voter ${amount(vote)}. A block pays up to ${amount(now)}, plus ${amount(tax)} for each vote it includes. Both amounts fall slowly on a fixed schedule.`,
    sections: [
      {
        id: "block-and-vote",
        heading: "What is the difference between a block and a vote reward?",
        body: [
          `One farmer produces each block. Solutions that came close to winning the block can be included in it as votes. The protocol aims for ${EXPECTED_VOTES} votes per block on average, but the number varies from block to block.`,
          {
            table: {
              caption: `Rewards at block ${count(reading.blockHeight)}`,
              head: ["", "Vote", "Block"],
              rows: [
                ["Scheduled amount", amount(now), amount(now)],
                [
                  "10% tax on votes",
                  `Minus ${amount(tax)}`,
                  `Plus ${amount(tax)} per vote`,
                ],
                ["Reduction for used block space", "None", "Yes"],
                ["Transaction fees", "None", "All fees in the block"],
                [
                  "What the farmer receives",
                  amount(vote),
                  `Up to ${amount(now + EXPECTED_VOTES * tax)} with ${EXPECTED_VOTES} votes, before fees`,
                ],
              ],
            },
          },
          "The tax does not create or destroy AI3. It moves a tenth of each vote reward from the voter to the farmer who put the vote in a block.",
        ],
      },
      {
        id: "schedule",
        heading: "What is the AI3 reward schedule?",
        body: [
          `The chain stores ${schedule.length} points, each with a block height and an amount. Between two points the reward falls in a straight line, a little with every block. At 6 seconds per block, it will be about ${yearDrop.toFixed(0)}% lower a year from this reading.`,
          {
            table: {
              caption: "On-chain reward schedule for blocks and votes",
              head: [
                "Block",
                "Estimated date",
                "Scheduled per win",
                "Vote, after tax",
              ],
              rows: schedule.map(({ block, ai3 }) => [
                count(block),
                monthYear(blockDate(block, reading)),
                amount(ai3),
                amount(ai3 * (1 - VOTE_TAX)),
              ]),
            },
          },
          "Future dates assume exactly 6 seconds per block. [Mainnet blocks take slightly longer on average](/learn/block-time), so the later points should arrive after the dates shown. A runtime decision could also change the schedule.",
          "After the last point the amount stops falling. Rewards continue until the 350 million AI3 set aside for them runs out. The [supply page](/supply) shows how much is left.",
        ],
      },
      {
        id: "block-space",
        heading: "Why is a block reward often lower than the schedule?",
        body: [
          "The block reward shrinks when people use more block space. The chain keeps a moving average of how full blocks are, weighted over about 100 blocks (10 minutes). If the average is 4% of the 3.93 MB open to normal transactions, the scheduled block amount drops by 4%. Vote rewards are not affected.",
          `This works as long as the storage fee for a full block is higher than the scheduled reward. On ${formatDate(latestEconomy.date)} a full block would have cost about ${fullBlockFee.toFixed(1)} AI3 in storage fees, far above it. If fees were lower than the reward, the reduction would be smaller.`,
          "In return, the block producer collects the fees of every transaction in the block, including the storage fees for its data. Voters get no share of them. See [what storage costs](/storage-cost).",
        ],
      },
      {
        id: "start",
        heading: "When did farming rewards start?",
        body: [
          `At block ${count(start.block)}, on ${formatDate(blockDate(start.block, reading))}, about two weeks after mainnet launched. Farmers produced earlier blocks without rewards. Our weekly data agrees: the reserve was still full at block ${count(before.block)} and had started to shrink by block ${count(after.block)}.`,
        ],
      },
      {
        id: "odds",
        heading: "How often will you win?",
        body: [
          "Each win is a random draw, so nobody can know when the next one comes. Your average depends on your share of all [space pledged](/learn/space-pledged): twice the space gives twice the chances. A small farm can wait far longer than its average, then win twice in a day.",
          "Enter your disk space in the [farming calculator](/calculator) to see your average time between wins. Your share shrinks when other farmers add space, so check it again from time to time.",
        ],
      },
      {
        id: "check",
        heading: "How can you check a reward yourself?",
        body: [
          "Open a recent block in the [Subscan explorer](https://autonomys.subscan.io/) and look at its events. `rewards.VoteReward` shows what a voter received after tax. `rewards.BlockReward` shows the producer’s reward with the vote tax included, and `transactionFees.BlockFees` shows the fees.",
          "Rewards go to the address you set in your farmer. If none arrive after a long wait, work through [common farming problems](/learn/farming-problems).",
        ],
      },
    ],
    sources: [palletRewards, palletFees, sources.rewards, sources.chain],
  };
};
