# How GitHub deploys, with no stored key: it presents a signed token for the
# run, and Google accepts only the run described here
# (docs/decisions/0006-public-repository-deploys.md).

resource "google_iam_workload_identity_pool" "github" {
  workload_identity_pool_id = "github"
  display_name              = "GitHub Actions"
}

resource "google_iam_workload_identity_pool_provider" "github" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "listen-api-deploy"
  display_name                       = "listen API deploy"

  # Anyone on GitHub can get a token from this issuer. The condition is what
  # limits it to this repository, main, the protected environment and one file.
  attribute_condition = join(" && ", [
    "assertion.repository_id == '${var.github.repository_id}'",
    "assertion.ref == 'refs/heads/main'",
    "assertion.environment == '${var.github.environment}'",
    "assertion.workflow_ref == '${var.github.workflow}@refs/heads/main'",
  ])

  attribute_mapping = {
    "google.subject"          = "assertion.sub"
    "attribute.repository_id" = "assertion.repository_id"
  }

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

resource "google_service_account" "deploy" {
  account_id   = "listen-api-deploy"
  display_name = "listen API, deployed by GitHub"
}

resource "google_service_account_iam_member" "github" {
  service_account_id = google_service_account.deploy.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository_id/${var.github.repository_id}"
}

# What a deploy does: push an image, change this service and this job, run the
# job, and hand each its own identity. Google's roles for this can also delete
# them, so these are our own. Only reading progress is for the whole project.

resource "google_artifact_registry_repository_iam_member" "deploy" {
  repository = google_artifact_registry_repository.listen.name
  location   = var.region
  role       = "roles/artifactregistry.writer"
  member     = google_service_account.deploy.member
}

resource "google_project_iam_custom_role" "deploy_service" {
  role_id     = "listenDeployService"
  title       = "listen deploy: the service"
  permissions = ["run.services.get", "run.services.update"]
}

resource "google_project_iam_custom_role" "deploy_job" {
  role_id     = "listenDeployJob"
  title       = "listen deploy: the migration job"
  permissions = ["run.jobs.get", "run.jobs.run", "run.jobs.update"]
}

resource "google_cloud_run_v2_service_iam_member" "deploy" {
  name     = google_cloud_run_v2_service.api.name
  location = var.region
  role     = google_project_iam_custom_role.deploy_service.name
  member   = google_service_account.deploy.member
}

resource "google_cloud_run_v2_job_iam_member" "deploy" {
  name     = google_cloud_run_v2_job.migration.name
  location = var.region
  role     = google_project_iam_custom_role.deploy_job.name
  member   = google_service_account.deploy.member
}

resource "google_service_account_iam_member" "deploy_acts_as" {
  for_each = {
    service   = google_service_account.service.name
    migration = google_service_account.migration.name
  }

  service_account_id = each.value
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.deploy.member
}

resource "google_project_iam_custom_role" "deploy_progress" {
  role_id = "listenDeployProgress"
  title   = "listen deploy: progress"
  permissions = [
    "run.executions.get",
    "run.operations.get",
    "run.revisions.get",
  ]
}

resource "google_project_iam_member" "deploy_progress" {
  project = var.project_id
  role    = google_project_iam_custom_role.deploy_progress.name
  member  = google_service_account.deploy.member
}
