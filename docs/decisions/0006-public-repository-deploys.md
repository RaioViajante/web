# 0006: deploying the API from a public repository

accepted, 2026-12-28

## context

Until now CI only validated and Vercel alone deployed ([ci.md](../ci.md)). Cloud Run needs a workflow
that can change production, in a repository that anyone can read and open a pull request against.

## decision

**Two workflows, apart**

- `ci.yml` keeps running for every pull request, forks included, with no secrets and read-only
  permissions. `pull_request_target` is never used.
- The deploy workflow runs only on a push to `main` that touches the API, or by hand. It uses the
  GitHub environment **`listen-production`**, which needs the owner's approval and accepts only `main`.
  It is not called `production` because Vercel already created an unprotected environment with that
  name.
- The deploy stays off until a repository variable turns it on, so merging the workflow does nothing
  before the cloud side exists.

**No stored key**

- GitHub signs in to Google Cloud with **Workload Identity Federation**. The provider accepts only this
  repository (by its numeric id), the `main` ref and that environment. There are no service account
  keys.
- Tests and the image build run in a job that cannot sign in. Only the deploy job can.
- Secrets live in Google Secret Manager and in Vercel's environment variables. The repository has
  their names, in `*.example` files. GitHub has none.

**Order of a deploy**

1. Push the image.
2. Run the migrations as a Cloud Run job, from the same image. If they fail, stop.
3. Create the new revision with no traffic.
4. Check `/api/health/ready` on that revision's own address, with the probe key (below).
5. Move the traffic.

- The API **never migrates when it starts**. With zero minimum instances, every cold start would pay
  for the check and wake the database.
- **Two database roles.** `listen_migrator` owns the schema, and only the job connects as it.
  `listen_app`, the API's, reads and writes rows and cannot change a table, so a hole in the API,
  which anyone can call, stops short of the schema. Each has its own secret.
- **Every migration must work with the revision already running**, because that revision serves until
  step 5, and again after a rollback. Expand first (add, and fill in), and contract (rename, drop) only
  in a later deploy, when nothing uses the old shape.

**The probe key**

- `/api/health/ready` asks the database, which wakes it, and Neon is billed while awake. If anyone
  could ask, a call every few minutes would keep it awake all day.
- So it answers only a request whose `X-Listen-Probe` header holds the key, compared in constant time.
  Without it the answer is the same 404 as for any address where nothing is open. With no key
  configured, nobody can ask.
- The key is in Secret Manager only. The API reads it, and so does the deploy job, through its
  federated sign-in: it is the one secret that identity may read directly. GitHub stores no copy, and the
  job masks it before using it. Whoever had it could only wake the database.
- Whoever can deploy can still ship an image that reads the API's other secrets. What prevents that is
  the owner's approval and the condition on the sign-in, not this grant.
- `/api/health` stays public, for Cloud Run's probes, and never touches the database.

**Terraform**

- `infra/listen` describes Google Cloud. CI checks its format and validity without credentials. Only
  the owner applies it, by hand.
- The state is in a private bucket whose name is given at `init`, not committed. A plan is never
  posted to a pull request or a public log.

## alternatives

- **A service account key in GitHub secrets:** simpler, but it is a long-lived credential that can
  leak, and has to be rotated.
- **Terraform applied by the workflow:** it would need far wider permissions than a deploy, and its
  output would be public.
- **A private repository for the API:** hides the code, which security must not depend on, and splits
  one change into two.

## consequences

- Every deploy waits for a person.
- A breaking schema change takes two deploys.
- The workflow policy test must allow this one workflow what it forbids to the others, and check it
  separately.
- Moving or recreating the repository changes its id, and signing in stops until Terraform is updated.
