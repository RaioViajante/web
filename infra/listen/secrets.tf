# Names only. The values are added by hand and never pass through Terraform,
# which would write them to its state (README.md).

locals {
  secrets = {
    # Each is a whole JDBC URL, with its role and password.
    database_url_app      = "listen-database-url-app"
    database_url_migrator = "listen-database-url-migrator"
    github_client_secret  = "listen-github-client-secret"
    otlp_headers          = "listen-otlp-headers"
    probe_key             = "listen-probe-key"
    sentry_dsn            = "listen-sentry-dsn"
    session_key           = "listen-session-key"
  }

  # What the service reads, by variable. Reading a secret with no value stops a
  # revision from starting, so the optional ones are named only when in use.
  service_secrets = merge(
    {
      LISTEN_DB_URL    = "database_url_app"
      LISTEN_PROBE_KEY = "probe_key"
    },
    var.sign_in == null ? {} : {
      GITHUB_CLIENT_SECRET = "github_client_secret"
      LISTEN_SESSION_KEY   = "session_key"
    },
    var.otlp_endpoint == "" ? {} : { OTEL_EXPORTER_OTLP_HEADERS = "otlp_headers" },
    var.sentry_enabled ? { SENTRY_DSN = "sentry_dsn" } : {},
  )
}

resource "google_secret_manager_secret" "listen" {
  for_each = local.secrets

  secret_id = each.value

  replication {
    user_managed {
      replicas {
        location = var.region
      }
    }
  }

  lifecycle {
    prevent_destroy = true
  }
}

resource "google_secret_manager_secret_iam_member" "service" {
  for_each = local.service_secrets

  secret_id = google_secret_manager_secret.listen[each.value].id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.service.member
}

resource "google_secret_manager_secret_iam_member" "migration" {
  secret_id = google_secret_manager_secret.listen["database_url_migrator"].id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.migration.member
}

# The deploy asks /api/health/ready, which is closed without this key. It is the
# only secret GitHub's identity can read directly; what it deploys runs as the
# accounts above, and reads theirs.
resource "google_secret_manager_secret_iam_member" "deploy" {
  secret_id = google_secret_manager_secret.listen["probe_key"].id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.deploy.member
}
