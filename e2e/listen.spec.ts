import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { staticHeaders } from "../security/headers";
import { listenPort } from "../security/local-servers.mjs";
import { LISTEN } from "../site/sites";

const origin = "http://127.0.0.1:" + listenPort;

const outsideRequests = new WeakMap<object, string[]>();
test.beforeEach(async ({ page }) => {
  const external: string[] = [];
  outsideRequests.set(page, external);
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    external.push(url.origin);
    return route.abort();
  });
});
test.afterEach(({ page }) => expect(outsideRequests.get(page)).toEqual([]));

for (const viewport of [
  { width: 1440, height: 1000 },
  { width: 390, height: 844 },
]) {
  test(
    "listen public pages and keyboard at " + viewport.width + "px",
    async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      const api: string[] = [];
      await page.route("**/api/**", (route) => {
        api.push(new URL(route.request().url()).pathname);
        return route.fulfill({
          status: 401,
          contentType: "application/problem+json",
          body: "{}",
        });
      });

      const home = await page.goto(origin + "/#sign-in-failed");
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        LISTEN.href + "/og-image.jpg",
      );
      const socialImage = await page.request.get(origin + "/og-image.jpg");
      expect(socialImage.status()).toBe(200);
      expect(socialImage.headers()["content-type"]).toMatch(/^image\/jpeg\b/);
      const signIn = page.getByRole("link", { name: "Continue with GitHub" });
      await expect(signIn).toHaveAttribute("href", "/api/auth/github");
      const excerpt = page.locator("blockquote");
      await expect(excerpt).toHaveAttribute("lang", "pt-BR");
      await expect(excerpt).toHaveText(
        "Durante todo um dia monótono, escuro e sem ruído, no outono daquele ano, quando as nuvens pendiam baixas e pesadas no céu, eu vinha atravessando sozinho, a cavalo, uma região singularmente erma. […] Não sei explicar, mas, ao primeiro olhar sobre o edifício, uma melancolia insuportável invadiu meu espírito.",
      );
      await expect(page.locator("figcaption")).toHaveText(
        "Edgar Allan Poe, The Fall of the House of Usher",
      );
      await expect(page.getByRole("status")).toHaveText(
        "Sign-in didn’t finish. Try again.",
      );
      await expect(page).toHaveURL(origin + "/");
      expect(
        await signIn.evaluate((link) => link.getBoundingClientRect().height),
      ).toBeGreaterThanOrEqual(44);
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("link", { name: "Skip to content" }),
      ).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("main")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(signIn).toBeFocused();
      for (const { key, value } of staticHeaders("listen"))
        expect(home?.headers()[key.toLowerCase()], key).toBe(value);

      for (const path of [
        "/",
        "/not-owner",
        "/privacy",
        "/missing-listen-page",
      ]) {
        const response = await page.goto(origin + path);
        expect(response?.status(), path).toBe(
          path.startsWith("/missing") ? 404 : 200,
        );
        if (path === "/") await expect(signIn).toBeVisible();
        if (path === "/not-owner") {
          await expect(page.getByRole("heading", { level: 1 })).toHaveText(
            "This GitHub account isn't the owner's",
          );
          await expect(signIn).toHaveCount(0);
        }
        if (path.startsWith("/missing"))
          await expect(page.locator("[data-requested-path]")).toHaveText(path);
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
          "content",
          "noindex, nofollow",
        );
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          path,
        ).toBeLessThanOrEqual(viewport.width);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        expect(
          violations.map(({ id, nodes }) => ({
            id,
            nodes: nodes.map(({ target }) => target),
          })),
          path,
        ).toEqual([]);
      }
      expect(api).toEqual(["/api/me", "/api/me"]);
    },
  );
}

test("listen waits for the account and keeps it visible if sign-out fails", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  let returnAccount!: () => void;
  const releaseAccount = new Promise<void>((resolve) => {
    returnAccount = resolve;
  });
  await page.route("**/api/me", async (route) => {
    await releaseAccount;
    return route.fulfill({
      headers: {
        "set-cookie":
          "__Host-listen-csrf=fixture; Secure; Path=/; SameSite=Lax",
      },
      json: { login: "demo-owner", name: "Demo Owner" },
    });
  });
  let attempts = 0;
  await page.route("**/api/auth/logout", (route) => {
    expect(route.request().method()).toBe("POST");
    expect(route.request().headers()["x-csrf-token"]).toBe("fixture");
    return route.fulfill({ status: ++attempts === 1 ? 503 : 204 });
  });

  await page.goto(origin);
  const signIn = page.getByRole("link", { name: "Continue with GitHub" });
  await expect(page.getByRole("status")).toHaveText("Checking sign-in…");
  await expect(signIn).toHaveCount(0);
  returnAccount();
  await expect(
    page.getByText("Reading arrives in the next update."),
  ).toBeVisible();
  await expect(
    page.getByText("Signed in as @demo-owner", { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole("navigation").getByRole("link")).toHaveCount(1);
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(page.locator("blockquote")).toHaveCount(0);
  const signOut = page.getByRole("button", { name: "Sign out" });
  await signOut.click();
  await expect(page.getByRole("alert")).toContainText("Sign-out didn’t finish");
  await expect(signOut).toBeEnabled();
  await signOut.focus();
  await page.keyboard.press("Enter");
  await expect(signIn).toBeFocused();
  await expect(
    page.getByText("Reading arrives in the next update."),
  ).toHaveCount(0);
});

test("listen offers retry when the server is unavailable", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/me", (route) =>
    route.fulfill({ status: ++attempts === 1 ? 503 : 401 }),
  );
  await page.goto(origin);
  await expect(page.getByRole("status")).toContainText(
    "The server didn’t respond",
  );
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("link", { name: "Continue with GitHub" }),
  ).toBeFocused();
});
