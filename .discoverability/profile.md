# Site profile: AI3.info

Updated 2026-12-26. Production: https://www.ai3.info (the apex redirects to www).

- **Purpose:** explorer for the Autonomys Network, for farmers and the wider community. It shows space pledged, chain size and block height in 3D.
- **Stack:** Next.js 16 App Router on Vercel. Every page is prerendered; network pages, the calculator and guides revalidate. Metadata comes from `src/constants/metadata.ts` and `src/constants/pages.ts`.
- **Data:** live readings from public RPC through the Auto SDK; the last reading per network in Vercel KV; 110 weekly mainnet samples in `src/data/mainnet-history.json`, and supply, storage fee and staking at the same blocks in `src/data/mainnet-economy.json`.
- **Public RPC keeps full history.** `api.at(blockHash)` works back to block 1, which is what makes `/history` possible.
- **Indexable routes:** 2 network pages and 23 text pages. `/space/taurus` is noindex because the SDK marks Taurus as deprecated and its RPC times out.
- **Discovery assets:** sitemap, robots.txt (open to all crawlers), JSON-LD, llms.txt, llms-full.txt, OpenAPI, CSV and JSON data.
- **Measurement:** Google Analytics is optional through an environment variable. No Search Console export was available.
