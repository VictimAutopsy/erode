#!/bin/bash
# web/build.sh <folder with three.module.min.js, icon.png>  ->  <folder>/web : the browser version with everything inside it. It asks nothing of any other site.
set -e; HERE="$(cd "$(dirname "$0")" && pwd)"; W="$(cd "$1" && pwd)"; bash "$HERE/../build.sh"; rm -rf "$W/web"; mkdir -p "$W/web"
python3 -I - "$HERE/../index.html" "$W/web/index.html" <<'P'
import re, sys
s = open(sys.argv[1], encoding='utf-8').read(); s, n = re.subn(r'<meta name="claude:search"[^>]*>\n?', '', s); a = '<script type="module">'; assert n == 1 and s.count(a) == 1
s = s.replace(a, '<script>window.bundled = true</script>\n' + a); s = s.replace('<title>ERODE</title>', '<title>ERODE</title>\n<link rel="icon" href="icon.png">\n<link rel="modulepreload" href="three.module.min.js">')
s, n = re.subn(r"\.\.\.\(window\.desktop \|\| window\.bundled \? \['\./three\.module\.min\.js'\] : \[\]\), 'https://[^']+', 'https://[^']+'", "'./three.module.min.js'", s); assert n == 1
open(sys.argv[2], 'w', encoding='utf-8').write(s)
P
cp "$W/three.module.min.js" "$W/icon.png" "$HERE/LICENSES.txt" "$W/web/"; ls -la "$W/web"
