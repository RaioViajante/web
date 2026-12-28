# Cloud Run writes its own line per request, with the caller's address, user
# agent and full URL. The API cannot change that line, so it is never stored
# (docs/decisions/0005-java-observability.md). The API's own lines are kept.
resource "google_logging_project_exclusion" "requests" {
  name        = "cloud-run-requests"
  description = "Request lines hold addresses, user agents and query strings"
  filter      = "logName=\"projects/${var.project_id}/logs/run.googleapis.com%2Frequests\""
}
