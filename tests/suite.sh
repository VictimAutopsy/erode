#!/bin/bash
# suite.sh "name|args" ... : runs each as NODRAW=1 node <args>, three at a time, results in out/
cd "$(dirname "$0")"; mkdir -p out
one(){ n=${1%%|*}; a=${1#*|}; s=$(date +%s); NODRAW=1 timeout ${T:-170} node $a > out/$n.txt 2>&1; echo "exit $? after $(( $(date +%s)-s )) s" >> out/$n.txt; }
export -f one
printf '%s\0' "$@" | xargs -0 -P ${N:-3} -I{} bash -c 'one "$1"' _ {}
