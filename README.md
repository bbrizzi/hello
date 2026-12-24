# Daybook

Open http://localhost:8080 on the host. A single-user dashboard for tasks, quick notes and Hacker News bookmarks.

## Work locally

Run `scripts/dev.sh` and open http://localhost:5173. The development API uses port 8001 and data/dev.sqlite. This machine has Node 22 in ~/.local/opt/dashboard-node and a Python environment in .venv. On a fresh machine install Node 22 and Python 3.12, then run

```sh
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
cd frontend && npm ci
```

## Ship

Commit locally to main. The user timer checks for new commits every 30 seconds. No push required. See [operations](docs/deployment.md) for rollback and manual deployment.
