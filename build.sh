#!/bin/bash
# Joins src/ into the single playable file.
cd "$(dirname "$0")"; cat src/* > index.html
if grep -nE ' // .*(\w\.\w+\([^)]*\) ?[;,]|\) (continue|return|break);| = [^;]*; \w+\.\w+ = )' src/*.js | cut -c1-120 | grep .; then echo "code after a // comment: it would never run"; exit 1; fi
sed -n '/<script type="module">/,/<\/script>/p' index.html | sed '1d;$d' > /tmp/erode_check.mjs && node --check /tmp/erode_check.mjs && wc -c index.html
