/* ---------- 6a. The sky and the light, from the afternoon to the night and back ----------
   The colours are worked out once, here, from how high the sun stands (CLK, 04da), how angry the Choir is, how many Wardens are down and how thick the cloud is.
   The sky's shader, the haze of every material (04d), the lights and what metal reflects all get the same ones. ---------- */
/* By the height of the sun, in degrees: overhead, a hand above the horizon, at the horizon, the wide glow round the sun, the tight one; clouds turned away from the light, toward it,
   in front of it, their edges; the beams; the glow in the haze; how much of the day's haze is left; how much light comes from all round. Under -9 what shines is the moon. */
const SKYN = ['zen', 'mid', 'hor', 'glo', 'tig', 'dar', 'lit', 'csu', 'edg', 'ray', 'hgl', 'haz', 'amb'], SKYS = [
  [-13, [.0075, .0105, .021], [.0125, .0175, .031], [.024, .03, .043], [.012, .015, .021], [.016, .019, .024], [.0075, .009, .0145], [.045, .052, .068], [.045, .05, .061], [.05, .056, .068], [0, 0, 0], [.008, .01, .014], [.17, .215, .335], [.145, .17, .285]],
  [-9, [.01, .014, .027], [.017, .021, .037], [.04, .034, .046], [0, 0, 0], [0, 0, 0], [.0095, .011, .018], [.024, .024, .033], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [.2, .225, .345], [.165, .18, .29]],
  [-7, [.013, .018, .036], [.024, .027, .046], [.078, .046, .052], [.1, .03, .025], [0, 0, 0], [.012, .013, .021], [.05, .03, .04], [.04, .014, .012], [.03, .012, .012], [0, 0, 0], [.05, .018, .014], [.24, .235, .34], [.19, .19, .3]],
  [-3, [.032, .04, .068], [.06, .06, .088], [.26, .115, .09], [.42, .13, .05], [.1, .03, .01], [.03, .026, .04], [.25, .085, .07], [.26, .08, .035], [.2, .06, .035], [.2, .08, .04], [.24, .075, .03], [.5, .4, .47], [.42, .38, .5]],
  [1, [.058, .066, .1], [.105, .11, .138], [.4, .2, .125], [.66, .25, .075], [.85, .36, .11], [.07, .052, .068], [.46, .185, .105], [.5, .19, .06], [.42, .15, .07], [.55, .25, .1], [.42, .14, .04], [.86, .74, .76], [.72, .64, .67]],
  [6, [.075, .095, .125], [.12, .152, .176], [.38, .25, .185], [.605, .3025, .11], [.78, .45, .204], [.095, .075, .09], [.4, .225, .15], [.42, .216, .072], [.3, .15, .08], [.55, .33, .154], [.42, .17, .05], [1, 1, 1], [1, 1, 1]],
  [24, [.06, .086, .114], [.108, .14, .16], [.245, .215, .182], [.27, .19, .115], [.42, .31, .19], [.082, .08, .088], [.255, .205, .168], [.2, .145, .085], [.18, .125, .08], [.12, .09, .055], [.15, .1, .055], [.9, .93, .98], [.88, .92, .97]]];
const SOLC = [[-1, 1, .3, .09], [2, 1, .43, .18], [6, 1, .597, .352], [24, 1, .655, .42]]; // the colour of sunlight
/* What hope makes of them, and what fear does. */
const HOPEC = { zen: [.93, 1.42, 1.6], mid: [1.02, 1.3, 1.42], hor: [1.1, 1.28, 1.35], dar: [1.58, 1.8, 1.89], lit: [1.55, 1.82, 1.93] }, FEARC = { zen: [1.33, .79, .72], mid: [.83, .49, .51], hor: [.82, .72, .81], glo: [.95, .65, .5], dar: [.79, .67, .64], lit: [.19, .22, .4], csu: [.72, .48, .61], ray: [0, 0, 0] };
const MORN = [.86, .98, 1.42]; // the morning, against the evening
const SK = {}; for (const n of SKYN) SK[n] = new V3(); const KEYD = SUN.clone(), LITE = new Color(1, 1, 1), SANDN = new Color(.34, .235, .145); // which way the glow lies; what the hour leaves of the colour of dust and ash; the sand, by this light
const skyU = { t: { value: 0 }, sun: { value: SUN }, moon: { value: MOON }, key: { value: KEYD }, mk: { value: new THREE.Vector2(0, 0) }, sd: { value: 0 }, snd: { value: SANDN }, rb: { value: 0 }, bk: { value: 0 }, dis: { value: new V3() }, mc: { value: new V3() }, mh: { value: new V3() }, fire: { value: new V3() }, cov: { value: new THREE.Vector4(.36, .6, .88, 0) }, nt: { value: new THREE.Vector4(0, 0, .6, .022) }, wh: { value: new THREE.Vector2(1, 0) } }; for (const n of SKYN) if (n !== 'amb') skyU[n] = { value: SK[n] };
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t,rb,sd,bk;uniform vec3 sun,moon,key,zen,mid,hor,glo,tig,dis,dar,lit,csu,edg,ray,hgl,haz,snd,mc,mh,fire;uniform vec4 cov,nt;uniform vec2 mk,wh;varying vec3 d;
  float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float dn(float a,float b,float x){return 1.-smoothstep(a,b,x);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
  /* Stars lie on the faces of a cube that turns round the north. px: how wide a spot of the picture is, as an angle. */
  vec3 stars(vec3 v,float px){const vec3 P=vec3(0.,.643,-.766);v=v*cos(wh.y)+cross(P,v)*sin(wh.y)+P*dot(P,v)*(1.-cos(wh.y));vec3 a=abs(v),c=vec3(0.);vec2 u;float f;if(a.x>a.y&&a.x>a.z){u=v.yz/a.x;f=v.x>0.?1.:2.;}else if(a.y>a.z){u=v.xz/a.y;f=v.y>0.?3.:4.;}else{u=v.xy/a.z;f=v.z>0.?5.:6.;}float w=max(px*.75,.00085);
    for(int k=0;k<2;k++){float S=k==0?17.:64.;vec2 g=u*S,i=floor(g),p=g-i-.5;float r=h(i+f*31.7+float(k)*7.3);if(r>.7){float z=(r-.7)/.3;vec2 o=(vec2(h(i+f*7.1+3.),h(i+f*11.3+5.))-.5)*.8;float q=length(p-o)/(S*w*(k==0?.8+.5*z*z*z*z:.75)),b=k==0?.07+1.3*pow(z,6.):.018+.075*z*z*z;b*=(.8+.2*sin(t*(1.7+r*5.)+r*90.))*clamp(.0013/w,.4,1.);c+=b*exp(-q*q)*mix(vec3(.72,.84,1.1),vec3(1.1,.88,.66),h(i+f*3.3+9.));}}
    float m=dot(v,vec3(.62,.31,.72)),b=exp(-m*m*19.);if(b>.02){float e=fb(v.xz*2.3+v.y*3.1),q=fb(v.zy*6.1+v.x*4.7);c+=vec3(.011,.0125,.017)*b*(.35+1.5*smoothstep(.3,.75,e))*(1.-.75*smoothstep(.45,.7,q)*b);}return c;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(normalize(vec3(v.x,v.y*wh.x,v.z)),key),0.),px=length(fwidth(v))*.7;
  vec3 c=mix(hor,mid,smoothstep(0.,.2,y));c=mix(c,zen,smoothstep(.12,.6,y));if(nt.y>.003&&bk<.5&&v.y>0.)c+=stars(v,px)*nt.y*smoothstep(.0,.3,y);
  c+=glo*pow(s,7.)*exp(-max(y-key.y*.8,0.)*3.)+tig*pow(max(dot(v,key),0.),70.);
  vec2 q=v.xz/(y+.16),cp=q*vec2(.75,1.7)+vec2(t*.006,0.);float k=fb(cp),k2=fb(cp+key.xz*.16),w=smoothstep(cov.x,cov.y,k)*smoothstep(.02,.2,y)*cov.z,li=clamp((k-k2)*3.2+.45,0.,1.),kc=k-cov.x;
  /* The moon, lit from where the sun is. mk.x: how loudly it is ringing, mk.y: seconds since the shout landed on it. */
  float ma=acos(clamp(dot(v,moon),-1.,1.)),R=nt.w;if(ma<1.3){vec3 mx=normalize(cross(vec3(0.,1.,0.),moon)),my=cross(moon,mx);vec2 mp=vec2(dot(v,mx),dot(v,my))/R;float ml=length(mp),disc=dn(1.-max(px/R*1.4,.02),1.,ml);
    if(disc>0.){vec3 N=mx*mp.x+my*mp.y-moon*sqrt(max(0.,1.-ml*ml));float l=dot(N,sun),mar=smoothstep(.36,.66,fb(mp*1.25+3.7)),cr=smoothstep(.62,.8,n(mp*5.+9.))*.16;vec3 a=mix(vec3(.92,.88,.8),vec3(.46,.45,.45),mar)*(.86+cr);l=smoothstep(-.03,.28,l)*(.6+.4*l);vec3 m=a*(mc*l+vec3(.011,.013,.018)*nt.x)+vec3(.25,.6,.75)*mk.x*(.35+.4*sin(t*5.-ml*6.));c=mix(c,m+c*(1.-nt.x),disc);}
    c+=mix(mh,vec3(.12,.32,.42)*.5,mk.x)*(exp(-max(ml-1.,0.)*.9)+.3*exp(-ma*7.))*(1.-disc);}
  c=mix(c,mix(dar,lit,li)+csu*pow(s,4.),w);c+=edg*smoothstep(0.,.06,kc)*dn(.07,.16,kc)*s*s*smoothstep(.03,.2,y);
  if(ray.x>.001){float az=atan(v.x*key.z-v.z*key.x,dot(v.xz,key.xz)),ry=n(vec2(az*9.+3.,t*.05))*n(vec2(az*21.,4.-t*.03));c+=ray*ry*pow(s,3.)*exp(-y*2.2);}
  if(mk.x>.001&&ma<1.3)for(int i=0;i<4;i++){float rr=mod(mk.y*.16+float(i)*.29,1.16);c+=vec3(.2,.55,.7)*mk.x*dn(0.,.02,abs(ma-.05-rr))*(1.-rr/1.16)*(.5+.5*n(vec2(ma*30.,t)))*.4*smoothstep(0.,.08,v.y);}
  if(cov.w>.001)c+=vec3(.5,.09,.04)*dn(0.,.02,abs(fract(length(q)*.35-t*.05)-.5)-.02)*cov.w*smoothstep(.1,.4,y)*.35;
  c+=fire*exp(-y*9.)*(.55+.9*n(vec2(atan(v.x,v.z)*5.,t*.13)));c=mix(haz+hgl*pow(s,5.),c,smoothstep(-.02+.12*nt.z,.13+.75*nt.z,v.y));
  if(dis.x>.001){float r=acos(clamp(dot(v,sun),-1.,1.))/.0135;c+=dis*dn(1.-max(px/.0135*1.4,.05),1.,r)*(1.-w*.93)*mix(.3,1.,smoothstep(0.,.16,v.y));}
  /* The bow stands opposite the sun, forty-two degrees round that point, red outside; the second one the other way about; between them the sky is darker. */
  if(rb>.002&&v.y>-.03){float r=acos(clamp(-dot(v,key),-1.,1.)),a=(r-.695)/.052,b=(.925-r)/.075;vec3 A=clamp(vec3(1.-abs(a-.84)*2.7,1.-abs(a-.52)*2.7,1.-abs(a-.2)*2.7),0.,1.),B=clamp(vec3(1.-abs(b-.84)*2.7,1.-abs(b-.52)*2.7,1.-abs(b-.2)*2.7),0.,1.);float u=smoothstep(-.03,.04,v.y);c*=1.-.12*rb*u*smoothstep(.745,.76,r)*dn(.84,.86,r);c+=(mix(vec3(dot(A,vec3(.33))),A,.78-.6*nt.x)+.2*mix(vec3(dot(B,vec3(.33))),B,.7)+vec3(.1,.095,.085)*dn(.5,.72,r))*rb*u;}
  c=mix(c,snd*(.8+.35*fb(v.xz*3.+vec2(t*.6,0.))+.25*pow(s,3.)),sd);gl_FragColor=vec4(c,1.);}` });
const sky = new Mesh(new THREE.SphereGeometry(1300, 32, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = 4; /* last of what is solid: only where nothing stands before it */
const hemi = new THREE.HemisphereLight(0xa4b0ac, 0x4c5040, 1.4), sun = new THREE.DirectionalLight(0xffb888, 4.4), fill = new THREE.DirectionalLight(0xbdb2c0, 1.1); scene.add(hemi, sun, sun.target, fill, fill.target); const HEMC = hemi.color.clone(), HEMG = hemi.groundColor.clone(), FILC = fill.color.clone();
sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 190 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;

/* Weather and light follow the hour and the danger stage; the Hollow has neither. */
const FOGS = [[.285, .285, .255], [.3, .285, .25], [.4, .29, .235], [.36, .185, .14], [.3, .115, .09]].map(c => new Color(...c)), DUSK = new Color(0xff9a68), FOGD = new Color(); let skySt = 0;
const byE = (T, e, out) => { let i = 0; while (i < T.length - 2 && e > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], k = clamp((e - a[0]) / (b[0] - a[0])); return out(a, b, k); }, tinted = (v, m, k) => { v.x *= lerp(1, m[0], k); v.y *= lerp(1, m[1], k); v.z *= lerp(1, m[2], k); }, lumV = v => .3 * v.x + .59 * v.y + .11 * v.z, toward = (v, x, y, z, k) => { v.x = lerp(v.x, x, k); v.y = lerp(v.y, y, k); v.z = lerp(v.z, z, k); };
/* e: how high the sun is. st: danger, nought to one. ov: how much of the sky is one grey lid. */
function skyColours(e, st, hope, ov, flash = 0) {
  byE(SKYS, e, (a, b, k) => SKYN.forEach((n, j) => { const p = a[j + 1], q = b[j + 1]; SK[n].set(lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)); })); const d = ss(.12, .85, st), n = ss(-1.5, -9, e), m = lerp(lerp(.66, .82, hope), 1, d), C = skyU.cov.value;
  { const a = CLK.u > 1.4 ? ss(1.4, 1.75, CLK.u) : CLK.u < .5 ? 1 - ss(.12, .4, CLK.u) : 0; if (a > .001) for (const k of ['hor', 'glo', 'tig', 'lit', 'csu', 'edg', 'ray', 'hgl']) tinted(SK[k], MORN, a); }
  if (hope > .001) for (const k in HOPEC) tinted(SK[k], HOPEC[k], hope); if (d > .001) for (const k in FEARC) tinted(SK[k], FEARC[k], d);
  if (ov > .001) { const g = .5 * lumV(SK.mid) + .25 * lumV(SK.hor), T = (v, a, b, c, k = .88) => toward(v, g * a, g * b, g * c, k * ov); T(SK.zen, .72, .76, .82); T(SK.mid, .95, .98, 1.02); T(SK.hor, 1.2, 1.18, 1.14, .8); T(SK.dar, .5, .52, .56); T(SK.lit, 1.3, 1.3, 1.28); for (const [k, q] of [['glo', .8], ['tig', .95], ['csu', .8], ['edg', .85], ['ray', 1], ['hgl', .8]]) SK[k].multiplyScalar(1 - q * ov); }
  const r = lerp(1, 1.35, st * .7) * m, b = lerp(1, .62, st * .7) * m, c = lerp(1, .5, st * .7) * m; for (const k of SKYN) if (k !== 'haz' && k !== 'hgl' && k !== 'amb') { const v = SK[k]; v.x *= r; v.y *= b; v.z *= c; } SK.hgl.multiplyScalar(m);
  if (flash > .001) for (const [k, q] of [['zen', .05], ['mid', .12], ['dar', .12], ['lit', .42]]) { const v = SK[k]; v.x += flash * q * .82; v.y += flash * q * .9; v.z += flash * q * 1.15; }
  C.set(lerp(lerp(lerp(.36, .5, hope), .42, d) + .1 * n, .14, ov), lerp(lerp(lerp(.6, .74, hope), .78, d) + .1 * n, .42, ov), lerp(lerp(.88, .8, d), .97, ov), ss(.7, 1, st) * lerp(1, .4, n)); skyU.fire.value.set(.17, .036, .013).multiplyScalar(d * n); return m;
}
/* What metal sees of all this, made anew as the light changes. The Hollow keeps its own. */
const ENV = (() => { const sc = new THREE.Scene(), o = new Mesh(sky.geometry, skyMat), pm = new THREE.PMREMGenerator(renderer), cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, depthBuffer: false }), cam = new THREE.CubeCamera(1, 1500, cube); o.frustumCulled = false; sc.add(o); cam.coordinateSystem = renderer.coordinateSystem; cam.updateCoordinateSystem(); cam.updateMatrixWorld(true);
  const m = skyColours(5.74, 0, 0, 0); SK.haz.set(FOG.r, FOG.g, FOG.b).multiplyScalar(.95 * m); skyU.bk.value = 1; const home = pm.fromScene(sc, .02, 1, 1500); cam.children.forEach((c, i) => { renderer.setRenderTarget(cube, i); renderer.render(sc, c); }); renderer.setRenderTarget(null); const out = pm.fromCubemap(cube.texture); skyU.bk.value = 0; return { sc, pm, cube, cam, home, out, l0: 1, l1: 1, t: 1e9, half: false }; })();
scene.environment = ENV.home.texture; scene.environmentIntensity = 1.25; scene.add(sky);
const skyLum = () => .35 * lumV(SK.zen) + .35 * lumV(SK.mid) + .3 * lumV(SK.hor);
function stepEnv(dt) { // all six sides in one frame, all the blurs in the next
  const l = skyLum(), far = Math.abs(l / ENV.l0 - 1); ENV.t += dt; if (ENV.half) { ENV.half = false; ENV.pm.fromCubemap(ENV.cube.texture, ENV.out); ENV.l0 = ENV.l1; } else if (ENV.t > 25 || far > .1 && ENV.t > 2.5) {
    const now = ENV.t > 1e8, tgt = renderer.getRenderTarget(); ENV.t = 0; ENV.l1 = l; skyU.bk.value = 1; ENV.cam.children.forEach((c, i) => { renderer.setRenderTarget(ENV.cube, i); renderer.render(ENV.sc, c); }); renderer.setRenderTarget(tgt); skyU.bk.value = 0; ENV.half = true; if (now) stepEnv(0); }
  return clamp(l / ENV.l0, .5, 2);
}
/* The haze is the bottom of the sky. */
function airColours(m) {
  const { hz, gl, lo, hi, g2, sd } = AIR, k = 1 - .86 * BORE.k, put = (v, a) => { v.x = a.x * k; v.y = a.y * k; v.z = a.z * k; }, set = (v, x, y, z) => { v.x = x; v.y = y; v.z = z; };
  if (G.place === 'hollow') { for (const v of [hz, lo, hi]) set(v, FOG.r, FOG.g, FOG.b); hz.w = 0; set(gl, 0, 0, 0); set(g2, 0, 0, 0); lo.w = 0; gl.w = 1e-4; return; }
  put(lo, SK.hor); put(hi, SK.mid); put(g2, SK.glo); put(gl, SK.hgl); set(hz, FOG.r * .95 * m * k, FOG.g * .95 * m * k, FOG.b * .95 * m * k); set(sd, KEYD.x, KEYD.y, KEYD.z);
  if (SQ.k > .003) { const s = SQ.k; for (const v of [hz, lo, hi]) toward(v, SANDN.r, SANDN.g, SANDN.b, s); for (const v of [gl, g2]) set(v, v.x * (1 - s), v.y * (1 - s), v.z * (1 - s)); }
  gl.w = 1 / 26; lo.w = AIR.low ?? 0; g2.w = skyU.wh.value.x; hz.w = skyU.nt.value.z;
}
/* The light moves in small steps, close together while he walks and further apart while he stands: one that crept on all the time would make every shadow's edge crawl with it. */
let clkW = 0; const _lo = new V3();
function stepClock(dt) { const k = CLK.key; _lo.copy(LIGHT); setClock(G.t); clkW += dt; if (k === CLK.key && _lo.dot(LIGHT) > .99985 && clkW < (P.speed > 1 ? .5 : 4)) LIGHT.copy(_lo); else clkW = 0; KEYD.copy(CLK.e > -9 ? SUN : MOON); skyU.wh.value.set(lerp(.6, 1, ss(.12, .42, KEYD.y)), CLK.u * Math.PI / 2); }
function stepSky(dt) {
  if (G.place === 'hollow') { FOG.setRGB(.035, .032, .034); scene.fog.density = .012; sun.intensity = 1.3; sun.color.setHex(0xbfdbe6); fill.color.copy(FILC); fill.intensity = .7; hemi.color.copy(HEMC); hemi.groundColor.copy(HEMG); hemi.intensity = .46; scene.environment = ENV.home.texture; scene.environmentIntensity = .34; sky.visible = false; scene.background = FOG; LITE.setRGB(1, 1, 1); ENV.t = 1e9; return airColours(1); }
  stepClock(dt); stepRain(dt); sky.visible = true; sky.position.copy(camera.position); scene.background = null; skySt = damp(skySt, clamp(G.threat, 0, 4.5), .5, dt); SKYV.hope = damp(SKYV.hope, Math.min(1, S.wardens.length * .27), .12, dt);
  const st = skySt / 4, i = Math.min(3, Math.floor(skySt)), pulse = G.threat >= 4 ? .5 + .5 * Math.sin(G.t * 1.6) : 0, ov = RAIN.ov, e = CLK.e, n = CLK.n, fl = thunderNow(), m = skyColours(e, st, SKYV.hope, ov, fl), am = SK.amb, byDay = CLK.key === 'sun', key = byDay ? CLK.sun : CLK.moon * AIR.moon;
  { const L = clamp(.4 * (am.y - .135) / .865 + .6 * (byDay ? CLK.sun : 0)); LITE.setRGB(lerp(.12, 1, L), lerp(.15, 1, L), lerp(.235, 1, L)); SANDN.copy(SANDC).multiply(LITE); }
  FOGD.copy(FOGS[i]).lerp(FOGS[i + 1], clamp(skySt - i)).multiplyScalar(.48); FOG.setRGB(FOGD.r * SK.haz.x, FOGD.g * SK.haz.y, FOGD.b * SK.haz.z); if (ov > .001) { const g = .3 * FOG.r + .59 * FOG.g + .11 * FOG.b; FOG.lerp(cc1.setRGB(g * .96, g, g * 1.05), ov * .75); } if (G.storm > .01) { const g = (.3 * FOG.r + .59 * FOG.g + .11 * FOG.b) * lerp(.86, 1.1, n); FOG.lerp(cc1.setRGB(g * lerp(1.2, 1.06, n), g * .98, g * lerp(.76, .9, n)), .75 * clamp(G.storm * 1.2)); SK.hgl.multiplyScalar(1 - .55 * G.storm); SK.glo.multiplyScalar(1 - .5 * G.storm); } if (fl > .001) { FOG.r += fl * .13; FOG.g += fl * .14; FOG.b += fl * .19; }
  const rd = d01(st) * n * (1 + pulse * .4); FOG.r += .021 * rd; FOG.g += .003 * rd; // a night when the Choir is angry is lit from below, by its forges
  SK.haz.set(FOG.r, FOG.g, FOG.b).multiplyScalar(.95 * m); scene.fog.density = .0041 + .0006 * skySt + .021 * G.storm + .0042 * RAIN.k; scene.fog.color.setHex(0x6a5450).multiply(LITE);
  if (byDay) { byE(SOLC, e, (a, b, k) => sun.color.setRGB(lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k))); sun.color.lerp(DUSK, clamp(skySt / 3)); } else sun.color.setRGB(.55, .72, 1).lerp(cc1.setRGB(1, .5, .36), clamp((skySt - 2) / 2) * .5);
  sun.intensity = lerp(3.9, 2.5, st) * (1 - .55 * G.storm) * (1 - lerp(.6, .4, n) * ov) * key * AIR.k.sun; hemi.color.setRGB(HEMC.r * am.x, HEMC.g * am.y, HEMC.b * am.z); hemi.groundColor.setRGB(HEMG.r * am.x, HEMG.g * am.y, HEMG.b * am.z); hemi.intensity = (lerp(1.5, 1.1, st) + pulse * .25) * AIR.k.hemi * (1 + .5 * ov * n); fill.color.setRGB(FILC.r * am.x, FILC.g * am.y, FILC.b * am.z); fill.intensity = 1.1 * AIR.k.fill; hemi.color.r += .16 * rd; hemi.color.g += .03 * rd; hemi.groundColor.r += .1 * rd; hemi.groundColor.g += .016 * rd;
  scene.environment = ENV.out.texture; scene.environmentIntensity = (1.25 - .1 * skySt) * AIR.k.env * (1 + .5 * ov * n) * stepEnv(dt);
  { const U = skyU, s = (1 - .92 * ov) * (1 - .6 * G.storm), a = ss(-1.2, 7, e), k = lerp(2.2, 1.05, d01(st)); U.dis.value.set(k * lerp(1.5, 1.65, a), k * lerp(.42, 1.35, a), k * lerp(.1, .95, a)).multiplyScalar(e > -1.6 ? s : 0); const mr = Math.max(n, moon.k), red = clamp((skySt - 2.2) / 1.8), q = lerp(.17, 1.3, n); U.mc.value.set(q * lerp(1, 1.15, red), q * lerp(.98, .52, red), q * lerp(1, .38, red)); U.mh.value.set(.075, .085, .105).multiplyScalar(n * (1 - .5 * ov) * (1 + 1.2 * RAIN.k)); U.nt.value.set(n, ss(-5, -11, e) * lerp(.75, 1.15, SKYV.hope) * (1 - .8 * d01(st)), clamp(G.storm * 1.1 + .22 * RAIN.k), lerp(.0215, .037, mr)); U.rb.value = RAIN.bow * .07; }
  if (fl > .001) { hemi.color.r += fl * 1.3; hemi.color.g += fl * 1.45; hemi.color.b += fl * 1.8; scene.environmentIntensity += fl * (1.1 + 5 * n); }
  if (BORE.k > .005) { const k = BORE.k; scene.fog.color.multiplyScalar(1 - .86 * k); sun.intensity *= 1 - .78 * k; hemi.intensity *= 1 - .64 * k; fill.intensity *= 1 - .8 * k; scene.environmentIntensity *= 1 - .72 * k; FOG.multiplyScalar(1 - .72 * k); scene.fog.density += .011 * k; }
  if (SQ.k > .003) { const k = SQ.k; scene.fog.color.lerp(SANDN, k); FOG.lerp(SANDN, k); scene.fog.density += .062 * k; sun.intensity *= 1 - .72 * k; sun.color.lerp(byDay ? cc1.setRGB(1, .72, .4) : cc1.setRGB(.6, .62, .7), k); fill.intensity *= 1 - .4 * k; }
  if (G.storm > .12 && !settings.calm || G.storm > .3) { const n = dt * 26 * G.storm, wx = 15, wz = 6; for (let k = 0; k < n || Math.random() < n - k; k++) { if (k > 3) break; const a = mr(TAU), d = mr(5, 22); smoke.spawn(P.x + Math.cos(a) * d - 8, P.y + mr(.5, 6), P.z + Math.sin(a) * d - 3, wx * mr(.7, 1.3), mr(-.5, 1), wz * mr(.6, 1.4), FOGD.r * 1.5, FOGD.g * 1.5, FOGD.b * 1.5, .16, mr(2, 4.5), mr(1.2, 2.2), 1.4); } }
  airColours(m);
}
const SKYV = { hope: 0 }, d01 = st => ss(.12, .85, st);
