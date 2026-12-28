output "github_environment_variables" {
  description = "Variables of the listen-production environment on GitHub. None is secret."
  value = {
    GCP_PROJECT_ID                 = var.project_id
    GCP_REGION                     = var.region
    GCP_IMAGE                      = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.listen.repository_id}/api"
    GCP_WORKLOAD_IDENTITY_PROVIDER = google_iam_workload_identity_pool_provider.github.name
    GCP_DEPLOY_SERVICE_ACCOUNT     = google_service_account.deploy.email
  }
}

output "api_url" {
  description = "Where the Vercel project of apps/listen/web will send /api (phase 2)."
  value       = google_cloud_run_v2_service.api.uri
}
