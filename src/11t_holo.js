/* ---------- 11t. The picture he throws on the ground ----------
   The ones who built him sent him in front of the crew, and his eye drew on the ground what would fall. Now it draws the valley: the
   land as he has seen it, true miniatures of what stands on it, and whatever moves. Everything here lives in one group that lies on the
   ground beside him. Lengths in the shaders: w is metres in the valley, d is metres of picture. */
const MAPR = 5.2, SLOTN = 36, knownTex = new THREE.DataTexture(knownMap, KCOLS, KCOLS, THREE.RGFormat, THREE.UnsignedByteType); knownTex.minFilter = knownTex.magFilter = THREE.LinearFilter; knownTex.unpackAlignment = 1;
const V4s = n => Array.from({ length: n }, () => new THREE.Vector4()), HU = { hT: { value: landTex }, kT: { value: knownTex }, foc: { value: new THREE.Vector2() }, src: { value: new THREE.Vector2(-MAPR, 0) }, bad: { value: new THREE.Vector2() }, k: { value: .02 }, ex: { value: 2 }, h0: { value: 0 }, R: { value: MAPR }, t: { value: 0 }, op: { value: 1 }, fr: { value: 1 }, pull: { value: .5 }, cell: { value: 5 }, lod: { value: 0 }, px: { value: 1 }, lw: { value: .0028 }, asp: { value: 1.6 }, ci: { value: new THREE.Vector4(4, 0, 32, 0) }, scan: { value: new V3(0, 1, -99) }, pt: { value: new THREE.Vector4(0, 0, 0, 0) }, you: { value: new THREE.Vector4(0, 0, 0, 0) }, mark: { value: new THREE.Vector4(0, 0, 0, 0) }, lake: { value: new THREE.Vector4(LAKE.x, LAKE.z, LAKE.r, LAKE.y) }, blm: bloomU, mm: { value: new THREE.Matrix3() }, A: { value: V4s(SLOTN) }, B: { value: V4s(SLOTN) }, C: { value: V4s(SLOTN) } };
const HGLSL = `uniform sampler2D hT,kT;uniform vec2 foc,bad,src;uniform vec4 lake;uniform float k,ex,h0,R,t,op,fr,pull,lod;${NOISE}
  vec4 ld(vec2 p){return textureLod(hT,(p+902.)/1804.,lod);}float soft(float y,float s){return y>0.?s*(1.-exp(-y/s)):-.42*(1.-exp(y/.42));}float rimmed(vec2 q){return smoothstep(1.,.76,length(q)/R);}float kn(vec2 p){p=p/1800.+.5;const float o=.0033;vec2 q=texture2D(kT,p).rg*.32+(texture2D(kT,p+vec2(o,o)).rg+texture2D(kT,p+vec2(-o,o)).rg+texture2D(kT,p+vec2(o,-o)).rg+texture2D(kT,p-vec2(o,o)).rg)*.17;return mix(q.r,q.g,fr);}
  float hgt(vec2 p){float h=ld(p).r;return distance(p,lake.xy)<lake.z+16.?max(h,lake.w):h;}
  float wave(vec2 q){return op*2.4*R-distance(q,src);}
  vec3 torn(vec3 d){float s=floor(d.z*7.+d.y*3.),q=floor(t*8.);d.x+=step(1.-.16*bad.y,hs(vec2(s,q)))*(hs(vec2(q,s+3.))-.5)*.9*bad.y;return d;}`;
const HVERT = 'vec4 thrown(vec3 d){vec4 v=modelViewMatrix*vec4(torn(d),1.);v.xyz*=1.-pull/max(length(v.xyz),pull*2.);return projectionMatrix*v;}', HAMB = 'const vec3 am=vec3(1.,.36,.055),pale=vec3(1.,.70,.36);';
const mapG = new Group(), mapT = new Group(); mapG.visible = false; mapG.add(mapT); scene.add(mapG);
const mapMat = (o, un = {}) => new THREE.ShaderMaterial({ uniforms: { ...HU, ...un }, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o }), mapAdd = (g, m, n, T = Mesh) => { const o = new T(g, m); o.frustumCulled = false; o.renderOrder = n; mapT.add(o); return o; };

/* ---- the land: one grid that always lies on whole squares of the valley, so nothing swims when the picture slides ---- */
{ const N = 220, P = new Float32Array((N + 1) * (N + 1) * 3), I = new Uint32Array(N * N * 6); for (let j = 0, k = 0, q = 0; j <= N; j++) for (let i = 0; i <= N; i++, k++) { P[k * 3] = i - N / 2; P[k * 3 + 1] = j - N / 2; if (i < N && j < N) { I.set([k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2], q); q += 6; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); mapG.userData.n = N;
  const vs = `${HGLSL}${HVERT}uniform float cell;varying vec2 w;varying vec3 d,ve;void main(){w=(floor(foc/cell)+position.xy)*cell;vec2 q=(w-foc)*k;d=vec3(q.x,soft((hgt(w)-h0)*k*ex,1.25)*smoothstep(.36,.98,kn(w))*smoothstep(0.,1.1,wave(q))*rimmed(q),q.y);ve=(modelViewMatrix*vec4(d,1.)).xyz;gl_Position=thrown(d);}`, cut = 'float r=length(d.xz)/R,wv=wave(d.xz);if(r>1.||wv<0.)discard;';
  mapAdd(g, new THREE.ShaderMaterial({ uniforms: HU, vertexShader: vs, fragmentShader: `${HGLSL}varying vec3 d;void main(){${cut}gl_FragColor=vec4(0.);}`, colorWrite: false, side: THREE.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), 50);
  mapAdd(g, mapMat({ side: THREE.DoubleSide, depthWrite: false, vertexShader: vs, fragmentShader: `${HGLSL}${HAMB}uniform float px;uniform vec4 ci,pt,you,mark;uniform vec3 scan;uniform vec4 blm[4];uniform mat3 mm;varying vec2 w;varying vec3 d,ve;
    float ln(float v){float f=abs(fract(v-.5)-.5),a=fwidth(v);return (1.-smoothstep(.35*px*a,(.35*px+.9)*a,f))*(1.-smoothstep(.22,.55,a));}
    float dots(float s,float z){vec2 q=(fract(w/s-.5)-.5)*s*k;float l=length(q),a=fwidth(l);return 1.-smoothstep(z,z+a*1.2,l);}
    float ring(float l,float at,float th){float a=fwidth(l);return 1.-smoothstep(th,th+a*1.3,abs(l-at));}
    float bloomAt(vec2 p){float b=0.;for(int i=0;i<4;i++){float q=blm[i].z*blm[i].w;if(blm[i].w>.001)b=max(b,smoothstep(q,q-46.,distance(p,blm[i].xy)));}return b;}
    void main(){${cut}
      float n=ns(w*.085)*.5+ns(w*.26+7.)*.32+ns(w*.8)*.18,hole=step(hs(floor(w/14.)+floor(t*2.3)),bad.x*.55),q=kn(w)+(n-.5)*.44-hole*.7,is=smoothstep(.45,.55,q),rim=1.-smoothstep(.0,.085,abs(q-.5));
      vec4 L=ld(w);float wet=distance(w,lake.xy)<lake.z+16.?smoothstep(0.,.5,lake.w-L.r):0.;
      float e=4.,hx=hgt(w+vec2(e,0.))-hgt(w-vec2(e,0.)),hz=hgt(w+vec2(0.,e))-hgt(w-vec2(0.,e));vec3 m=normalize(vec3(-hx*ex,2.*e,-hz*ex));float li=clamp(dot(m,vec3(-.52,.66,-.54)),0.,1.),st=1.-m.y,h=hgt(w);
      float fine=ln(h/ci.x)*(1.-ci.y),wide=ln(h/(ci.x*2.)),big=ln(h/(ci.x*8.));float sp=max(dots(ci.z,.007)*(1.-ci.w),dots(ci.z*2.,.0085));
      float rw=max(2.7,.0125/k),ra=fwidth(L.g),road=(1.-smoothstep(rw-ra,rw+ra,L.g)),side=ring(L.g,rw,.004/k)*smoothstep(.028,.05,k);
      float life=max(L.b*.9,bloomAt(w))*(1.-L.a);
      vec3 vd=normalize(ve);float fres=pow(1.-abs(dot(vd,normalize(mm*vec3(m.x,m.y,m.z)))),2.5),bars=.90+.10*sin(d.y*150.-t*3.);
      vec3 c=am*(.012+.055*li*li+.05*st*li+.34*fres*(.25+.75*st))*bars+am*(fine*.17+wide*.34+big*.62)*(.4+.9*li);c+=pale*sp*.16;c=mix(c,vec3(dot(c,vec3(.6,.4,0.)))*vec3(.52,.88,.26),life*.7);
      c=mix(c,am*.10+pale*(.17+.07*li),road*mix(.62,.20,smoothstep(.022,.05,k)))+pale*side*.34;
      if(wet>0.){float rp=sin(w.x*.35+sin(w.y*.22+t*.7)*2.+t*.9)*sin(w.y*.31-t*.6+sin(w.x*.17)*2.);c=mix(c,vec3(.03,.11,.12)+vec3(.08,.30,.31)*smoothstep(.55,.95,rp)*.6,wet*.85);}
      vec3 u=am*(.004+.006*n)+am*max(dots(ci.z,.006)*(1.-ci.w),dots(ci.z*2.,.0075))*.15;
      c=mix(u,c,is)+am*rim*(.50+.7*(1.-fr));
      c+=am*exp(-abs(dot(d.xz,scan.xy)-scan.z)*24.)*(.08+.40*is);
      float yl=length((w-you.xy)*k),yp=fract(t*.42);c+=pale*you.w*(ring(yl,.03+yp*.5,.004)*(1.-yp)*.9);
      vec2 pq=(w-pt.xy)*k;float pl=length(pq),pa=atan(pq.y,pq.x);c+=pale*pt.w*ring(pl,pt.z,.0065)*step(.18,abs(fract(pa/1.5708+t*.03)-.5))*1.1;
      float ml=length((w-mark.xy)*k);c+=pale*mark.w*(ring(ml,.085,.007)+ring(ml,.085+.2*fract(t*.6),.004)*(1.-fract(t*.6)))*1.2;
      c+=am*1.5*exp(-wv*6.)+am*(1.-smoothstep(0.,.02,1.-r))*.5;
      float a=mix(.52,.66,is)*smoothstep(0.,.05,1.-r)*smoothstep(0.,.25,wv);gl_FragColor=vec4(c*smoothstep(0.,.02,1.-r)*(1.-bad.y*.25*hs(vec2(floor(t*17.),1.))),a);}` }), 51);
}

/* ---- the storm, a thin curtain where he has seen it ---- */
{ const E = stormEdge(260, 6), P = [], I = []; E.forEach(([x, z], i) => { P.push(x, 0, z, x, 1, z); if (i < E.length - 1) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  mapAdd(g, mapMat({ side: THREE.DoubleSide, depthWrite: false, vertexShader: `${HGLSL}${HVERT}varying vec3 d;varying vec2 w;varying float y;void main(){w=position.xz;y=position.y;vec2 q=(w-foc)*k;d=vec3(q.x,(soft((hgt(w)-h0)*k*ex,1.25)+y*(.16+26.*k))*rimmed(q),q.y);gl_Position=thrown(d);}`, fragmentShader: `${HGLSL}${HAMB}varying vec3 d;varying vec2 w;varying float y;void main(){if(length(d.xz)>R*.995||wave(d.xz)<0.)discard;float a=atan(w.y,w.x)*60.,n=ns(vec2(a+t*.6,y*3.-t*.5))*.6+ns(vec2(a*2.7-t*.8,y*7.-t))*.4,q=smoothstep(.3,.7,kn(w*.985));gl_FragColor=vec4(am*(1.-y)*(1.-y)*(.08+.5*n*n)*q,.0);}` }), 53); }

/* ---- miniatures. Every place and every moving thing has a slot: A where it stands and how large, B which way it faces, how much of it shows and how bright, C its colour ---- */
const MINI = { solid: null, line: null, tri: [], seg: [], ts: [], ls: [], top: [] };
const HSLOTS = `uniform vec4 A[${SLOTN}],B[${SLOTN}],C[${SLOTN}];vec2 turned(vec2 p,vec2 b){return vec2(p.x*b.x+p.y*b.y,p.y*b.x-p.x*b.y);}
  vec3 stand(vec3 p,int i,out vec2 w){vec4 a=A[i],b=B[i];vec2 q=turned(p.xz,b.xy);w=a.xz+q;vec2 c=(a.xz-foc)*k;q=c+q*k*a.w;return vec3(q.x,(soft((a.y-h0)*k*ex,1.25)*smoothstep(0.,1.1,wave(c))+(p.y>0.?soft(p.y*k*a.w,2.3):p.y*k*a.w)*smoothstep(0.,1.3,wave(c)-.1))*rimmed(q),q.y);}`;
{ const vs = `${HGLSL}${HVERT}${HSLOTS}attribute float sid;varying vec3 d;varying vec2 w;varying vec4 tint;varying vec2 sh;varying float y;void main(){int i=int(sid+.5);d=stand(position,i,w);y=position.y*k*A[i].w;tint=C[i];sh=B[i].zw;gl_Position=sh.x>.01?thrown(d):vec4(2.,2.,2.,1.);}`, see = 'float r=length(d.xz)/R;if(r>.995||wave(d.xz)<0.)discard;float q=1.;if(tint.a<.5){q=kn(w)+(ns(w*.26+7.)-.5)*.5;if(q<.5)discard;}if(sh.x<.999&&hs(floor(gl_FragCoord.xy/2.))>sh.x)discard;';
  MINI.solid = mapAdd(new THREE.BufferGeometry(), mapMat({ side: THREE.DoubleSide, vertexShader: vs, fragmentShader: `${HGLSL}${HAMB}varying vec3 d;varying vec2 w;varying vec4 tint;varying vec2 sh;varying float y;void main(){${see}vec3 m=normalize(cross(dFdx(d),dFdy(d)));float up=abs(m.y),li=.5+.5*abs(dot(m,vec3(.62,.3,.72)));vec3 c=tint.rgb*(.030+.14*up*up+.075*li)*(.5+.5*smoothstep(0.,.25,y))*(1.+1.6*sh.y);c+=tint.rgb*(1.-smoothstep(.5,.6,q))*step(tint.a,.5)*.8;gl_FragColor=vec4(c,.94);}`, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 52);
  MINI.line = mapAdd(new THREE.InstancedBufferGeometry(), mapMat({ side: THREE.DoubleSide, depthWrite: false, vertexShader: `${HGLSL}${HVERT}${HSLOTS}uniform float lw,asp;attribute vec3 a,b;attribute float sid;varying vec3 d;varying vec2 w;varying vec4 tint;varying vec2 sh;varying float e,len;void main(){int i=int(sid+.5);vec2 w2;vec3 p=stand(a,i,w),q=stand(b,i,w2);vec4 P=thrown(p),Q=thrown(q);vec2 s=(Q.xy/Q.w-P.xy/P.w)*vec2(asp,1.);float l=length(s);len=clamp(l*42.,0.,1.);s=l>1e-5?s/l:vec2(1.,0.);bool f=position.x>.5;d=f?q:p;if(f)w=w2;tint=C[i];sh=B[i].zw;e=position.y;vec4 o=f?Q:P;float W=lw*(1.+.5*sh.y);o.xy+=(vec2(-s.y,s.x)*position.y+s*(position.x*2.-1.)*.6)*vec2(1./asp,1.)*W*o.w;o.z-=.00006*o.w;gl_Position=sh.x>.01?o:vec4(2.,2.,2.,1.);}`,
    fragmentShader: `${HGLSL}${HAMB}varying vec3 d;varying vec2 w;varying vec4 tint;varying vec2 sh;varying float e,len;void main(){${see}float a=(1.-smoothstep(.35,1.,abs(e)))*len;vec3 c=mix(tint.rgb,vec3(1.3,1.,.66),sh.y*.75);gl_FragColor=vec4(c*a*(.62+.7*sh.y),a*.4);}` }), 53); }
/* Joined into one mesh and one set of lines: the whole valley is two calls to the graphics chip. */
function miniAdd(slot, m) { MINI.tri.push(m.tri); MINI.seg.push(m.line); MINI.ts.push(slot); MINI.ls.push(slot); MINI.top[slot] = m.top; }
function miniJoin() { const flat = l => { const o = new Float32Array(l.reduce((a, q) => a + q.length, 0)); let n = 0; for (const q of l) { o.set(q, n); n += q.length; } return o; }, ids = (l, s, z) => { const o = new Float32Array(l.reduce((a, q) => a + q.length / z, 0)); let n = 0; l.forEach((q, i) => { o.fill(s[i], n, n += q.length / z); }); return o; };
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(flat(MINI.tri), 3)); g.setAttribute('sid', new THREE.BufferAttribute(ids(MINI.tri, MINI.ts, 3), 1)); MINI.solid.geometry.dispose(); MINI.solid.geometry = g;
  g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const S6 = new THREE.InstancedInterleavedBuffer(flat(MINI.seg), 6, 1); g.setAttribute('a', new THREE.InterleavedBufferAttribute(S6, 3, 0)); g.setAttribute('b', new THREE.InterleavedBufferAttribute(S6, 3, 3)); g.setAttribute('sid', new THREE.InstancedBufferAttribute(ids(MINI.seg, MINI.ls, 6), 1)); g.instanceCount = S6.count; MINI.line.geometry.dispose(); MINI.line.geometry = g; MINI.n = [MINI.tri.reduce((a, q) => a + q.length / 9, 0), S6.count]; MINI.tri.length = MINI.seg.length = MINI.ts.length = MINI.ls.length = 0; }
/* Done in small pieces while the sounds are being worked out, or in one go when it is wanted sooner. */
const FIG = { him: mapPlaces.length, haul: mapPlaces.length + 1, tally: mapPlaces.length + 2, w: mapPlaces.length + 3 };
function* mapSteps() {
  let n = 0; for (const o of landRows()) if (++n % 6 === 0) yield; const near = (g, s) => g !== world && !g.isMesh && Math.hypot(g.position.x - s.x, g.position.z - s.z) < .6, soft = o => o.material === groundMat || o.material.name === 'glass' || o.material.transparent;
  for (let i = 0; i < mapPlaces.length; i++) { const s = mapPlaces[i]; miniAdd(i, shrunk(world.children.filter(g => near(g, s)), s.x, s.y ?? groundY(s.x, s.z), s.z, s.id === 'bore' ? 3 : s.r < 15 ? .9 : s.r < 40 ? 1.5 : s.r < 62 ? 1.9 : 2.2, soft)); yield; }
}
let mapJob = null; function mapPrep(ms) { mapJob ||= mapSteps(); if (MINI.n) return true; const t = performance.now(); do { if (mapJob.next().done) { miniJoin(); return true; } } while (performance.now() - t < ms); return false; }

/* What the picture shows: z is how many metres of valley lie between its middle and its edge. */
const MV = { x: 0, z: 0, v: 240, h: null, yaw: 0 };
function mapSet(dt) { // the numbers every part of it is drawn from
  const k = MAPR / MV.v, y = landAt(MV.x, MV.z), lv = Math.log2(MV.v / 46), li = Math.floor(lv), f = lv - li; HU.R.value = MAPR * (mapG.userData.r || 1); HU.k.value = HU.R.value / MV.v; HU.foc.value.set(MV.x, MV.z); HU.ex.value = lerp(1.12, 2.3, ss(70, 420, MV.v)); MV.h = MV.h === null ? y : damp(MV.h, y, 3, dt); HU.h0.value = MV.h; HU.cell.value = MV.v * 2.03 / mapG.userData.n; HU.lod.value = Math.max(0, Math.log2(HU.cell.value / LGS) + .75); HU.ci.value.set(2 ** (li + 1), f, 8 * 2 ** li, f); mapT.rotation.y = MV.yaw; mapG.updateMatrixWorld(true); HU.mm.value.setFromMatrix4(_m.multiplyMatrices(camera.matrixWorldInverse, mapT.matrixWorld));
  HU.lw.value = Math.max(.0029, 2.1 / lines); HU.px.value = Math.max(1, lines / 860); HU.asp.value = innerWidth / innerHeight;
}
