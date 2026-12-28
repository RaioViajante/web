import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { profileLinks } from "../apps/root/lib/links.ts";
import { hostOrigins, UNPUBLISHED_HOSTS } from "../site/sites.ts";

// go's shortcuts (apps/go/links.json) against the places that own the same
// facts. It lives here because site/ imports nothing and an app never imports
// another app. Repository files only: no network and no build.
const links = JSON.parse(
  readFileSync(new URL("../apps/go/links.json", import.meta.url), "utf8"),
);

// Shortcut -> its label in Root's links.
const labels = {
  github: "GitHub",
  code: "Video Source Code",
  gist: "Gist",
  yt: "YouTube",
  ig: "Instagram",
  x: "X",
  tiktok: "TikTok",
  spotify: "Spotify",
  letterboxd: "Letterboxd",
  pinterest: "Pinterest",
  hf: "Hugging Face",
  kaggle: "Kaggle",
};

// No single source in the repository to compare with: only the general rules in
// apps/go/tests cover it.
const unsourced = ["repo"];

test("every shortcut has a source to compare with, or is listed as having none", () => {
  const origins = Object.values(hostOrigins);
  for (const [slug, destination] of Object.entries(links))
    assert.ok(
      slug in labels ||
        unsourced.includes(slug) ||
        origins.includes(new URL(destination).origin),
      `${slug}: add it to labels or to unsourced`,
    );
});

test("profile shortcuts match Root's links", () => {
  for (const [slug, label] of Object.entries(labels)) {
    const profile = profileLinks.find((link) => link.label === label);
    assert.ok(profile, `Root has no link labelled ${label}`);
    assert.equal(links[slug], profile.href, slug);
  }
});

test("site shortcuts match the production origins", () => {
  for (const site of ["dump", "docs", "lab", "roll"])
    assert.equal(links[site], hostOrigins[site], site);
  assert.equal(links.rss, `${hostOrigins.dump}/rss.xml`);
  for (const page of ["projects", "setup", "contact"])
    assert.equal(links[page], `${hostOrigins.root}/${page}`);
});

test("every shortcut to a page of ours has a route file", () => {
  const checked = [];
  for (const [slug, destination] of Object.entries(links)) {
    const { origin, hostname, pathname } = new URL(destination);
    if (!/(^|\.)raioviajante\.com$/.test(hostname)) continue;
    const site = Object.keys(hostOrigins).find((id) => hostOrigins[id] === origin);
    assert.ok(site, `${slug}: ${origin} is not a host of this repository`);
    assert.ok(!UNPUBLISHED_HOSTS.includes(site), `${slug}: ${origin} is not deployed yet`);
    if (pathname === "/") continue;
    // Only the Next.js apps map a path straight to a file.
    assert.ok(
      site === "root" || site === "dump",
      `${slug}: teach this test how ${site} maps ${pathname} to a file`,
    );
    const route = new URL(`../apps/${site}/app${pathname}/`, import.meta.url);
    assert.ok(
      ["page.tsx", "route.ts"].some((file) => existsSync(new URL(file, route))),
      `${slug}: no route for ${destination}`,
    );
    checked.push(slug);
  }
  for (const slug of ["rss", "projects", "setup", "contact"])
    assert.ok(checked.includes(slug), slug);
});
