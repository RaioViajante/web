import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { topLevelPermissionsAreReadOnly } from "./workflow-text.mjs";

// Policy for our own GitHub workflows and composite actions (docs/ci.md). A
// source-level check on files we control, not a YAML parser: it keeps the
// rules that matter from regressing quietly.
const root = new URL("../.github/", import.meta.url);
async function files(dir = root) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const url = new URL(entry.name + (entry.isDirectory() ? "/" : ""), dir);
    if (entry.isDirectory()) out.push(...(await files(url)));
    else if (/\.ya?ml$/.test(entry.name)) out.push(url);
  }
  return out;
}
const all = await Promise.all(
  (await files()).map(async (url) => ({
    name: url.pathname.split("/.github/")[1],
    text: await readFile(url, "utf8"),
  })),
);
const workflows = all.filter((f) => f.name.startsWith("workflows/"));
const ci = workflows.find((f) => f.name === "workflows/ci.yml");
// The one workflow that signs in to a cloud. What the general rules forbid and
// it needs is excepted by name below, and its own test says exactly what it may.
const DEPLOY = "workflows/listen-api-deploy.yml";
const jobsOf = (code) =>
  Object.fromEntries(
    code
      .split(/^jobs:\n/m)[1]
      .split(/^ {2}(?=[\w-]+:$)/m)
      .filter((job) => job.trim())
      .map((job) => [job.slice(0, job.indexOf(":")), job]),
  );
const uncomment = (text) => text.replace(/^\s*#.*$/gm, "");

test("there is a CI workflow and nothing else is hiding in .github", () => {
  assert.ok(ci, ".github/workflows/ci.yml is missing");
});

test("every external action is pinned to a full commit SHA with a version comment", () => {
  for (const { name, text } of all)
    for (const [, ref, rest] of text.matchAll(
      /^\s*-?\s*uses:\s*(\S+)(.*)$/gm,
    )) {
      if (ref.startsWith("./")) continue;
      assert.match(
        ref,
        /^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/,
        `${name}: ${ref} is not pinned to a 40-character SHA`,
      );
      assert.match(
        rest,
        /#\s*v\d+\.\d+\.\d+/,
        `${name}: ${ref} lacks a "# vX.Y.Z" comment`,
      );
    }
});

test("no pull_request_target or write-all anywhere, and id-token only to deploy", () => {
  for (const { name, text } of all) {
    const code = uncomment(text);
    assert.ok(
      !/pull_request_target/.test(code),
      `${name}: pull_request_target`,
    );
    assert.ok(!/write-all/.test(code), `${name}: permissions: write-all`);
    if (name !== DEPLOY)
      assert.ok(!/id-token/.test(code), `${name}: id-token permission`);
  }
});

// Write access is allowed in two places: CodeQL's job may upload its results
// (`security-events: write`), and the deploy job may ask for its identity token
// (`id-token: write`), which grants nothing on GitHub. Everything else is contents: read, with no
// job-level widening, so a new write permission anywhere fails here.
test("only CodeQL and the deploy job have a write permission, one each", () => {
  for (const { name, text } of all) {
    const code = uncomment(text);
    const writes = [...code.matchAll(/^\s*([\w-]+):\s*write\b/gm)].map(
      (m) => m[1],
    );
    if (name === "workflows/codeql.yml")
      assert.deepEqual(writes, ["security-events"], name);
    else if (name === DEPLOY) assert.deepEqual(writes, ["id-token"], name);
    else assert.deepEqual(writes, [], `${name}: write permission`);
  }
  for (const { name, text } of workflows) {
    const code = uncomment(text);
    assert.ok(
      topLevelPermissionsAreReadOnly(code),
      `${name}: top-level permissions must be exactly contents: read`,
    );
    if (name !== "workflows/codeql.yml" && name !== DEPLOY)
      assert.ok(
        !/^ {2,}permissions:/m.test(code),
        `${name}: jobs must not widen permissions`,
      );
  }
  const codeql = uncomment(
    workflows.find((f) => f.name === "workflows/codeql.yml").text,
  ).replace(/\n\s*\n/g, "\n");
  const job = /^ {4}permissions:\n((?: {6}.*\n)+)/m.exec(codeql)?.[1] ?? "";
  assert.deepEqual(
    job
      .trim()
      .split("\n")
      .map((l) => l.trim())
      .sort(),
    ["contents: read", "security-events: write"],
  );
});

test("composite actions are inside the pinning guard", () => {
  const setup = all.find((f) => f.name === "actions/setup/action.yml");
  assert.ok(setup, "the local setup action was not scanned");
  const external = [...setup.text.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)]
    .map((m) => m[1])
    .filter((u) => !u.startsWith("./"));
  assert.ok(
    external.length >= 3,
    "the composite action's external actions were not seen",
  );
});

test("every workflow cancels stale runs, bounds its jobs, and uses an off-peak schedule", () => {
  for (const { name, text } of workflows) {
    const code = uncomment(text);
    // A deploy is never stopped halfway; its own test checks that.
    if (name !== DEPLOY)
      assert.match(
        code,
        /^concurrency:\n(?:(?: {2}.*)?\n)*? {2}cancel-in-progress: true$/m,
        `${name}: concurrency`,
      );
    const jobs = code
      .split(/^jobs:\n/m)[1]
      .split(/^ {2}(?=[\w-]+:$)/m)
      .filter(Boolean);
    for (const job of jobs)
      assert.match(
        job,
        /timeout-minutes: \d+/,
        `${name}: a job lacks timeout-minutes`,
      );
    for (const [, cron] of code.matchAll(/cron:\s*"([^"]+)"/g)) {
      const [minute, , , , day] = cron.split(" ");
      assert.equal(cron.split(" ").length, 5, `${name}: ${cron}`);
      assert.ok(
        !["0", "15", "30", "45"].includes(minute),
        `${name}: ${cron} runs on a busy minute`,
      );
      assert.notEqual(
        day,
        "*",
        `${name}: ${cron} should run weekly, not daily`,
      );
    }
  }
});

test("scheduled and security workflows read only, no secrets, and no audit suppression", () => {
  for (const { name, text } of all) {
    const code = uncomment(text);
    assert.ok(!/secrets\.|GITHUB_TOKEN/.test(code), `${name}: secrets`);
    assert.ok(
      !/audit[^\n]*\|\|\s*(true|:)/.test(code),
      `${name}: audit failure suppressed`,
    );
  }
  const maintenance = uncomment(
    workflows.find((f) => f.name === "workflows/security-maintenance.yml").text,
  );
  assert.ok(
    maintenance.includes("node security/sync-vercel.mjs --check") &&
      maintenance.includes("pnpm audit:check"),
  );
  assert.ok(
    !/continue-on-error/.test(maintenance),
    "maintenance failures must be visible",
  );
  assert.match(
    maintenance,
    /^on:\n {2}schedule:\n(?: {4}.*\n)+ {2}workflow_dispatch:/m,
  );
});

// upload-artifact skips dot directories by default and only prints a notice, so
// reports under .results would silently never arrive.
test("artifact uploads from dot directories include hidden files", () => {
  let checked = 0;
  for (const { name, text } of all)
    for (const step of uncomment(text).split(/^\s*- (?=\w+:)/m)) {
      if (!/uses: actions\/upload-artifact@/.test(step)) continue;
      if (!/(^|[\s/])\.\w/m.test(step.split(/^\s*path:/m)[1] ?? "")) continue;
      checked++;
      assert.match(step, /^\s*include-hidden-files: true\b/m, name);
    }
  assert.equal(checked, 2);
});

test("the production check runs on schedule or by hand, and its failures are visible", () => {
  const code = uncomment(
    workflows.find((f) => f.name === "workflows/production-check.yml").text,
  );
  assert.ok(code.includes("run: node security/verify-production.mjs\n"));
  assert.ok(!/continue-on-error|\|\|/.test(code));
  assert.match(
    code,
    /^on:\n {2}schedule:\n(?: {4}.*\n)+ {2}workflow_dispatch:/m,
  );
});

test("ci.yml: workflow-level read-only permissions, concurrency, timeouts and no secrets", () => {
  const code = uncomment(ci.text);
  assert.ok(
    topLevelPermissionsAreReadOnly(code),
    "top-level permissions must be exactly contents: read",
  );
  assert.ok(
    !/^ {2,}permissions:/m.test(code),
    "jobs must not widen permissions",
  );
  assert.match(
    code,
    /^concurrency:\n(?:(?: {2}.*)?\n)*? {2}cancel-in-progress: true$/m,
  );
  assert.match(code, /group: ci-\$\{\{ github\.workflow \}\}-/);
  assert.ok(
    !/secrets\.|GITHUB_TOKEN/.test(code),
    "the quality gate needs no secrets",
  );
  assert.ok(
    /^on:\n {2}pull_request:\n {2}push:\n {4}branches: \[main\]\n {2}workflow_dispatch:/m.test(
      code,
    ),
  );
  const jobs = code
    .split(/^jobs:\n/m)[1]
    .split(/^ {2}(?=[\w-]+:$)/m)
    .filter(Boolean);
  assert.ok(jobs.length >= 2);
  for (const job of jobs)
    assert.match(
      job,
      /timeout-minutes: \d+/,
      `a job lacks timeout-minutes:\n${job.slice(0, 60)}`,
    );
});

test("every checkout drops its credentials", () => {
  for (const { name, text } of all)
    for (const m of text.matchAll(
      /actions\/checkout@\S+.*\n((?:\s+.*\n){0,4})/g,
    ))
      assert.match(
        m[1],
        /persist-credentials: false/,
        `${name}: checkout keeps credentials`,
      );
});

test("event data never reaches a shell command", () => {
  for (const { name, text } of all) {
    const lines = uncomment(text).split("\n");
    for (let i = 0; i < lines.length; i++) {
      const run = /^(\s*)-?\s*run:\s*(.*)$/.exec(lines[i]);
      if (!run) continue;
      const block = [run[2]];
      if (/^[|>]/.test(run[2]))
        for (
          let j = i + 1;
          j < lines.length &&
          (lines[j].trim() === "" || lines[j].search(/\S/) > run[1].length + 1);
          j++
        )
          block.push(lines[j]);
      assert.ok(
        !/\$\{\{/.test(block.join("\n")),
        `${name}: expression inside run: ${block.join(" ").slice(0, 80)}; pass it through env: instead`,
      );
    }
  }
});

test("blocking and observational checks stay on their own sides", () => {
  const code = uncomment(ci.text);
  const [, quality, observational] = code.split(
    /^ {2}(?=quality:|observational:)/m,
  );
  assert.ok(quality && observational);
  assert.ok(
    !/continue-on-error/.test(quality),
    "the quality job must not tolerate failures",
  );
  assert.match(observational, /continue-on-error: true/);
  assert.match(observational, /needs: quality/);
  for (const only of ["perf:lighthouse", "links:external"]) {
    assert.ok(!quality.includes(only), `${only} must not block`);
    assert.ok(observational.includes(only));
  }
  assert.ok(
    !/pnpm security:origins\n(?!\s+env:\n\s+ORIGINS_SKIP_THIRD_PARTY)/.test(
      quality,
    ),
    "the blocking origin check must skip live third parties",
  );
  for (const gate of [
    "pnpm validate",
    "pnpm browser:check",
    "pnpm seo:verify",
    "node security/verify-http.mjs",
    "pnpm perf:check",
    "pnpm links:check",
    "ORIGINS_SKIP_THIRD_PARTY",
  ])
    assert.ok(quality.includes(gate), `quality lacks ${gate}`);
});

test("installs are frozen, and Node and pnpm come from the repository's own pins", () => {
  const setup = all.find((f) => f.name === "actions/setup/action.yml").text;
  assert.match(setup, /pnpm install --frozen-lockfile/);
  assert.match(setup, /node-version-file: \.nvmrc/);
  assert.ok(
    !/node-version:/.test(setup) &&
      !/^\s+version:\s/m.test(
        uncomment(setup.replace(/firefox-version:.*/, "")),
      ),
    "versions must not be duplicated in the workflow",
  );
  assert.ok(!/cache:\s*\S*node_modules/.test(setup));
});

test("the dependency audit blocks in CI and is exact", () => {
  const code = uncomment(ci.text);
  const audit = code.split(/^ {2}(?=dependency-audit:)/m)[1];
  assert.ok(audit, "ci.yml has no dependency-audit job");
  assert.ok(audit.includes("run: pnpm audit:check"));
  assert.ok(!/continue-on-error/.test(audit), "the audit job must block");
  assert.ok(
    !/needs:/.test(audit),
    "the audit job must not wait for the other checks",
  );
  assert.ok(
    !/pnpm audit(?!:)/.test(code.replace(/pnpm audit:check/g, "")),
    "use the policy gate, not raw pnpm audit",
  );
});

test("dependabot keeps the pinned actions current without auto-merging", () => {
  const config = all.find((f) => f.name === "dependabot.yml");
  assert.ok(config, ".github/dependabot.yml is missing");
  const code = uncomment(config.text);
  assert.match(code, /package-ecosystem: github-actions/);
  assert.match(code, /interval: weekly/);
  // The local composite action's external pins are updated too.
  assert.match(code, /\/\.github\/actions\/\*/);
  assert.ok(
    !/auto-?merge|labels:|assignees:|reviewers:/i.test(code),
    "no auto-merge, labels, assignees or reviewers",
  );
  // Minor and patch updates are grouped; majors are not.
  assert.match(code, /update-types:\n\s+- minor\n\s+- patch/);
  assert.ok(!/- major/.test(code));
});

test("Java is 25 everywhere, and Dependabot proposes only its patches", async () => {
  const api = new URL("../apps/listen/api/", import.meta.url);
  const pom = await readFile(new URL("pom.xml", api), "utf8");
  const dockerfile = await readFile(new URL("Dockerfile", api), "utf8");
  const versions = (text, pattern) =>
    [...text.matchAll(pattern)].map((match) => match[1]);

  assert.deepEqual(versions(pom, /<java\.version>(.*?)</g), ["25"]);
  assert.deepEqual(versions(dockerfile, /^FROM eclipse-temurin:(\d+)/gm), [
    "25",
  ]);
  for (const { name, text } of workflows) {
    const setups = text.match(/actions\/setup-java@/g) ?? [];
    assert.deepEqual(
      versions(uncomment(text), /java-version: *"?([^"\n]*)/g),
      setups.map(() => "25"),
      name,
    );
  }

  const config = uncomment(all.find((f) => f.name === "dependabot.yml").text);
  assert.match(
    config.split("package-ecosystem: ").find((e) => e.startsWith("docker")),
    /ignore:\n\s+- dependency-name: eclipse-temurin\n\s+update-types:\n\s+- version-update:semver-major\n(?!\s+- version-update)/,
  );
});

test("CodeQL skips external fork pull requests instead of widening access", () => {
  const code = uncomment(
    workflows.find((f) => f.name === "workflows/codeql.yml").text,
  );
  assert.match(
    code,
    /^ {4}if: github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.head\.repo\.full_name == github\.repository$/m,
    "the fork guard on the CodeQL job was removed or changed",
  );
  assert.ok(!/pull_request_target/.test(code));
  // Event data stays in `if:`, never in a shell command (the run-block test also checks this).
  assert.ok(!/run:[^\n]*\$\{\{/.test(code));
});

test("the API and its Terraform are checked, or skipped only when git proves nothing changed", () => {
  const jobs = jobsOf(uncomment(ci.text));
  for (const [name, path, gates] of [
    [
      "api",
      "apps/listen/api",
      [
        "./mvnw -B verify",
        "docker build --platform linux/amd64 ",
        "smoke.sh",
        'exit-code: "1"',
        "cyclonedx",
      ],
    ],
    [
      "infra",
      "infra",
      ["terraform fmt -check", "-backend=false", "terraform validate"],
    ],
  ]) {
    const job = jobs[name];
    assert.ok(job, `ci.yml has no ${name} job`);
    assert.ok(!/continue-on-error|^ {4}(if|needs):/m.test(job), name);
    for (const gate of gates) assert.ok(job.includes(gate), `${name}: ${gate}`);
    // Only a pull request with an empty diff skips; an error of git's does not.
    assert.ok(
      job.includes(
        `run=true\n          if [ "$EVENT" = pull_request ] && git diff --quiet "$BASE...HEAD" -- ${path} .github/workflows/ci.yml; then\n            run=false`,
      ),
      `${name}: the change check`,
    );
    const [, , ...work] = job.split(/^ {6}- /m).slice(1);
    assert.ok(work.length > 0);
    for (const step of work)
      assert.match(step, /if: steps\.changes\.outputs\.run == 'true'/, name);
  }
  assert.ok(
    !/terraform (plan|apply|destroy)/.test(uncomment(ci.text)),
    "CI only validates Terraform",
  );
});

test("the deploy signs in only from main, in the protected environment, after a build that cannot", () => {
  const code = uncomment(workflows.find((f) => f.name === DEPLOY).text);
  assert.match(
    code,
    /^on:\n {2}push:\n {4}branches: \[main\]\n {4}paths:\n {6}- "apps\/listen\/api\/\*\*"\n {2}workflow_dispatch:\n\n/m,
  );
  assert.match(
    code,
    /^concurrency:\n\s*group: listen-api-deploy\n {2}cancel-in-progress: false$/m,
  );
  const jobs = jobsOf(code);
  assert.deepEqual(Object.keys(jobs), ["build", "deploy"]);

  // Tests, Maven plugins and the Dockerfile run where no token can be asked for.
  assert.ok(!/permissions:|environment:|google/.test(jobs.build));
  assert.match(
    jobs.build,
    /^ {4}if: vars\.LISTEN_API_DEPLOY_ENABLED == 'true' && github\.ref == 'refs\/heads\/main'$/m,
  );
  assert.ok(jobs.build.includes("./mvnw -B verify"));
  assert.ok(jobs.build.includes("docker build --platform linux/amd64 "));
  assert.ok(jobs.build.includes('exit-code: "1"'), "the image scan must block");

  assert.match(jobs.deploy, /^ {4}needs: build$/m);
  assert.match(jobs.deploy, /^ {4}environment: listen-production$/m);
  assert.match(
    jobs.deploy,
    /^ {4}permissions:\n {6}id-token: write\n {4}env:/m,
  );
  assert.ok(
    !/actions\/checkout|mvnw|docker build|credentials_json/.test(jobs.deploy),
    "the deploy job must not run the repository's code or use a key",
  );
  assert.ok(
    !/continue-on-error|\|\||always\(\)|^ {4}if:/m.test(
      code.replace(jobs.build, ""),
    ),
  );

  const order = [
    "docker push",
    "gcloud run jobs execute",
    "--no-traffic --tag candidate",
    "/api/health/ready",
    "update-traffic",
  ].map((step) => jobs.deploy.indexOf(step));
  assert.ok(!order.includes(-1), "a deploy step is missing");
  assert.deepEqual(
    order,
    order.toSorted((a, b) => a - b),
  );
  assert.ok(jobs.deploy.includes('jobs execute "$JOB" --wait'));

  // The probe key: read once, masked on the next line, then only given to curl's
  // standard input. It never becomes an output or a variable of another step.
  const uses = jobs.deploy.split("\n").filter((l) => /\bkey\b|\$key/.test(l));
  assert.deepEqual(
    uses.map((line) => line.trim()),
    [
      "key=$(gcloud secrets versions access latest --secret listen-probe-key)",
      'echo "::add-mask::$key"',
      `printf 'X-Listen-Probe: %s' "$key" |`,
    ],
  );
  assert.equal(jobs.deploy.match(/gcloud secrets/g).length, 1);
  assert.ok(!/set -x|GITHUB_ENV/.test(jobs.deploy));
});

test("Google accepts only the run this repository describes", async () => {
  const terraform = await readFile(
    new URL("../infra/listen/deploy.tf", import.meta.url),
    "utf8",
  ).then(uncomment);
  // The whole condition: every claim, joined with "and".
  const condition = `  attribute_condition = join(" && ", [
    "assertion.repository_id == '\${var.github.repository_id}'",
    "assertion.ref == 'refs/heads/main'",
    "assertion.environment == '\${var.github.environment}'",
    "assertion.workflow_ref == '\${var.github.workflow}@refs/heads/main'",
  ])\n`;
  assert.ok(terraform.includes(condition), "the condition changed");
  assert.ok(!terraform.includes("google_service_account_key"));

  // Everything granted to GitHub's identity, in any file. A new line here is a
  // decision to review, above all one about secrets.
  const directory = new URL("../infra/listen/", import.meta.url);
  const blocks = [];
  for (const name of await readdir(directory))
    if (name.endsWith(".tf"))
      blocks.push(
        ...uncomment(await readFile(new URL(name, directory), "utf8")).split(
          /^(?=(?:resource|data|module|variable|output|locals) ?)/m,
        ),
      );
  const grants = blocks
    .filter((block) => block.includes("google_service_account.deploy."))
    .filter((block) => /^\s*member\s*=/m.test(block))
    .map((block) => [
      /^resource "([^"]+)"/.exec(block)[1],
      /^\s*role\s*=\s*(.+)$/m.exec(block)[1].replaceAll('"', ""),
    ]);
  assert.deepEqual(grants.sort(), [
    [
      "google_artifact_registry_repository_iam_member",
      "roles/artifactregistry.writer",
    ],
    [
      "google_cloud_run_v2_job_iam_member",
      "google_project_iam_custom_role.deploy_job.name",
    ],
    [
      "google_cloud_run_v2_service_iam_member",
      "google_project_iam_custom_role.deploy_service.name",
    ],
    [
      "google_project_iam_member",
      "google_project_iam_custom_role.deploy_progress.name",
    ],
    [
      "google_secret_manager_secret_iam_member",
      "roles/secretmanager.secretAccessor",
    ],
    ["google_service_account_iam_member", "roles/iam.serviceAccountUser"],
    ["google_service_account_iam_member", "roles/iam.workloadIdentityUser"],
  ]);
  const secretGrant = blocks.filter(
    (block) =>
      block.startsWith('resource "google_secret_manager_secret_iam_') &&
      block.includes("google_service_account.deploy."),
  );
  assert.equal(secretGrant.length, 1);
  assert.ok(
    secretGrant[0].includes(
      'google_secret_manager_secret.listen["probe_key"].id',
    ),
  );
  // Custom roles only name what they do to Cloud Run.
  const roles = blocks.filter((block) => block.includes("permissions"));
  assert.equal(roles.length, 3);
  for (const role of roles)
    for (const [, permission] of role
      .split("permissions")[1]
      .matchAll(/"([^"]+)"/g))
      assert.match(permission, /^run\.\w+\.(get|run|update)$/);
  // No other way to grant: whole policies, or lists of members.
  assert.ok(!/_iam_(policy|binding)"/.test(blocks.join("")));

  const variables = await readFile(
    new URL("../infra/listen/variables.tf", import.meta.url),
    "utf8",
  ).then(uncomment);
  assert.ok(variables.includes(`RaioViajante/web/.github/${DEPLOY}`));
  assert.ok(variables.includes('environment   = "listen-production"'));
  assert.ok(variables.includes('repository_id = "1391405152"'));
});
