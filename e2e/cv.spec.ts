import { expect, test } from "@playwright/test";
import { cvCopy } from "../apps/root/lib/cv";
import { ptCv } from "../apps/root/lib/pt";
import { base, isolate, watchHealth } from "./support";

// Root's CV: the print button and the printed sheet. pages.spec.ts audits the
// page itself, like every page in the sitemap.

const pdfPages = (pdf: Buffer) =>
  pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;

for (const [path, copy] of [
  ["/cv", cvCopy],
  ["/pt/cv", ptCv],
] as const) {
  test(`${path} prints as one A4 sheet with every word of the CV`, async ({
    page,
  }) => {
    await isolate(page, []);
    const health = watchHealth(page);
    await page.goto(base("root") + path, { waitUntil: "load" });
    const sheet = page.locator(".cv-sheet");
    await expect(sheet).toBeHidden();
    // No sidebar item is the current page.
    await expect(page.locator(".rv-sidebar [aria-current]")).toHaveCount(0);

    await page.emulateMedia({ media: "print" });
    await expect(sheet).toBeVisible();
    for (const hidden of [".rv-sidebar", ".rv-sound", ".rv-footer"])
      await expect(page.locator(hidden)).toBeHidden();
    await expect(page.locator(".cv-screen")).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

    const text = (await sheet.innerText()).replace(/\s+/g, " ").toLowerCase();
    for (const words of [
      copy.name,
      copy.headline,
      copy.location,
      copy.summary.text,
      ...copy.contact.rows.map((row) => row.value),
      ...copy.experience.jobs.flatMap((job) => [
        job.title,
        job.context,
        job.period,
        ...job.highlights,
      ]),
      copy.experience.order,
      ...copy.skills.groups.map(
        (group) => `${group.name} ${group.items.join(" · ")}`,
      ),
      ...[
        copy.summary,
        copy.experience,
        copy.skills,
        copy.education,
        copy.languages,
      ].map((section) => section.heading),
      ...copy.education.rows.flatMap((row) => [row.name, row.note]),
      ...copy.languages.rows.flatMap((row) => [row.name, row.note]),
    ])
      expect(text).toContain(words.toLowerCase());

    // The sheet clips what does not fit, so one page alone proves little.
    const room = await sheet.evaluate((element) => {
      const bottom = (selector: string) =>
        element.querySelector(selector)!.getBoundingClientRect();
      return (
        bottom(".cv-sheet__foot").top - bottom(".cv-sheet__columns").bottom
      );
    });
    expect(room).toBeGreaterThan(0);
    expect(
      await sheet.evaluate((element) => {
        const right = element.getBoundingClientRect().right;
        return [...element.querySelectorAll("*")].filter(
          (child) => child.getBoundingClientRect().right > right,
        ).length;
      }),
    ).toBe(0);
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdfPages(pdf)).toBe(1);
    // A4 in points.
    expect(pdf.toString("latin1")).toMatch(
      /\/MediaBox\s*\[0 0 59[45][.\d]* 84[12][.\d]*\]/,
    );
    expect(health).toEqual([]);
  });
}

test("the print button opens the print dialog, by keyboard too", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.print = () => {
      document.documentElement.dataset.printed = String(
        Number(document.documentElement.dataset.printed ?? 0) + 1,
      );
    };
  });
  await isolate(page, []);
  await page.goto(`${base("root")}/cv`, { waitUntil: "load" });
  const button = page.getByRole("button", { name: cvCopy.print });
  await button.click();
  await expect(page.locator("html")).toHaveAttribute("data-printed", "1");
  await button.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-printed", "2");
});

test("the CV's print styles stay out of the next page", async ({ page }) => {
  await isolate(page, []);
  const printed = async () => {
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rv-footer")).toBeVisible();
    const pdf = await page.pdf({ preferCSSPageSize: true });
    return {
      pages: pdfPages(pdf),
      size: pdf.toString("latin1").match(/\/MediaBox\s*\[[^\]]*\]/)?.[0],
      styles: await page.evaluate(() =>
        ["html", "body", ".rv-shell", ".rv-column"].map((selector) => {
          const style = getComputedStyle(document.querySelector(selector)!);
          return [style.backgroundColor, style.width, style.margin];
        }),
      ),
    };
  };
  await page.goto(`${base("root")}/contact`, { waitUntil: "load" });
  const direct = await printed();
  await page.emulateMedia({ media: null });
  await page.goto(`${base("root")}/cv`, { waitUntil: "load" });
  await page.getByRole("link", { name: cvCopy.invite.action }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.locator(".cv-sheet")).toHaveCount(0);
  expect(await printed()).toEqual(direct);
});

test("the résumé paths redirect for good", async ({ request }) => {
  for (const [from, to] of [
    ["/resume", "/cv"],
    ["/pt/resume", "/pt/cv"],
  ]) {
    const response = await request.get(base("root") + from, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(to);
  }
});

test("search finds the CV by either word in both languages", async ({
  page,
}) => {
  await isolate(page, []);
  for (const [search, words, path] of [
    ["/search", ["cv", "resume"], "/cv"],
    ["/pt/search", ["cv", "curriculo"], "/pt/cv"],
  ] as const)
    for (const word of words) {
      await page.goto(`${base("root")}${search}?q=${word}`);
      await expect(
        page.locator(`main a[href$="${path}"]`).first(),
      ).toBeVisible();
    }
});
