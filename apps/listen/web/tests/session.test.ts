import { beforeEach, expect, test, vi } from "vitest";

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  const NativeRequest = globalThis.Request;
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal(
    "Request",
    class extends NativeRequest {
      constructor(input: RequestInfo | URL, init?: RequestInit) {
        super(
          typeof input === "string"
            ? new URL(input, "http://localhost:4324")
            : input,
          init,
        );
      }
    },
  );
  return { fetchMock };
});

import { endSession, readAccount } from "../src/session/api";

beforeEach(() => fetchMock.mockReset());

test("only a 401 means there is no session", async () => {
  const signal = new AbortController().signal;
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
  await expect(readAccount(signal)).resolves.toBeNull();
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(readAccount(signal)).rejects.toThrow();
});

test("an owner's account comes from the same-origin, uncached session request", async () => {
  const data = { login: "test-owner", name: "Test Owner" };
  fetchMock.mockResolvedValueOnce(Response.json(data));
  await expect(readAccount(new AbortController().signal)).resolves.toEqual(
    data,
  );
  const [request] = fetchMock.mock.calls[0];
  expect(request).toMatchObject({
    url: "http://localhost:4324/api/me",
    credentials: "same-origin",
    cache: "no-store",
  });
});

test("sign-out sends the existing CSRF token and reports failed writes", async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(
    endSession("other=1; __Host-listen-csrf=fixture"),
  ).rejects.toThrow();
  const [request] = fetchMock.mock.calls[0];
  expect(request).toBeInstanceOf(Request);
  if (request instanceof Request) {
    expect(request.method).toBe("POST");
    expect(request.headers.get("X-CSRF-Token")).toBe("fixture");
  }
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
  await expect(
    endSession("__Host-listen-csrf=fixture"),
  ).resolves.toBeUndefined();
});
