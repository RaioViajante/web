terraform {
  required_version = "~> 1.17.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "8.12.0"
    }
  }

  # Private, and named only at init: see README.md.
  backend "gcs" {}
}

provider "google" {
  project = var.project_id
  region  = var.region

  # The budget API bills its quota to a project, which has to be named.
  billing_project       = var.project_id
  user_project_override = true
}
