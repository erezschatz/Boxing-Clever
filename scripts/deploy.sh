#!/bin/sh
# Deploy on the Atrium server: pull, migrate, build, restart (docs/SETUP.md,
# "Deployment"; task 14). Run from anywhere; it works in its own checkout.
#
# It stops at the first step that fails, and then Atrium is not restarted. That
# does not undo the steps before it: the chamber reads front/ and
# front/dist/app.js from disk on every request (server/static.ts), so a failed
# deploy leaves the server part new, part old. A failed migration leaves the
# pulled pages served by the old code; a failed build leaves the old code
# running against the migrated database; a failed restart leaves the new
# bundle talking to the old API. Fix the step and run the deploy again.
set -eu

cd "$(dirname "$0")/.."

echo '== pull'
git pull --ff-only
echo '== migrate'
deno task migrate
echo '== build'
deno task build
# Atrium runs as a systemd user service (~/Atrium on the server, its CLAUDE.md), and the
# chamber is a part of its process, so restarting Atrium restarts the chamber.
echo '== restart Atrium'
# The TBRB timer's units are linked from this checkout (SETUP.md), so a pull may
# have changed them; systemd reads changed units only on a reload.
systemctl --user daemon-reload
systemctl --user restart atrium
# `restart` returns once the service has started, not once it is serving:
# Atrium imports the chamber as it starts, and an import it cannot resolve (a
# dependency missing from its import map, D1) ends the process a moment later.
# So wait, then ask whether it is still running.
sleep 5
if ! systemctl --user is-active --quiet atrium; then
  echo '== Atrium is not running after the restart: journalctl --user -u atrium' >&2
  exit 1
fi
echo '== deployed'
