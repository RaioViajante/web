import { readFile } from "node:fs/promises";
import { connect } from "node:tls";
import { fileURLToPath } from "node:url";
import { hostOrigins, UNPUBLISHED_HOSTS } from "../site/sites.ts";
import { contentSecurityPolicy, securityHeaders } from "./headers.ts";
import { checkSecurityTxt, securityTxtPath } from "./security-txt.ts";

// Read-only checks of the deployed hosts (docs/operations.md): what they answer,
// their headers, security.txt, the certificate, go's redirects and dump's feed.
// Expected values come from this commit, so a deployment that is behind fails.
// Needs the network and only Node, so it is not part of `pnpm validate`.

// Vercel renews its certificates 14 to 30 days before they expire
// (https://vercel.com/docs/domains/working-with-ssl). Fewer days than this
// means that window has passed without a renewal.
export const minCertificateDays = 14;

/** The status, and that the answer did not redirect (or redirected where it should). */
export function responseProblems({ status, location }, expected) {
  const problems = [];
  if (status !== expected.status)
    problems.push(
      `status ${status}${location ? ` to ${location}` : ""}, expected ${expected.status}`,
    );
  else if (
    expected.location &&
    (!URL.canParse(location ?? "") ||
      new URL(location).href !== new URL(expected.location).href)
  )
    problems.push(`location ${location}, expected ${expected.location}`);
  return problems;
}

/** The shared headers and the site's exact CSP, with its nonce on root and dump. */
export function headerProblems(site, headers) {
  const problems = [];
  const expect = (key, value) => {
    const actual = headers.get(key);
    if (actual !== value)
      problems.push(
        actual === null ? `${key} is missing` : `${key} is "${actual}"`,
      );
  };
  for (const { key, value } of securityHeaders(site)) expect(key, value);
  let nonce;
  if (site === "root" || site === "dump") {
    const csp = headers.get("Content-Security-Policy") ?? "";
    nonce = /'nonce-([A-Za-z0-9+/]+={0,2})'/.exec(csp)?.[1];
    if (csp && !nonce) return [...problems, "the CSP has no nonce"];
  }
  expect("Content-Security-Policy", contentSecurityPolicy(site, nonce));
  return problems;
}

/** `validTo` is the certificate's own date text, as Node reports it. */
export function certificateProblems(validTo, now = new Date()) {
  const days = (Date.parse(validTo) - now.getTime()) / 86_400_000;
  if (Number.isNaN(days)) return [`unreadable expiry date "${validTo}"`];
  if (days < minCertificateDays)
    return [
      `certificate expires in ${Math.floor(days)} days (${validTo}), minimum ${minCertificateDays}`,
    ];
  return [];
}

const badEntity = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);)/;

/**
 * Reads XML once, front to back. A small well-formedness check, not a
 * validating parser: Node has none, and this job installs no packages.
 * Returns the element paths found, or the first problem.
 */
export function readXml(text) {
  const paths = new Set();
  const open = [];
  const fail = (problem) => ({ paths, problem });
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text))
    return fail("a control character");
  let at = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const start = at;
  let roots = 0;
  while (at < text.length) {
    const next = text.indexOf("<", at);
    const data = text.slice(at, next === -1 ? undefined : next);
    if (badEntity.test(data)) return fail("an unescaped &");
    if (!open.length && data.trim()) return fail("text outside the root");
    if (next === -1) break;
    at = next;
    const until = { "<!--": "-->", "<![CDATA[": "]]>", "<?": "?>" };
    const special = Object.keys(until).find((s) => text.startsWith(s, at));
    if (special) {
      if (special === "<![CDATA[" && !open.length)
        return fail("CDATA outside the root");
      if (/^<\?xml\s/i.test(text.slice(at, at + 6)) && at !== start)
        return fail("a late XML declaration");
      const end = text.indexOf(until[special], at + special.length);
      if (end === -1) return fail(`an unclosed ${special}`);
      at = end + until[special].length;
      continue;
    }
    const closing = /<\/([\w:.-]+)\s*>/y;
    const opening =
      /<([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/y;
    closing.lastIndex = opening.lastIndex = at;
    const end = closing.exec(text);
    if (end) {
      const name = open.pop();
      if (name !== end[1])
        return fail(`</${end[1]}> where </${name ?? "nothing"}> belongs`);
      at = closing.lastIndex;
      continue;
    }
    const tag = opening.exec(text);
    if (!tag) return fail(`a malformed tag: ${text.slice(at, at + 40)}`);
    const [, name, attributes, selfClosing] = tag;
    if (badEntity.test(attributes)) return fail(`an unescaped & in <${name}>`);
    const names = [
      ...attributes.matchAll(/([\w:.-]+)\s*=\s*(?:"[^"]*"|'[^']*')/g),
    ].map((m) => m[1]);
    if (new Set(names).size !== names.length)
      return fail(`a repeated attribute in <${name}>`);
    if (!open.length && ++roots > 1) return fail("more than one root");
    open.push(name);
    paths.add(open.join("/"));
    if (selfClosing) open.pop();
    at = opening.lastIndex;
  }
  if (open.length) return fail(`<${open.at(-1)}> is never closed`);
  if (!roots) return fail("no root element");
  return { paths };
}

export function rssProblems(text) {
  const { paths, problem } = readXml(text);
  if (problem) return [`not well-formed XML: ${problem}`];
  return ["rss/channel/title", "rss/channel/item/link"]
    .filter((path) => !paths.has(path))
    .map((path) => `no <${path.split("/").join("><")}>`);
}

/** One more try, for a dropped connection or a passing 5xx. */
export async function withRetry(attempt, isBad = () => false, wait = 2000) {
  try {
    const result = await attempt();
    if (!isBad(result)) return result;
  } catch {}
  await new Promise((resolve) => setTimeout(resolve, wait));
  return attempt();
}

const get = (url) =>
  withRetry(
    async () => {
      const response = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(10_000),
      });
      return {
        status: response.status,
        location: response.headers.get("location"),
        headers: response.headers,
        text: await response.text(),
      };
    },
    ({ status }) => status >= 500,
  );

/** When the certificate a host serves expires. An invalid certificate rejects. */
const certificateExpiry = (host) =>
  withRetry(
    () =>
      new Promise((resolve, reject) => {
        const socket = connect({ host, port: 443, servername: host }, () => {
          resolve(socket.getPeerCertificate().valid_to);
          socket.destroy();
        });
        socket.setTimeout(10_000, () => socket.destroy(new Error("timeout")));
        socket.on("error", reject);
      }),
  );

async function checksFor(site) {
  const origin = hostOrigins[site];
  const page = (path, expected) => async () => {
    const response = await get(origin + path);
    return [
      ...responseProblems(response, expected),
      // Vercel answers redirects itself, without the app's headers.
      ...(expected.location ? [] : headerProblems(site, response.headers)),
    ];
  };
  const checks = {
    [securityTxtPath]: async () => {
      const response = await get(origin + securityTxtPath);
      const problems = responseProblems(response, { status: 200 });
      return problems.length ? problems : checkSecurityTxt(site, response.text);
    },
    certificate: async () =>
      certificateProblems(await certificateExpiry(new URL(origin).hostname)),
  };
  if (site === "go") {
    const links = JSON.parse(
      await readFile(new URL("../apps/go/links.json", import.meta.url), "utf8"),
    );
    checks["/"] = page("/", { status: 307, location: hostOrigins.root });
    checks["/github"] = page("/github", {
      status: 307,
      location: links.github,
    });
    checks["/production-check-missing"] = page("/production-check-missing", {
      status: 404,
    });
  } else checks["/"] = page("/", { status: 200 });
  if (site === "listen") {
    checks["/api/health"] = async () =>
      responseProblems(await get(origin + "/api/health"), { status: 200 });
    checks["/api/me"] = async () => {
      const response = await get(origin + "/api/me");
      const problems = responseProblems(response, { status: 401 });
      const type = response.headers.get("content-type")?.split(";")[0];
      if (type !== "application/problem+json")
        problems.push("expected application/problem+json");
      if (response.headers.has("set-cookie"))
        problems.push("anonymous request set a cookie");
      return problems;
    };
  }
  if (site === "dump")
    checks["/rss.xml"] = async () => {
      const response = await get(`${origin}/rss.xml`);
      const problems = responseProblems(response, { status: 200 });
      return problems.length ? problems : rssProblems(response.text);
    };
  return checks;
}

/** Every host of this repository that is deployed. */
export const deployedHosts = Object.keys(hostOrigins).filter(
  (host) => !UNPUBLISHED_HOSTS.includes(host),
);

async function main() {
  const results = await Promise.all(
    deployedHosts.map(async (site) => {
      const checks = Object.entries(await checksFor(site)).sort();
      return Promise.all(
        checks.map(async ([name, run]) => {
          const problems = await run().catch((error) => [
            `${error.message}${error.cause?.code ? ` (${error.cause.code})` : ""}`,
          ]);
          return { label: `${site} ${name}`, problems };
        }),
      );
    }),
  );
  const all = results.flat();
  for (const { label, problems } of all) {
    console.log(`${problems.length ? "FAIL" : "ok  "} ${label}`);
    for (const problem of problems) console.log(`       ${problem}`);
  }
  const failed = all.filter(({ problems }) => problems.length).length;
  console.log(
    failed
      ? `Failed: ${failed} of ${all.length} production checks.`
      : `Passed: ${all.length} production checks.`,
  );
  return failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  process.exitCode = await main();
