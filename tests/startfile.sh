#!/bin/bash
# Does the start file open the game on any kind of computer? bash tests/startfile.sh <ERODE-linux folder>
# As an ordinary person, with the sandbox as it comes. Four homes: an empty one, one with a place for logs, one where the log cannot be written, and one with a space in its name, by way of a link.
cd "$(dirname "$0")"; R=$PWD/run/startfile; rm -rf "$R"; mkdir -p "$R"; cp -a "$(readlink -f "$1")" "$R/app"; AS=(); [ "$(id -u)" = 0 ] && AS=(setpriv --reuid=1000 --regid=1000 --clear-groups)
one() { # number, name, home, start file, XDG_CACHE_HOME
  local p=$((9330 + $1)) i l=""; mkdir -p "$3"; [ "$(id -u)" = 0 ] && chown -R 1000:1000 "$3"
  (cd /; HOME="$3" XDG_CONFIG_HOME= XDG_CACHE_HOME="$5" exec "${AS[@]}" timeout 50 xvfb-run -a -s "-screen 0 640x400x24" "$4" --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --remote-debugging-port=$p) >"$R/$1.txt" 2>&1 &
  for i in $(seq 1 40); do sleep 1; l=$(curl -s --noproxy '*' "http://127.0.0.1:$p/json/list" 2>/dev/null); [[ $l == *erode://game/* ]] && break; done
  if [[ $l == *erode://game/* ]]; then echo "ok   $2: open after ${i}s"; else echo "FAIL $2: $(head -c 300 "$R/$1.txt") $(head -c 400 "$3/.cache/erode-start.log" 2>/dev/null)"; fi >"$R/$1.res"; pkill -f -- "--remote-debugging-port=$p( |\$)"; wait; }
mkdir -p "$R/b/.cache" "$R/c"; : >"$R/c/file"; ln -s "$R/app" "$R/my games"
one 1 "empty home" "$R/a" "$R/app/ERODE.sh" "" & one 2 "home with a place for logs" "$R/b" "$R/app/ERODE.sh" "" & wait
one 3 "nowhere to write the log" "$R/c" "$R/app/ERODE.sh" "$R/c/file" & one 4 "through a link with a space, home with a space" "$R/d e" "$R/my games/ERODE.sh" "" & wait
cat "$R"/*.res; if [ "$(cat "$R"/*.res | grep -c ^ok)" = 4 ]; then echo "ALL GOOD"; else exit 1; fi
