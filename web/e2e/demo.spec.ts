import { expect, test } from "@playwright/test";

// The visualiser ports the C protocol to TypeScript. With acknowledgements
// every message must arrive intact; without them, lost bits must corrupt it.

type MT = { transmit(m: string, ack?: boolean, loss?: number, seed?: number): { printed: string[]; signals: number; lost: number }; skip(): void };

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
  (page as unknown as { errors: string[] }).errors = errors;
  await page.goto("demo/");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
});
test.afterEach(async ({ page }) => { expect((page as unknown as { errors: string[] }).errors).toEqual([]); });

test("with acknowledgements every message arrives intact, 8 signals per byte", async ({ page }) => {
  const r = await page.evaluate(() => {
    const mt = (globalThis as unknown as { signalBits: MT }).signalBits;
    return ["hello", "", "héllo ✓ ünïcödé", "tabs\tand spaces", "x".repeat(1000)].map((m) => ({ m, ...mt.transmit(m, true) }));
  });
  for (const x of r) {
    expect(x.printed).toEqual([x.m]);
    expect(x.signals).toBe(8 * (new TextEncoder().encode(x.m).length + 1));
    expect(x.lost).toBe(0);
  }
});

test("without acknowledgements merged signals corrupt the message", async ({ page }) => {
  const r = await page.evaluate(() => (globalThis as unknown as { signalBits: MT }).signalBits.transmit("The quick brown fox", false, 0.35, 7));
  expect(r.lost).toBeGreaterThan(0);
  expect(r.printed).not.toEqual(["The quick brown fox"]);
});

test("sending from the page prints the message on the server @mobile", async ({ page }) => {
  await page.fill("#msg", "hi from the test");
  await page.click("[data-send]");
  await page.click("[data-skip]");
  await expect(page.locator("[data-out] .line").last()).toHaveText("hi from the test");
  await expect(page.locator("[data-stat]")).toHaveAttribute("data-done", "true");
  await expect(page.locator("[data-stat]")).toContainText("0 lost");
  await expect(page).toHaveURL(/#m=hi\+from\+the\+test&ack=1$/);
});

test("serves its version @mobile", async ({ page, request }) => {
  const v = await (await request.get("demo/version.json")).json();
  if (process.env.EXPECT_SHA) expect(v.sha).toBe(process.env.EXPECT_SHA);
  await expect(page.locator("[data-version]")).toHaveText(v.version);
});
