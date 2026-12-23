#!/bin/bash
# tools/send.sh : sends the version named in src/00_version.js to every installed game.
# Nothing goes out unless it is committed, newer than the last one sent, says what is new, and really starts. The games look at update/latest.json on the main branch.
set -euo pipefail; cd "$(dirname "$0")/.."; die() { echo "Not sent: $*" >&2; exit 1; }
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
git add -A update; git commit -qm "Version $N: the files" --allow-empty; git push -q origin HEAD:main; AT=$(git rev-parse HEAD)
node tools/manifest.js update "$AT"; git add update/latest.json; git commit -qm "Version $N is out"; git push -q origin HEAD:main
echo "Can a game find it?"; NODE_USE_ENV_PROXY=1 node tools/sent.js "$N" || die "it is on GitHub, but a game that looks now does not get it. See above."
