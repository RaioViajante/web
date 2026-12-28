/** @jest-environment node */
import { onRequestError } from "../instrumentation";

it("turns a server error into one JSON line with the pathname only", async () => {
  const out = jest.spyOn(console, "log").mockImplementation(() => {});
  await onRequestError(
    Object.assign(new Error("broken"), { digest: "42" }),
    {
      path: "/posts/a?q=typed",
      method: "GET",
      headers: { cookie: "rv-sound=on" },
    },
    {
      routerKind: "App Router",
      routePath: "/posts/[slug]",
      routeType: "render",
      revalidateReason: undefined,
    },
  );
  expect(out).toHaveBeenCalledTimes(1);
  const line = out.mock.calls[0]![0] as string;
  out.mockRestore();
  expect(line).not.toMatch(/typed|cookie|rv-sound/);
  expect(JSON.parse(line)).toMatchObject({
    app: "dump",
    level: "error",
    event: "request_error",
    msg: "render error in /posts/[slug]",
    route: "/posts/a",
    error: { message: "broken", digest: "42" },
  });
});
