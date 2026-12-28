// The four sites and the public contact facts, defined once. This layer is
// neutral: it imports nothing from packages/design, security/, seo/ or the apps,
// and they all import it (docs/architecture.md). Page copy that mentions these
// facts stays in the pages; a test checks that it agrees with this file.

export type SiteId = "root" | "dump" | "docs" | "lab";

export interface Site {
  id: SiteId;
  /** The short name shown in the footer, search and related rows. */
  label: string;
  /** The production origin, without a trailing slash. */
  href: string;
}

export const SITES: readonly Site[] = [
  { id: "root", label: "raioviajante.com", href: "https://raioviajante.com" },
  { id: "dump", label: "dump", href: "https://dump.raioviajante.com" },
  { id: "docs", label: "docs", href: "https://docs.raioviajante.com" },
  { id: "lab", label: "lab", href: "https://lab.raioviajante.com" },
];

// `siteOrigins` and `hostOrigins` are computed, and a bundler keeps a computed
// value unless it is marked pure. The marks let it drop both tables, with roll,
// go and listen, from the script every page loads, which reads `SITES` only.

/** Production origin by site id. */
export const siteOrigins = /* @__PURE__ */ Object.fromEntries(
  /* @__PURE__ */ SITES.map((site) => [site.id, site.href]),
) as Record<SiteId, string>;

/**
 * roll, the photo site. It is deployed from this repository but is not one of
 * the four sites above: it has its own design, English only, and no search
 * index, so it stays out of `SITES` (search, locales and link rules). The
 * shared footer lists it last.
 */
export const ROLL = {
  id: "roll",
  label: "roll",
  href: "https://roll.raioviajante.com",
} as const;

/**
 * go, the short links. It only redirects (apps/go/links.json), so it is not in
 * `SITES` and no footer, search or sitemap lists it.
 */
export const GO = {
  id: "go",
  label: "go",
  href: "https://go.raioviajante.com",
} as const;

/**
 * listen, the owner's read-aloud tool. It uses the shared design but only its
 * owner can sign in, so it is not in `SITES` and no footer, search or sitemap
 * lists it (docs/decisions/0001-personal-only-access.md).
 */
export const LISTEN = {
  id: "listen",
  label: "listen",
  href: "https://listen.raioviajante.com",
} as const;

/** Every host of this repository, for per-host HTTP policy. */
export type HostId = SiteId | typeof ROLL.id | typeof GO.id | typeof LISTEN.id;
export const hostOrigins: Record<HostId, string> = /* @__PURE__ */ (() => ({
  ...siteOrigins,
  [ROLL.id]: ROLL.href,
  [GO.id]: GO.href,
  [LISTEN.id]: LISTEN.href,
}))();

/**
 * Hosts that are defined but not deployed yet. They have no security.txt, and
 * the production check does not visit them. Remove a host here in the change
 * that publishes its app.
 */
export const UNPUBLISHED_HOSTS: readonly HostId[] = ["listen"];

export const CONTACT = {
  email: "mail@raioviajante.com",
  cnpj: "53.021.377/0001-93",
} as const;

/**
 * Root's locale-neutral page about all four sites. The other sites' footers
 * link it; Root's own route table must keep this path (a Root test checks).
 */
export const ABOUT_SITES_PATH = "/this-site";

/** Other hostnames that serve one of the four sites (Root's `www` redirect). */
export const HOST_ALIASES: readonly string[] = ["www.raioviajante.com"];

export function siteById(id: SiteId) {
  return SITES.find((site) => site.id === id)!;
}

/** The hosts that use the shared page templates, which print the host's name. */
export type LabelledHostId = SiteId | typeof LISTEN.id;

export function hostLabel(id: LabelledHostId) {
  return id === LISTEN.id ? LISTEN.label : siteById(id).label;
}
