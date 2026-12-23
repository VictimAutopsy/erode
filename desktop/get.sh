#!/bin/bash
# desktop/get.sh <folder> : the Electron program for Linux and Windows, from its makers' own releases, checked against the fingerprints below
set -e; W="$(cd "$1" && pwd)"; V=45.8.2
one() { local f="$W/e-$1.zip"; if [ ! -f "$f" ]; then curl -fsSL --retry 3 -o "$f.part" "https://github.com/electron/electron/releases/download/v$V/electron-v$V-$1.zip"; mv "$f.part" "$f"; fi; echo "$2  $f" | sha256sum -c --quiet - || { echo "$f is not what it should be. Delete it and try again."; exit 1; }; }
one linux-x64 fac4e412c83c71d4fe78c098aba46486db84e76e7511bce28dfe914ee2c737a3 & A=$!; one win32-x64 995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3 & B=$!; wait $A; wait $B
