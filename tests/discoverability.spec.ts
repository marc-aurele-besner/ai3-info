import { solutionRangeToPieces } from "@autonomys/auto-consensus";
import { expect, test } from "@playwright/test";
import { ERA_BLOCKS, PIECE_BYTES } from "../src/constants/protocol";
import { pages } from "../src/constants/pages";
import {
  formatInterval,
  secondsBetweenWins,
  sectorsIn,
} from "../src/utils/farming";
import { formatBytes } from "../src/utils/storage";
import economy from "../src/data/mainnet-economy.json";
import history from "../src/data/mainnet-history.json";

const paths = ["/space/mainnet", "/space/chronos", ...pages.map((p) => p.path)];

const decode = (text: string) =>
  text.replace(/&amp;/g, "&").replace(/&#x27;/g, "'");
const first = (html: string, pattern: RegExp) =>
  decode(pattern.exec(html)?.[1] ?? "");

test("sitemap lists every indexable page and nothing else", async ({
  request,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const listed = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, loc]) => new URL(loc).pathname,
  );
  expect(listed.sort()).toEqual([...paths].sort());
});

test("indexable pages ship unique metadata, one H1, valid JSON-LD and working links without JavaScript", async ({
  request,
}) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const headings = new Set<string>();
  const linked = new Set<string>();
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();

    const title = first(html, /<title>([^<]+)<\/title>/);
    const description = first(html, /<meta name="description" content="([^"]+)"/);
    expect(title.length, `${path} title: ${title}`).toBeLessThanOrEqual(65);
    expect(description.length, `${path} description`).toBeGreaterThan(70);
    expect(description.length, `${path} description`).toBeLessThanOrEqual(165);
    titles.add(title);
    descriptions.add(description);

    expect(html, `${path} robots`).not.toMatch(/name="robots" content="noindex/);
    const canonical = first(html, /<link rel="canonical" href="([^"]+)"/);
    expect(new URL(canonical).pathname).toBe(path);

    // A pending Suspense boundary around the page hides it until JavaScript runs.
    const body = html.replace(/<script[\s\S]*?<\/script>/g, "");
    expect(body, `${path} is hidden without JavaScript`).not.toContain(
      '<div hidden="" id="S:',
    );
    const h1 = [...body.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)];
    expect(h1, `${path} H1`).toHaveLength(1);
    headings.add(h1[0][1].replace(/<[^>]+>/g, ""));

    const jsonLd = first(
      html,
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
    );
    const graph = JSON.parse(jsonLd)["@graph"] as Record<string, unknown>[];
    const ids = graph.map((node) => node["@id"]);
    expect(new Set(ids).size, `${path} duplicate @id`).toBe(ids.length);

    for (const [, href] of body.matchAll(/href="(\/[^"#]*)/g))
      if (!href.startsWith("/_next")) linked.add(href);
    for (const [, id] of body.matchAll(/href="#([^"]+)"/g))
      expect(body, `${path}#${id}`).toContain(`id="${id}"`);
  }
  expect(titles.size).toBe(paths.length);
  expect(descriptions.size).toBe(paths.length);
  expect(headings.size).toBe(paths.length);
  for (const path of paths) expect(linked, "orphan page").toContain(path);
  for (const href of linked)
    expect((await request.get(href)).status(), href).toBe(200);
});

test("a deprecated network is noindex and points to active ones", async ({
  request,
}) => {
  const html = await (await request.get("/space/taurus")).text();
  expect(html).toMatch(/name="robots" content="noindex/);
  expect(html).toContain("is deprecated and may not return readings");
});

test("machine-readable files match the pages", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap:");
  expect(robots).not.toMatch(/Disallow: \/\S*/);

  const llms = await (await request.get("/llms.txt")).text();
  for (const { path } of pages)
    if (path !== "/learn") expect(llms).toContain(`${path})`);
  expect(llms).not.toContain("taurus");

  const full = await (await request.get("/llms-full.txt")).text();
  for (const page of pages.filter((p) => p.path.startsWith("/learn/")))
    expect(full).toContain(`## ${page.heading}`);
  expect(full).not.toMatch(/undefined|NaN|\]\(\//);

  const api = await (await request.get("/openapi.json")).json();
  expect(Object.keys(api.paths)).toContain("/api/data/{networkId}");

  expect(await (await request.get("/data/mainnet-history.json")).json()).toEqual(
    history,
  );
  const csv = await (await request.get("/data/mainnet-history.csv")).text();
  expect(csv.trim().split("\n")).toHaveLength(history.length + 1);

  expect(await (await request.get("/data/mainnet-economy.json")).json()).toEqual(
    economy,
  );
  const economyCsv = await (
    await request.get("/data/mainnet-economy.csv")
  ).text();
  expect(economyCsv.trim().split("\n")).toHaveLength(economy.length + 1);

  for (const { path } of pages) {
    const image = await request.get(`/og${path}`);
    expect(image.headers()["content-type"], path).toBe("image/png");
  }
});

test("history samples are weekly, ordered and complete", () => {
  for (let i = 1; i < history.length; i++) {
    const [previous, sample] = [history[i - 1], history[i]];
    expect(Date.parse(sample.date) - Date.parse(previous.date)).toBe(
      7 * 86400 * 1000,
    );
    expect(sample.block).toBeGreaterThan(previous.block);
    expect(Number(sample.blockchainSizeBytes)).toBeGreaterThanOrEqual(
      Number(previous.blockchainSizeBytes),
    );
    expect(Number(sample.spacePledgedBytes)).toBeGreaterThan(0);
  }
});

test("economy samples line up with the history and the on-chain fee formula", () => {
  expect(economy.map(({ date, block }) => [date, block])).toEqual(
    history.map(({ date, block }) => [date, block]),
  );
  economy.forEach((sample, i) => {
    const consensus = Number(sample.consensusSupply);
    const total = consensus + Number(sample.domainSupply);
    // 650M AI3 at genesis and 350M for rewards: never more than 1 billion.
    expect(
      (total + Number(sample.remainingRewards)) / 1e27,
      sample.date,
    ).toBeLessThanOrEqual(1 + 1e-9);
    // Until August 2026 the protocol left out tokens held on domains.
    const supply = sample.date < "2026-08-03" ? consensus : total;
    const fee =
      supply /
      (Number(history[i].spacePledgedBytes) / 25 -
        Number(history[i].blockchainSizeBytes));
    expect(fee / Number(sample.byteFee), sample.date).toBeCloseTo(1, 3);
    if (sample.staked === null) return;
    expect(Number(sample.staked)).toBeLessThan(total);
    expect(sample.operators).toBeGreaterThan(0);
  });
});

test("guide figures and farming estimates follow the protocol constants", () => {
  // The worked example in the space pledged guide.
  const pieces = Number(
    solutionRangeToPieces(BigInt(1127072041), [BigInt(1), BigInt(6)]),
  );
  expect(pieces).toBe(5455653647);
  expect(formatBytes(pieces * PIECE_BYTES)).toBe("5.72 PB");
  expect((ERA_BLOCKS * 6) / 3600).toBeCloseTo(3.36);

  expect(sectorsIn(1e12)).toBe(953);
  // 1% of the network: 0.1 wins per 6-second block.
  expect(secondsBetweenWins(0.01)).toBe(60);
  expect(formatInterval(60)).toBe("about 1 minute");
  expect(formatInterval(3.7 * 86400)).toBe("about 3.7 days");
});

test("farming calculator converts units and rejects bad input", async ({
  page,
}) => {
  await page.route("**/api/data/**", (route) =>
    route.fulfill({
      json: {
        blockHeight: 1,
        spacePledged: "9.90 PB",
        blockchainSize: "1 TB",
        spacePledgedBytes: "9900000000000000",
        updatedAt: "2026-12-23T00:00:00.000Z",
      },
    }),
  );
  await page.goto("/calculator");
  const calculator = page.getByRole("region", { name: "Farming calculator" });
  await expect(calculator.getByText("Uses 9.9 PB pledged")).toBeVisible();
  await page.getByLabel("Space you could farm").fill("100");
  await expect(calculator.getByText("1%", { exact: true })).toBeVisible();
  await expect(calculator.getByText("1 minute", { exact: true })).toBeVisible();
  await page.getByLabel("Unit").selectOption("TiB");
  await expect(calculator.getByText("Equal to 109.95 TB.")).toBeVisible();
  await page.getByLabel("Space you could farm").fill("lots");
  await expect(calculator.getByRole("alert")).toBeVisible();
});

test("content pages fit a phone and the history chart works by keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const { path } of pages) {
    await page.goto(path);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path,
    ).toBe(true);
  }
  await page.goto("/history");
  const chart = page.getByRole("slider", { name: "Space pledged by week" });
  await chart.focus();
  const latest = await chart.getAttribute("aria-valuetext");
  await page.keyboard.press("ArrowLeft");
  await expect(chart).not.toHaveAttribute("aria-valuetext", latest!);
});
