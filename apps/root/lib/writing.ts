import {
  DEFAULT_LOCALE,
  localizedPath,
  participates,
  type LocaleId,
} from "../../../site/locales";
import { siteOrigins } from "../../../site/sites";
import { log } from "@raioviajante/observability";

const DUMP_ORIGIN = siteOrigins.dump;

/**
 * Where Root reads Dump's feed from. Production reads `DUMP_ORIGIN`. The local
 * verifiers (`security/local-servers.mjs`) set `DUMP_FEED_ORIGIN` to the Dump
 * they started from the same commit, so a check never depends on what the
 * deployed Dump publishes. Only a loopback `http` origin is honoured; anything
 * else is ignored. Item links keep the production origin either way.
 */
export function feedSourceOrigin(
  override: string | undefined = process.env.DUMP_FEED_ORIGIN,
): string {
  if (!override) return DUMP_ORIGIN;
  try {
    const url = new URL(override);
    if (
      url.protocol === "http:" &&
      (url.hostname === "127.0.0.1" || url.hostname === "localhost")
    )
      return url.origin;
  } catch {}
  return DUMP_ORIGIN;
}

export interface RecentPost {
  title: string;
  url: string;
  date: string;
}

const fallbackPosts: RecentPost[] = [
  {
    title: "Translating the Site Without Pretending Everything Already Exists",
    url: `${DUMP_ORIGIN}/posts/translating-the-site-without-pretending-everything-already-exists`,
    date: "2026-10-19",
  },
  {
    title: "I Gave One Operation More Than One Deadline",
    url: `${DUMP_ORIGIN}/posts/gave-one-operation-more-than-one-deadline`,
    date: "2026-09-27",
  },
  {
    title: "I Kept Building and Stopped Writing It Down",
    url: `${DUMP_ORIGIN}/posts/kept-building-and-stopped-writing-it-down`,
    date: "2026-09-27",
  },
];

function decodeXml(value: string): string {
  return value.replace(
    /&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);/g,
    (entity) => {
      const named: Record<string, string> = {
        "&amp;": "&",
        "&lt;": "<",
        "&gt;": ">",
        "&quot;": '"',
        "&apos;": "'",
      };
      if (entity in named) return named[entity];
      const codePoint = entity.startsWith("&#x")
        ? Number.parseInt(entity.slice(3, -1), 16)
        : Number.parseInt(entity.slice(2, -1), 10);
      return Number.isInteger(codePoint) &&
        codePoint >= 0 &&
        codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : entity;
    },
  );
}

function tag(item: string, name: string): string | null {
  const match = item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return match ? decodeXml(match[1].trim()) : null;
}

export function parseRecentPosts(
  feed: string,
  locale: LocaleId = DEFAULT_LOCALE,
): RecentPost[] {
  // A locale's feed carries that locale's posts: /posts/ in English, /pt/posts/
  // in Portuguese. Anything else is not that locale's writing.
  const postsPath = localizedPath("dump", locale, "/posts/");
  return [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map((match): RecentPost | null => {
      const title = tag(match[1], "title");
      const link = tag(match[1], "link");
      const published = tag(match[1], "pubDate");
      if (!title || !link || !published) return null;

      try {
        const url = new URL(link);
        const date = new Date(published);
        if (
          url.origin !== DUMP_ORIGIN ||
          !url.pathname.startsWith(postsPath) ||
          Number.isNaN(date.getTime())
        ) {
          return null;
        }
        return {
          title,
          url: url.toString(),
          date: date.toISOString().slice(0, 10),
        };
      } catch {
        return null;
      }
    })
    .filter((post): post is RecentPost => post !== null)
    .slice(0, 3);
}

/**
 * Why a page shows its fallback instead of Dump's feed (docs/observability.md).
 * While Next still holds a cached feed it serves that and nothing fails here.
 */
function warnFeed(
  locale: LocaleId,
  reason: "http_error" | "timeout" | "network_error" | "empty",
  detail: { status?: number; error?: unknown } = {},
) {
  log({
    app: "root",
    level: "warn",
    event: `writing_feed_${reason}`,
    msg: `Dump feed ${new URL(feedUrl(locale)).pathname} is not usable; the page shows its fallback`,
    ...detail,
  });
}

function warnFeedFailure(locale: LocaleId, error: unknown) {
  // AbortSignal.timeout rejects with a DOMException of this name.
  const timeout = error instanceof Error && error.name === "TimeoutError";
  warnFeed(locale, timeout ? "timeout" : "network_error", { error });
}

export async function getRecentPosts(): Promise<RecentPost[]> {
  try {
    const response = await fetch(feedUrl("en", feedSourceOrigin()), {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      warnFeed("en", "http_error", { status: response.status });
      return fallbackPosts;
    }
    const posts = parseRecentPosts(await response.text());
    if (posts.length > 0) return posts;
    warnFeed("en", "empty");
    return fallbackPosts;
  } catch (error) {
    warnFeedFailure("en", error);
    return fallbackPosts;
  }
}

/** Dump's feed in a locale, built from the shared registry and origins. */
export const feedUrl = (locale: LocaleId, origin: string = DUMP_ORIGIN) =>
  `${origin}${localizedPath("dump", locale, "/rss.xml")}`;

export type LatestWriting =
  | { state: "ready"; posts: RecentPost[] }
  /** Dump does not publish this locale (yet), or its feed has nothing valid: say so, never substitute English. */
  | { state: "unavailable" };

/**
 * The latest writing in a locale. English is `getRecentPosts` as before, with
 * its English fallback list. Any other locale reads Dump's feed for that
 * locale only once Dump participates in it, and otherwise (or on any failure)
 * reports `unavailable`: never English posts under another language.
 */
export async function getLatestWriting(
  locale: LocaleId,
): Promise<LatestWriting> {
  if (locale === DEFAULT_LOCALE)
    return { state: "ready", posts: await getRecentPosts() };
  if (!participates("dump", locale)) return { state: "unavailable" };
  try {
    const response = await fetch(feedUrl(locale, feedSourceOrigin()), {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      warnFeed(locale, "http_error", { status: response.status });
      return { state: "unavailable" };
    }
    const posts = parseRecentPosts(await response.text(), locale);
    if (posts.length) return { state: "ready", posts };
    warnFeed(locale, "empty");
    return { state: "unavailable" };
  } catch (error) {
    warnFeedFailure(locale, error);
    return { state: "unavailable" };
  }
}
