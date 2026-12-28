import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { CONTACT, SITES, siteById, siteOrigins } from "../site/sites.ts";
import { identity } from "../seo/structured-data.ts";

// Dependency direction: site/ imports nothing; design, seo and security import
// site/ (never each other's apps); apps import anything shared; shared code
// never imports an app. See docs/architecture.md.
const root = resolve(fileURLToPath(import.meta.url), "../..");
const skip = new Set(["node_modules", ".next", "dist", ".astro", "coverage", ".git", "test-results"]);
const exts = /\.(ts|tsx|mjs|astro)$/;

// Directories that are apps. listen's web app does not exist yet: until it does,
// the synthetic cases below are what test its rules. Its API is Java.
const apps = ["root", "dump", "docs", "lab", "roll", "go", "listen/web"];
const planned = ["apps/listen/web"];

function files(dir) {
  const out = [];
  if (planned.includes(relative(root, dir)) && !existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...files(path));
    else if (exts.test(name) && !/\.test\./.test(name)) out.push(path);
  }
  return out;
}

function imports(path) {
  const text = readFileSync(path, "utf8");
  return [...text.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1]);
}

function resolved(path, spec) {
  if (spec.startsWith(".")) return relative(root, resolve(path, "..", spec));
  return spec;
}

const layer = (rel) => rel.split("/")[0];

function violations(dirs, forbidden) {
  const bad = [];
  for (const dir of dirs) {
    for (const path of files(join(root, dir))) {
      for (const spec of imports(path)) {
        const target = resolved(path, spec);
        if (forbidden(target, spec)) bad.push(`${relative(root, path)} -> ${spec}`);
      }
    }
  }
  return bad;
}

// Package name -> app directory; every other app's package is named after it.
const appPackage = /^@raioviajante\/(root|dump|docs|lab|roll|go|listen)(\/|$)/;
const packageApp = (target) => {
  const name = appPackage.exec(target)?.[1];
  return name === "listen" ? "listen/web" : name;
};
const isApp = (target) => target.startsWith("apps/") || appPackage.test(target);
const importsAnotherApp = (app, target) =>
  target.startsWith("apps/")
    ? !target.startsWith(`apps/${app}/`)
    : isApp(target) && packageApp(target) !== app;

test("site/ imports nothing from the repository", () => {
  assert.deepEqual(
    violations(["site"], (_t, spec) => spec.startsWith(".") || spec.startsWith("@raioviajante/")),
    [],
  );
});

test("packages/design imports neither seo/, security/, links/ nor any app", () => {
  assert.deepEqual(
    violations(["packages/design"], (target, spec) =>
      isApp(target) || ["seo", "security", "links", "perf", "e2e"].includes(layer(target)),
    ),
    [],
  );
});

const usesObservability = (target, spec) =>
  target.startsWith("packages/observability") ||
  spec.startsWith("@raioviajante/observability");

test("packages/observability imports nothing from the repository; only root and dump use it, on the server", () => {
  const own = "packages/observability";
  assert.deepEqual(
    violations([own], (target, spec) =>
      spec.startsWith("@raioviajante/") || (spec.startsWith(".") && !target.startsWith(`${own}/`)),
    ),
    [],
  );
  assert.deepEqual(
    violations(
      ["apps/docs", "apps/lab", "apps/roll", "apps/go", "apps/listen/web", "packages/design", "seo", "security", "site"],
      usesObservability,
    ),
    [],
  );
  // Nothing is logged from the browser.
  const clients = files(join(root, "apps")).filter(
    (path) =>
      /^\s*["']use client["']/m.test(readFileSync(path, "utf8")) &&
      imports(path).some((spec) => usesObservability(resolved(path, spec), spec)),
  );
  assert.deepEqual(clients, []);
});

test("seo/ and security/ import no app and only the design theme color; security never imports seo/", () => {
  assert.deepEqual(
    violations(["seo", "security"], (target, spec) =>
      isApp(target) ||
      spec.startsWith("@raioviajante/") ||
      (target.startsWith("packages/") && target !== "packages/design/theme-color.ts"),
    ),
    [],
  );
  assert.deepEqual(
    violations(["security"], (target) => layer(target) === "seo"),
    [],
  );
});

test("apps never import another app", () => {
  const bad = apps.flatMap((app) =>
    violations([`apps/${app}`], (target) => importsAnotherApp(app, target)),
  );
  assert.deepEqual(bad, []);
});

test("listen's web may use the shared folders, but no other app, not its API and not the server logger", () => {
  const from = join(root, "apps/listen/web/src/pages/index.astro");
  const crosses = (spec) => importsAnotherApp("listen/web", resolved(from, spec));
  for (const spec of [
    "../lib/player",
    "../../../../../site/sites",
    "../../../../../security/headers",
    "@raioviajante/design/parts",
    "@raioviajante/listen",
  ])
    assert.equal(crosses(spec), false, spec);
  for (const spec of [
    "../../../api/openapi.json",
    "../../../../roll/src/lib/site",
    "@raioviajante/roll",
  ])
    assert.equal(crosses(spec), true, spec);
  for (const spec of [
    "@raioviajante/observability",
    "../../../../../packages/observability/index",
  ])
    assert.ok(usesObservability(resolved(from, spec), spec), spec);
  assert.equal(importsAnotherApp("roll", "@raioviajante/listen"), true);
  assert.equal(importsAnotherApp("roll", "apps/listen/web/src/a.ts"), true);
});

test("roll keeps its own design: only the reduced-motion helper is shared", () => {
  assert.deepEqual(
    violations(["apps/roll"], (target, spec) =>
      (target.startsWith("packages/") || spec.startsWith("@raioviajante/")) &&
      spec !== "@raioviajante/design/reduced-motion",
    ),
    [],
  );
});

test("design no longer exposes SEO or site-config entry points", () => {
  const pkg = JSON.parse(readFileSync(join(root, "packages/design/package.json"), "utf8"));
  for (const key of Object.keys(pkg.exports)) {
    assert.ok(!/seo|sites/.test(key), key);
  }
});

test("site config describes the four production origins and the contact data", () => {
  assert.deepEqual(
    Object.fromEntries(SITES.map((site) => [site.id, site.href])),
    siteOrigins,
  );
  assert.deepEqual(Object.keys(siteOrigins), ["root", "dump", "docs", "lab"]);
  for (const origin of Object.values(siteOrigins)) {
    assert.equal(new URL(origin).origin, origin);
  }
  assert.equal(siteById("dump").href, siteOrigins.dump);
  assert.equal(CONTACT.email, "mail@raioviajante.com");
  assert.equal(CONTACT.cnpj, "53.021.377/0001-93");
});

test("the person identity lives on the root origin", () => {
  assert.equal(new URL(identity.url).origin, siteOrigins.root);
  assert.equal(new URL(identity.id).origin, siteOrigins.root);
});

test("shared code does not hardcode a production origin outside site/", () => {
  const literal = /["'`]https:\/\/(?:(?:dump|docs|lab|roll|go|listen)\.)?raioviajante\.com/;
  const bad = [];
  // Shared code only: editorial prose and content links inside apps keep their
  // literal URLs, and the dump app derives its origin from its environment.
  for (const dir of ["packages/design", "packages/observability", "seo", "security", "links"]) {
    for (const path of files(join(root, dir))) {
      const rel = relative(root, path);
      const lines = readFileSync(path, "utf8").split("\n");
      lines.forEach((line, i) => {
        if (literal.test(line)) bad.push(`${rel}:${i + 1}`);
      });
    }
  }
  assert.deepEqual(bad, []);
});

test("scripts read reduced motion through packages/design/reduced-motion.ts only", () => {
  // Every matchMedia call that asks for reduced motion lives in the one shared
  // module, so motion and sound agree. CSS keeps its own @media rules; prose
  // and comments may name the query. Static client demos under an app's
  // public/ keep their own code (the /work/ exception, apps/root/docs/design.md).
  const owner = "packages/design/reduced-motion.ts";
  const scripts = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs|astro)$/;
  const call = /matchMedia\s*\(([^)]*)\)/g;
  const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
      if (skip.has(name) || name === "public") return [];
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : scripts.test(name) ? [path] : [];
    });
  const bad = [];
  for (const dir of ["apps", "packages"]) {
    for (const path of walk(join(root, dir))) {
      const rel = relative(root, path).split(sep).join("/");
      if (rel === owner || rel.includes("/tests/") || /\.test\./.test(rel)) continue;
      const text = readFileSync(path, "utf8");
      for (const match of text.matchAll(call))
        if (/reduced-motion|REDUCED_MOTION/i.test(match[1]))
          bad.push(`${rel}:${text.slice(0, match.index).split("\n").length}`);
    }
  }
  assert.deepEqual(bad, []);
});
