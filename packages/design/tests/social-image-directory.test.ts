import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, expect, it, vi } from "vitest";

const packages = resolve(fileURLToPath(import.meta.url), "../../..");
const roots: string[] = [];

// The card, drawn as if the build ran from `app` in this repository.
async function card(app: string) {
  const root = mkdtempSync(join(tmpdir(), "social-image-"));
  roots.push(root);
  mkdirSync(join(root, app), { recursive: true });
  symlinkSync(packages, join(root, "packages"));
  vi.spyOn(process, "cwd").mockReturnValue(join(root, app));
  vi.resetModules();
  const { createSocialImage } = await import("../social-image");
  const image = await createSocialImage("s", "A title", "https://example.com");
  return Buffer.from(await image.arrayBuffer());
}

afterEach(() => {
  vi.restoreAllMocks();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true });
});

it("draws the same card from apps/<site> and from apps/listen/web", async () => {
  const site = await card("apps/root");
  const listen = await card("apps/listen/web");
  expect(site.subarray(1, 4).toString()).toBe("PNG");
  expect(listen.equals(site)).toBe(true);
});
