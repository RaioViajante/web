import { expect, test, type Locator, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { base, isolate, settleMotion, watchHealth } from "./support";

// The gallery is the "work of art" sticker alone; clicking it peels it off
// and RaioViajante's sixteen drawings pop in where it was.

const pieces = (page: Page) =>
  page
    .locator("#gallery-collection")
    .getByRole("button", { name: /^(View|Ver) / });

async function tabTo(page: Page, target: Locator) {
  for (
    let i = 0;
    i < 30 && !(await target.evaluate((el) => el === document.activeElement));
    i++
  )
    await page.keyboard.press("Tab");
  await expect(target).toBeFocused();
}

for (const width of [1440, 390, 320]) {
  test(`Gallery cover, viewer, keyboard, assets and downloads at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    const external: string[] = [];
    await isolate(page, external);
    const health = watchHealth(page);
    await page.goto(base("root") + "/gallery");
    const collection = page.locator("#gallery-collection");
    const cover = page.getByRole("button", { name: "Reveal the drawings" });
    // Only the sticker: no sticker sheet, profiles, sections or ZIP.
    await expect(cover).toBeVisible();
    await expect(page.locator(".gallery-cover-hint")).toHaveText(
      "click the sticker",
    );
    await expect(collection).toBeHidden();
    await expect(page.getByRole("button", { name: /^View / })).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(
      /Branding|Profiles|Personal|\.zip/,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await tabTo(page, cover);
    await expect(cover).toHaveCSS("outline-style", "solid");
    await page.keyboard.press(width === 390 ? "Space" : "Enter");
    // The sticker leaves, and the drawings take its place and the focus.
    await expect(collection).toBeVisible();
    await expect(page.locator(".gallery-cover")).toBeHidden();
    await expect(collection).toBeFocused();
    await expect(collection).toHaveAttribute(
      "aria-label",
      "Drawings, 16 pieces",
    );
    await expect(pieces(page)).toHaveCount(16);

    await page.keyboard.press("Tab");
    const first = page.getByRole("button", {
      name: "View Neon Code Lab Celebration",
    });
    await expect(first).toBeFocused();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading")).toHaveText(
      "Neon Code Lab Celebration",
    );
    await expect(dialog).toContainText("1 / 16");
    await expect(dialog).toContainText("drawing");
    for (const arrow of [
      dialog.getByRole("button", { name: "Previous artwork" }),
      dialog.getByRole("button", { name: "Next artwork" }),
    ]) {
      await expect
        .poll(async () => (await arrow.boundingBox())!.width)
        .toBeGreaterThanOrEqual(44);
      await expect
        .poll(async () => (await arrow.boundingBox())!.height)
        .toBeGreaterThanOrEqual(44);
    }
    await page.keyboard.press("ArrowLeft");
    await expect(dialog.getByRole("heading")).toHaveText(
      "When the Bells Go Quiet",
    );
    await expect(dialog).toContainText("16 / 16");
    await page.keyboard.press("ArrowRight");
    await dialog
      .getByRole("button", { name: "Next artwork", exact: true })
      .click();
    await expect(dialog.getByRole("heading")).toHaveText(
      "Melancholic Purple Portrait",
    );
    await dialog
      .getByRole("button", { name: "Previous artwork", exact: true })
      .click();
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      expect(
        await page.evaluate(() =>
          Boolean(document.activeElement?.closest("dialog")),
        ),
      ).toBe(true);
    }
    await settleMotion(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const link = dialog.getByRole("link", { name: "download", exact: true });
    await expect(link).toHaveAttribute(
      "download",
      "raioviajante-personal-neon-code-lab-celebration.webp",
    );
    const downloadPromise = page.waitForEvent("download");
    await link.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(
      "raioviajante-personal-neon-code-lab-celebration.webp",
    );
    expect(readFileSync((await download.path())!)).toEqual(
      readFileSync("packages/design/assets/gallery/laboratory.webp"),
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(first).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.mouse.click(2, 2);
    await expect(dialog).toHaveCount(0);
    await expect(first).toBeFocused();

    for (const image of await collection.locator("img").all()) {
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveJSProperty("complete", true);
      expect(
        await image.evaluate((node) => (node as HTMLImageElement).naturalWidth),
      ).toBeGreaterThan(0);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    expect(external).toEqual([]);
    expect(health).toEqual([]);
  });
}

async function recordSounds(page: Page) {
  await isolate(page, []);
  await page.addInitScript(() => {
    const sounds: unknown[] = [];
    Object.assign(window, { sounds });
    window.addEventListener("rv-sound", (event) =>
      sounds.push((event as CustomEvent).detail),
    );
  });
  await page.setViewportSize({ width: 1440, height: 900 });
}

async function revealRecordingSounds(page: Page) {
  await recordSounds(page);
  await page.goto(base("root") + "/gallery");
  await page.getByRole("button", { name: "Reveal the drawings" }).click();
}

const recordedSounds = (page: Page) =>
  page.evaluate(() => (window as unknown as { sounds: unknown[] }).sounds);

async function scrollThroughCollage(page: Page) {
  await page.mouse.move(800, 450);
  const last = page.locator(".gallery-piece").last();
  await expect(async () => {
    await page.mouse.wheel(0, 500);
    // At the very bottom of the page it can measure a hair under 1.
    await expect(last).toBeInViewport({ ratio: 0.99, timeout: 200 });
  }).toPass();
}

test("Clicking the sticker peels it off before the drawings appear", async ({
  page,
}) => {
  await revealRecordingSounds(page);
  const board = page.locator(".gallery-redesign");
  await expect(board).toHaveAttribute("data-phase", "peeling");
  await expect(page.locator(".gallery-cover img")).toHaveCSS(
    "animation-name",
    "gallery-cover-peel",
  );
  await expect(page.locator("#gallery-collection")).toBeHidden();
  // A second activation while it peels does nothing.
  await page
    .locator(".gallery-cover button")
    .evaluate((button) => (button as HTMLButtonElement).click());
  await expect(board).toHaveAttribute("data-phase", "open");
  await expect(page.locator("#gallery-collection")).toBeVisible();
  await expect(page.locator(".gallery-cover")).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Reveal the drawings" }),
  ).toHaveCount(0);
  const sounds = await recordedSounds(page);
  expect(sounds[0]).toBe("gallery-spread");
  expect(sounds.filter((sound) => sound === "gallery-spread")).toHaveLength(1);
});

test("The drawings pop in once each, with the gallery sound, on scroll", async ({
  page,
}) => {
  await revealRecordingSounds(page);
  await expect(page.locator("#gallery-collection")).toBeVisible();
  // The first ones pop where the sticker was, without scrolling.
  await expect(page.locator(".gallery-piece").first()).not.toHaveAttribute(
    "data-pop",
    "waiting",
  );
  await expect(
    page.locator('.gallery-piece[data-pop="waiting"]'),
  ).not.toHaveCount(0);
  await scrollThroughCollage(page);
  await expect(page.locator(".gallery-piece[data-pop]")).toHaveCount(0);
  await expect(page.locator(".gallery-piece").last()).toHaveCSS("opacity", "1");
  const sounds = await recordedSounds(page);
  expect(sounds).toEqual(["gallery-spread", ...Array(16).fill("gallery")]);
  await page.mouse.wheel(0, -2000);
  await page.mouse.wheel(0, 2000);
  await page.waitForTimeout(300);
  expect(await recordedSounds(page)).toEqual(sounds);
});

test("A focused drawing appears at once, before it scrolls into view", async ({
  page,
}) => {
  await revealRecordingSounds(page);
  const piece = page.locator(".gallery-piece").last();
  await expect(piece).toHaveAttribute("data-pop", "waiting");
  await piece.focus();
  await expect(piece).not.toHaveAttribute("data-pop", "waiting");
  await expect(piece).toHaveCSS("opacity", "1");
});

test("Under reduced motion the sticker leaves at once and nothing pops", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await recordSounds(page);
  await page.goto(base("root") + "/gallery");
  const cover = page.getByRole("button", { name: "Reveal the drawings" });
  await expect(cover.locator("img")).toHaveCSS("animation-name", "none");
  await cover.press("Space");
  await expect(page.locator("#gallery-collection")).toBeVisible();
  await expect(page.locator(".gallery-redesign")).toHaveAttribute(
    "data-phase",
    "open",
  );
  expect(
    await page
      .locator(".gallery-redesign")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
  await expect(page.locator(".gallery-piece[data-pop]")).toHaveCount(0);
  await scrollThroughCollage(page);
  // Only the cover's own click: nothing pops, so nothing else plays.
  expect(await recordedSounds(page)).toEqual(["gallery"]);
  await page
    .getByRole("button", { name: "View Neon Code Lab Celebration" })
    .click();
  expect(
    await page
      .getByRole("dialog")
      .evaluate((node) => getComputedStyle(node).animationName),
  ).toBe("none");
});

for (const path of ["/gallery", "/pt/gallery"])
  test(`${path} passes axe with the sticker alone and with the drawings`, async ({
    page,
  }) => {
    await isolate(page, []);
    await page.goto(base("root") + path);
    await settleMotion(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.locator(".gallery-cover button").click();
    await expect(page.locator("#gallery-collection")).toBeVisible();
    await settleMotion(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

test("The drawings are there without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await isolate(page, []);
  await page.goto(base("root") + "/gallery");
  await expect(page.locator("#gallery-collection")).toBeVisible();
  await expect(page.locator("#gallery-collection img")).toHaveCount(16);
  await expect(
    page.getByRole("button", { name: "Reveal the drawings" }),
  ).toBeHidden();
  await context.close();
});

test("Gallery uses one shared sound voice per entry and activation, gated by the preference", async ({
  page,
}) => {
  await isolate(page, []);
  const health = watchHealth(page);
  // Observe synthesis requests, never audio output or playback timing.
  await page.addInitScript(() => {
    const original = AudioContext.prototype.createOscillator;
    Object.assign(window, { galleryVoices: 0 });
    AudioContext.prototype.createOscillator = function () {
      (window as unknown as { galleryVoices: number }).galleryVoices++;
      return original.call(this);
    };
  });
  const voices = () =>
    page.evaluate(
      () => (window as unknown as { galleryVoices: number }).galleryVoices,
    );
  // Press the stationary pointer, so a retry cannot move it and play a
  // genuine second hover voice.
  const pressInPlace = async () => {
    await page.mouse.down();
    await page.mouse.up();
  };
  await page.goto(base("root") + "/gallery");
  const cover = page.getByRole("button", { name: "Reveal the drawings" });
  await expect(cover).toHaveAttribute("data-sound", "gallery");
  await cover.hover();
  expect(await voices()).toBe(0);
  await page.locator("[data-sound-toggle]").click();
  await expect(page.locator("[data-sound-toggle]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const beforeHover = await voices();
  await cover.hover();
  expect(await voices()).toBe(beforeHover + 1);
  // Transitions inside the same control must not count as another entry.
  await cover.locator("img").evaluate((el) =>
    el.dispatchEvent(
      new PointerEvent("pointerover", {
        bubbles: true,
        pointerType: "mouse",
        relatedTarget: el.parentElement,
      }),
    ),
  );
  expect(await voices()).toBe(beforeHover + 1);
  await pressInPlace();
  // The peel's own voice plays.
  expect(await voices()).toBeGreaterThan(beforeHover + 1);
  await expect(page.locator("#gallery-collection")).toBeVisible();
  // Let the pops in view finish before counting single activations.
  await expect
    .poll(() =>
      page
        .locator("#gallery-collection")
        .evaluate((el) => el.getAnimations({ subtree: true }).length),
    )
    .toBe(0);
  const piece = page.getByRole("button", {
    name: "View Neon Code Lab Celebration",
  });
  await expect(
    page.locator('#gallery-collection button[data-sound="gallery"]'),
  ).toHaveCount(16);
  await piece.hover();
  const beforeClick = await voices();
  await pressInPlace();
  expect(await voices()).toBe(beforeClick + 1);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(piece).toBeFocused();
  // A synchronous burst across distinct drawings is bounded by the shared throttle.
  const beforeBurst = await voices();
  await page.locator(".gallery-piece").evaluateAll((els) => {
    for (const el of els)
      el.dispatchEvent(
        new PointerEvent("pointerover", {
          bubbles: true,
          pointerType: "mouse",
        }),
      );
  });
  expect((await voices()) - beforeBurst).toBeLessThanOrEqual(1);
  await page.locator("[data-sound-toggle]").click();
  await expect(page.locator("[data-sound-toggle]")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  const muted = await voices();
  await piece.hover();
  await piece.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Next artwork" }).click();
  await dialog.getByRole("button", { name: "Previous artwork" }).click();
  await page.keyboard.press("Escape");
  expect(await voices()).toBe(muted);
  expect(health).toEqual([]);
});

const galleryAlts = (page: Page) =>
  page
    .locator("#gallery-collection img")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("alt") ?? ""),
    );

for (const width of [1440, 390])
  test(`Portuguese Gallery cover, viewer and download at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    const external: string[] = [];
    await isolate(page, external);
    const health = watchHealth(page);
    await page.goto(base("root") + "/gallery");
    const english = await galleryAlts(page);
    await page.goto(base("root") + "/pt/gallery");
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Um quebra-cabeça visual",
    );
    // Every alt text is translated; none is left in English or invented.
    const portuguese = await galleryAlts(page);
    expect(portuguese).toHaveLength(16);
    expect(portuguese).toHaveLength(english.length);
    portuguese.forEach((alt, index) => {
      expect(alt).not.toBe("");
      expect(alt).not.toBe(english[index]);
    });
    const collection = page.locator("#gallery-collection");
    const cover = page.getByRole("button", { name: "Mostrar os desenhos" });
    await expect(cover).toBeVisible();
    await expect(page.locator(".gallery-cover-hint")).toHaveText(
      "clique no adesivo",
    );
    await expect(collection).toBeHidden();
    await tabTo(page, cover);
    await page.keyboard.press(width === 390 ? "Space" : "Enter");
    await expect(collection).toBeVisible();
    await expect(collection).toBeFocused();
    await expect(collection).toHaveAttribute(
      "aria-label",
      "Desenhos, 16 obras",
    );
    await expect(pieces(page)).toHaveCount(16);

    await page
      .getByRole("button", { name: "Ver Neon Code Lab Celebration" })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading")).toHaveText(
      "Neon Code Lab Celebration",
    );
    await expect(dialog).toContainText("1 / 16");
    await expect(dialog).toContainText("desenho");
    await expect(
      dialog.getByRole("button", { name: "Obra anterior" }),
    ).toHaveText("←");
    await expect(
      dialog.getByRole("button", { name: "Próxima obra" }),
    ).toHaveText("→");
    await page.keyboard.press("ArrowLeft");
    await expect(dialog.getByRole("heading")).toHaveText(
      "When the Bells Go Quiet",
    );
    await page.keyboard.press("ArrowRight");
    await settleMotion(page);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await expect(
      dialog.getByRole("link", { name: "baixar", exact: true }),
    ).toHaveAttribute(
      "download",
      "raioviajante-personal-neon-code-lab-celebration.webp",
    );
    await dialog.getByRole("button", { name: "fechar", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    expect(external).toEqual([]);
    expect(health).toEqual([]);
  });

test("Portuguese Gallery drawings are there without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await isolate(page, []);
  await page.goto(base("root") + "/pt/gallery");
  await expect(page.locator("#gallery-collection")).toBeVisible();
  await expect(page.locator("#gallery-collection img")).toHaveCount(16);
  await expect(
    page.getByRole("button", { name: "Mostrar os desenhos" }),
  ).toBeHidden();
  await context.close();
});
