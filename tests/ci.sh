#!/bin/sh
set -eu
export NEXT_TELEMETRY_DISABLED=1
npm ci --no-audit --no-fund
npm run lint
npm run build

# Keep test dependencies outside the standalone production bundle.
arch=$(node -p 'process.arch')
case "$arch" in
  x64|arm64) ;;
  *) echo "Unsupported PostgreSQL test architecture: $arch" >&2; exit 1 ;;
esac
pg_package="@embedded-postgres/linux-$arch"
tmp=$(mktemp -d)
npm install --prefix "$tmp" --no-audit --no-fund playwright@1.56.1 "$pg_package@19.0.0-beta.20"
export NODE_PATH="$tmp/node_modules"
bin="$NODE_PATH/$pg_package/native/bin"
db=$(mktemp -d)
pg_run() {
  if [ "$(id -u)" = 0 ]; then
    runuser -u nobody -- "$@"
  else
    "$@"
  fi
}
if [ "$(id -u)" = 0 ]; then
  chmod 755 "$tmp"
  chown nobody "$db"
fi
pg_run "$bin/initdb" -D "$db/data" -U prueba --auth-local=trust --auth-host=reject --locale=C -E UTF8 >/dev/null
pg_run "$bin/pg_ctl" -D "$db/data" -l "$db/log" -o "-k $db -h ''" start
trap 'pg_run "$bin/pg_ctl" -D "$db/data" stop' EXIT
export TEST_DATABASE_URL="postgres://prueba@localhost/postgres?host=$db"
set -- tests/google.mjs tests/editor.mjs
for suite in tests/assistant.mjs tests/reports.mjs; do
  if [ -f "$suite" ]; then set -- "$@" "$suite"; fi
done
node --test --test-concurrency=1 "$@"
