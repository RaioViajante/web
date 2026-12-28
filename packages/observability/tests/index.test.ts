import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatLine, log, requestErrorLogger, type LogEntry } from "../index";

const sha = "6623cc9f0e1d2c3b4a5968778695a4b3c2d1e0f9";
const entry: LogEntry = {
  app: "root",
  level: "warn",
  event: "something_happened",
  msg: "Something happened",
};
const parse = (input: LogEntry) => JSON.parse(formatLine(input));

beforeEach(() => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("VERCEL_GIT_COMMIT_SHA", sha);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("the line", () => {
  it("has the documented fields, in order", () => {
    const line = formatLine({
      ...entry,
      route: "/about",
      status: 503,
      durationMs: 12.6,
      error: Object.assign(new TypeError("broken"), { digest: "123" }),
    });
    expect(line).toBe(
      JSON.stringify({
        app: "root",
        env: "production",
        release: sha,
        level: "warn",
        event: "something_happened",
        msg: "Something happened",
        route: "/about",
        status: 503,
        duration_ms: 13,
        error: { name: "TypeError", message: "broken", digest: "123" },
      }),
    );
  });

  it("omits what is not given", () => {
    expect(Object.keys(parse(entry))).toEqual([
      "app",
      "env",
      "release",
      "level",
      "event",
      "msg",
    ]);
  });

  it("stays on one line", () => {
    const line = formatLine({ ...entry, msg: "a\nb\r\nc" });
    expect(line).not.toMatch(/[\r\n]/);
    expect(JSON.parse(line).msg).toBe("a\nb\r\nc");
  });

  it.each([undefined, "", "undefined", "null", " "])(
    "omits release when the commit SHA is %j",
    (value) => {
      vi.stubEnv("VERCEL_GIT_COMMIT_SHA", value);
      expect(parse(entry)).not.toHaveProperty("release");
      expect(formatLine(entry)).not.toMatch(/release|undefined|null|""/);
    },
  );

  it("falls back to NODE_ENV outside Vercel", () => {
    vi.stubEnv("VERCEL_ENV", undefined);
    vi.stubEnv("NODE_ENV", "test");
    expect(parse(entry).env).toBe("test");
  });
});

describe("errors", () => {
  it("keeps the stack out of production only", () => {
    const error = new Error("broken");
    expect(parse({ ...entry, error }).error).not.toHaveProperty("stack");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(parse({ ...entry, error }).error.stack).toContain("Error: broken");
  });

  it("truncates long text", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const error = new Error("m".repeat(9000));
    const logged = parse({ ...entry, error }).error;
    expect(logged.message).toHaveLength(500);
    expect(logged.stack).toHaveLength(4000);
  });

  it("adds the cause's code", () => {
    const error = new TypeError("fetch failed", {
      cause: Object.assign(new Error("connect"), { code: "ECONNREFUSED" }),
    });
    expect(parse({ ...entry, error }).error.message).toBe(
      "fetch failed (ECONNREFUSED)",
    );
  });

  it("logs only the type of a thrown value that is not an error", () => {
    for (const [error, type] of [
      ["typed by a visitor", "string"],
      [{ secret: "typed by a visitor" }, "object"],
      [null, "object"],
    ])
      expect(parse({ ...entry, error }).error).toEqual({
        name: "NonError",
        message: `a thrown ${type}`,
      });
  });
});

describe("what is never logged", () => {
  const request = {
    path: "/posts/a-post?q=typed-text&email=visitor%40example.com#frag",
    method: "POST",
    body: "body-text",
    headers: {
      cookie: "rv-sound=on; session=cookie-value",
      authorization: "Bearer header-value",
      "user-agent": "agent-value",
      "x-forwarded-for": "203.0.113.7",
    },
  };
  const secrets =
    /typed-text|visitor|example\.com|frag|body-text|cookie|rv-sound|session|authorization|header-value|agent|forwarded|203\.0\.113\.7|2001:db8|\?q=/i;

  it("headers, cookies, body, IPs, e-mails and query strings of a failed request", () => {
    for (const env of ["production", "preview"]) {
      vi.stubEnv("VERCEL_ENV", env);
      const out = vi.spyOn(console, "log").mockImplementation(() => {});
      const error = Object.assign(
        new Error(
          "GET https://dump.raioviajante.com/x?q=typed-text for visitor@example.com from 203.0.113.7 and 2001:db8::7 (2001:db8:0:0:0:0:0:7)",
        ),
        { digest: "42", request, headers: request.headers },
      );
      requestErrorLogger("dump")(error, request, {
        routePath: "/posts/[slug]",
        routeType: "render",
      });
      expect(out).toHaveBeenCalledTimes(1);
      const line = out.mock.calls[0][0] as string;
      expect(line).not.toMatch(secrets);
      expect(JSON.parse(line)).toMatchObject({
        app: "dump",
        level: "error",
        event: "request_error",
        msg: "render error in /posts/[slug]",
        route: "/posts/a-post",
        error: { digest: "42" },
      });
      out.mockRestore();
    }
  });

  it("fields outside the convention, even when a caller passes them", () => {
    const extra = {
      ...entry,
      ip: "203.0.113.7",
      headers: request.headers,
      cookies: "cookie-value",
      query: "?q=typed-text",
      body: request.body,
      email: "visitor@example.com",
    };
    expect(formatLine(extra)).toBe(formatLine(entry));
  });

  it.each([
    ["/a?b=c", "/a"],
    ["/a?secret", "/a"],
    ["/a#b", "/a"],
    ["?b=c", "/"],
    ["https://dump.raioviajante.com/a?b=c", "/a"],
    ["https://dump.raioviajante.com?b=c", "/"],
    ["/posts/visitor%40example.com", "/posts/[email]"],
  ])("the query of route %s", (route, expected) => {
    expect(parse({ ...entry, route }).route).toBe(expected);
  });

  it("but versions, times and stack positions survive", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const msg = "next@16.4.6 at 12:34:56 in file.js:12:34, Foo::bar";
    expect(parse({ ...entry, msg }).msg).toBe(msg);
  });
});

describe("writing", () => {
  it("uses console.log for every level, and nothing else", () => {
    const out = vi.spyOn(console, "log").mockImplementation(() => {});
    const others = (["error", "warn", "info", "debug"] as const).map((name) =>
      vi.spyOn(console, name).mockImplementation(() => {}),
    );
    for (const level of ["error", "warn", "info"] as const)
      log({ ...entry, level });
    expect(out).toHaveBeenCalledTimes(3);
    for (const other of others) expect(other).not.toHaveBeenCalled();
  });

  it("never throws", () => {
    const hostile = {
      get message(): string {
        throw new Error("hostile getter");
      },
    };
    expect(() => log({ ...entry, error: hostile })).not.toThrow();
  });

  it("needs nothing from Node beyond process.env, so it runs on Edge", () => {
    vi.stubGlobal("Buffer", undefined);
    vi.stubGlobal("process", { env: { VERCEL_ENV: "production" } });
    try {
      expect(parse({ ...entry, error: new Error("x") }).env).toBe("production");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
