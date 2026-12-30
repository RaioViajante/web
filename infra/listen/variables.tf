variable "project_id" {
  description = "The Google Cloud project, used for listen and nothing else."
  type        = string
}

variable "region" {
  description = "Next to the database (docs/decisions/0002-api-on-cloud-run.md)."
  type        = string
  default     = "southamerica-east1"
}

variable "billing_account_id" {
  description = "The billing account the budget watches."
  type        = string
}

variable "monthly_budget" {
  description = "Alerts are sent at 50%, 90% and 100% of this. It is an alert, not a limit."
  type = object({
    amount   = number
    currency = string
  })
}

variable "otlp_endpoint" {
  description = "Where traces and metrics go. Empty sends none."
  type        = string
  default     = ""
}

variable "sentry_enabled" {
  description = "Whether the API reads the Sentry secret. Set it once that secret has a value."
  type        = bool
  default     = false
}

variable "sign_in" {
  description = "Who the owner is on GitHub, by number, and the OAuth App they sign in through. Neither is secret. Set it once the two sign-in secrets have values; until then nobody can sign in."
  type = object({
    owner_id  = string
    client_id = string
  })
  default = null

  validation {
    condition     = var.sign_in == null || can(regex("^[1-9][0-9]*$", var.sign_in.owner_id))
    error_message = "owner_id is the account's number, not its login."
  }
}

variable "max_instances" {
  description = "The most copies of the API that run at once, and so the ceiling of its cost."
  type        = number
  default     = 2
}

variable "bootstrap_image" {
  description = "What the service and the job start with. The deploy workflow replaces it."
  type        = string
  default     = "us-docker.pkg.dev/cloudrun/container/hello"
}

variable "github" {
  description = "The only workflow run that may deploy. The id stays the same if the repository is renamed."
  type = object({
    repository_id = string
    workflow      = string
    environment   = string
  })
  default = {
    repository_id = "1391405152"
    workflow      = "RaioViajante/web/.github/workflows/listen-api-deploy.yml"
    environment   = "listen-production"
  }
}
