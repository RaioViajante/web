import { test, expect } from "@playwright/test";
import { audit, targetSize } from "./audit";
import {
  base,
  expectedDocumentLocale,
  inventory,
  isolate,
  missingPath,
  narrow,
  settleMotion,
  sites,
  viewports,
} from "./support";

test("missing-page language policy is host-specific", () => {
  expect(expectedDocumentLocale("root", "/pt/e2e-missing-page")).toBe("pt-BR");
  expect(expectedDocumentLocale("dump", "/pt/e2e-missing-page")).toBe("pt-BR");
  expect(expectedDocumentLocale("docs", "/pt/e2e-missing-page")).toBe("en");
  expect(expectedDocumentLocale("lab", "/pt/e2e-missing-page")).toBe("en");
  expect(expectedDocumentLocale("docs", "/pt/guide/")).toBe("pt-BR");
});

test.describe("page audits", () => {
  test.describe.configure({ mode: "parallel" });

  // Every sitemap document, every search page and one missing route of each app,
  // at both viewports: axe, browser health, horizontal overflow and broken images
  // (see audit.ts). The page list is read from each app's own sitemap at run time.
  for (const site of sites)
    for (const [name, { width, height }] of Object.entries(viewports))
      test(`${site} pages at ${width}px (${name})`, async ({ browser }) => {
        const { paths, search, searches, missing } = await inventory(site);
        const context = await browser.newContext({
          viewport: { width, height },
          deviceScaleFactor: 1,
        });
        const page = await context.newPage();
        const problems: string[] = [];
        const targets = [
          ...paths,
          search,
          `${search}?q=sweep`,
          missingPath,
          ...searches,
          ...missing,
        ];
        for (const path of new Set(targets))
          problems.push(...(await audit(page, site, path, width)));
        await context.close();
        console.log(
          `[${site}] ${new Set(targets).size} pages at ${width}px, ${problems.length} problems`,
        );
        expect(problems.join("\n"), `${problems.length} problems`).toBe("");
      });

  // Links that share a line at 390px wrap onto neighbouring lines at 320px.
  for (const site of sites)
    test(`${site} targets keep their space at ${narrow.width}px`, async ({
      browser,
    }) => {
      const { paths, search, searches, missing } = await inventory(site);
      const context = await browser.newContext({ viewport: narrow });
      const page = await context.newPage();
      await isolate(page, []);
      const problems: string[] = [];
      for (const path of [
        ...paths,
        search,
        missingPath,
        ...searches,
        ...missing,
      ]) {
        await page.goto(base(site) + path);
        await settleMotion(page);
        problems.push(
          ...(await targetSize(page, `[${site}] ${path} [${narrow.width}px]`)),
        );
      }
      await context.close();
      expect(problems.join("\n"), `${problems.length} problems`).toBe("");
    });
});
