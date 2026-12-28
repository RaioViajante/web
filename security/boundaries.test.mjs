import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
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

function files(dir) {
  const out = [];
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

const appPackage = /^@raioviajante\/(root|dump|docs|lab|roll|go)(\/|$)/;
const isApp = (target) => target.startsWith("apps/") || appPackage.test(target);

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

test("packages/observability imports nothing from the repository; only root and dump use it, on the server", () => {
  const own = "packages/observability";
  const uses = (target, spec) =>
    target.startsWith(own) || spec.startsWith("@raioviajante/observability");
  assert.deepEqual(
    violations([own], (target, spec) =>
      spec.startsWith("@raioviajante/") || (spec.startsWith(".") && !target.startsWith(`${own}/`)),
    ),
    [],
  );
  assert.deepEqual(
    violations(
      ["apps/docs", "apps/lab", "apps/roll", "apps/go", "packages/design", "seo", "security", "site"],
      uses,
    ),
    [],
  );
  // Nothing is logged from the browser.
  const clients = files(join(root, "apps")).filter(
    (path) =>
      /^\s*["']use client["']/m.test(readFileSync(path, "utf8")) &&
      imports(path).some((spec) => uses(resolved(path, spec), spec)),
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
  const bad = [];
  for (const app of ["root", "dump", "docs", "lab", "roll", "go"]) {
    bad.push(
      ...violations([`apps/${app}`], (target) => {
        if (target.startsWith("apps/")) return !target.startsWith(`apps/${app}/`);
        const m = appPackage.exec(target);
        return Boolean(m && m[1] !== app);
      }),
    );
  }
  assert.deepEqual(bad, []);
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
  const literal = /["'`]https:\/\/(?:(?:dump|docs|lab|roll|go)\.)?raioviajante\.com/;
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
