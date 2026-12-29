# Monetization plan: AI3.info

28 December 2026. A proposal. Every feature has its own task on the project board. Nothing here is built, and prices are starting points to test.

## Recommendation

1. **Keep everything that is public today free**, and say so permanently.
2. **Sell monitoring, not data.** People would pay to learn that a farm or a single disk stopped winning while they are away, and to understand why their rewards changed.
3. **Launch the alerts free, and fund them with a grant.** Add payments only when the checks in [When to charge](#when-to-charge) pass.

The reason for the third point is market size. All farming rewards on Mainnet are worth about $4,900 a month at today's price, and about 28 reward addresses hold nearly all the space. In our base scenario, subscriptions bring in about $56 a month against $35 of running costs. They can cover the site's costs, but not pay for its development.

## Who could pay

We read these numbers from Mainnet on 28 December 2026, with AI3 at $0.00243 ([CoinGecko](https://www.coingecko.com/en/coins/autonomys-network)).

| Measure | Value |
|---|---|
| Rewards issued to all farmers | about 65,800 AI3 a day, or $4,900 a month |
| Gross reward per TB pledged | about $0.76 a month, before power and hardware |
| Reward addresses seen in a one-week sample | 62 |
| … with an estimated 10 TB or more | 28, holding 98% of the space |
| … with 50 TB or more | 16, holding 94% |
| … with 250 TB or more | 5, holding 74% |
| Accounts staking | 302, with about $109,000 in total and $33 at the median |
| … with $500 or more staked | 46 |

What a farm can afford follows from its gross reward:

| Farm size | Gross per month | $3 a month as a share of it |
|---|---|---|
| 10 TB | $7.60 | 39% |
| 50 TB | $38 | 8% |
| 100 TB | $76 | 4% |
| 500 TB | $382 | 1% |

A 10 TB farm should not pay us, so the free plan has to serve it well. Paid plans make sense from about 50 TB, or for stakers with a meaningful balance.

**How we estimated this.** We read the reward events of 1,200 blocks spread evenly over the last seven days: 13,094 wins. An address's share of wins, times the 6,362 TB pledged on 21 December, gives its size. One person can use several addresses, and several people can share one. Farms well below 1 TB can be missing from the sample. The reward total comes from `src/data/mainnet-economy.json`, 14 to 21 December.

## Features people would pay for

An alert says that something happened. A report explains why, and what to check. People pay for the second part, so the plan has both.

**What the chain lets us see.** Every farming vote contains the reward address, the public key of the farm that won, the sector number and the age of the plot. Each farm folder has its own key, so for most farmers we can follow single disks without installing anything. In a sample of 11,741 votes on 28 December 2026 we found 6,777 farm keys behind 61 addresses. The exception is a few large addresses with thousands of keys and about one win each. For those, only the total is useful.

"Paid" below means Farmer and up. Safety alerts are always free.

### Farm alerts

| Alert | What it tells you | Plan |
|---|---|---|
| Farm stopped winning | No wins for far longer than chance explains | Free every 6 hours, paid every 5 minutes |
| One disk stopped | Which farm went quiet, while the others still win | Paid |
| Winning less than it should | A drop of about 20% in a day at 10 TB, or 25% in a week at 1 TB | Paid |
| Rewards go to a different address | Settings changed, or the machine was compromised | Free |
| Recovered | How long it was down, and the AI3 it probably missed | Paid |
| First win | A new farm works, or has been silent too long for its size | Free |
| Network share changed | Whether your farm shrank or the network grew | Paid |

### Staking, wallet and network alerts

| Alert | What it tells you | Plan |
|---|---|---|
| Withdrawal ready to claim | The lock is over and the second transaction is due | Free |
| Operator offline, deactivated or slashed | What it means for your stake | Free |
| Operator changed its terms | Old and new tax or minimum stake, or a large loss of stake | Paid |
| Wallet movement | Money in or out, above an amount you set | Paid |
| Transfer between chains | Started, arrived or failed | Paid |
| Storage fee target | Uploading now costs what you wanted to pay | Paid |
| Large network change | Space, fee or stake moved 15% in a week | Free |
| Runtime upgrade or network stall | Whether you need to act | Free |
| Governance vote | A referendum started or ended | Free |

The 15% default matters. Space pledged moved more than 5% in 30 of the last 52 weeks, so a lower limit would send noise. It moved more than 15% in 11 of them.

### Reports and insights

| Report | The question it answers | Plan |
|---|---|---|
| Farm dashboard | Is my farm healthy right now? | Free for 7 days of data, paid for more |
| Bad luck or a real problem | Should I wait, or start looking for a fault? | Free for 7 days of data, paid for more |
| Disk health table | Which disk is the weakest? | Paid |
| Why rewards changed | How much came from network size, farm size, downtime, luck, the reward schedule and price? | Paid |
| Weekly farm report | What happened, and is there one thing to check? | Free summary, paid in full |
| Monthly PDF | What can I keep, or show a partner? | Paid |
| Comparison with farms of similar size | Am I getting as much per TB as others? | Paid |
| Past profit with your own costs | Did I earn more than my power bill? | Paid |
| Reward export | What do I give my bookkeeper? | Paid |
| Staking results | What did my stake really earn after tax? | Paid |
| Operators compared | How has each operator performed? | Free |
| Who farms the network | How many farms are there, and how concentrated are they? | Free |
| Weekly network report | What changed on Autonomys this week? | Free |
| Yearly recap | A picture of my year to share | Free |

The free network reports have a second job: they bring visitors, and show what the paid reports can do. All reports describe the past. None predicts income.

### For large farms and for products

| Feature | Plan |
|---|---|
| Groups by site or client, combined reports, uptime per farm | Fleet and up |
| Webhooks, quiet hours, passing an alert to a second person | Fleet and up |
| Private read-only page for a client | Fleet and up |
| Stored API with keys | Fleet and up |
| White-label 3D embed | Team |
| Live badge and small chart to embed | Free |

### Why the farm alerts come first

They need no software on the farmer's machine and no wallet connection, only a public reward address. Space Acres has desktop notifications, but they cannot help when that computer is off. The chain pays about 154,000 wins a day, so 1 TB wins about once an hour. A long silence is then strong evidence of a fault:

| Farm size | Average time between wins | Silence that triggers an alert |
|---|---|---|
| 1 TB | 1 hour | about 11 hours |
| 10 TB | 6 minutes | about 70 minutes |
| 100 TB | 36 seconds | about 7 minutes |

The trigger is 11.5 times the average gap. By chance alone, a gap that long follows about 1 win in 100,000. A 100 TB farm wins often enough to see one every month or two, so give large farms a minimum wait of 15 minutes. The alert cannot name the cause, and replotting also lowers wins, so the message should say "no wins for 70 minutes", not "your farm is down".

## Plans

| | **Free** | **Farmer** | **Fleet** | **Team** |
|---|---|---|---|---|
| Price, billed yearly | $0 | **$36** ($3 a month) | **$144** ($12 a month) | **$490** (about $41 a month) |
| Price, billed monthly | $0 | $4 | $15 | $49 |
| For | Everyone, farms under 50 TB | One serious farm, or a staker | 50 TB or more, several farms | Products built on the data |
| Every current page, model, calculator and download | Yes | Yes | Yes | Yes |
| Current live API, without a key | Yes | Yes | Yes | Yes |
| Watched addresses | 1 | 5 | 50 | 50 |
| Safety, network and governance alerts | Yes | Yes | Yes | Yes |
| Farm stopped winning | Checked every 6 hours | Every 5 minutes | Every 5 minutes | Every 5 minutes |
| Disk, performance, wallet, fee and operator alerts | No | Yes | Yes | Yes |
| Alert channels | Email | Email, Telegram, Discord | Same, plus webhooks | Same, plus webhooks |
| Dashboard and luck check | Last 7 days | 1 year | Full history | Full history |
| Weekly report | Summary | Full | Full, combined across farms | Full, combined across farms |
| Disk health, reasons for change, comparison, past profit | No | Yes | Yes | Yes |
| Monthly PDF, reward export, staking results | No | Yes | Yes, combined | Yes, combined |
| Groups, second contact, client page, uptime | No | No | Yes | Yes |
| Stored API | No | No | 10,000 calls a month | 250,000 calls a month, commercial use |
| 3D embed | With our name and link | With our name and link | With our name and link | Your own colors, no branding |
| Support | GitHub issues | Email | Email | Email, reply in 2 working days |

**Ecosystem sponsor: from $300 a month, or a grant.** For the Subspace Foundation or a project on Autonomys. It pays for free alerts for all farmers and a credited place on the About page. Sponsors get no influence over the numbers or guides.

### Why these prices

- **Farmer** costs 8% of a 50 TB farm's gross reward. Yearly billing is the default, because the fixed card fee takes a large part of a $4 charge.
- **Fleet** at $12 is about 16% of the gross at 100 TB and 3% at 500 TB. Its natural buyers are the nine addresses at 100 TB or more.
- **Team** matches the cheapest paid plans of larger data services: [Etherscan](https://etherscan.io/apis) Lite is $49 a month and [CoinGecko](https://www.coingecko.com/en/api/pricing) Basic is $35. Autonomys is much smaller, so there is no case for charging more.
- **Prices are in USD.** AI3 is too volatile for a price list. Card and stablecoin payments are enough to start.

## What stays free

- Every existing page, the 3D model, the calculators, guides, weekly CSV and JSON files, and the keyless API. The files carry the MIT license, so a paywall would not hold anyway.
- Safety information: slashing, outages of the network, and known problems.
- The code. Paying customers buy a service that we run, so anyone may still host their own copy.

We should also rule out some easier money. Ads, paid placement of operators, exchange referral links, selling lists of addresses, and yield predictions would each damage the trust the site depends on.

## What it could earn

Yearly plans, after Stripe fees of 2.9% + $0.30 and 3.5% for [Managed Payments](https://docs.stripe.com/payments/managed-payments), which handles sales tax and VAT. We assume the two fees add up. Running costs of $35 a month are an estimate: $20 for [Vercel Pro](https://vercel.com/pricing), and $15 for a worker, database and email.

| Scenario | Farmer | Fleet | Team | Net of fees, per month | After costs |
|---|---|---|---|---|---|
| Low | 3 | 1 | 0 | $20 | −$15 |
| Base | 8 | 3 | 0 | $56 | +$21 |
| High | 12 | 6 | 2 | $177 | +$142 |

These customer counts are assumptions, not forecasts. The base case already needs 11 customers from a pool of about 74: the 28 larger farm addresses and the 46 larger stakers. One sponsor at $300 a month would be worth more than the high scenario.

A higher AI3 price changes what users can afford. At ten times today's price, a 10 TB farm would gross about $76 a month and the Farmer plan would suit it too.

## When to charge

| Phase | What to do | Move on when |
|---|---|---|
| **1. Ask** (first) | Post the list of alerts and reports in the Autonomys Discord and forum, and ask which three matter most. Apply for a grant | 10 farmers or stakers want it, or a grant is approved |
| **2. Free beta** | Build the indexer, email alerts for a stopped farm or disk, the free safety alerts, the dashboard with the luck check, and the page on who farms the network. Free for all, with no payment code | 15 addresses watched for 30 days, false alerts below 1 per address a month, and 5 people agree to pay $36 |
| **3. Farmer and Fleet** | Add the remaining reports and alerts, webhooks and checkout. Beta users get the first year at half price | 10 paying customers |
| **4. Team** | Add API keys and the white-label embed | Build only after a first customer asks |

**Stop rule.** If phase 1 finds neither 10 users nor a grant, do not build the paid service. If phase 3 has fewer than 5 paying customers after six months, make the alerts free or close them, and refund the unused time.

**The grant.** The [Subspace Foundation program](https://subspace.foundation/grants) has a Community category that covers "open-source tools, resources, guides and documentation", paid in AI3, stablecoins or USD. The free alerts fit it well. Ask for the beta and one year of running costs, and offer to publish the reward indexer under MIT.

**If you want a larger business,** the market must grow beyond Autonomys. Silence detection could work on other networks where farmers win often, such as Chia, but that is a different product with existing competitors. Decide on it after phase 2.

## Before taking the first payment

- **Move off the Vercel Hobby plan** if the site is on it. Its [terms](https://vercel.com/legal/terms) allow only personal or non-commercial use.
- **Change the promise on the About page.** `src/app/about/page.tsx` says AI3 Info "never asks for a wallet, a recovery phrase or a payment". Suggested: "never asks for a recovery phrase or to connect a wallet. Payments happen only on our Stripe checkout." Announce it before launch.
- **Keep the free claims true.** `src/constants/metadata.ts` and the tool pages declare a price of 0 to search engines. That stays correct only while those pages remain free.
- **Protect the link between email and address.** On its own a reward address is public, but with an email it shows what a person earns. Store as little as possible, delete it on request, and add a privacy policy, terms and a refund rule.
- **Describe exports as records, not tax advice,** and show wins as past results, never as a forecast.
- **Add the missing parts:** a reward indexer, a scheduled worker, a database and sign-in by email link. Today the site has only live reads and one cached reading per network.

## Next step

Phase 1 costs a forum post and a grant application. It answers the main open question, whether enough farmers want this, before any code is written.
