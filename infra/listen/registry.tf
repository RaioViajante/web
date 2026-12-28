resource "google_artifact_registry_repository" "listen" {
  repository_id = "listen"
  description   = "Images of the listen API"
  location      = var.region
  format        = "DOCKER"

  # A kept image is what a rollback needs.
  cleanup_policies {
    id     = "keep-recent"
    action = "KEEP"
    most_recent_versions {
      keep_count = 10
    }
  }

  cleanup_policies {
    id     = "delete-old"
    action = "DELETE"
    condition {
      older_than = "30d"
    }
  }
}
