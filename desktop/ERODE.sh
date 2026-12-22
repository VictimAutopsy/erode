#!/bin/bash
# Starts ERODE. On a Steam Deck: Steam > Add a Game > Add a Non-Steam Game > Browse > this file.
cd "$(dirname "$(readlink -f "$0")")"; unset LD_PRELOAD ELECTRON_RUN_AS_NODE; A=(--ozone-platform=x11)
unshare -Ur true 2>/dev/null || A+=(--no-sandbox)   # some systems do not allow the sandbox; the game opens no web pages either way
exec ./erode-bin "${A[@]}" "$@" >"${XDG_CACHE_HOME:-$HOME/.cache}/erode-start.log" 2>&1
