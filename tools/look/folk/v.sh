#!/bin/bash
# v.sh NAME "js" : code and stage are read anew, then the js runs, then a picture
cd "$(dirname "$0")"; mkdir -p ../out/pics; node prep.js; node -e '
const http=require("http");const r=http.request({port:9500,method:"POST"},q=>{let b="";q.on("data",d=>b+=d);q.on("end",()=>console.log(b))});r.end(JSON.stringify({name:process.argv[1],js:"await load();"+process.argv[2]}))' "$1" "$2"
