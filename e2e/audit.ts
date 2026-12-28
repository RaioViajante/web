import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { LOCALES } from "../site/locales";
import {
  base,
  expectedDocumentLocale,
  isMissingPath,
  isolate,
  settleMotion,
  watchHealth,
  type Host,
} from "./support";

/**
 * WCAG 2.5.8 on a settled page: a target is 24px, or has 24px to itself. axe
 * measures the element's box, so a target it reports is probed for the area that
 * really answers a press (roll's header links reach 44px through `::after`). The
 * one exemption is roll's pile, where photos overlap on purpose ("essential")
 * and can be dragged apart and zoomed. No other rule skips it.
 */
export async function targetSize(page: Page, at: string) {
  const { violations } = await new AxeBuilder({ page })
    .withRules(["target-size"])
    .analyze();
  const problems: string[] = [];
  for (const node of violations.flatMap((violation) => violation.nodes)) {
    const target = node.target.join(" ");
    const fine = await page
      .locator(target)
      .first()
      .evaluate((el) => {
        if (el.closest("[data-pile]")) return true;
        el.scrollIntoView({ block: "center", behavior: "instant" });
        const { x, y, width, height } = el.getBoundingClientRect();
        // Just inside the edges of a 24px square around the center.
        return [
          [0, -11.5],
          [0, 11.5],
          [-11.5, 0],
          [11.5, 0],
        ].every(([dx, dy]) =>
          el.contains(
            document.elementFromPoint(
              x + width / 2 + dx!,
              y + height / 2 + dy!,
            ),
          ),
        );
      });
    if (!fine) problems.push(`${at}: axe target-size: ${target}`);
  }
  return problems;
}

export async function audit(
  page: Page,
  site: Host,
  path: string,
  width: number,
  beforeGoto?: (page: Page) => Promise<void>,
) {
  const problems: string[] = [];
  const at = `[${site}] ${path} [${width}px]`;
  const health = watchHealth(
    page,
    isMissingPath(path) ? base(site) + path : undefined,
  );
  const external: string[] = [];
  await isolate(page, external);
  await beforeGoto?.(page);

  const response = await page.goto(base(site) + path, { waitUntil: "load" });
  const missing = isMissingPath(path);
  if (missing ? response?.status() !== 404 : response?.status() !== 200)
    // Astro's preview answers an unknown path with its own 404; Next serves the app's.
    problems.push(
      `${at}: HTTP ${response?.status()}, expected ${missing ? 404 : 200}`,
    );
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => window.innerWidth)).toBe(width);

  // Accessibility first, before anything scrolls and triggers lazy third-party UI.
  // `label-content-name-mismatch` (WCAG 2.5.3) is experimental in axe, so it is
  // off by default; enable it so every page in both locales is checked.
  // `target-size` (WCAG 2.5.8) is off by default too; see targetSize above.
  await settleMotion(page);
  const axe = await new AxeBuilder({ page })
    .options({ rules: { "label-content-name-mismatch": { enabled: true } } })
    .analyze();
  for (const violation of axe.violations)
    for (const node of violation.nodes.slice(0, 3))
      problems.push(
        `${at}: axe ${violation.id} (${violation.impact}): ${node.target.join(" ")} — ${violation.help}`,
      );
  problems.push(...(await targetSize(page, at)));

  // Root and Dump localize Portuguese misses. Docs and Lab intentionally serve
  // their English static 404 until their own locale work ships.
  const lang = await page.evaluate(() => document.documentElement.lang);
  const wantedLang = LOCALES[expectedDocumentLocale(site, path)].htmlLang;
  if (lang !== wantedLang)
    problems.push(`${at}: <html lang> is "${lang}", expected "${wantedLang}"`);

  // One h1 and a main landmark on real pages (the 404 and search included).
  const structure = await page.evaluate(() => ({
    h1: document.querySelectorAll("h1").length,
    main: document.querySelectorAll("main, [role=main]").length,
  }));
  if (structure.h1 !== 1) problems.push(`${at}: ${structure.h1} h1 elements`);
  if (structure.main !== 1)
    problems.push(`${at}: ${structure.main} main landmarks`);

  // Overflow: the document must not scroll sideways, and nothing may poke out
  // of the viewport unless a scrollable container clips it (code blocks).
  const overflow = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const scrolls = (el: Element) =>
      /(auto|scroll|hidden|clip)/.test(getComputedStyle(el).overflowX);
    const offenders: string[] = [];
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.right <= vw + 1) continue;
      let clipped = false;
      for (
        let a = el.parentElement;
        a && a !== document.documentElement;
        a = a.parentElement
      )
        if (a !== document.body && scrolls(a)) {
          clipped = true;
          break;
        }
      if (!clipped && getComputedStyle(el).position !== "fixed")
        offenders.push(
          `${el.tagName.toLowerCase()}${el.className ? "." + String(el.className).split(" ")[0] : ""} right=${Math.round(r.right)}`,
        );
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: vw,
      bodyHidden:
        scrolls(document.body) &&
        getComputedStyle(document.body).overflowX !== "visible",
      offenders: offenders.slice(0, 3),
    };
  });
  if (overflow.scrollWidth > overflow.clientWidth)
    problems.push(
      `${at}: horizontal document overflow: scrollWidth=${overflow.scrollWidth} clientWidth=${overflow.clientWidth}`,
    );
  if (overflow.offenders.length)
    problems.push(
      `${at}: content outside the viewport: ${overflow.offenders.join(", ")}`,
    );

  // Scroll to the bottom so lazy images load, then look for broken ones.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle");
  const broken = await page.evaluate(() =>
    [...document.images]
      .filter((img) => img.complete && img.naturalWidth === 0 && img.currentSrc)
      .map((img) => img.currentSrc),
  );
  for (const src of broken) problems.push(`${at}: broken image ${src}`);

  for (const message of health) problems.push(`${at}: ${message}`);
  for (const url of external)
    problems.push(`${at}: non-local request blocked: ${url}`);
  return problems;
}
