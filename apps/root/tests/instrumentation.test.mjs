import assert from "node:assert/strict";
import test from "node:test";
import { onRequestError } from "../instrumentation.ts";

test("a server error becomes one JSON line with the pathname only", async (t) => {
  const out = t.mock.method(console, "log", () => {});
  await onRequestError(
    Object.assign(new Error("broken"), { digest: "42" }),
    {
      path: "/about?q=typed",
      method: "GET",
      headers: { cookie: "rv-sound=on" },
    },
    { routerKind: "App Router", routePath: "/about", routeType: "render" },
  );
  assert.equal(out.mock.callCount(), 1);
  const line = out.mock.calls[0].arguments[0];
  assert.doesNotMatch(line, /typed|cookie|rv-sound/);
  const { app, level, event, route, error } = JSON.parse(line);
  assert.deepEqual(
    [app, level, event, route, error.message, error.digest],
    ["root", "error", "request_error", "/about", "broken", "42"],
  );
});
