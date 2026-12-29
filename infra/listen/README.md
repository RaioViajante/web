# listen infrastructure

Google Cloud for the listen API, in Terraform. only the owner applies it, by hand.<br>
CI checks the format and that it is valid, with no credentials.

```
run.tf ········· the service, the migration job, and the identity of each
deploy.tf ······ how GitHub signs in without a key, and what it may do
secrets.tf ····· the names of the secrets, never their values
registry.tf ···· where the images are kept
logging.tf ····· drops Cloud Run's own request log, which holds addresses
budget.tf ······ spending alerts
```

Nothing here exists until the steps below are done. Neon, Sentry, Grafana Cloud and the GitHub
settings are not in Terraform.

**Never** commit a value, a plan or a state, and never paste a plan in a pull request: this repository
is public.

## first time

You need the `gcloud` CLI and Terraform 1.17. Replace what is in `<>`.

1. **Database.** In Neon: a project on Launch, region `aws-sa-east-1`. Turn on the spending alerts.
   Then, once, in the SQL Editor, as the role Neon made for the project, with two different passwords
   from `openssl rand -hex 32`:

   ```sql
   create role listen_migrator login password '<first password>';
   create role listen_app login password '<second password>';
   grant listen_migrator to current_user;
   create database listen owner listen_migrator;
   revoke all on database listen from public;
   grant connect on database listen to listen_app;
   ```

   **Create the roles with SQL, not in the console.** Neon makes the console's roles
   [administrators](https://neon.com/docs/manage/roles#the-neonsuperuser-role), and `listen_app` could
   then change the schema.

   - `listen_migrator` owns the schema. Only the migration job uses it.
   - `listen_app` reads and writes rows. The first migration gives it that, for every table made later
     too, so there is nothing else to grant.

2. **Project.** Create it, link the billing account and turn on the services:

   ```sh
   gcloud auth login && gcloud auth application-default login
   gcloud projects create <project>
   gcloud billing projects link <project> --billing-account <account>
   gcloud config set project <project>
   gcloud auth application-default set-quota-project <project>
   gcloud services enable artifactregistry.googleapis.com billingbudgets.googleapis.com \
     cloudresourcemanager.googleapis.com iam.googleapis.com iamcredentials.googleapis.com \
     logging.googleapis.com run.googleapis.com secretmanager.googleapis.com sts.googleapis.com
   ```

3. **State.** A private bucket that keeps old versions:

   ```sh
   gcloud storage buckets create gs://<bucket> --location southamerica-east1 \
     --uniform-bucket-level-access --public-access-prevention
   gcloud storage buckets update gs://<bucket> --versioning
   ```

4. **Configuration.** Copy both examples and fill them in. Git ignores the copies.

   ```sh
   cp backend.hcl.example backend.hcl
   cp terraform.tfvars.example terraform.tfvars
   terraform init -backend-config=backend.hcl
   ```

5. **Secrets first**, because a revision does not start while one it reads is empty:

   ```sh
   terraform apply -target=google_secret_manager_secret.listen
   ```

   Then give each a value. This form keeps it out of the shell's history: paste, then Ctrl-D twice,
   with no line break at the end.

   ```sh
   gcloud secrets versions add listen-database-url-app --data-file=-
   gcloud secrets versions add listen-database-url-migrator --data-file=-
   ```

   Each is one line. The API's uses Neon's pooled host, whose name has `-pooler`; the migrator's uses
   the direct one, because Flyway's lock needs a session.

   ```
   jdbc:postgresql://<pooled host>/listen?user=listen_app&password=<second password>&sslmode=verify-full&sslrootcert=/etc/ssl/certs/ca-certificates.crt
   jdbc:postgresql://<direct host>/listen?user=listen_migrator&password=<first password>&sslmode=verify-full&sslrootcert=/etc/ssl/certs/ca-certificates.crt
   ```

   The probe key is only a random value, so nobody needs to see it:

   ```sh
   openssl rand -hex 32 | tr -d '\n' | gcloud secrets versions add listen-probe-key --data-file=-
   ```

   The two of the [sign-in](#the-sign-in) can wait, and so can `listen-otlp-headers` and
   `listen-sentry-dsn`. When the last two have values, set
   `otlp_endpoint` and `sentry_enabled` in `terraform.tfvars`, apply again and deploy.

6. **The rest.** Read the plan before accepting it:

   ```sh
   terraform apply
   ```

   The service and the job start with Google's sample image. The first deploy replaces it.

7. **GitHub.** Settings → Environments → new environment `listen-production`: required reviewer (you),
   deployment branch `main` only, administrators not allowed to bypass. Add the variables that
   `terraform output github_environment_variables` prints. None is secret. The
   environment has no secrets: the deploy reads the probe key from Secret Manager.

8. **Turn the deploy on**, last: Settings → Secrets and variables → Actions → Variables, repository
   variable `LISTEN_API_DEPLOY_ENABLED` with the value `true`. Then run _listen API deploy_ by hand.

Phase 2 uses `terraform output api_url` for the rewrite in the Vercel project of `apps/listen/web`.
Nothing on Vercel changes before that.

## the sign-in

Until this is done the API runs and nobody can sign in. The order matters: a revision that reads an
empty secret does not start.

1. **GitHub.** Settings → Developer settings → OAuth Apps, on the owner's account, with two-factor
   sign-in on. Two apps, each with a client secret of its own:

   | App              | Homepage                          | Callback                                                   |
   | ---------------- | --------------------------------- | ---------------------------------------------------------- |
   | `listen`         | `https://listen.raioviajante.com` | `https://listen.raioviajante.com/api/auth/callback/github` |
   | `listen (local)` | `http://localhost:4321`           | `http://localhost:4321/api/auth/callback/github`           |

   The second is only for the `.env` of [the API](../../apps/listen/api/README.md#signing-in-locally).

2. **The names of the secrets:**

   ```sh
   terraform apply -target=google_secret_manager_secret.listen
   ```

3. **Their values.** Paste the client secret of `listen`, then Ctrl-D twice. Nobody needs to see the
   key that signs the cookies:

   ```sh
   gcloud secrets versions add listen-github-client-secret --data-file=-
   openssl rand -hex 32 | tr -d '\n' | gcloud secrets versions add listen-session-key --data-file=-
   ```

4. **Who the owner is.** Set `sign_in` in `terraform.tfvars`, with the client id of `listen` and the
   number that `gh api user --jq .id` prints. Then `terraform apply`, reading the plan.

5. **Deploy**, by approving the one that waits or by running _listen API deploy_ by hand.

**A new session key.** Add a version with the new key, a comma and the old one, then deploy: the first
signs, and both are accepted, so nobody is signed out. After 90 days, the longest a session lives, add
a version with only the new one and deploy again. If the key leaked, leave the old one out from the
start and deploy: that ends every session, once the instances that were running have stopped. This
prints nothing:

```sh
old=$(gcloud secrets versions access latest --secret listen-session-key)
printf '%s,%s' "$(openssl rand -hex 32)" "${old%%,*}" |
  gcloud secrets versions add listen-session-key --data-file=-
unset old
```

**Signing out everywhere,** from a lost computer for example: in Neon's SQL Editor,
`delete from spring_session;` on the `listen` database.

## afterwards

- **Changing something:** edit, `terraform plan`, `terraform apply`. The image and the traffic belong
  to the deploy workflow, and Terraform ignores them. **A change to the service is live only after the
  next deploy**: until then its revision has no traffic, so run _listen API deploy_ by hand. A plan
  after a deploy also shows the revision's name being removed, which is expected.
- **Tracing by Google:** Cloud Run sends a small sample of requests to Cloud Trace by itself, and
  there is no supported way to stop it. Leave the Cloud Trace API as it is: `cloudapis.googleapis.com`
  depends on it, so do not force it off. The sample can hold the whole address, so
  [no address carries data](../../docs/decisions/0005-java-observability.md#cloud-runs-own-trace-sample).
  The one exception is GitHub's answer to a sign-in, with a `code` and a `state` that were used once.

  After a deploy that adds routes, use them and then look. This only reads, and shows the name, the
  label keys and the address of each span in up to five traces of the last day:

  ```sh
  printf 'Authorization: Bearer %s' "$(gcloud auth print-access-token)" |
    curl -sS --get --header @- \
      "https://cloudtrace.googleapis.com/v1/projects/$(gcloud config get project)/traces" \
      --data-urlencode view=COMPLETE --data-urlencode pageSize=5 \
      --data-urlencode "startTime=$(jq -nr 'now - 86400 | floor | todate')" |
    jq 'if .error then error(.error.message) else . end |
      [.traces[]?.spans[]? | {name, keys: (.labels // {} | keys),
        address: (.labels // {} | with_entries(select(.key | test("url|path|host|target|query"; "i"))))}]'
  ```

  `[]` means that nothing was sampled; a refused request ends in an error instead. Anything but fixed
  words and opaque ids in an address is a defect: move it to the body, and remember that Google keeps
  the trace for 30 days. Do not paste the output in the repository or in an issue.

- **A new value for a secret:** add a version, then deploy again. Cloud Run reads it whenever an
  instance starts, so the revision in production also takes it at its next start, before any deploy,
  and going back to an older revision does not bring the old value back. Check a database URL before
  storing it. If the probe key leaked, disable the old version too, and deploy: an instance that is
  running accepts the old key until it stops.
- **Going back:** send the traffic to the previous revision. Migrations are not undone, which is why
  each must work with the revision before it.

  ```sh
  gcloud run revisions list --service listen-api --region southamerica-east1
  gcloud run services update-traffic listen-api --region southamerica-east1 --to-revisions <revision>=100
  ```

- **A new provider version:** change it in `versions.tf`, then update the lock file for both this
  computer and CI:

  ```sh
  terraform init -upgrade -backend-config=backend.hcl
  terraform providers lock -platform=darwin_arm64 -platform=linux_amd64
  ```

## read next

<pre>
<a href="../../docs/deployment.md#listen-api">deployment.md</a> ···· the order of a deploy
<a href="../../docs/decisions/0006-public-repository-deploys.md">decision 0006</a> ···· why it works this way
<a href="../../apps/listen/api/README.md">listen API</a> ······· the application
</pre>
