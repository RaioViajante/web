# The alerts go to the billing account's administrators, so no address is here.
resource "google_billing_budget" "listen" {
  billing_account = var.billing_account_id
  display_name    = "listen"

  budget_filter {
    projects = ["projects/${data.google_project.listen.number}"]
  }

  amount {
    specified_amount {
      units         = tostring(var.monthly_budget.amount)
      currency_code = var.monthly_budget.currency
    }
  }

  dynamic "threshold_rules" {
    for_each = [0.5, 0.9, 1.0]
    content {
      threshold_percent = threshold_rules.value
    }
  }
}

data "google_project" "listen" {
  project_id = var.project_id
}
