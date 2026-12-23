/* ---------- 8. Post: bloom, aberration, tunnel vision, glitch bands, grade. The glow, the grain and the ash are measured against the height of the picture, so a big screen shows what a small one does, only finer ---------- */
const post = (() => {
  const cs = new THREE.Scene(), cc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new Mesh(tri); q.frustumCulled = false; cs.add(q);
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), flat = () => rt({ type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), main = rt({ depthBuffer: true, samples: 4 }), a = rt(), b = rt(), c = rt(), d = rt(), bk = rt(), low = flat(), mid = flat(); let less = false; // less: drawn with fewer lines than are shown
  const vs = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', mk = (fs, un) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false }), src = () => ({ s: { value: null }, px: { value: new THREE.Vector2() } });
  const bright = mk('uniform sampler2D s;uniform vec2 px;varying vec2 u;void main(){vec3 c=vec3(0.);for(int i=0;i<16;i++){vec2 o=vec2(float(i&3),float(i>>2))-1.5;c+=min(texture2D(s,u+o*px).rgb,vec3(8.));}c*=.0625;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.7,l),1.);}', src());
  const blur = mk('uniform sampler2D s;uniform vec2 px;varying vec2 u;void main(){vec3 c=texture2D(s,u).rgb*.227;c+=(texture2D(s,u+px*1.385).rgb+texture2D(s,u-px*1.385).rgb)*.316;c+=(texture2D(s,u+px*3.23).rgb+texture2D(s,u-px*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}', src());
  const un = { s: { value: main.texture }, b1: { value: b.texture }, b2: { value: d.texture }, t: { value: 0 }, optic: { value: 0 }, flash: { value: 0 }, fl: { value: 0 }, asp: { value: 1 }, heat: { value: 0 }, gs: { value: 1 }, ga: { value: 1 }, ab: { value: 1 }, con: { value: .8 } };
  const GRAIN = `uniform float gs,t,optic,flash;float rn(ivec2 p){uint n=uint(p.x)*1597334677u^uint(p.y)*3812015801u^uint(fract(t)*65521.)*2246822519u;n=(n^(n>>15))*2654435769u;n^=n>>13;return float(n&65535u)/65535.;}
    float grain(vec2 q){vec2 p=(q-.5)/gs,f=fract(p);ivec2 i=ivec2(floor(p));return (mix(mix(rn(i),rn(i+ivec2(1,0)),f.x),mix(rn(i+ivec2(0,1)),rn(i+ivec2(1,1)),f.x),f.y)-.5)*(.03+.05*optic+flash*.18)*mix(1.,1.4,clamp(gs-1.,0.,1.));}`;
  const fin = mk(`uniform sampler2D s,b1,b2;uniform float fl,asp,heat,ga,ab;varying vec2 u;${GRAIN}float h(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 p=u,c=u-.5;float r=dot(c,c);float tk=floor(t*9.);float row=floor(u.y*110.);
      float band=step(1.-.075*optic-flash*.12,h(vec2(floor(u.y*26.),tk)))*step(.25,h(vec2(row,tk)));float side=smoothstep(.62-optic*.35,1.,u.x+flash);p.x+=band*side*(h(vec2(row,tk+3.))-.5)*.07;
      p=.5+(p-.5)*(1.+optic*.05*(r-.15));float ca=(.0016*ab+optic*.013+flash*.009)*(.25+r*2.6);vec2 o=normalize(c+1e-5)*ca;
      vec3 k=vec3(texture2D(s,p+o).r,texture2D(s,p).g,texture2D(s,p-o).b);k+=texture2D(b1,p).rgb*.5+texture2D(b2,p).rgb*.55;
      k+=band*side*vec3(.1,.22,.2)*h(vec2(floor(u.x*220.),row+tk))*(optic+flash*.35);
      k*=1.42;k=aces(k);float g=dot(k,vec3(.3,.59,.11));k=mix(k,mix(vec3(.05,.03,.16),mix(vec3(.55,.12,.4),vec3(1.,.8,.35),smoothstep(.35,.9,g)),smoothstep(.02,.4,g)),heat*.72);k=mix(vec3(g),k,1.-.5*optic);{float lm=dot(k,vec3(.3,.59,.11));k=mix(k,k*vec3(.86,1.03,.88)+vec3(0.,.004,.001),(1.-smoothstep(.0,.5,lm))*.8*(1.-heat));k=mix(vec3(lm),k,mix(1.,.9,smoothstep(.25,.0,abs(k.r-k.b-.28))));}k=pow(max(k,0.),vec3(1.05,1.06,1.05));
      float d=length(c*vec2(mix(1.,asp,.35),1.));k*=1.-smoothstep(mix(.42,.2,optic),mix(1.02,.62,optic),d)*mix(.72,.985,optic);
      k*=1.-fl*.32;k=pow(max(k,0.),vec3(1./2.2));k+=ga>.5?grain(gl_FragCoord.xy):(rn(ivec2(gl_FragCoord.xy))-.5)/255.;gl_FragColor=vec4(k,1.);}`, un);
  /* Fewer lines, stretched along the edges in the picture instead of across them, then sharpened as far as each spot can take it.
     After AMD FidelityFX Super Resolution 1 (EASU, RCAS), Copyright (c) 2021 Advanced Micro Devices, Inc., MIT licence. */
  const up = mk(`uniform sampler2D s;varying vec2 u;float lu(vec3 c){return c.r*.5+c.g+c.b*.5;}
    void edge(inout vec2 d,inout float l,float w,float a,float b,float c,float e,float f){vec2 g=vec2(e-b,f-a),m=vec2(max(abs(e-c),abs(c-b)),max(abs(f-c),abs(c-a))),k=clamp(abs(g)/max(m,vec2(1.5e-5)),0.,1.);d+=g*w;l+=dot(k,k)*w;}
    void tap(inout vec3 C,inout float W,vec2 o,vec2 d,vec2 q,float lob,vec3 c){vec2 v=vec2(dot(o,d),dot(o,vec2(-d.y,d.x)))*q;float D=min(dot(v,v),1./lob),B=.4*D-1.,A=lob*D-1.,w=(1.5625*B*B-.5625)*A*A;C+=c*w;W+=w;}
    #define T(x,y) texelFetch(s,clamp(i+ivec2(x,y),ivec2(0),m),0).rgb
    void main(){ivec2 m=textureSize(s,0);vec2 p=u*vec2(m)-.5,f=fract(p);ivec2 i=ivec2(floor(p));m-=1;
      vec3 B=T(0,-1),C=T(1,-1),E=T(-1,0),F=T(0,0),G=T(1,0),H=T(2,0),I=T(-1,1),J=T(0,1),K=T(1,1),L=T(2,1),N=T(0,2),O=T(1,2);float fL=lu(F),gL=lu(G),jL=lu(J),kL=lu(K);
      vec2 d=vec2(0.);float l=0.;edge(d,l,(1.-f.x)*(1.-f.y),lu(B),lu(E),fL,gL,jL);edge(d,l,f.x*(1.-f.y),lu(C),fL,gL,lu(H),kL);edge(d,l,(1.-f.x)*f.y,fL,lu(I),jL,kL,lu(N));edge(d,l,f.x*f.y,gL,jL,kL,lu(L),lu(O));
      float n=dot(d,d);d=n<3.05e-5?vec2(1.,0.):d*inversesqrt(n);l*=.5;l*=l;vec2 q=vec2(1.+(1./max(abs(d.x),abs(d.y))-1.)*l,1.-.5*l);float lob=.5-.29*l,W=0.;vec3 S=vec3(0.);
      tap(S,W,vec2(0.,-1.)-f,d,q,lob,B);tap(S,W,vec2(1.,-1.)-f,d,q,lob,C);tap(S,W,vec2(-1.,0.)-f,d,q,lob,E);tap(S,W,-f,d,q,lob,F);tap(S,W,vec2(1.,0.)-f,d,q,lob,G);tap(S,W,vec2(2.,0.)-f,d,q,lob,H);
      tap(S,W,vec2(-1.,1.)-f,d,q,lob,I);tap(S,W,vec2(0.,1.)-f,d,q,lob,J);tap(S,W,vec2(1.)-f,d,q,lob,K);tap(S,W,vec2(2.,1.)-f,d,q,lob,L);tap(S,W,vec2(0.,2.)-f,d,q,lob,N);tap(S,W,vec2(1.,2.)-f,d,q,lob,O);
      gl_FragColor=vec4(clamp(S/W,min(min(F,G),min(J,K)),max(max(F,G),max(J,K))),1.);}`, src());
  const crisp = mk(`uniform sampler2D s;uniform float con;varying vec2 u;${GRAIN}
    #define T(x,y) texelFetch(s,clamp(i+ivec2(x,y),ivec2(0),m),0).rgb
    void main(){ivec2 i=ivec2(gl_FragCoord.xy),m=textureSize(s,0)-1;vec3 e=T(0,0),b=T(0,-1),d=T(-1,0),f=T(1,0),h=T(0,1),n=min(min(b,d),min(f,h)),x=max(max(b,d),max(f,h)),lo=min(n,e)/max(4.*x,vec3(1e-4)),hi=(1.-max(x,e))/min(4.*n-4.,vec3(-1e-4)),l=max(-lo,hi);
      float w=max(-.1875,min(max(l.r,max(l.g,l.b)),0.))*con;gl_FragColor=vec4((w*(b+d+f+h)+e)/(4.*w+1.)+grain(gl_FragCoord.xy),1.);}`, { ...un, s: { value: null }, px: { value: new THREE.Vector2() } });
  const go = (m, tgt, from, x, y) => { if (from) { m.uniforms.s.value = from.texture; m.uniforms.px.value.set(x, y); } q.material = m; renderer.setRenderTarget(tgt); renderer.render(cs, cc); };
  return { u: un, samples(n) { if (main.samples !== n) { main.samples = n; main.dispose(); } },
    size(w, h, W, H) { less = h < H; main.setSize(w, h); low.setSize(less ? w : 4, less ? h : 4); mid.setSize(less ? W : 4, less ? H : 4); const X = Math.max(8, Math.round(200 * w / h)); a.setSize(X, 200); b.setSize(X, 200); c.setSize(X >> 2, 50); d.setSize(X >> 2, 50); un.gs.value = Math.max(1, H / 900); un.ab.value = Math.min(1, 900 / H); un.con.value = lerp(.3, .87, clamp((1 - h / H) * 3.4)); ashH.value = h; },
    get at() { return { w: main.width, h: main.height, less, samples: main.samples }; },
    still() { bk.setSize(c.width, c.height); go(blur, a, main, .0024, 0); go(blur, b, a, 0, 3 / a.height); go(blur, c, b, 1.5 / c.width, 0); go(blur, d, c, 0, 1.5 / c.height); go(blur, c, d, 2.6 / c.width, 0); go(blur, bk, c, 0, 2.6 / c.height); renderer.setRenderTarget(null); return bk.texture; }, // the last frame, out of focus, to stand behind a screen
    pics(cm, w, h) { // small pictures of things with nothing behind them, graded like the game. Rows come bottom first
      const hi = rt({ depthBuffer: true, samples: 4 }), lo = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), px = new Uint8Array(w * h * 4), bg = scene.background, cl = renderer.getClearColor(new Color()), al = renderer.getClearAlpha(), au = renderer.shadowMap.autoUpdate; hi.setSize(w, h);
      const tone = mk('uniform sampler2D s;varying vec2 u;void main(){vec4 t=texture2D(s,u);vec3 x=t.rgb/max(t.a,.004)*1.5;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);gl_FragColor=vec4(pow(x,vec3(1./2.2)),t.a);}', { s: { value: null }, px: { value: new THREE.Vector2() } });
      scene.background = null; renderer.setClearColor(0, 0); renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(hi); renderer.render(scene, cm); go(tone, lo, hi, 0, 0); renderer.readRenderTargetPixels(lo, 0, 0, w, h, px); renderer.setRenderTarget(null); renderer.setClearColor(cl, al); renderer.shadowMap.autoUpdate = au; scene.background = bg; hi.dispose(); lo.dispose(); tone.dispose(); return px; },
    render(cm = camera) { renderer.info.reset(); renderer.shadowMap.autoUpdate = !pace.lean || !!(shTick ^= 1); renderer.setRenderTarget(main); renderer.render(scene, cm); renderer.shadowMap.autoUpdate = false; go(bright, a, main, .25 / a.width, .25 / a.height); go(blur, b, a, 1 / a.width, 0); go(blur, a, b, 0, 1 / a.height); go(blur, b, a, 1.6 / a.width, 0); go(blur, c, b, 1 / c.width, 0); go(blur, d, c, 0, 1 / c.height); go(blur, c, d, 2 / c.width, 0); go(blur, d, c, 0, 2 / c.height);
      un.ga.value = less ? 0 : 1; go(fin, less ? low : null); if (less) { go(up, mid, low, 0, 0); go(crisp, null, mid, 0, 0); } renderer.shadowMap.autoUpdate = true; } };
})();
let shTick = 0, lines = 0, shown = 0, uiZ = 1, uiY = 1; const pace = new Pace(); // lines: how many the world is drawn with. shown: how many the screen gets. uiZ, uiY: how much bigger than a small laptop's the words and marks are; uiY never goes under one
/* Resolution: by itself, or one of the usual sizes this screen can show. settings.res is a height, 1e4 for all the screen has. Words and menus always stay as sharp as the screen. */
const fullH = () => Math.round(innerHeight * (devicePixelRatio || 1)), resNow = () => Math.min(settings.res, fullH()), resName = h => `${Math.round(h * innerWidth / innerHeight)} × ${h}`;
const resList = () => { const H = fullH(), l = [H]; for (const h of [2160, 1440, 1080, 900, 720, 600, 540, 480]) if (l.length < 5 && h <= l[l.length - 1] * .91 && h >= H * .3) l.push(h); return l; };
const nextRes = () => { settings.res = settings.res ? resList().slice(1).find(h => h < resNow()) || 0 : 1e4; };
/* Where Automatic may go on this screen. It starts where it ended up last time. */
function paceRange() { const g = gfx(), H = fullH(); pace.fine = H > 1000; const top = Math.round(Math.min(H * g.top, g.most)), k = store.get('pace', null); pace.range(top, clamp(H * .6, 533, 720) * g.least, 400 * g.least, pace.top ? 0 : k && k.H === H && k.g === settings.gfx ? k.h : Math.min(top, 1080)); if (!paceRange.on) { paceRange.on = true; if (k && k.H === H && k.g === settings.gfx) pace.lean = k.lean; } }
function tune() { // the lines, the shadows and the edges that go with them
  const g = gfx(), own = settings.gfx === 'auto' && !settings.res, H = fullH(); lines = settings.res ? resNow() : g.fixed ? H : pace.h; if (settings.res || g.fixed) pace.lean = pace.rich = 0;
  const sh = Math.min(pace.lean ? 1024 : own && pace.rich ? 4096 : g.sh, renderer.capabilities.maxTextureSize); if (sun.shadow.mapSize.x !== sh) { sun.shadow.mapSize.setScalar(sh); sun.shadow.map?.dispose(); sun.shadow.map = null; } post.samples(pace.lean || own && lines > 1500 ? Math.min(2, g.ms) : g.ms); resize();
}
function resize() {
  uiZ = Math.max(.94, Math.min(4, innerWidth / 1420, innerHeight / 860)); uiY = Math.max(1, uiZ); for (const [k, v] of [['--z', uiZ], ['--y', uiY]]) document.documentElement.style.setProperty(k, v.toFixed(3)); const w = innerWidth, h = innerHeight, H = fullH(), n = clamp(lines || H, 200, H);
  shown = H < 1800 || n >= (shown > 1440 ? 1050 : 1200) ? H : 1440; renderer.setPixelRatio(shown / h); renderer.setSize(w, h, false); const W = canvas.width, S = canvas.height, all = n > S * .985; post.size(all ? W : Math.round(n * W / S), all ? S : Math.round(n), W, S); camera.aspect = w / h; camera.updateProjectionMatrix(); post.u.asp.value = w / h; // a chip that manages under 1200 lines on a 4K screen fills 1440 of them, not all 2160
}
