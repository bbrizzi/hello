# Operations

The user units in scripts/systemd are installed in ~/.config/systemd/user on this host. The timer invokes an installed copy of scripts/deploy.sh in ~/.local/share/daybook. Reinstall those files and run systemctl --user daemon-reload after changing deployment infrastructure.

- Trigger or retry the current main build with `scripts/deploy.sh`.
- Check `journalctl --user -u daybook-deploy -n 40` and `readlink ~/.local/share/daybook/current`.
- Pause automatic deployment with `systemctl --user stop daybook-deploy.timer`. Start it again with `systemctl --user start daybook-deploy.timer`.
- Revert a bad application change with `git revert <commit>`. The new commit deploys automatically.

Each new main revision gets one automatic attempt. A failed build leaves the current app running. Failed startup switches back to the previous release. SQLite lives at ~/.local/share/daybook/daybook.sqlite. Each redeploy makes a SQLite backup in backups/ before the switch. Rollback preserves current data. To restore data, stop daybook.service, preserve the current database, copy a selected backup into its place and restart the service. Backups and releases are local. Only the current and previous application releases are kept after a successful deployment. Review disk usage periodically.

The previous Apache site is disabled. Its local files are preserved under data/hello-backup. Static hosting settings in .openai do not deploy the FastAPI application.

## Tailscale

Keep Uvicorn on loopback. The daybook.service user drop-in sets DAYBOOK_HOSTS to a comma-separated list of exact Tailscale hostnames and addresses. Use Tailscale Serve to proxy to http://127.0.0.1:8080. Tailnet access rules determine who can read and modify this single-user app. Do not enable public Funnel.
