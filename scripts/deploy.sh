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

# Run as yourself: as root the pull, migration and build would leave files the
# TBRB run (a user unit, as you) cannot write, and the reload below would miss
# your user's units. Only the restart needs root, so sudo asks for the password
# now, before anything changes, rather than after the build.
if [ "$(id -u)" -eq 0 ]; then
  echo '== run the deploy as yourself, not with sudo' >&2
  exit 1
fi
sudo -v

cd "$(dirname "$0")/.."

# sh goes on reading the copy of this file it opened, so a pull that changed
# the deploy would otherwise finish with the old steps. The old one hands over
# to the new one after its pull, passing --rerun: the new one does not pull
# again, so it runs exactly the steps that pull brought, and hands over to
# nothing.
if [ "${1:-}" = --rerun ]; then
  echo '== pulled by the deploy that handed over'
else
  echo '== pull'
  before="$(git rev-parse HEAD)"
  git pull --ff-only
  if ! git diff --quiet "$before" HEAD -- scripts/deploy.sh; then
    echo '== the pull changed the deploy: running the new one'
    exec sh scripts/deploy.sh --rerun
  fi
fi
echo '== migrate'
deno task migrate
echo '== build'
deno task build
# On the server Atrium (~/Atrium) runs as a system service, atrium.service, so
# restarting it takes sudo; the chamber is a part of its process, so
# restarting Atrium restarts the chamber.
echo '== restart Atrium'
# The TBRB timer's units are user units linked from this checkout (SETUP.md), so
# a pull may have changed them; the user manager reads changed units only on a
# reload.
systemctl --user daemon-reload
sudo systemctl restart atrium
# `restart` returns once the service has started, not once it is serving:
# Atrium imports the chamber as it starts, and an import it cannot resolve (a
# dependency missing from its import map, D1) ends the process a moment later.
# So wait, then ask whether it is still running.
sleep 5
if ! systemctl is-active --quiet atrium; then
  echo '== Atrium is not running after the restart: journalctl -u atrium' >&2
  exit 1
fi
echo '== deployed'
