#!/bin/bash
# Joins src/ into the single playable file.
cd "$(dirname "$0")"; cat src/* > index.html
sed -n '/<script type="module">/,/<\/script>/p' index.html | sed '1d;$d' > /tmp/erode_check.mjs && node --check /tmp/erode_check.mjs && wc -c index.html
