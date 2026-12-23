#!/bin/bash
# ct.sh PORT PREFIX : the cart from four sides, wherever CT stands
cd "$(dirname "$0")"; P=$1; X=$2; shift 2
c() { echo "X('G.mode=\"pause\"');const c=E.camera,r=CT.root.position,a=CT.root.rotation.y,s=Math.sin(a),k=Math.cos(a),w=(x,y,z)=>[r.x+x*k+z*s,r.y+y,r.z-x*s+z*k];CT.root.updateMatrixWorld(true);c.fov=$7;c.updateProjectionMatrix();c.position.set(...w($1,$2,$3));c.lookAt(...w($4,$5,$6));c.updateMatrixWorld();X('G.place===\"hollow\"?stepHome(.02):lightMaps()')"; }
declare -A V
V[front]="$(c 3.6 2.6 5 0 1.1 .2 46)"; V[rear]="$(c -3.8 2.8 -4.6 0 1.1 -.2 46)"; V[side]="$(c 6 1.5 0 0 1.05 0 42)"; V[ride]="$(c -.9 3.6 -4.6 0 1.6 3 58)"; V[dash]="$(c -.3 3.1 -.4 0 1.7 2 50)"; V[low]="$(c 2.6 .5 3.6 .3 .6 .6 50)"
A=(); L=(); for n in ${@:-front rear side ride dash low}; do A+=("${X}_$n|${V[$n]}"); L+=("${X}_$n"); done; node l.js $P "${A[@]}"; python3 sheet.py $X.jpg ${COLS:-2} ${TW:-960} "${L[@]}"
