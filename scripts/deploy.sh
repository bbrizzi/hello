#!/bin/bash
set -euo pipefail
umask 077
cd "${DAYBOOK_REPO:-$(dirname "$0")/..}"
base=$HOME/.local/share/daybook
mkdir -p "$base"/{releases,backups}
exec 9>"$base/deploy.lock"
flock 9
sha=$(git rev-parse refs/heads/main)
old=$(readlink "$base/current" || true)
if [[ ${1:-} == --auto ]]; then
    [[ $(cat "$base/attempt" 2>/dev/null || true) != "$sha" ]] || exit 0
fi
echo "$sha" > "$base/attempt"
export PATH="$HOME/.local/opt/dashboard-node/bin:$PATH"
stage=$(mktemp -d "$base/releases/$sha.XXXXXX")
echo "Building $sha"
git archive "$sha" backend frontend scripts/smoke.py | tar -x -C "$stage"
.venv/bin/pip install -q --target "$stage/packages" -r "$stage/backend/requirements.txt"
cd "$stage"
(cd frontend && npm ci --no-audit --no-fund && npm run build)
export PYTHONPATH="$stage/packages"
python3 scripts/smoke.py
# Keep only the compiled site and runtime code.
rm -rf "$stage/frontend/node_modules"
if [[ -f "$base/daybook.sqlite" ]]; then
    python3 - "$base" <<'PY'
import sqlite3, sys, time
from pathlib import Path
base = Path(sys.argv[1])
with sqlite3.connect(base/'daybook.sqlite') as source, sqlite3.connect(base/'backups'/f'{time.time_ns()}.sqlite') as dest:
    source.backup(dest)
PY
fi
switch_release() {
    ln -sfn "$1" "$base/next"
    mv -Tf "$base/next" "$base/current"
    systemctl --user restart daybook.service
}
healthy() {
    for attempt in {1..20}; do
        if systemctl --user is-active --quiet daybook.service &&
           curl -fs http://127.0.0.1:8080/api/state >/dev/null &&
           curl -fs http://127.0.0.1:8080/ | grep -q Daybook; then return 0; fi
        sleep .5
    done
    return 1
}
if switch_release "$stage" && healthy; then
    echo "Deployed $sha"
    if [[ -n "$old" ]]; then ln -sfn "$old" "$base/previous"; fi
else
    echo "Startup failed" >&2
    if [[ -n "$old" ]]; then switch_release "$old"; healthy; fi
    exit 1
fi
# Keep the two most recent working releases, plus any unrecognized directories.
python3 - "$base" <<'PY'
from pathlib import Path
import re
import shutil
import sys
base = Path(sys.argv[1])
keep = {(base / name).resolve() for name in ('current', 'previous')}
for path in (base / 'releases').iterdir():
    if path not in keep and re.fullmatch(r'[0-9a-f]{40}\.[A-Za-z0-9]{6}', path.name) and not path.is_symlink():
        shutil.rmtree(path)
PY
