# Website discoverability: AI3.info, second round

**Stack:** Next.js 16 (prerendered, revalidating)  **Data:** 110 weekly samples, now with supply, storage fee and staking  **Mode:** iterate

## Before and after
| | Before | After |
|---|---|---|
| Indexable pages | 15 | 25 |
| Guides | 6 | 12 |
| Glossary terms | 26 | 36 |
| Tools | 1 | 3 |
| Weekly on-chain series | 2 | 9 |

## Findings that no other page explains
- The storage fee was low in June and July 2026 because the formula left out about 558 million AI3 that had moved to Auto EVM. A runtime upgrade on 30 July 2026 changed that.
- Total supply is lower than genesis plus issued rewards. The difference is staking rewards that are owed but not created until withdrawal.
- The fee formula plans for 25 copies. The Academy says 50, and so did our space pledged guide until this round.

## How the facts were checked
- A test recomputes the storage fee from supply, space pledged and chain size for all 110 weeks.
- Reward amounts were compared with the events of recent blocks. RPC endpoints, explorers and token contracts were queried.
- Error messages in the troubleshooting guide were looked up in the farmer’s source at the release tag.
- External links were requested. Block explorers that refuse scripts were the only ones without a 200.

## Quality gate
- Each page owns one intent in `intents.json`, and `ledger.py check` reports no conflicts.
- No fiat prices, yields or profit estimates.

## How we will know it worked
- **Weeks:** 25 pages indexed in Search Console.
- **Months:** impressions for “AI3 supply”, “Auto EVM chain ID”, “AI3 staking” and “Autonomys farming no rewards”; links to the CSV and JSON files.
