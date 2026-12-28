// One JSON line per event on stdout; Vercel collects it. The convention, and
// what must never be logged, is in docs/observability.md. Server only, no
// dependencies, and nothing outside what the Node and Edge runtimes share.

export type Level = "error" | "warn" | "info";

export interface LogEntry {
  app: string;
  level: Level;
  /** A constant snake_case name, to filter on. */
  event: string;
  /** A sentence for a person. Never text a visitor typed. */
  msg: string;
  /** The path of the request. Anything after `?` or `#` is dropped. */
  route?: string;
  status?: number;
  durationMs?: number;
  error?: unknown;
}

const LIMITS = { event: 80, msg: 500, route: 200, digest: 100, stack: 4000 };

// Error messages come from anywhere, so the parts that could identify a
// visitor are removed from every string. Free text cannot be recognized:
// callers must not pass it.
function clean(text: string, limit: number): string {
  return text
    .slice(0, limit * 2)
    .replace(/\?\S+/g, "?[redacted]")
    .replace(/[\w.%+-]+(?:@|%40)(?:[\w-]+\.)+[a-z]{2,}/gi, "[email]")
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, "[ip]")
    .replace(
      /(?<![\w:])(?:(?:[\da-f]{1,4}:){7}[\da-f]{1,4}|(?:[\da-f]{1,4}(?::[\da-f]{1,4}){0,6})?::(?:[\da-f]{1,4}(?::[\da-f]{1,4}){0,6})?)(?![\w:])/gi,
      "[ip]",
    )
    .slice(0, limit);
}

function pathname(route: string): string {
  const path = route.replace(/^https?:\/\/[^/?#]*/i, "").split(/[?#]/, 1)[0];
  return clean(path || "/", LIMITS.route);
}

function describeError(error: unknown, withStack: boolean) {
  // Not `instanceof`: an error can come from another realm. A thrown value that
  // is not an error may be any data, so only its type is logged.
  const { name, message, digest, stack, cause } = (
    typeof error === "object" && error !== null ? error : {}
  ) as Record<string, unknown>;
  if (typeof message !== "string")
    return { name: "NonError", message: `a thrown ${typeof error}` };
  // fetch() only says "fetch failed"; the useful part is the cause's code.
  const code = (cause as { code?: unknown } | undefined)?.code;
  return {
    name: clean(typeof name === "string" ? name : "Error", LIMITS.event),
    message: clean(
      typeof code === "string" ? `${message} (${code})` : message,
      LIMITS.msg,
    ),
    ...(typeof digest === "string" && {
      digest: clean(digest, LIMITS.digest),
    }),
    ...(withStack &&
      typeof stack === "string" && { stack: clean(stack, LIMITS.stack) }),
  };
}

/** The JSON line for an entry. Only the fields named here can appear in it. */
export function formatLine(entry: LogEntry): string {
  const env = process.env.VERCEL_ENV || process.env.NODE_ENV || "development";
  // Absent unless the Vercel project exposes its system environment variables.
  const release = process.env.VERCEL_GIT_COMMIT_SHA ?? "";
  const { status, durationMs } = entry;
  return JSON.stringify({
    app: entry.app,
    env,
    ...(/^[\da-f]{7,40}$/i.test(release) && { release }),
    level: entry.level,
    event: clean(entry.event, LIMITS.event),
    msg: clean(entry.msg, LIMITS.msg),
    ...(entry.route !== undefined && { route: pathname(entry.route) }),
    ...(Number.isInteger(status) && { status }),
    ...(Number.isFinite(durationMs) && {
      duration_ms: Math.round(durationMs!),
    }),
    ...(entry.error !== undefined && {
      error: describeError(entry.error, env !== "production"),
    }),
  });
}

/** Write one event. Logging never throws: it must not change what a page does. */
export function log(entry: LogEntry): void {
  try {
    // stdout for every level; the level is a field of the line.
    console.log(formatLine(entry));
  } catch {}
}

/**
 * Next's `onRequestError` for an app's `instrumentation.ts`. Next passes the
 * request's headers and full URL too; only the pathname is read.
 */
export function requestErrorLogger(app: string) {
  return (
    error: unknown,
    request: { path: string },
    context: { routePath: string; routeType: string },
  ): void =>
    log({
      app,
      level: "error",
      event: "request_error",
      msg: `${context.routeType} error in ${context.routePath}`,
      route: request.path,
      // `throw undefined` is still an error worth a line with its type.
      error: error ?? null,
    });
}
