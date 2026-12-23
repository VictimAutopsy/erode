#!/bin/bash
# hv.sh PREFIX names... : start the build at 9601 with HOLLOW=1, go home, take the pictures
cd "$(dirname "$0")"; X=$1; shift; HOLLOW=1 BG=1 bash up.sh 9601 ../../index.html ${WH:-960x600} >/dev/null; for i in $(seq 1 100); do grep -q "ready\|BROKEN\|rror" out/srv9601.log 2>/dev/null && break; sleep 1; done; cut -c1-900 out/srv9601.log
node l.js 9601 "_h|X('toHollow(true)');E.G.mode='play';run(1.2);ui(false);E.anim.stop('wake');run(.4)" | grep -v null; ./hh.sh 9601 $X "$@" | grep -v null; tail -n +2 out/srv9601.log | cut -c1-500; echo "$SECONDS s"
