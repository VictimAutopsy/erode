#!/bin/bash
# tools/send.sh : sends the version named in src/00_version.js to every installed game.
# Nothing goes out unless it is committed, newer than the last one sent, says what is new, and really starts. The games look at update/latest.json on the main branch.
# SIGN='...' adds lines to the end of both commit messages.
set -euo pipefail; cd "$(dirname "$0")/.."; die() { echo "Not sent: $*" >&2; exit 1; }; save() { git commit -q --allow-empty -m "$1" ${SIGN:+-m "$SIGN"}; }
[ -f desktop/source.json ] || die "desktop/source.json is missing, so no game would know where to look."
[ -z "$(git status --porcelain)" ] || die "there are changes that are not committed."
git fetch -q origin main || die "the repository could not be reached."
git merge-base --is-ancestor origin/main HEAD || die "GitHub has commits this copy does not have. Pull first."
N=$(node -p "new Function(require('fs').readFileSync('src/00_version.js','utf8')+';return VERSION')()")
L=$(git show origin/main:update/latest.json 2>/dev/null | node -p "JSON.parse(require('fs').readFileSync(0,'utf8')).n" 2>/dev/null || echo 0)
[ "$N" -gt "$L" ] || die "version $N is not newer than version $L, the last one sent. Raise VERSION in src/00_version.js and say what is new."
bash build.sh >/dev/null; git diff --quiet || die "index.html is not what src/ makes. Commit the new one."
rm -rf update; mkdir update; cp index.html lib/three.module.min.js lib/icon.png update/; node tools/manifest.js update; rm update/version.json
echo "Does it start?"; node tests/start.js update || { git checkout -q -- update 2>/dev/null || true; git clean -fdq update; die "it does not start as it should."; }
if [ -n "${ERODE_APP:-}" ]; then echo "And in the program that people have?"; xvfb-run -a node tests/real.js "$ERODE_APP" start index.html | tee /dev/stderr | grep -q 'ALL GOOD' || { git checkout -q -- update; git clean -fdq update; die "it does not start in the real program."; }; else echo "(Not tried in the real program: name one with ERODE_APP=<out>/out/ERODE-linux)"; fi
git add -A update; save "Version $N: the files"; git push -q origin HEAD:main; AT=$(git rev-parse HEAD)
node tools/manifest.js update "$AT"; git add update/latest.json; save "Version $N is out"; git push -q origin HEAD:main
echo "Can a game find it?"; NODE_USE_ENV_PROXY=1 node tools/sent.js "$N" || die "it is on GitHub, but a game that looks now does not get it. See above."
