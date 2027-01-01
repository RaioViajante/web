import { spawn } from "node:child_process";

// The built apps on their local ports, shared by the runtime verifiers.
// Running servers are reused; otherwise the built apps are started and
// `stop()` ends them (pnpm spawns the server as a child, so the whole process
// group is stopped). Exit code 2 from a verifier means "nothing was verified".
export const ports = {
  root: 3002,
  dump: 3001,
  docs: Number(process.env.DOCS_PREVIEW_PORT ?? 4321),
  lab: 4322,
};
/** Standalone hosts sit outside the four sites in site/sites.ts. */
export const rollPort = 4323;
export const listenPort = Number(process.env.LISTEN_PREVIEW_PORT ?? 4324);
const portOf = (site) =>
  ({ ...ports, roll: rollPort, "listen/web": listenPort })[site];
const preview = (port) => [
  "astro",
  "preview",
  "--ignore-lock",
  "--host",
  "127.0.0.1",
  "--port",
  String(port),
];
const commands = {
  root: ["next", "start", "-p", "3002"],
  dump: ["next", "start", "-p", "3001"],
  docs: preview(ports.docs),
  lab: preview(ports.lab),
  roll: preview(rollPort),
  "listen/web": preview(listenPort),
};
const up = (site) =>
  fetch(`http://127.0.0.1:${portOf(site)}/`).then(
    (r) => r.ok,
    () => false,
  );

/** Starts what is not running. Returns `{ stop }`, or exits 2 if an app never comes up. */
export async function startServers(sites = Object.keys(ports)) {
  const started = [];
  const stop = () => {
    for (const child of started)
      try {
        process.kill(-child.pid);
      } catch {}
  };
  for (const site of sites) {
    if (await up(site)) continue;
    started.push(
      spawn("pnpm", ["exec", ...commands[site]], {
        cwd: new URL(`../apps/${site}/`, import.meta.url),
        // Root reads Dump's feed at request time; read the local Dump, not the
        // deployed one, so every check validates one commit (apps/root/lib/writing.ts).
        env: {
          ...process.env,
          DUMP_FEED_ORIGIN: `http://127.0.0.1:${ports.dump}`,
        },
        stdio: "ignore",
        detached: true,
      }),
    );
  }
  for (const site of sites)
    for (let i = 0; !(await up(site)); i++) {
      if (i > 60) {
        console.error(`${site} did not start; build it first (pnpm -r build).`);
        stop();
        process.exit(2);
      }
      await new Promise((r) => setTimeout(r, 500));
    }
  return { stop };
}
