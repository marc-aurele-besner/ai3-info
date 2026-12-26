# Discoverability roadmap: AI3.info

Updated 2026-12-23. Mode: run.

## Done in the first round
| Skill | Why (evidence) | Result |
|---|---|---|
| rendering-optimization | Network pages shipped inside a hidden Suspense boundary, so readers without JavaScript saw a skeleton | Page content is visible in the first HTML |
| indexability | Taurus is deprecated in the SDK and its API call times out, but the page promised live stats | noindex, notice on the page, out of the sitemap |
| sitemap-optimization | `lastmod` was frozen at build time | Real reading and content dates |
| crawlability | Chronos was reachable only through a select box | Linked from every page |
| entity-pages, how-to-pages, information-gain | No page explained any number on the site | 6 sourced guides |
| original-research, data-visualization, downloadable-resources | Historical chain state is public and unpublished | `/history` with chart, table, CSV and JSON |
| calculator-generation | The sandbox had no URL of its own and no time estimate | `/calculator` |
| glossary-pages, comparison-pages, api-discoverability, trust-signals | Missing | `/glossary`, `/networks`, `/developers`, `/about` |
| structured-data, llms-txt, machine-readable-content | Covered network pages only | All pages, plus `llms-full.txt` and `openapi.json` |
| discoverability-regression | No guard | `tests/discoverability.spec.ts` |

## Next
| Skill | Why | Potential | Confidence | Effort |
|---|---|---|---|---|
| content-decay | `/history` needs new weeks; schedule `npm run history:update` | 3 | 2 | 1 |
| search-intent-mapping | Check titles against a Search Console export after about 6 weeks | 3 | 1 | 1 |
| core-web-vitals | The ring model is 15 MB; measure LCP and INP on phones | 2 | 2 | 3 |

## Not applicable
| Skill | Why not |
|---|---|
| location-pages, video-seo, international-seo | No local data, video or second language |
| alternative-pages, listicle-pages, combination-pages | Two active networks; there is nothing to rank or combine |
| internal-search-mining, zero-result-analysis | No site search |

## Needs the owner
- Set the GitHub repository homepage to https://www.ai3.info (it still points to ai3-info.vercel.app) and add topics.
- Submit the sitemap in Google Search Console and Bing Webmaster Tools.
- Run the test suite in CI. The repository has no workflow, so the guard only runs by hand.
