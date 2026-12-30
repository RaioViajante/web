# Two identities, so that the service, which the internet reaches, cannot read
# the URL whose role changes the schema. Neither has any project role.

resource "google_service_account" "service" {
  account_id   = "listen-api"
  display_name = "listen API, running"
}

resource "google_service_account" "migration" {
  account_id   = "listen-api-migration"
  display_name = "listen API, migrating the database"
}

resource "google_cloud_run_v2_service" "api" {
  name     = "listen-api"
  location = var.region

  # Public on purpose: Vercel has no fixed address to allow, so the API is safe
  # on its own (docs/decisions/0002-api-on-cloud-run.md).
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = true

  template {
    service_account                  = google_service_account.service.email
    timeout                          = "60s"
    max_instance_request_concurrency = 40

    scaling {
      min_instance_count = 0
      max_instance_count = var.max_instances
    }

    containers {
      image = var.bootstrap_image

      ports {
        container_port = 8080
      }

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
        # Billed while a request is served, with more CPU during a start.
        cpu_idle          = true
        startup_cpu_boost = true
      }

      env {
        name  = "LISTEN_ENV"
        value = "production"
      }
      env {
        name  = "LISTEN_TRUST_LAST_HOP"
        value = "true"
      }

      dynamic "env" {
        for_each = var.sign_in == null ? {} : {
          LISTEN_ORIGIN    = "https://listen.raioviajante.com"
          LISTEN_OWNER_ID  = var.sign_in.owner_id
          GITHUB_CLIENT_ID = var.sign_in.client_id
        }
        content {
          name  = env.key
          value = env.value
        }
      }

      dynamic "env" {
        for_each = var.otlp_endpoint == "" ? [] : [var.otlp_endpoint]
        content {
          name  = "OTEL_EXPORTER_OTLP_ENDPOINT"
          value = env.value
        }
      }

      dynamic "env" {
        for_each = local.service_secrets
        content {
          name = env.key
          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.listen[env.value].secret_id
              version = "latest"
            }
          }
        }
      }

      # Neither probe asks the database, which would keep it awake and billed.
      startup_probe {
        period_seconds    = 1
        timeout_seconds   = 1
        failure_threshold = 60
        http_get {
          path = "/api/health"
        }
      }

      liveness_probe {
        period_seconds    = 30
        timeout_seconds   = 5
        failure_threshold = 3
        http_get {
          path = "/api/health"
        }
      }
    }
  }

  # The deploy workflow owns these. It also names each revision, and that name is
  # not ignored on purpose: sent back with other settings, Cloud Run would refuse
  # it as a duplicate. So a plan after a deploy always shows the name going away.
  lifecycle {
    ignore_changes = [
      client,
      client_version,
      traffic,
      template[0].containers[0].image,
    ]
  }

  depends_on = [google_secret_manager_secret_iam_member.service]
}

resource "google_cloud_run_v2_service_iam_member" "public" {
  name     = google_cloud_run_v2_service.api.name
  location = var.region
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# The same image with the migrate profile. The deploy workflow runs it, and
# waits, before the new revision exists.
resource "google_cloud_run_v2_job" "migration" {
  name                = "listen-api-migration"
  location            = var.region
  deletion_protection = true

  template {
    task_count = 1

    template {
      service_account = google_service_account.migration.email
      timeout         = "600s"
      # A failed migration is for a person to read, not to repeat.
      max_retries = 0

      containers {
        image = var.bootstrap_image

        resources {
          limits = {
            cpu    = "1"
            memory = "512Mi"
          }
        }

        env {
          name  = "SPRING_PROFILES_ACTIVE"
          value = "migrate"
        }
        env {
          name  = "LISTEN_ENV"
          value = "production"
        }
        env {
          name = "LISTEN_DB_URL"
          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.listen["database_url_migrator"].secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }

  lifecycle {
    ignore_changes = [
      client,
      client_version,
      template[0].template[0].containers[0].image,
    ]
  }

  depends_on = [google_secret_manager_secret_iam_member.migration]
}
