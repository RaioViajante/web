import assert from "node:assert/strict";
import { aboutCopy } from "../lib/about.ts";
import { contactCopy } from "../lib/contact.ts";
import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import test from "node:test";
import { checkLocaleInventory } from "../../../seo/locale.ts";
import {
  isReservedPath,
  localeParticipation,
  localeOfPath,
  participates,
} from "../../../site/locales.ts";
import {
  counterpartsOf,
  declaredPages,
  publishedLocales,
  routeOfPath,
  routes,
  staticDemos,
} from "../lib/routes.ts";
import { affiliateDisclosure, gear } from "../lib/setup.ts";
import {
  ptAbout,
  ptContact,
  ptNavigation,
  ptDocsHome,
  ptDumpHome,
  ptLabHome,
  ptNotFound,
  ptPageSeo,
  ptGallery,
  ptGalleryCopy,
  ptGearCategories,
  ptSearchDescriptions,
  ptSetup,
  ptThisSite,
} from "../lib/pt.ts";

// Root's route registry is the one record of which pages exist in which
// locale. These checks keep it honest in both directions (docs/i18n.md, "Route
// and counterpart model"). Root has no framework test runner; this is Node's
// built-in one and imports no framework code.

const app = new URL("../app/", import.meta.url).pathname;

/** The paths of every `page.tsx` under app/, as routes (no dynamic segments exist). */
function builtPages(dir = app) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return builtPages(full);
    if (name !== "page.tsx") return [];
    const route = "/" + relative(app, dir).split(sep).join("/");
    return [route === "/." ? "/" : route.replace(/\/$/, "") || "/"];
  });
}

test("every declared path is a real built page, and every built page is declared", () => {
  const declared = declaredPages()
    .map((page) => page.path)
    .sort();
  assert.deepEqual(builtPages().sort(), declared);
});

test("the registry passes the shared inventory checks for Root", () => {
  assert.deepEqual(
    checkLocaleInventory(
      "root",
      declaredPages().map(({ locale, path, counterparts }) => ({
        locale,
        path,
        counterparts,
      })),
    ),
    [],
  );
});

test("each path belongs to the locale it is declared under", () => {
  for (const { locale, path } of declaredPages())
    assert.equal(localeOfPath(path), locale, path);
});

test("English paths are unprefixed and unchanged", () => {
  const english = Object.fromEntries(
    Object.entries(routes).map(([key, paths]) => [key, paths.en]),
  );
  assert.deepEqual(english, {
    home: "/",
    about: "/about",
    cv: "/cv",
    projects: "/projects",
    "projects-all": "/projects/all",
    "projects-stucco": "/projects/stucco",
    "projects-quadra": "/projects/quadra",
    "projects-order-up": "/projects/order-up",
    contact: "/contact",
    gallery: "/gallery",
    "this-site": "/this-site",
    setup: "/setup",
    terms: "/terms",
    privacy: "/privacy",
    search: "/search",
  });
  for (const path of Object.values(english))
    assert.equal(isReservedPath(path), false);
});

test("counterparts are the other declared locales, never guessed", () => {
  assert.deepEqual(counterpartsOf("about", "en"), [
    { locale: "pt-BR", path: "/pt/about" },
  ]);
  assert.deepEqual(counterpartsOf("about", "pt-BR"), [
    { locale: "en", path: "/about" },
  ]);
  assert.deepEqual(counterpartsOf("contact", "en"), [
    { locale: "pt-BR", path: "/pt/contact" },
  ]);
  assert.deepEqual(counterpartsOf("projects", "en"), [
    { locale: "pt-BR", path: "/pt/projects" },
  ]);
  assert.deepEqual(counterpartsOf("projects-all", "en"), [
    { locale: "pt-BR", path: "/pt/projects/all" },
  ]);
  assert.deepEqual(counterpartsOf("projects-all", "pt-BR"), [
    { locale: "en", path: "/projects/all" },
  ]);
  assert.deepEqual(counterpartsOf("this-site", "en"), [
    { locale: "pt-BR", path: "/pt/this-site" },
  ]);
  assert.deepEqual(counterpartsOf("this-site", "pt-BR"), [
    { locale: "en", path: "/this-site" },
  ]);
  assert.deepEqual(counterpartsOf("setup", "en"), [
    { locale: "pt-BR", path: "/pt/setup" },
  ]);
  assert.deepEqual(counterpartsOf("setup", "pt-BR"), [
    { locale: "en", path: "/setup" },
  ]);
  assert.deepEqual(counterpartsOf("gallery", "en"), [
    { locale: "pt-BR", path: "/pt/gallery" },
  ]);
  assert.deepEqual(counterpartsOf("gallery", "pt-BR"), [
    { locale: "en", path: "/gallery" },
  ]);
});

test("legal pages are declared in both languages with reciprocal counterparts", () => {
  for (const key of ["terms", "privacy"]) {
    assert.deepEqual(Object.keys(routes[key]), ["en", "pt-BR"]);
    assert.deepEqual(counterpartsOf(key, "en"), [
      { locale: "pt-BR", path: `/pt/${key}` },
    ]);
    assert.deepEqual(counterpartsOf(key, "pt-BR"), [
      { locale: "en", path: `/${key}` },
    ]);
  }
});

test("the shipped Portuguese pages include the translated This Site route", () => {
  assert.deepEqual(
    declaredPages()
      .filter((page) => page.locale === "pt-BR")
      .map((page) => page.path)
      .sort(),
    [
      "/pt",
      "/pt/about",
      "/pt/contact",
      "/pt/cv",
      "/pt/gallery",
      "/pt/privacy",
      "/pt/projects",
      "/pt/projects/all",
      "/pt/projects/order-up",
      "/pt/projects/quadra",
      "/pt/projects/stucco",
      "/pt/search",
      "/pt/setup",
      "/pt/terms",
      "/pt/this-site",
    ],
  );
  assert.deepEqual(publishedLocales(), ["en", "pt-BR"]);
});

test("a path resolves to its route and locale, and an undeclared one does not", () => {
  assert.deepEqual(routeOfPath("/pt/about"), { key: "about", locale: "pt-BR" });
  assert.deepEqual(routeOfPath("/pt/gallery"), {
    key: "gallery",
    locale: "pt-BR",
  });
  assert.deepEqual(routeOfPath("/pt/terms"), { key: "terms", locale: "pt-BR" });
  assert.equal(routeOfPath("/pt/missing"), undefined);
});

test("Root participation activates only its published Portuguese routes", () => {
  assert.equal(participates("root", "pt-BR"), true);
  for (const key of [
    "home",
    "about",
    "cv",
    "projects",
    "projects-all",
    "projects-stucco",
    "projects-quadra",
    "projects-order-up",
    "contact",
    "gallery",
    "this-site",
    "setup",
    "terms",
    "privacy",
    "search",
  ])
    assert.ok(routes[key]["pt-BR"], key);
});

test("rollback disables Root participation while its Portuguese routes stay published", (t) => {
  t.after(() => {
    localeParticipation.root["pt-BR"] = true;
  });
  localeParticipation.root["pt-BR"] = false;
  assert.equal(participates("root", "pt-BR"), false);
  assert.deepEqual(
    declaredPages()
      .filter(({ locale }) => locale === "pt-BR")
      .map(({ path }) => path)
      .sort(),
    [
      "/pt",
      "/pt/about",
      "/pt/contact",
      "/pt/cv",
      "/pt/gallery",
      "/pt/privacy",
      "/pt/projects",
      "/pt/projects/all",
      "/pt/projects/order-up",
      "/pt/projects/quadra",
      "/pt/projects/stucco",
      "/pt/search",
      "/pt/setup",
      "/pt/terms",
      "/pt/this-site",
    ],
  );
  assert.equal(participates("dump", "pt-BR"), true);
});

test("Portuguese cross-site links use every active Portuguese homepage", () => {
  const destinations = [ptDumpHome, ptDocsHome, ptLabHome];
  assert.deepEqual(
    destinations.map(({ hrefLang }) => hrefLang),
    ["pt-BR", "pt-BR", "pt-BR"],
  );
  assert.deepEqual(
    destinations.map(({ href }) => href),
    [
      "https://dump.raioviajante.com/pt",
      "https://docs.raioviajante.com/pt/",
      "https://lab.raioviajante.com/pt/",
    ],
  );
  assert.deepEqual(
    ptNotFound.tryInstead
      .filter(({ hrefLang }) => hrefLang === "pt-BR")
      .map(({ href }) => href),
    destinations.map(({ href }) => href),
  );
  assert.equal(
    ptNotFound.tryInstead.some(({ value }) => value.includes("(em inglês)")),
    false,
  );
});

test("Portuguese Contact and About have the English pages' shape, fully written", () => {
  assert.equal(ptPageSeo.contact?.title, "contato");
  assert.equal(ptSearchDescriptions.contact, "Formas de entrar em contato");
  const leaves = (value, path = []) =>
    typeof value === "string"
      ? [path.join(".")]
      : Object.entries(value).flatMap(([key, item]) =>
          leaves(item, [...path, key]),
        );
  for (const [pt, en] of [
    [ptContact, contactCopy],
    [ptAbout, aboutCopy],
  ]) {
    assert.deepEqual(leaves(pt), leaves(en));
    for (const path of leaves(pt)) {
      const value = path.split(".").reduce((item, key) => item[key], pt);
      // Only the About page's English note is empty in English.
      if (path !== "englishNote") assert.ok(value.length > 0, path);
    }
  }
});

test("Portuguese This Site has route, SEO, search and page copy", () => {
  assert.equal(routes["this-site"]["pt-BR"], "/pt/this-site");
  assert.equal(ptPageSeo["this-site"]?.title, "este site");
  assert.equal(
    ptSearchDescriptions["this-site"],
    "Como este site é construído",
  );
  assert.equal(ptThisSite.builtItems.length, 5);
  // Every leaf is a non-empty string; a missing or non-string value fails.
  const strings = (value) => {
    if (typeof value === "string") return [value];
    assert.ok(value && typeof value === "object", `not copy: ${value}`);
    return Object.values(value).flatMap(strings);
  };
  for (const value of strings(ptThisSite)) assert.ok(value.length > 0);
});

test("Portuguese Gallery has route, SEO, search, page and widget copy", () => {
  assert.equal(routes.gallery["pt-BR"], "/pt/gallery");
  assert.equal(ptPageSeo.gallery?.title, "galeria");
  assert.equal(ptSearchDescriptions.gallery, "Arte e imagens");
  assert.ok(ptNavigation.some(({ key }) => key === "gallery"));
  for (const value of Object.values(ptGallery))
    assert.ok(typeof value === "string" && value.length > 0);
  const strings = (value) =>
    typeof value === "string"
      ? [value]
      : Object.values(value ?? {}).flatMap(strings);
  for (const value of strings(ptGalleryCopy)) assert.ok(value.length > 0);
  // Every authored artwork has its own alt text; titles are deliberately absent.
  assert.deepEqual(
    Object.keys(ptGalleryCopy.alts).sort(),
    [
      "between-trees",
      "castle",
      "cats",
      "calves",
      "cow",
      "ferry",
      "hospital",
      "lab",
      "long-way-home",
      "midnight",
      "mirror",
      "portrait",
      "quiet-bells",
      "songs-for-rain",
      "stillness-below",
      "sunset",
    ].sort(),
  );
  // The gallery holds only the drawings: no categories, stickers or ZIP.
  assert.deepEqual(Object.keys(ptGalleryCopy.ui).sort(), [
    "close",
    "collection",
    "coverAlt",
    "download",
    "hint",
    "next",
    "previous",
    "reveal",
    "view",
  ]);
  assert.match(ptGalleryCopy.ui.collection, /\{n\}/);
  assert.match(ptGalleryCopy.ui.view, /\{title\}/);
});

test("Portuguese Setup translates the copy and keeps the gear facts", () => {
  assert.equal(routes.setup["pt-BR"], "/pt/setup");
  assert.equal(ptPageSeo.setup?.title, "setup");
  assert.equal(ptSearchDescriptions.setup, "Ferramentas e setup");
  for (const value of Object.values(ptSetup))
    assert.ok(typeof value === "string" && value.length > 0);
  for (const item of gear)
    assert.ok(ptGearCategories[item.category], item.category);
});

test("Setup discloses affiliate links in both languages", () => {
  assert.ok(gear.some((item) => item.url));
  assert.match(affiliateDisclosure, /affiliate links/);
  assert.match(affiliateDisclosure, /commission/);
  assert.match(ptSetup.disclosure, /links de afiliado/);
  assert.match(ptSetup.disclosure, /comissão/);
  assert.ok(gear.every((item) => !item.url || item.url.startsWith("https://")));
});

test("static demos are never declared as pages, so no index lists them", () => {
  assert.deepEqual(staticDemos, [
    "/work/stucco/",
    "/work/quadra/",
    "/work/order-up/",
  ]);
  for (const { path } of declaredPages())
    assert.equal(path.startsWith("/work"), false, path);
});

test("the Stucco. case is declared in both languages with reciprocal counterparts", () => {
  assert.deepEqual(counterpartsOf("projects-stucco", "en"), [
    { locale: "pt-BR", path: "/pt/projects/stucco" },
  ]);
  assert.deepEqual(counterpartsOf("projects-stucco", "pt-BR"), [
    { locale: "en", path: "/projects/stucco" },
  ]);
  assert.ok(ptPageSeo["projects-stucco"]?.title);
  assert.ok(ptSearchDescriptions["projects-stucco"]);
});

test("the Quadra case is declared in both languages with reciprocal counterparts", () => {
  assert.deepEqual(counterpartsOf("projects-quadra", "en"), [
    { locale: "pt-BR", path: "/pt/projects/quadra" },
  ]);
  assert.deepEqual(counterpartsOf("projects-quadra", "pt-BR"), [
    { locale: "en", path: "/projects/quadra" },
  ]);
  assert.ok(ptPageSeo["projects-quadra"]?.title);
  assert.ok(ptSearchDescriptions["projects-quadra"]);
});

test("Portuguese projects pages have their own metadata and search copy", () => {
  assert.equal(ptPageSeo.projects?.title, "projetos");
  assert.equal(ptPageSeo["projects-all"]?.title, "todos os projetos");
  assert.equal(ptSearchDescriptions.projects, "Projetos e trabalhos");
  assert.equal(
    ptSearchDescriptions["projects-all"],
    "Todos os projetos, por tipo",
  );
});

test("the Order Up! case is declared in both languages with reciprocal counterparts", () => {
  assert.deepEqual(counterpartsOf("projects-order-up", "en"), [
    { locale: "pt-BR", path: "/pt/projects/order-up" },
  ]);
  assert.deepEqual(counterpartsOf("projects-order-up", "pt-BR"), [
    { locale: "en", path: "/projects/order-up" },
  ]);
  assert.ok(ptPageSeo["projects-order-up"]?.title);
  assert.ok(ptSearchDescriptions["projects-order-up"]);
});
