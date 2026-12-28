import { expect, test, type Page } from "@playwright/test";
import { staticHeaders } from "../security/headers";
import { ROLL } from "../site/sites";
import { audit, targetSize } from "./audit";
import {
  base,
  isolate,
  missingPath,
  narrow,
  settleMotion,
  viewports,
  watchHealth,
} from "./support";

const origin = base("roll");
const sitemap = async () =>
  [
    ...(await (await fetch(`${origin}/sitemap.xml`)).text()).matchAll(
      /<loc>([^<]+)<\/loc>/g,
    ),
  ].map(([, loc]) => new URL(loc!).pathname);

test.describe.configure({ mode: "parallel" });

for (const [name, viewport] of Object.entries(viewports))
  test(`roll pages at ${viewport.width}px (${name})`, async ({ browser }) => {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const problems: string[] = [];
    const paths = await sitemap();
    expect(paths.length).toBe(28);
    // One photo page stands for all 22: they differ in data only.
    const photo = paths.find((path) => path.startsWith("/photo/"))!;
    for (const path of [
      ...paths.filter((path) => !path.startsWith("/photo/")),
      photo,
      missingPath,
    ])
      problems.push(...(await audit(page, "roll", path, viewport.width)));
    await context.close();
    expect(problems.join("\n")).toBe("");
  });

test(`roll targets keep their space at ${narrow.width}px`, async ({
  browser,
}) => {
  const context = await browser.newContext({ viewport: narrow });
  const page = await context.newPage();
  await isolate(page, []);
  const problems: string[] = [];
  for (const path of [...(await sitemap()), missingPath]) {
    await page.goto(origin + path);
    await settleMotion(page);
    problems.push(...(await targetSize(page, `[roll] ${path} [320px]`)));
  }
  await context.close();
  expect(problems.join("\n")).toBe("");
});

test("roll: headers, and every internal link and file resolves", async () => {
  const seen = new Set<string>();
  for (const path of await sitemap()) {
    const response = await fetch(origin + path);
    for (const { key, value } of staticHeaders("roll"))
      expect(response.headers.get(key), `${path} ${key}`).toBe(value);
    const html = await response.text();
    expect(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]).toBe(
      ROLL.href + path,
    );
    expect(html).toContain(`content="${ROLL.href}/og-image.jpg"`);
    for (const [, url] of html.matchAll(/\s(?:href|src)="(\/[^"#]*)"/g))
      seen.add(url!);
    for (const [, set] of html.matchAll(/\ssrcset="([^"]+)"/g))
      for (const item of set!.split(", ")) seen.add(item.split(" ")[0]!);
  }
  for (const url of seen)
    expect((await fetch(origin + url)).status, url).toBe(200);
});

test("roll home: the favorites change alone, and by hand they stop", async ({
  page,
}) => {
  const health = watchHealth(page);
  await page.goto(origin);
  const caption = page.locator("[data-caption]");
  const link = page.locator("[data-open]");
  await expect(caption).toHaveText(
    /^\s*before the storm · favorite 1 of 9\s*$/,
  );
  await expect(caption).toHaveText(/favorite 2 of 9\s*$/);
  await expect(link).toHaveAttribute("href", "/photo/after-the-rain/");
  await page.keyboard.press("ArrowLeft");
  await expect(caption).toHaveText(/favorite 1 of 9\s*$/);
  await page.keyboard.press("ArrowLeft");
  await expect(caption).toHaveText(/favorite 9 of 9\s*$/);
  await page.waitForTimeout(3200);
  await expect(caption).toHaveText(/favorite 9 of 9\s*$/);
  expect(await page.locator('.frame[data-state="current"]').count()).toBe(1);
  await link.click();
  await expect(page).toHaveURL(`${origin}/photo/salt-and-sunlight/`);
  expect(health).toEqual([]);
});

test("roll home: reduced motion never starts the slideshow", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(origin);
  await page.waitForTimeout(3200);
  await expect(page.locator("[data-caption]")).toHaveText(
    /favorite 1 of 9\s*$/,
  );
});

test("roll photo: arrows swap in place, wrap, and keep history and focus", async ({
  page,
}) => {
  const health = watchHealth(page);
  await page.goto(`${origin}/photo/wood-and-wildness/`);
  await page.evaluate(() => Object.assign(window, { same: true }));
  const same = () => page.evaluate(() => "same" in window);
  const next = page.getByRole("link", { name: "Next photo" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`${origin}/photo/at-the-edge-of-land/`);
  await expect(page.locator("h1")).toHaveText("at the edge of land");
  await expect(page).toHaveTitle("at the edge of land — roll");
  await expect(next).toBeFocused();
  expect(await same()).toBe(true);
  // Two quick presses move two photos.
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(`${origin}/photo/coastline-in-silence/`);
  await page.waitForTimeout(300);
  await page.goto(`${origin}/photo/old-water/`);
  await page.evaluate(() => Object.assign(window, { same: true }));
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("h1")).toHaveText(/^\s*enchanted woods/);
  expect(await same()).toBe(true);
  expect(
    await page
      .locator("figure img")
      .evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0);
  expect(health).toEqual([]);
});

test("roll photo: quick presses, Back and focus on a slow connection", async ({
  page,
}) => {
  await page.route("**/photo/*/", async (route) => {
    if (route.request().resourceType() === "fetch")
      await new Promise((done) => setTimeout(done, 700));
    await route.continue();
  });
  await page.goto(`${origin}/photo/at-the-edge-of-land/`);
  await page.locator("main .way").focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(`${origin}/photo/the-last-light/`);
  await expect(page.locator("main .way")).toBeFocused();
  // There and back before anything loads: no new history entry.
  const entries = await page.evaluate(() => history.length);
  await page.reload();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(1200);
  await expect(page).toHaveURL(`${origin}/photo/the-last-light/`);
  expect(await page.evaluate(() => history.length)).toBe(entries);
  // An arrow right after Back counts from the photo Back asked for.
  await page.goBack({ waitUntil: "commit" });
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("h1")).toHaveText(/^\s*before the storm/);
  await expect(page).toHaveURL(`${origin}/photo/before-the-storm/`);
  // The same, when that arrow leads to the photo still on the page.
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("h1")).toHaveText(/^\s*coastline in silence/);
  await page.reload();
  await page.goBack({ waitUntil: "commit" });
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(`${origin}/photo/coastline-in-silence/`);
  await page.waitForTimeout(1000);
  await expect(page.locator("h1")).toHaveText(/^\s*coastline in silence/);
  // An address without the final slash.
  await page.route("**/photo/emerald", async (route) => {
    const response = await route.fetch({ url: `${origin}/photo/emerald/` });
    await route.fulfill({ response });
  });
  await page.goto(`${origin}/photo/emerald`);
  const next = await page
    .locator('main a[rel="next"]')
    .first()
    .getAttribute("href");
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(origin + next!);
});

test("roll: photos keep a useful size on short screens", async ({ page }) => {
  for (const [width, height] of [
    [844, 390],
    [568, 232],
    [320, 256],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const path of ["/", "/photo/before-the-storm/", "/photo/old-water/"]) {
      await page.goto(origin + path);
      const box = (await page.locator("main img").first().boundingBox())!;
      expect(box.width, `${path} at ${width}x${height}`).toBeGreaterThan(180);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
});

const scale = (page: Page) =>
  page
    .locator("[data-pile]")
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
const left = (page: Page) =>
  page
    .locator("[data-pile]")
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).e);

test("roll table: drag, zoom, keys, filter and footer", async ({ page }) => {
  await page.setViewportSize(viewports.desktop);
  const health = watchHealth(page);
  await page.goto(`${origin}/table/`);
  expect(await scale(page)).toBeCloseTo(0.68, 3);

  // A drag that starts on a photo pans and does not open it.
  const photo = page.locator('[data-photo="emerald"]');
  const box = (await photo.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const start = await left(page);
  await page.mouse.move(x, y);
  await expect(page.locator("[data-caption]")).toHaveText(
    "emerald · ♥ favorite",
  );
  await page.mouse.down();
  await page.mouse.move(x + 150, y + 40, { steps: 6 });
  await page.mouse.up();
  await expect.poll(() => left(page)).toBeGreaterThanOrEqual(start + 149);
  await page.waitForTimeout(900);
  // Inertia carries it on.
  expect(await left(page)).toBeGreaterThan(start + 151);
  expect(page.url()).toBe(`${origin}/table/`);

  await page.keyboard.press("Escape");
  await page.mouse.move(720, 450);
  await page.mouse.wheel(0, -400);
  await expect.poll(() => scale(page)).toBeGreaterThan(1);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  // All the way out, then the wheel reaches the footer.
  await page.mouse.wheel(0, 3000);
  await expect.poll(() => scale(page)).toBeCloseTo(0.35, 2);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await page.evaluate(() => scrollTo(0, 0));

  await page.locator("[data-surface]").focus();
  await page.keyboard.press("+");
  await expect.poll(() => scale(page)).toBeCloseTo(0.42, 2);

  // The keyboard brings a photo to the middle of the table.
  await page.keyboard.press("Tab");
  await expect
    .poll(async () => {
      const box = await page.locator("[data-photo]:focus").boundingBox();
      return Math.round(box!.x + box!.width / 2);
    })
    .toBe(720);
  for (let i = 0; i < 21; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(60);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  }

  await page.getByRole("button", { name: "favorites" }).click();
  expect(await page.locator("[data-pile] a[inert]").count()).toBe(13);
  await page.getByRole("button", { name: "all photos" }).click();
  await page.locator('[data-photo="emerald"]').click();
  await expect(page).toHaveURL(`${origin}/photo/emerald/`);
  expect(health).toEqual([]);
});

test("roll table: two fingers pinch, one tap opens", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: viewports.mobile,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto(`${origin}/table/`);
  expect(await scale(page)).toBeCloseTo(0.45, 3);
  const cdp = await context.newCDPSession(page);
  const touch = (type: string, ...points: [number, number][]) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: type as "touchStart",
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  await touch("touchStart", [170, 420], [220, 420]);
  for (let d = 10; d <= 50; d += 10)
    await touch("touchMove", [170 - d, 420], [220 + d, 420]);
  await touch("touchEnd");
  await expect.poll(() => scale(page)).toBeGreaterThan(1);
  expect(page.url()).toBe(`${origin}/table/`);
  // All the way out, one finger scrolls to the footer.
  await touch("touchStart", [40, 420], [350, 420]);
  for (let d = 15; d <= 150; d += 15)
    await touch("touchMove", [40 + d, 420], [350 - d, 420]);
  await touch("touchEnd");
  await expect.poll(() => scale(page)).toBeCloseTo(0.35, 2);
  await touch("touchStart", [200, 500]);
  for (let d = 30; d <= 240; d += 30) await touch("touchMove", [200, 500 - d]);
  await touch("touchEnd");
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(150);
  // The page moved, not the table: no throw is left over for the pile.
  const top = () =>
    page
      .locator("[data-pile]")
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).f);
  const rest = await top();
  await page.waitForTimeout(500);
  expect(Math.abs((await top()) - rest)).toBeLessThan(2);

  await page.setViewportSize({ width: 844, height: 390 });
  await page.reload();
  const filters = (await page.locator(".filters").boundingBox())!;
  expect(filters.y + filters.height).toBeLessThanOrEqual(390);
  const total = (await page
    .locator("[data-table] .bar > *")
    .last()
    .boundingBox())!;
  expect(total.x).toBeGreaterThanOrEqual(filters.x + filters.width);
  await page.setViewportSize(viewports.mobile);
  await page.reload();
  await page.locator('[data-photo="emerald"]').tap();
  await expect(page).toHaveURL(`${origin}/photo/emerald/`);
  await context.close();
});
