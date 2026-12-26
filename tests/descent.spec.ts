import { expect, test } from "@playwright/test";
import {
  drawnCubes,
  insideMark,
  markLayout,
  MAX_CUBES,
  planCubes,
} from "../src/scene/cubes";
import {
  type ChapterBox,
  chapters,
  descend,
  wheelZoom,
} from "../src/scene/descent";
import { jarLine, markLine, placeLine, timesOver } from "../src/scene/story";

const reading = {
  blockHeight: 10_994_408,
  spacePledged: "5.28 PB",
  blockchainSize: "470.12 GB",
  spacePledgedBytes: "5279000000000000",
  blockchainSizeBytes: "470120000000",
  updatedAt: new Date().toISOString(),
  cached: false,
};

test("cubes stand for a round amount of storage and always fit the view", () => {
  const mainnet = planCubes(5.279e15, 4.7012e11, 10e12)!;
  expect(mainnet).toEqual({
    unit: 1e12,
    pledged: 5279,
    chain: 0.47012,
    yours: 10,
  });
  expect(planCubes(null, 1)).toBeNull();
  expect(planCubes(0, 1)).toBeNull();
  // From a testnet to the largest typed contribution, which is 1 EB.
  for (const pledged of [1e9, 3.812e11, 5.279e15, 9.9e17])
    for (const chain of [1e9, 1.52e12, 1e15])
      for (const yours of [0, 1e9, 1e13, 1e18]) {
        const { pledged: network, extra, mine, total } = drawnCubes(
          planCubes(pledged, chain, yours)!,
        );
        expect(total).toBeLessThanOrEqual(MAX_CUBES);
        expect(total).toBe(network + extra + mine);
        expect(network).toBeGreaterThan(0);
        expect(Math.min(extra, mine)).toBeGreaterThanOrEqual(0);
      }
});

test("every pledged cube has a place inside the Autonomys mark", () => {
  for (const count of [1, 40, 380, 1200, 5279, 7400]) {
    const { cells, layers } = markLayout(count);
    expect(cells.length * layers).toBeGreaterThanOrEqual(count);
    expect(cells.length * layers).toBeLessThan(count * 1.4 + 12);
    if (count > 40)
      expect(cells.filter(([x, z]) => !insideMark(x, z))).toEqual([]);
  }
});

test("the text describes what the model shows", () => {
  const mainnet = planCubes(5.279e15, 4.7012e11, 10e12)!;
  expect(markLine(mainnet)).toBe(
    "Each cube stands for 1 TB. All 5,279 of them form the Autonomys logo.",
  );
  expect(jarLine(mainnet)).toBe("The whole chain fills 47% of a single cube.");
  expect(placeLine(mainnet)).toBe(
    "5,279 blue cubes are the network. 10 green ones are yours.",
  );
  expect(placeLine({ ...mainnet, yours: 0 })).toContain(
    "smaller than one cube",
  );
  // A testnet can hold more history than its farmers have pledged.
  expect(jarLine(planCubes(3.812e11, 1.52e12)!)).toBe(
    "The chain needs 1,520 cubes of 1 GB. Farmers have pledged 381.",
  );
  expect(timesOver(4e14, 2e12)).toContain("200 times over");
  expect(timesOver(1e12, 2e12)).toContain("1 TB against 2 TB");
});

test("the camera path is continuous and visits every chapter in order", () => {
  const vh = 800;
  const heights = chapters.map(({ id }) =>
    id === "arrive" ? 1360 : id === "explore" ? 920 : 1840,
  );
  const length = heights.reduce((sum, height) => sum + height, 0);
  const at = (scroll: number, reducedMotion = false) => {
    let top = -scroll;
    const boxes: ChapterBox[] = heights.map((height) => {
      const box = { top, height };
      top += height;
      return box;
    });
    return descend({ boxes, viewportHeight: vh, narrow: false, reducedMotion });
  };
  const seen: string[] = [];
  // The largest change between two nearby scroll positions.
  const jump = { az: 0, el: 0, tilt: 0, roll: 0, dist: 0 };
  let backwards = 0;
  let betweenStills = 0;
  let previous = at(0);
  for (let scroll = 0; scroll <= length - vh; scroll += 4) {
    const next = at(scroll);
    if (seen.at(-1) !== next.chapter) seen.push(next.chapter);
    for (const axis of Object.keys(jump) as (keyof typeof jump)[])
      jump[axis] = Math.max(
        jump[axis],
        Math.abs(next.pose[axis] - previous.pose[axis]),
      );
    if (next.pose.f < previous.pose.f) backwards++;
    // Reduced motion cuts from one still view to the next.
    if (at(scroll, true).pose.f % 1) betweenStills++;
    previous = next;
  }
  const { dist, ...angles } = jump;
  expect(Math.max(...Object.values(angles))).toBeLessThan(0.03);
  expect(dist).toBeLessThan(0.5);
  expect(backwards).toBe(0);
  expect(betweenStills).toBe(0);
  expect(seen).toEqual(chapters.map(({ id }) => id));
  expect(previous.pose.f).toBe(6);
});

test("the wheel scrolls the page over the model, and the rail follows", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/data/**", (route) =>
    route.fulfill({ json: reading }),
  );
  await page.goto("/space/mainnet");
  await expect(page.locator(".scene")).toHaveAttribute("data-state", "ready", {
    timeout: 20_000,
  });
  const rail = page.getByRole("navigation", { name: "Chapters" });
  await expect(rail.getByRole("link", { name: "Arrive" })).toHaveAttribute(
    "aria-current",
    "step",
  );
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height / 2);
  expect(
    await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.tagName,
      [width / 2, height / 2],
    ),
  ).toBe("CANVAS");
  await page.mouse.wheel(0, height * 1.8);
  await expect
    .poll(() => page.evaluate(() => scrollY))
    .toBeGreaterThan(height);
  await expect(
    rail.getByRole("link", { name: "Space pledged" }),
  ).toHaveAttribute("aria-current", "step");
  await expect(
    page.getByText("All 5,279 of them form the Autonomys logo."),
  ).toBeVisible();
  await rail.getByRole("link", { name: "Explore freely" }).click();
  await expect(
    rail.getByRole("link", { name: "Explore freely" }),
  ).toHaveAttribute("aria-current", "step");
  expect(errors).toEqual([]);
});

test("ctrl + wheel zooms in even steps, for a mouse and a trackpad", () => {
  // A trackpad pinch sends small steps, a mouse notch about 100.
  for (const step of [2, 100]) {
    expect(wheelZoom(step)).toBeGreaterThan(1);
    expect(wheelZoom(step)).toBeLessThan(1.25);
    expect(wheelZoom(step) * wheelZoom(-step)).toBeCloseTo(1);
  }
});

test.describe("on a touch screen", () => {
  test.use({
    viewport: { width: 412, height: 839 },
    hasTouch: true,
    isMobile: true,
    contextOptions: { reducedMotion: "reduce" },
  });

  test("a pinch enlarges the page, or the model in the last chapter", async ({
    page,
  }) => {
    await page.route("**/api/data/**", (route) =>
      route.fulfill({ json: reading }),
    );
    await page.goto("/space/mainnet");
    await expect(page.locator(".scene")).toHaveAttribute(
      "data-state",
      "ready",
      { timeout: 20_000 },
    );
    const canvas = page.locator(".scene-viewport canvas");
    const touch = await page.context().newCDPSession(page);
    const x = 206;
    const y = 330;
    const pinch = (scaleFactor: number) =>
      touch.send("Input.synthesizePinchGesture", {
        x,
        y,
        scaleFactor,
        gestureSourceType: "touch",
      });
    const pageZoom = () => page.evaluate(() => visualViewport!.scale);

    await page.evaluate(() =>
      document.querySelector("#explore")!.scrollIntoView({
        behavior: "instant",
      }),
    );
    await expect(canvas).toHaveCSS("touch-action", "pan-y");
    expect(
      await page.evaluate(
        ([left, top]) => document.elementFromPoint(left, top)?.tagName,
        [x, y],
      ),
    ).toBe("CANVAS");
    await pinch(2);
    expect(await pageZoom()).toBeCloseTo(1);

    // A vertical swipe over the model still scrolls the page.
    const before = await page.evaluate(() => scrollY);
    await touch.send("Input.synthesizeScrollGesture", {
      x,
      y,
      yDistance: 200,
      gestureSourceType: "touch",
    });
    await expect
      .poll(() => page.evaluate(() => scrollY))
      .toBeLessThan(before - 100);

    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await expect(canvas).toHaveCSS("touch-action", "pan-y pinch-zoom");
    await pinch(2);
    expect(await pageZoom()).toBeGreaterThan(1.5);
  });
});

test("a contribution finds its place, and too little for a cube says so", async ({
  page,
}) => {
  await page.route("**/api/data/**", (route) =>
    route.fulfill({ json: reading }),
  );
  await page.goto("/space/mainnet#sandbox");
  const sandbox = page.locator("#sandbox");
  await sandbox.getByRole("button", { name: "1,000 TB" }).click();
  await expect(page.locator("#place")).toContainText(
    "1,000 green ones are yours",
  );
  await sandbox.getByRole("button", { name: "Fly to your cubes" }).click();
  await expect(
    sandbox.getByRole("button", { name: "Pull back out" }),
  ).toBeVisible();
  // Scrolling on leaves the close-up.
  await page.evaluate(() => scrollBy({ top: 200, behavior: "instant" }));
  await expect(
    sandbox.getByRole("button", { name: "Fly to your cubes" }),
  ).toBeVisible();
  await page.getByLabel("Unit").selectOption("GB");
  await page.getByLabel("Storage amount").fill("100");
  await expect(page.locator("#place")).toContainText("smaller than one cube");
  await expect(
    page.getByRole("button", { name: "Fly to your cubes" }),
  ).toHaveCount(0);
});

test("a missing page still shows the ring and a way back", async ({ page }) => {
  await page.goto("/nowhere");
  await expect(
    page.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeVisible();
  await expect(page.locator(".scene")).toHaveAttribute("data-state", "ready", {
    timeout: 20_000,
  });
  await page.getByRole("link", { name: "Explore the network" }).click();
  await expect(page).toHaveURL(/\/space\/mainnet$/);
  await expect(page.locator("canvas")).toHaveCount(1);
});
