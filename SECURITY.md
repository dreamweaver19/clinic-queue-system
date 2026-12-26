# Reporting a security issue

Use [GitHub's private reporting form](https://github.com/dreamweaver19/clinic-queue-system/security/advisories/new) for issues affecting the current version on `main`. Include the affected role, the page or route, what you expected and what happened. Use fictional records and redact cookies, tokens, passwords and connection strings. Keep sensitive details out of public issues.

## Shared demo

Anyone can sign in as a demo patient, doctor or receptionist. Use fictional details only. Practice visits are shared and expire at the next daily cleanup. For security testing, run a local copy with a disposable database.

## If a credential is exposed

Revoke or rotate it at the provider first. Check access logs and invalidate affected sessions. Remove the value from the repository and any logs or artifacts. A history rewrite cannot recall existing clones.

Keep local secrets in `server/.env` and deployment secrets in the service settings. Check staged changes before pushing. CI scans Git history with Gitleaks.
