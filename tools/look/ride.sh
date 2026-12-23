#!/bin/bash
# ride.sh PORT PREFIX LINE S... : pictures from the ride on a line (ash, rail, foundry), each at so many metres along it
cd "$(dirname "$0")"; P=$1; X=$2; K=$3; shift 3; A=("_0|X('rideOff();G.mode=\"play\";toHollow()');E.P.z=3000+14;run(1);X('rideOut(\"$K\")');run(4.5);return X('RIDE.at')"); N=()
for s in "$@"; do n=${X}_${s/-/b}; A+=("$n|X('RIDE.s=$s-13.5*.8;RIDE.v=13.5');run(.8);return X('+RIDE.s.toFixed(1)')"); N+=($n); done; node l.js $P "${A[@]}"; python3 sheet.py $X.jpg ${COLS:-3} ${TW:-640} "${N[@]}"
