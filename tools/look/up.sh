#!/bin/bash
# up.sh PORT [HTML] [WxH] : stop what runs there, start it anew, wait until it is ready (up to 105 s)
cd "$(dirname "$0")"; mkdir -p out/pics; if [ -f out/pid$1 ] && kill -0 $(cat out/pid$1) 2>/dev/null; then node l.js $1 stop 2>/dev/null; for i in 1 2 3 4 5 6 7 8; do kill -0 $(cat out/pid$1) 2>/dev/null || break; sleep .5; done; fi
nohup node srv.js $1 ${2:-../../index.html} ${3:-640x400} > out/srv$1.log 2>&1 & echo $! > out/pid$1
[ -n "$BG" ] && exit 0
for i in $(seq 1 26); do sleep 2; grep -q "ready\|BROKEN\|rror" out/srv$1.log && break; done; head -c 900 out/srv$1.log; echo "($((SECONDS)) s)"
