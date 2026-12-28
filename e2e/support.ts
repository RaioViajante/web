import type { ConsoleMessage, Page } from "@playwright/test";
import { ports, rollPort } from "../security/local-servers.mjs";
import { DEFAULT_LOCALE, localeOfPath, type LocaleId } from "../site/locales";

export type Site = "root" | "dump" | "docs" | "lab";
/** The four sites plus roll, which has its own spec (roll.spec.ts). */
export type Host = Site | "roll";
export const sites = Object.keys(ports) as Site[];
export const viewports = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
} as const;
/** The narrowest phone (and WCAG's reflow width): footers and menus wrap most here. */
export const narrow = { width: 320, height: 568 } as const;

export const base = (site: Host) =>
  `http://127.0.0.1:${site === "roll" ? rollPort : ports[site]}`;

// Where each app serves its search page (not in the sitemaps: it is noindex).
export const searchPath: Record<Site, string> = {
  root: "/search",
  dump: "/search",
  docs: "/search/",
  lab: "/search/",
};
export const missingPath = "/e2e-missing-page";
/** A missing page under any locale prefix (`/pt/e2e-missing-page`) counts as missing. */
export const isMissingPath = (path: string) => path.endsWith(missingPath);

/** The language each host intentionally renders for a URL, including misses. */
export function expectedDocumentLocale(site: Host, path: string): LocaleId {
  if (isMissingPath(path) && (site === "docs" || site === "lab"))
    return DEFAULT_LOCALE;
  return localeOfPath(path.split("?")[0]!);
}

/** Every document in the app's own sitemap, plus its search page. No second route list. */
export async function inventory(site: Site) {
  const xml = await (await fetch(`${base(site)}/sitemap.xml`)).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, loc]) => new URL(loc!).pathname,
  );
  if (!paths.length) throw new Error(`${site}: sitemap has no URLs`);
  // A locale the app publishes pages in has its own search page and its own
  // answer for a missing page.
  const prefixes = [
    ...new Set(paths.map((p) => p.match(/^\/pt(?=\/|$)/)?.[0])),
  ].filter((prefix): prefix is string => Boolean(prefix));
  const searches = prefixes.map((prefix) => prefix + searchPath[site]);
  const missing = prefixes.map((prefix) => prefix + missingPath);
  return { paths, search: searchPath[site], searches, missing };
}

const localHosts = new Set(
  [...sites, "roll" as const].map((site) => new URL(base(site)).origin),
);

/**
 * Keeps the suite deterministic and offline. giscus's script is answered with
 * an empty file (the comments widget is third-party and out of scope; our own
 * placeholder and failure UI are tested separately); anything else that is not
 * a local app is aborted and reported.
 */
export async function isolate(page: Page, external: string[]) {
  await page.route(
    (url) => !localHosts.has(url.origin) && /^https?:$/.test(url.protocol),
    (route) => {
      const url = new URL(route.request().url());
      if (url.href === "https://giscus.app/client.js")
        return route.fulfill({
          status: 200,
          contentType: "text/javascript",
          body: "",
        });
      external.push(url.href);
      return route.abort("blockedbyclient");
    },
  );
}

/** Application console and page errors; each ignored message needs a narrow reason. */
export function watchHealth(page: Page, expectedMissing?: string) {
  const problems: string[] = [];
  page.on("pageerror", (error) =>
    problems.push(`page error: ${error.message}`),
  );
  page.on("console", (message: ConsoleMessage) => {
    if (message.type() !== "error" && message.type() !== "warning") return;
    // Reason: the browser logs "Failed to load resource ... 404" for the missing
    // page itself, which is the response the 404 test asks for. Only that exact
    // URL is ignored; a 404 for any asset on it is still reported.
    if (
      expectedMissing &&
      message.location().url === expectedMissing &&
      /Failed to load resource: .* 404/.test(message.text())
    )
      return;
    problems.push(
      `console.${message.type()}: ${message.text()} (${message.location().url})`,
    );
  });
  return problems;
}

/**
 * Page motion (`packages/design/motion.ts`) fades content in for up to about a
 * second after a page appears, and keeps targets below the fold transparent
 * until they scroll into view; axe skips transparent content and measures
 * half-faded text. Switching reduced motion on settles every target at once (a
 * product behavior covered by `packages/design/tests/motion.test.ts`), so audits
 * and geometry checks see the page at rest with all of it visible. Emulation
 * is then cleared; nothing re-animates until the next navigation. Clearing it
 * restarts CSS animations that reduced motion had switched off (a dialog
 * opening), so finite animations are awaited too; endless loops are left alone.
 * Typed titles do not restart: reduced motion marks them done.
 */
export async function settleMotion(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(
    () =>
      !document.querySelector("[data-motion-state]") &&
      // Typed titles are done once reduced motion is on (typed.ts), so
      // clearing the emulation below does not type them again.
      !document.querySelector(".rv-typed:not([data-typed])") &&
      document
        .getAnimations()
        .every(
          (animation) =>
            animation instanceof CSSAnimation ||
            animation instanceof CSSTransition ||
            animation.playState !== "running",
        ),
  );
  await page.emulateMedia({ reducedMotion: null });
  await page.evaluate(async () => {
    // Let the cleared emulation reach style first: that is when CSS
    // animations restart.
    for (let frame = 0; frame < 2; frame++)
      await new Promise((resolve) => requestAnimationFrame(resolve));
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === "running" &&
            animation.effect?.getComputedTiming().iterations !== Infinity,
        )
        .map((animation) => animation.finished.catch(() => undefined)),
    );
  });
}
