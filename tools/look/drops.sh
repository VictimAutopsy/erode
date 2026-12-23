#!/bin/bash
# drops.sh PORT PREFIX : the three places where he comes up, seen from the valley side
cd "$(dirname "$0")"; P=$1; X=$2
c() { echo "X('G.mode=\"play\"');const d=X('DROPS.$1'),l=Math.hypot(d.x,d.z),u=[d.x/l,d.z/l];go(d.x,d.z,Math.atan2(d.x,d.z),.1);E.stream(true);run(.4);calm();X('G.mode=\"pause\"');const c=E.camera;c.fov=60;c.updateProjectionMatrix();c.position.set(d.x-u[0]*$2+u[1]*$3,X('groundY')(d.x,d.z)+$4,d.z-u[1]*$2-u[0]*$3);c.lookAt(d.x+u[0]*18,X('groundY')(d.x,d.z)+$5,d.z+u[1]*18);c.updateMatrixWorld();X('lightMaps()')"; }
A=(); for k in ash rail foundry; do A+=("${X}_$k|$(c $k 13 0 5 3)" "${X}_${k}2|$(c $k 4 14 11 1)"); done; node l.js $P "${A[@]}"; python3 sheet.py $X.jpg 2 960 ${X}_ash ${X}_ash2 ${X}_rail ${X}_rail2 ${X}_foundry ${X}_foundry2
