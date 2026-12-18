#!/bin/sh
# Requires PostgreSQL tools on PATH and pg 8.x resolvable by Node.
set -eu
export PGHOST="$(mktemp -d /tmp/arcade-test.XXXXXXXX)"
export PGDATA="$PGHOST/db" PGUSER="$(whoami)" PGDATABASE=postgres
initdb --no-locale --encoding=UTF8 -A trust >"$PGHOST/init.log"
pg_ctl -w -l "$PGHOST/server.log" -o "-k $PGHOST -c listen_addresses=''" start
trap 'pg_ctl -m fast -w stop' EXIT
node tests/verification/arcade.cjs "$@"
