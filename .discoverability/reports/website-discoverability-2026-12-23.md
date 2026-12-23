# Website discoverability: AI3.info

**Stack:** Next.js 16 (prerendered, revalidating)  **Data:** 3 readings for 2 active networks, 110 weekly samples  **Mode:** run

## Before and after
| | Before | After |
|---|---|---|
| Indexable pages | 3, one without data | 15 |
| Page content visible without JavaScript | No (skeleton) | Yes |
| Questions answered with sources | 0 | 6 guides, 26 glossary terms |
| Original data published | Latest reading only | 25 months, weekly, as chart, CSV and JSON |

## How the facts were checked
- Protocol constants were read from Mainnet and Chronos on 2026-12-23.
- The space pledged formula was reproduced by hand and matches the live reading (5.72 PB). A test covers it.
- Launch and transfer dates match the timestamps of blocks 1 and 3,585,226.
- Hardware, operating system and setup details come from docs.autonomys.xyz.

## Quality gate
- Each page owns one intent in `intents.json`.
- Titles, descriptions and H1s are unique, and every page has inbound links. The test suite checks this.
- The calculator gives time between wins, never AI3 amounts or profit.

## How we will know it worked
- **Weeks:** 15 pages indexed in Search Console, and Taurus dropped.
- **Months:** impressions for “space pledged”, “farm AI3” and “proof of archival storage”; visits from chatgpt.com, perplexity.ai and claude.ai; links to `/history`.
