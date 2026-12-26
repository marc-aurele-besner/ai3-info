# AI3 Info — Autonomys Network Observatory

[Live app](https://www.ai3.info) · [Autonomys](https://autonomys.xyz) · [Farming documentation](https://docs.autonomys.xyz)

A scroll-driven view of the Autonomys Network. The root URL opens Mainnet. As you scroll, a 3D model flies from the ring to the space farmers have pledged, its weekly history, the chain, the latest blocks, and what your own storage would add.

![Network page on a desktop, using clearly labeled sample data](docs/observatory-desktop.png)

![Mainnet’s weekly history standing on the ring, one column of cubes per week](docs/weekly-history.png)

[Mobile preview](docs/observatory-mobile.png)

## Explore

- **Network readings:** pledged storage, blockchain size, and block height on the first screen, then one chapter for each. The network selector navigates to shareable `/space/[networkId]` pages. Available networks come from the Autonomys SDK.
- **A model drawn to scale:** each cube stands for a round amount of storage, 1 TB on Mainnet today. The pledged cubes form the Autonomys mark, the chain fills one glass cube, with marks for its size in earlier years, and recent blocks line up with their numbers and roll in one by one. The blinking lights on the cubes are decoration.
- **Mainnet, week by week:** the ring becomes a clock. Scroll, or drag the slider, to walk through every weekly sample since launch. One column of cubes rises for each week, next to its date, space pledged, chain size and what your storage would have been a share of.
- **Your space:** choose 1–1,024 decimal TB, or type any amount from 1 GB to 1 EB, and calculate your share after adding it to the selected network’s pledged space. Your cubes land in green on a planet made of the network’s. This is a capacity comparison, not a reward prediction.
- **Explore freely:** the last chapter hands over the model. Drag to orbit, pinch or use the buttons to zoom, spread the cells apart, pause, reset, or switch to the Storage lab, where 125 cells morph between an orbit and a lattice. The wheel and vertical swipes always scroll the page.
- **Cell inspection:** click a cell or use the keyboard-accessible inspection button to see its portion of the selected storage total. The cells are symbolic equal portions, not real farmers or geographic locations.
- **Honest data states:** poll every 30 seconds while the tab is visible, retain the last reading on failure, label cached results, and offer an explicitly labeled sample playground. Recent block readings are observed during the current visit; no historical activity is invented.
- **Accessible alternatives:** all text is in the first HTML and works without JavaScript. Every control works by keyboard. Reduced motion cuts between still views, and a picture replaces the model without WebGL while the readings and calculator stay usable.

The scene uses one instanced mesh for up to 7,600 cubes, a capped pixel ratio, and on-demand rendering. It draws in high range with a soft glow, and gives up sharpness and then the glow on devices that cannot keep up. It stops when offscreen, in a hidden tab, or when nothing moves.

## Pages for search engines and AI assistants

- `/networks`, `/history`, `/supply`, `/staking`, `/calculator`, `/storage-cost`, `/convert`, `/learn`, `/glossary`, `/developers` and `/about` are server-rendered text pages. `src/constants/pages.ts` lists them and feeds the sitemap, footer, `/llms.txt`, share images and metadata.
- Guide text lives in `src/content/` as data (one file per guide in `src/content/articles/` for the newer ones), so the HTML pages and `/llms-full.txt` always match. Every guide lists its sources.
- `/history` uses `src/data/mainnet-history.json`: one mainnet sample per week, read from historical chain state. `/supply`, `/staking` and `/storage-cost` use `src/data/mainnet-economy.json`, sampled at the same blocks. Run `npm run history:update` to add the missing weeks to both files. Set the page’s `updated` date in `pages.ts` when you commit new data.
- Networks the SDK marks as deprecated keep their page but are `noindex` and left out of the sitemap.
- `tests/discoverability.spec.ts` fails when a page loses its title, canonical, H1, structured data or inbound links, when it is hidden without JavaScript, or when the sitemap drifts.
- `.discoverability/` records which page owns which search intent, and what to build next.

## Development

Use Node.js 20.9+ and npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open [localhost:3000](http://localhost:3000).

Optional environment variables:

```dotenv
NEXT_PUBLIC_URL=https://www.ai3.info
NEXT_PUBLIC_GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX
KV_REST_API_URL=...
KV_REST_API_TOKEN=...
```

The KV credentials are server-only and enable last-known-reading fallback. Live reads use the SDK’s public RPC endpoints. Without a working connection, the interface offers sample data; it never presents samples as live readings. No environment variables are required to use the sample playground.

## Validation

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Browser tests start the production build on port 3100 and mock network responses for repeatability. They verify the root redirect, model assets, logo, and social footer, and cover the camera path, the weekly history, page scrolling over the model, model controls, inspection, storage math, refresh failures and recovery, sample/cached states, network navigation, mobile keyboard controls, reduced motion, and WebGL failure. To use an existing Chrome installation instead of downloading Chromium, run `PLAYWRIGHT_CHROME=1 npm test`.

TypeScript 7 provides the `tsc` executable via `@typescript/native`. The `typescript` dependency aliases the TypeScript 6 compatibility API required by typescript-eslint, following [Microsoft’s side-by-side setup](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0).

## Data and architecture

- Next.js 16 App Router, React 19, and Three.js.
- `src/components/Observatory.tsx`: the chapters and the shared interaction state. `src/app/home.css` lays them out.
- `src/scene/descent.ts`: the camera pose for every scroll position, as plain functions. To change the flight, edit the poses here. `useDescent.ts` connects them to the page.
- `src/scene/crown.ts`: how the weekly samples become columns on the ring. `src/components/HistoryChapter.tsx` shows the same week as text and a slider. Networks without samples skip this chapter.
- `src/scene/cubes.ts` and `story.ts`: how storage becomes cubes, and the sentences that describe it. The page and the model share them, so they always agree.
- `src/scene/stage.ts`, `swarm.ts`, `cubeShader.ts`, `ring.ts` and `finish.ts` (glow and tone mapping): the Three.js scene. It loads on its own after the text.
- `public/models/ring.glb`: a simplified copy of the original ring, without normals. `ring.ts` calculates them.
- `src/utils/useNetworkData.ts`: abortable polling, retries, and session observations.
- `src/utils/storage.ts`: decimal storage formatting and contribution calculations.
- `src/utils/reading.ts`: the dated mainnet reading quoted by guides, with the last weekly sample as fallback.
- `src/app/api/data/[networkId]/route.ts`: SDK reads and optional KV fallback. Responses preserve formatted values and add raw byte strings, a reading timestamp, and a fallback-cache flag. Older cached payloads remain supported.

The sandbox computes `added bytes / (pledged bytes + added bytes) × 100`. Raw byte strings avoid using rounded display values where possible; older cache entries fall back to parsing their decimal units. Numbers are approximate capacity comparisons, not exact byte accounting.

## Deployment

```sh
npm run build
npm start
```

The application is configured for Vercel and includes robots, sitemap, llms.txt, OpenAPI, and Open Graph image routes. See [CONTRIBUTING.md](CONTRIBUTING.md) to contribute.

[MIT license](LICENSE) · Built by [Marc-Aurèle Besner](https://github.com/marc-aurele-besner).
