import { fileURLToPath } from "node:url";
import { build, type Rolldown } from "vite";
import { beforeAll, describe, expect, it } from "vitest";
import { LOCALE_IDS } from "../../../site/locales";
import { GO, LISTEN, ROLL, SITES } from "../../../site/sites";
import { catalogs } from "../catalog";
import { browserCatalogFor, browserCatalogs } from "../catalog-browser";

// Every page downloads the browser strings in every locale, so the script must
// carry only the ones it reads (docs/performance.md, "browser strings").

const path = (file: string) =>
  fileURLToPath(new URL(`../${file}`, import.meta.url));

/** Leaf paths of a catalog, such as `search.found`. */
function leaves(value: unknown, at = ""): [string, unknown][] {
  if (typeof value !== "object" || value === null) return [[at, value]];
  return Object.entries(value).flatMap(([key, child]) =>
    leaves(child, at ? `${at}.${key}` : key),
  );
}

/**
 * The fixed words of a leaf: the string itself, or the phrases written in a
 * function's body, read from its source so both sides of a condition count.
 */
function phrases(leaf: unknown): string[] {
  if (typeof leaf === "string") return [leaf];
  const body = String(leaf).replace(/^.*?=>/s, "");
  return body
    .split(/[`"'${}()?:=]/)
    .map((text) => text.trim())
    .filter((text) => /\S\s+\S/.test(text));
}

/** Phrases that cannot match code by chance: long, and not one plain lowercase word. */
const distinctive = (leaf: unknown) =>
  phrases(leaf).filter((text) => text.length >= 8 && !/^[a-z]+$/.test(text));

const asText = (value: unknown) =>
  leaves(value).map(([key, leaf]) => [key, String(leaf)]);

describe("browser strings", () => {
  let code = "";
  let modules: string[] = [];

  beforeAll(async () => {
    // The one client script of every page, and the sound entry the lab benches import.
    const result = (await build({
      configFile: false,
      logLevel: "silent",
      build: {
        write: false,
        rolldownOptions: {
          input: [path("behavior.ts"), path("sound/index.ts")],
          preserveEntrySignatures: "strict",
        },
      },
    })) as Rolldown.RolldownOutput;
    const chunks = result.output.filter((item) => item.type === "chunk");
    code = chunks.map((chunk) => chunk.code).join("\n");
    modules = chunks.flatMap((chunk) => chunk.moduleIds);
  });

  it("bundles the browser catalog and never the full one", () => {
    expect(modules).toContain(path("catalog-browser.ts"));
    expect(modules).not.toContain(path("catalog.ts"));
  });

  it.each(LOCALE_IDS)("ships no server-only %s string", (locale) => {
    const browser = new Map(leaves(browserCatalogs[locale]));
    const shared = [...browser.values()].flatMap(phrases).join("\n");
    const serverOnly = leaves(catalogs[locale])
      .filter(([key]) => !browser.has(key))
      .flatMap(([key, leaf]) =>
        distinctive(leaf)
          .filter((text) => !shared.includes(text))
          .map((text) => ({ key, text })),
      );
    expect(serverOnly.length).toBeGreaterThan(25);
    expect(serverOnly.filter(({ text }) => code.includes(text))).toEqual([]);
  });

  it.each(LOCALE_IDS)("ships every %s string the scripts read", (locale) => {
    const texts = leaves(browserCatalogs[locale]).flatMap(([, leaf]) =>
      distinctive(leaf),
    );
    expect(texts.length).toBeGreaterThan(10);
    expect(texts.filter((text) => !code.includes(text))).toEqual([]);
  });

  it("ships no host table: scripts read only the four sites", () => {
    for (const { href } of SITES) expect(code).toContain(href);
    for (const { href } of [ROLL, GO, LISTEN]) expect(code).not.toContain(href);
  });

  // Adding a key here is a decision: every page pays for it, once per locale.
  it.each(LOCALE_IDS)("holds only the listed keys in %s", (locale) => {
    const { blocks, ...rest } = browserCatalogs[locale];
    expect(leaves(rest).map(([key]) => key)).toEqual([
      "shell.onThisPageAria",
      "sound.on",
      "sound.off",
      "sound.aria",
      "lang.names.en",
      "lang.names.pt-BR",
      "search.found",
      "search.nothing",
      "search.unavailable",
      "search.unreachable",
      "search.notPublished",
    ]);
    expect(Object.keys(blocks)).toEqual([
      "copy",
      "copyCommands",
      "copied",
      "files",
      "fileNumber",
      "showAll",
      "showLess",
      "line",
      "lines",
      "callouts",
      "footnotes",
      "footnoteBack",
      "scrollCode",
      "scrollTable",
    ]);
  });

  it.each(LOCALE_IDS)("is part of the full %s catalog, unchanged", (locale) => {
    const full = new Map(asText(catalogs[locale]) as [string, string][]);
    for (const [key, leaf] of asText(browserCatalogs[locale]))
      expect(full.get(key!), key).toBe(leaf);
  });

  it("refuses an unsupported locale instead of falling back to English", () => {
    expect(() => browserCatalogFor("fr" as never)).toThrow(RangeError);
    expect(() => browserCatalogFor(undefined as never)).toThrow(RangeError);
  });
});
