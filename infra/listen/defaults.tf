# Google makes this account by itself and lets it edit the whole project. Nothing
# here runs as it: the service, the job and the deploy each have their own. It
# stays, without the role, because Google advises against deleting it.
#
# Not google_project_default_service_accounts: it looks for the account by the
# name "Compute Engine default service account". This project's is called "Default
# compute service account", so it would remove nothing and still report success.
#
# If anything gives the role back, the next plan shows this again. Destroying it
# does not give the role back.
resource "google_project_iam_member_remove" "default_compute_editor" {
  project = var.project_id
  role    = "roles/editor"
  member  = "serviceAccount:${data.google_project.listen.number}-compute@developer.gserviceaccount.com"
}
