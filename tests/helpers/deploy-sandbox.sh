#!/bin/sh
# Runs scripts/deploy.sh in a throwaway "server" checkout, for
# tests/deploy.test.ts. The test may not write, so the sandbox is made here.
#
# The server is a clone of a bare origin that has since moved on one commit.
# `deno`, `systemctl` and `sudo` are stand-ins on PATH that log their
# arguments (`sudo` then runs the rest of its line), so nothing is migrated,
# built or restarted for real, and `sleep` returns at once; `git` is the real
# one.
#
#   $1  what goes wrong: none, diverged (the server has a commit origin has
#       not, so a fast-forward is impossible), migrate, build, restart,
#       down (the restart succeeds and Atrium is not running after it),
#       root (the deploy is run as root), sudo (sudo refuses: a wrong
#       password, or no terminal), or changed (origin's new commit changes
#       the deploy script itself, adding a line that says it ran)
#
# Prints the deploy's exit code, what it said at the end, each stand-in's
# call, and whether the server ended at origin's head, as `key: value` lines.
set -eu

deploy="$(cd "$(dirname "$0")/../.." && pwd)/scripts/deploy.sh"
fail="${1:-none}"
box="$(cd "$(mktemp -d)" && pwd -P)"
trap 'rm -rf "$box"' EXIT

git() { command git -c user.name=test -c user.email=test@example.invalid -c init.defaultBranch=main "$@"; }

# Origin, and the server's clone of it with the deploy script in place.
git init -q --bare "$box/origin.git"
git clone -q "$box/origin.git" "$box/work" 2>/dev/null
mkdir "$box/work/scripts"
cp "$deploy" "$box/work/scripts/deploy.sh"
git -C "$box/work" add scripts/deploy.sh
git -C "$box/work" commit -q -m first
git -C "$box/work" push -q origin main
git clone -q "$box/origin.git" "$box/server"

# Origin moves on.
echo next > "$box/work/next"
git -C "$box/work" add next
if [ "$fail" = changed ]; then
  # A step before the restart, so it shows the new script ran its steps.
  awk '/^echo .== migrate.$/ { print "echo \"== new script\"" } { print }' "$box/work/scripts/deploy.sh" > "$box/new"
  mv "$box/new" "$box/work/scripts/deploy.sh"
  git -C "$box/work" add scripts/deploy.sh
fi
git -C "$box/work" commit -q -m next
git -C "$box/work" push -q origin main

if [ "$fail" = diverged ]; then
  echo local > "$box/server/local"
  git -C "$box/server" add local
  git -C "$box/server" commit -q -m local
fi

# The stand-ins: each logs its call, and the one named in $1 fails.
mkdir "$box/bin"
cat > "$box/bin/deno" <<STANDIN
#!/bin/sh
echo "call: deno \$* (in \$(pwd))" >> "$box/log"
[ "\$2" = "$fail" ] && exit 1
exit 0
STANDIN
cat > "$box/bin/systemctl" <<STANDIN
#!/bin/sh
echo "call: systemctl \$*" >> "$box/log"
[ "\$1" = restart ] && [ "$fail" = restart ] && exit 1
[ "\$1" = is-active ] && [ "$fail" = down ] && exit 3
exit 0
STANDIN
cat > "$box/bin/sudo" <<STANDIN
#!/bin/sh
echo "call: sudo \$*" >> "$box/log"
[ "$fail" = sudo ] && exit 1
[ "\$1" = -v ] && exit 0
exec "\$@"
STANDIN
cat > "$box/bin/id" <<STANDIN
#!/bin/sh
[ "$fail" = root ] && echo 0 || echo 1000
STANDIN
printf '#!/bin/sh\nexit 0\n' > "$box/bin/sleep"
chmod +x "$box/bin/deno" "$box/bin/systemctl" "$box/bin/sudo" "$box/bin/id" "$box/bin/sleep"
: > "$box/log"

# Run from elsewhere, to show the script finds its own checkout.
code=0
(cd / && PATH="$box/bin:$PATH" sh "$box/server/scripts/deploy.sh") > "$box/out" 2>&1 || code=$?

echo "exit: $code"
if grep -q '^== deployed$' "$box/out"; then echo 'said: deployed'; fi
if grep -q 'Atrium is not running' "$box/out"; then echo 'said: not running'; fi
if grep -q 'run the deploy as yourself' "$box/out"; then echo 'said: not as root'; fi
if grep -q 'running the new one' "$box/out"; then echo 'said: rerun'; fi
if grep -q 'pulled by the deploy that handed over' "$box/out"; then echo 'said: no second pull'; fi
if grep -q '^== new script$' "$box/out"; then echo 'said: new script'; fi
sed "s|$box/server|SERVER|" "$box/log"
if [ "$(git -C "$box/server" rev-parse HEAD)" = "$(git -C "$box/origin.git" rev-parse main)" ]; then
  echo 'server: at origin'
else
  echo 'server: not at origin'
fi
