#!/bin/bash
# Starts ERODE. On a Steam Deck: Steam > Add a Game > Add a Non-Steam Game > Browse > this file.
cd "$(dirname "$(readlink -f "$0")")"; unset LD_PRELOAD ELECTRON_RUN_AS_NODE; A=(--ozone-platform=x11)
unshare -Ur true 2>/dev/null || A+=(--no-sandbox)   # some systems do not allow the sandbox; the game opens no web pages either way
L="${XDG_CACHE_HOME:-$HOME/.cache}"; mkdir -p "$L" 2>/dev/null; L="$L/erode-start.log"; { : >"$L"; } 2>/dev/null || L=/dev/null   # what it says while starting, where that can be written
exec ./erode-bin "${A[@]}" "$@" >"$L" 2>&1
