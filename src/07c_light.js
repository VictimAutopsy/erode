/* ---------- 7c. The maps the light reads ----------
   Drawn only when he has walked some way, one a frame: the valley as the sun sees it, 300 m across, and as the sky sees it, 128 m across.
   Only what stands still is in them (layer 4). The shadow of the land itself is worked out once, a row at a time, from its heights. ---------- */
const castFS = 'varying float vh;void main(){gl_FragColor=vec4(vh,vh*vh,0.,1.);}', castMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { y0: { value: 0 } }, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, vertexShader: '#include <common>\n#include <batching_pars_vertex>\nuniform float y0;varying float vh;void main(){\n#include <batching_vertex>\n#include <begin_vertex>\nvec4 w=vec4(transformed,1.);\n#ifdef USE_BATCHING\nw=batchingMatrix*w;\n#endif\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nw=modelMatrix*w;vh=w.y-y0;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: castFS });
const farCam = new THREE.OrthographicCamera(-150, 150, 150, -150, 1, 460), topCam = new THREE.OrthographicCamera(-64, 64, 64, -64, 1, 160); farCam.layers.set(4); topCam.layers.set(4); topCam.up.set(0, 0, -1);
const softQ = (() => { const cs = new THREE.Scene(), cc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new Mesh(g); q.frustumCulled = false; cs.add(q); return (m, t) => { q.material = m; renderer.setRenderTarget(t); renderer.render(cs, cc); }; })();
/* Heights and their squares, blurred twice: a metre round, and as wide as a room. Red and green hold the first, blue and alpha the second. */
const softTop = [0, 1].map(k => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { s: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform highp sampler2D s;varying vec2 u;void main(){vec4 c=vec4(0.);vec2 w=vec2(0.);for(int i=-12;i<=12;i++){float x=float(i),a=exp(-x*x/11.),b=exp(-x*x/68.);vec4 t=texture2D(s,u+vec2(${k ? '0.,x' : 'x,0.'})/256.*.8);c+=vec4(t.xy*a,t.${k ? 'zw' : 'xy'}*b);w+=vec2(a,b);}gl_FragColor=c/w.xxyy;}` }));
const LM = { fx: 1e9, fz: 0, tx: 1e9, tz: 0, ty: 0, ft: 0, tt: 0, n: 0, row: 0, hs: null, draws: 0 };
function castMap(cm, rt, c = 0) {
  world.traverse(o => { if (o.isMesh && o.castShadow && !(o.layers.mask & 16)) o.layers.enable(4); }); const over = scene.overrideMaterial, bg = scene.background, cc = renderer.getClearColor(new Color()), ca = renderer.getClearAlpha(), au = renderer.shadowMap.autoUpdate, tgt = renderer.getRenderTarget(); scene.overrideMaterial = castMat; scene.background = null; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, c); renderer.setRenderTarget(rt); renderer.render(scene, cm); renderer.setRenderTarget(tgt); renderer.setClearColor(cc, ca); renderer.shadowMap.autoUpdate = au; scene.overrideMaterial = over; scene.background = bg; LM.draws++;
}
const _lx = new V3(), _ly = new V3(), _lz = new V3(), BIASM = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
function farMap() { // the wide shadow, snapped to its own grid so that edges stay put when it moves along
  const n = gfx().wide; if (farRT.width !== n) farRT.setSize(n, n); const q = 300 / n; _lz.copy(LIGHT); _lx.set(0, 1, 0).cross(_lz).normalize(); _ly.copy(_lz).cross(_lx); _p.set(P.x, P.y, P.z); const a = Math.round(_p.dot(_lx) / q) * q, b = Math.round(_p.dot(_ly) / q) * q, c = _p.dot(_lz); _p.set(0, 0, 0).addScaledVector(_lx, a).addScaledVector(_ly, b).addScaledVector(_lz, c);
  farCam.position.copy(_p).addScaledVector(_lz, 230); farCam.up.set(0, 1, 0); farCam.lookAt(_p); farCam.updateMatrixWorld(); castMap(farCam, farRT); AIR.fm.copy(BIASM).multiply(farCam.projectionMatrix).multiply(farCam.matrixWorldInverse); LM.fx = P.x; LM.fz = P.z; LM.ft = 0;
}
function topMap() { // what is overhead
  const s = 128 / 512; LM.tx = Math.round(P.x / s) * s; LM.tz = Math.round(P.z / s) * s; LM.ty = P.y - 24; castMat.uniforms.y0.value = LM.ty; topCam.position.set(LM.tx, P.y + 90, LM.tz); topCam.rotation.set(-Math.PI / 2, 0, 0); topCam.updateMatrixWorld(); castMap(topCam, topRT[0]); softTop[0].uniforms.s.value = topRT[0].texture; softQ(softTop[0], topRT[1]); softTop[1].uniforms.s.value = topRT[1].texture; softQ(softTop[1], topRT[2]); renderer.setRenderTarget(null); AIR.tp.set(LM.tx, LM.tz, 1 / 128, LM.ty); LM.tt = 0;
}
/* Before a picture is drawn: is there anything new to see? */
function lightMaps(dt) {
  const w = G.place === 'world' && P.x < 1500, g = gfx(); AIR.sd.w = w && g.sky ? 1 : 0; AIR.ls.w = w && g.wide ? 1 : 0; AIR.ls.z = w && LM.hs ? 1 : 0; if (!w) { LM.fx = LM.tx = 1e9; return; } LM.ft += dt; LM.tt += dt; const n = world.children.length, late = n !== LM.n;
  const t = Math.hypot(P.x - LM.tx, P.z - LM.tz), f = Math.hypot(P.x - LM.fx, P.z - LM.fz), T = g.sky && (t > 9 || Math.abs(P.y - 24 - LM.ty) > 14 || late && LM.tt > 1.2 || LM.tt > 25), F = g.wide && (f > 26 || late && LM.ft > 1.5 || LM.ft > 30); if (T && (t >= f * .4 || !F || t > 60)) { topMap(); if (f > 80 && F) farMap(); } else if (F) farMap(); if (late && LM.ft < 1 && LM.tt < 1) LM.n = n;
}
/* The land's own shadow: row by row away from the sun, how high above the ground it still is dark. */
function landShade() {
  const H = new Float32Array(LSN * LSN).fill(-500), a = landS.image.data, h = THREE.DataUtils.toHalfFloat, dx = LIGHT.x / Math.abs(LIGHT.z), drop = Math.tan(Math.asin(LIGHT.y)) * Math.hypot(1, dx) * LGS;
  for (let j = 1; j < LSN; j++) for (let i = 0; i < LSN; i++) { const u = Math.min(LSN - 1.001, i + dx), k = Math.floor(u), f = u - k, o = (j - 1) * LSN + k; H[j * LSN + i] = Math.max(lerp(landY[o], landY[o + 1], f), lerp(H[o], H[o + 1], f)) - drop; }
  for (let i = 0; i < a.length; i++) a[i] = h(Math.max(-500, H[i])); landS.needsUpdate = true; LM.hs = H;
}
