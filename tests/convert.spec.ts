import { expect, test } from "@playwright/test";
import history from "../src/data/mainnet-history.json";
import {
  ai3ToShannons,
  blockSamples,
  blockToTime,
  convertStorage,
  groupDigits,
  shannonsToAi3,
  timeToBlock,
} from "../src/utils/convert";

const samples = blockSamples(history);

test("AI3 and Shannons convert exactly in both directions", () => {
  expect(ai3ToShannons("1.5").value).toBe("1500000000000000000");
  expect(shannonsToAi3("1").value).toBe("0.000000000000000001");
  // More digits than a JavaScript number holds.
  const exact = "123456789.123456789123456789";
  expect(shannonsToAi3(ai3ToShannons(exact).value!).value).toBe(exact);
  expect(groupDigits("1234.56789")).toBe("1,234.56789");
  for (const bad of ["", "-1", "1,5", "abc", "0.0000000000000000001"])
    expect(ai3ToShannons(bad).error, bad).toBeTruthy();
  expect(shannonsToAi3("1.5").error).toBeTruthy();
});

test("storage units convert through bytes", () => {
  const { value } = convertStorage("1", "TiB");
  expect(value!.TB).toBeCloseTo(1.099511627776, 12);
  expect(value!.sectors).toBeCloseTo(1048.576, 6);
  expect(convertStorage("0", "TB").error).toBeTruthy();
});

test("blocks and dates follow the weekly samples and say when they guess", () => {
  const middle = history[50];
  const at = `${middle.date}T00:00`;
  expect(blockToTime(String(middle.block), samples).value).toEqual({
    block: middle.block,
    time: Date.parse(`${at}:00Z`),
    estimate: false,
  });
  expect(timeToBlock(at, samples).value!.block).toBe(middle.block);
  const last = history[history.length - 1];
  expect(blockToTime(String(last.block + 600), samples).value).toEqual({
    block: last.block + 600,
    time: Date.parse(last.date) + 3600 * 1000,
    estimate: true,
  });
  for (const bad of ["0", "1.5", "x"])
    expect(blockToTime(bad, samples).error, bad).toBeTruthy();
  for (const bad of ["2026-02-30T00:00", "2024-01-01T00:00", ""])
    expect(timeToBlock(bad, samples).error, bad).toBeTruthy();
});

test("the converters answer typing and explain bad input", async ({ page }) => {
  await page.goto("/convert");
  const token = page.getByRole("region", { name: "AI3 and Shannon converter" });
  await token.getByLabel("Amount").fill("2");
  await expect(token.getByText("2,000,000,000,000,000,000")).toBeVisible();
  await token.getByLabel("Token unit").selectOption("Shannons");
  await expect(token.getByText("0.000000000000000002")).toBeVisible();
  await token.getByLabel("Amount").fill("lots");
  await expect(token.getByRole("alert")).toBeVisible();

  const blocks = page.getByRole("region", { name: "Block and date converter" });
  await blocks.getByLabel("Block number").fill("1");
  await expect(blocks.getByText("6 November 2024, 16:21 UTC")).toBeVisible();
});
