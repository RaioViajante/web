import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let root: string;

/** A repository whose packages/design is called `name`, seen from `app`. */
function repository(name: string, app: string, base = root) {
  const design = join(base, "packages/design");
  mkdirSync(join(design, "styles"), { recursive: true });
  mkdirSync(join(base, app), { recursive: true });
  writeFileSync(join(design, "package.json"), JSON.stringify({ name }));
  writeFileSync(join(design, "styles/tokens.css"), ":root { --bg: #123456; }");
  vi.spyOn(process, "cwd").mockReturnValue(join(base, app));
}

// themeColor() remembers its answer, so each test loads the modules afresh.
const load = async () => ({
  ...(await import("../package-directory")),
  ...(await import("../theme-color")),
});

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "design-directory-"));
  vi.resetModules();
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

describe("finding the package from an app", () => {
  it.each([
    ["apps/root", 2],
    ["apps/listen/web", 3],
  ])("from %s, %i levels up", async (app, levels) => {
    repository("@raioviajante/design", app);
    const { levelsToRoot, themeColor } = await load();
    expect(levelsToRoot()).toBe(levels);
    expect(await themeColor()).toBe("#123456");
  });

  it("goes by the package's name, not by the folder's", async () => {
    // From apps/listen/web, two levels up is apps/: another packages/design
    // there must not be taken for ours.
    repository("something-else", "listen/web", join(root, "apps"));
    repository("@raioviajante/design", "apps/listen/web");
    const { levelsToRoot } = await load();
    expect(levelsToRoot()).toBe(3);
  });

  it("fails clearly when no candidate is the package", async () => {
    repository("something-else", "apps/root");
    const { levelsToRoot } = await load();
    expect(() => levelsToRoot()).toThrow(/@raioviajante\/design not found/);
  });
});
