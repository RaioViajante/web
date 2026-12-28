import { createHash } from "node:crypto";
import { siteOrigins, type HostId as Site } from "../site/sites.ts";

function styleHash(value: string) {
  return `'sha256-${createHash("sha256").update(value).digest("base64")}'`;
}

// Exact existing SSR style attributes; CSSOM updates by trusted scripts do not
// need unsafe-inline. Shiki already emits classes in this repository.
const styleAttributes: Partial<Record<Site, string[]>> = {
  root: [
    "color:transparent",
    ...Array.from({ length: 10 }, (_, i) => `animation-delay:${i * 105}ms`),
  ],
  lab: ["display:contents"],
};

/**
 * Exceptions to the no-framing default. Each one is granted to named paths
 * only (`rootFraming`, `workHeaders`); everything else keeps `'none'`.
 */
export interface Framing {
  /** The page may embed same-origin frames. */
  frameSelf?: boolean;
  /** The page may be embedded by a same-origin page. */
  embeddableBySelf?: boolean;
  /**
   * Style attributes are allowed (`style-src-attr 'unsafe-inline'`). Only the
   * Quadra and Order Up! demos, whose templates write them (`workHeaders`);
   * scripts stay as strict as everywhere else.
   */
  styleAttributes?: boolean;
}

/** Root's case pages, which show the demo under /work/ in an iframe. */
export const demoHostPaths = [
  "/projects/stucco",
  "/pt/projects/stucco",
  "/projects/quadra",
  "/pt/projects/quadra",
  "/projects/order-up",
  "/pt/projects/order-up",
];

/** The framing a nonce-carrying Root page gets, by exact path. */
export function rootFraming(pathname: string): Framing {
  return demoHostPaths.includes(pathname) ? { frameSelf: true } : {};
}

export function contentSecurityPolicy(
  site: Site,
  nonce?: string,
  development = false,
  framing: Framing = {},
) {
  if (nonce && !/^[A-Za-z0-9+/]+={0,2}$/.test(nonce))
    throw new Error("Invalid CSP nonce");
  // go serves one static 404 page with one stylesheet, and no script, image,
  // font or form, so it gets a shorter and stricter policy.
  if (site === "go")
    return [
      "default-src 'none'",
      "style-src 'self'",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ].join("; ");
  const scripts = nonce ? `'nonce-${nonce}' 'strict-dynamic' 'self'` : "'self'";
  const styles = styleAttributes[site];
  return [
    "default-src 'none'",
    `script-src ${scripts}${site === "dump" ? " https://giscus.app" : ""}${development ? " 'unsafe-eval'" : ""}`,
    "script-src-attr 'none'",
    `style-src 'self'${nonce && !development ? ` 'nonce-${nonce}'` : ""}${site === "dump" ? " https://giscus.app" : ""}${development ? " 'unsafe-inline'" : ""}`,
    `style-src-attr ${framing.styleAttributes ? "'unsafe-inline'" : styles ? `'unsafe-hashes' ${styles.map(styleHash).join(" ")}` : "'none'"}`,
    "img-src 'self'",
    "font-src 'self'",
    // The four sites read each other's search index. roll and listen have no
    // search, and listen's API answers on listen's own origin
    // (docs/decisions/0002-api-on-cloud-run.md).
    [
      "connect-src 'self'",
      ...(site === "roll" || site === "listen"
        ? []
        : Object.entries(siteOrigins)
            .filter(([id]) => id !== site)
            .map(([, origin]) => origin)),
    ].join(" "),
    `frame-src ${site === "dump" ? "https://giscus.app" : framing.frameSelf ? "'self'" : "'none'"}`,
    "worker-src 'none'",
    "media-src 'none'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${framing.embeddableBySelf ? "'self'" : "'none'"}`,
    // Upgrading would send a frame navigation on local http to https, which
    // 'self' then refuses. These documents load only 'self' resources, so on
    // the https production origin the directive has nothing to upgrade.
    ...(!development && !framing.frameSelf && !framing.embeddableBySelf
      ? ["upgrade-insecure-requests"]
      : []),
  ].join("; ");
}

export function securityHeaders(site: Site) {
  return [
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      // Keep user-initiated Web Audio and copy controls (code blocks; Root's
      // Contact copies the address). Giscus's iframe explicitly requests
      // clipboard-write for its own copy controls.
      value: `camera=(), microphone=(), geolocation=(), display-capture=(), payment=(), usb=(), fullscreen=(), autoplay=(self), clipboard-read=(), clipboard-write=(self${site === "dump" ? ' "https://giscus.app"' : ""})`,
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}

export function staticHeaders(site: Site) {
  return [
    ...securityHeaders(site),
    { key: "Content-Security-Policy", value: contentSecurityPolicy(site) },
  ];
}

/** The static demos whose templates write style attributes. */
export const demosWithStyleAttributes = ["/work/quadra/", "/work/order-up/"];

/**
 * Root's static demos under /work/: embeddable by Root's own pages, and kept
 * out of search through this header. robots.txt must not disallow them, or
 * crawlers would never read it. `styleAttributes` is for the demos in
 * `demosWithStyleAttributes` only.
 */
export function workHeaders({ styleAttributes = false } = {}) {
  return [
    {
      key: "Content-Security-Policy",
      value: contentSecurityPolicy("root", undefined, false, {
        embeddableBySelf: true,
        styleAttributes,
      }),
    },
    { key: "X-Robots-Tag", value: "noindex, nofollow" },
  ];
}
