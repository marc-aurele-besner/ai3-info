import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test } from "@playwright/test";

test("pages can be shown inside another site's page", async ({
  page,
  request,
  baseURL,
}) => {
  const headers = (await request.get("/space/mainnet")).headers();
  expect(headers["x-frame-options"]).toBeUndefined();
  expect(headers["content-security-policy"] ?? "").not.toContain(
    "frame-ancestors",
  );

  // A real server, not page.route: Chrome blocks a page it did not load from
  // this machine from framing localhost, whatever the headers say.
  const embedder = createServer((_, response) => {
    response.setHeader("Content-Type", "text/html");
    response.end(
      `<iframe src="${baseURL}/space/mainnet" width="1000" height="700"></iframe>`,
    );
  });
  await new Promise<void>((resolve) =>
    embedder.listen(0, "127.0.0.1", resolve),
  );
  try {
    const { port } = embedder.address() as AddressInfo;
    await page.goto(`http://127.0.0.1:${port}/`);
    await expect(
      page.frameLocator("iframe").getByRole("heading", { level: 1 }),
    ).toBeVisible();
  } finally {
    embedder.close();
  }
});
