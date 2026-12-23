#!/bin/bash
# desktop/build.sh <folder>  ->  <folder>/out/ERODE-linux and ERODE-windows. Fetches Electron into <folder> first if it is not there (get.sh)
set -e; HERE="$(cd "$(dirname "$0")" && pwd)"; W="$(cd "$1" && pwd)"; bash "$HERE/get.sh" "$W"; bash "$HERE/../build.sh"; rm -rf "$W/out"; mkdir -p "$W/out"
pack() { local z=$1 d="$W/out/$2"; mkdir -p "$d"; unzip -q "$W/$z" -d "$d"; rm -f "$d/resources/default_app.asar"; find "$d/locales" -type f ! -name 'en-US.pak' -delete; mkdir -p "$d/resources/app/game"; cp "$HERE"/{main.js,preload.js,update.js,package.json} "$d/resources/app/"; [ -f "$HERE/source.json" ] && cp "$HERE/source.json" "$d/resources/app/"; cp "$HERE/../index.html" "$HERE/../lib/three.module.min.js" "$HERE/../lib/icon.png" "$d/resources/app/game/"; cp "$HERE/../web/LICENSES.txt" "$d/LICENSES-ERODE.txt"; node "$HERE/../tools/manifest.js" "$d/resources/app/game"; }
pack e-linux-x64.zip ERODE-linux & pack e-win32-x64.zip ERODE-windows & wait
mv "$W/out/ERODE-linux/electron" "$W/out/ERODE-linux/erode-bin"; mv "$W/out/ERODE-windows/electron.exe" "$W/out/ERODE-windows/ERODE.exe"; cp "$HERE/ERODE.sh" "$W/out/ERODE-linux/ERODE.sh"; chmod +x "$W/out/ERODE-linux/ERODE.sh"
