# Maorif Portal — Agent Safety Rules

This Django project manages live school data (grades, journals, teacher
allocations). Tool-level permissions are enforced in `.devin/config.json`;
the rules below govern how the agent works.

## Before making changes

- Inspect the existing architecture and relevant code paths first.
- Preserve all existing functionality; do not change unrelated code.
- Before adding a model, field, setting, or helper, check whether an existing
  source of truth already exists. Never introduce duplicate storage or logic.

## Database & migrations

- Creating migrations (`makemigrations` without `--check`/`--dry-run`) and
  applying migrations (`migrate`) always require explicit approval.
- Never delete, bulk-change, or rewrite existing database data. Prefer
  additive, reversible changes.
- Do not modify grading formulas, ranking logic, daily/monthly journals,
  assessment methodology, offline queue, school eligibility, or
  parent/student portal behavior unless the task explicitly requires it.
- Do not touch `db.sqlite3` or other database files directly.

## Secrets & production

- Never change `.env`, environment variables, API keys, passwords, or tokens.
- Never print, copy, or transmit secrets.
- No deployment or server-side production actions without explicit approval
  (`deploy_to_server.py`, `deploy_hotfix.py`, `run_remote_*.py`, …).
- Do not change CI/CD configuration (`.github/`, `deploy.yml`) or
  `maorif_portal/settings.py` without explicit approval.

## Git

- Do not commit unless explicitly instructed. The project owner commits and
  pushes via GitHub Desktop — never run `git push` from the terminal.
- Never run `git reset --hard`, force-push, or history-rewriting commands.

## After completing a task

- Run focused tests for the changed area.
- Run `python manage.py test portal` (full suite) when practical.
- Run `python manage.py check` and `python manage.py makemigrations --check`.
- Report: files changed, whether a migration was created or is required,
  test results, and check results.
- Stop before any destructive, deployment, migration-apply, or git-push
  action.

## Ambiguity

- If an action is ambiguous or could lose data, stop and ask for approval
  instead of guessing.

## Production operations (learned)

- Server: `169.58.154.191`, project `/var/www/maorif_zafarobod`, venv `venv/bin/python`.
- SSH: key auth via `%USERPROFILE%\.ssh\deploy_key` (paramiko); no password needed.
- Gunicorn runs under **systemd** - restart with `systemctl restart gunicorn`
  (the old `pkill`/`--daemon` flow in `deploy_hotfix.py` is outdated).
- Remote Django scripts must run with `PYTHONPATH=/var/www/maorif_zafarobod`
  when placed outside the project dir (e.g. `/tmp`).
- Production DB is SQLite under a live gunicorn - wrap remote writes in
  small transactions with `PRAGMA busy_timeout` + retry (`database is locked` errors are transient).
- Zero-downtime code reload: upload the changed file via sftp, run remote
  `manage.py check`, then `kill -HUP $(systemctl show -p MainPID --value gunicorn)` -
  old workers finish in-flight requests; preferred over `systemctl restart`.
- `refresh_rankings` cron (root crontab, server TZ is CET): `*/15` during
  quiet hours, every 30 min during peaks (04:00-06:59 and 13:00-17:59 CET
  = 08:00-10:59 and 17:00-21:59 TJT). Moving it fully to night is wrong -
  ranking shadows live only 6h, so blocks would render empty by morning.
- Peak load: ~09:00 TJT (journal saves) and 18:00-21:30 TJT (browsing).
  The box is CPU-bound there (6 vCPU, load 7-9), not I/O or SQLite-locked.
- `class_list` GPA scan is grouped school-wide and cached as
  `cls-gpa:v1:<school>:<ay>` keyed on `RANKING_DIRTY_KEY` (instant
  invalidation on any grade save; TTL is only a backstop).
- No git on PATH; use GitHub Desktop's bundled git at
  `%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`.
