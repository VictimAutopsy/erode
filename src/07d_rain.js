/* ---------- 7d. Rain ----------
   It never starts on its own. A storm that has blown itself out leaves a lid of cloud, and what hung in the air comes down as water: hard at first, then
   thin, with the sun already on it. That is when there is a bow, opposite the sun, and at no other time; once all the Wardens are down it stays. It also rains
   when a Warden falls. What was rained on is dark and shines for a few minutes after, and the low places hold water. ---------- */
const RAIN = { k: 0, wet: 0, pud: 0, ov: 0, bow: 0, t: 0, len: 90, past: 99, due: 0, n: 0, arm: false, next: false }; // how hard, how wet, how full the puddles, how closed the sky, the bow; seconds since it began, how long it lasts, since it stopped, until it comes
const RAINU = { k: { value: 0 }, t: { value: 0 }, px: { value: .0013 }, dr: { value: new THREE.Vector4() }, c0: { value: new Color() }, tm: { value: topRT[0].texture }, tq: { value: AIR.tp }, ...LAMPU, bp: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) } }; // dr: how far the wind has carried it, and the wind
const rainMs = (() => {
  const N = 7000, seeds = n => { const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return new THREE.InstancedBufferAttribute(a, 4); }, make = (n, vs, fs) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('sd', seeds(n));
    const m = new Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: RAINU, vertexShader: 'uniform float k,t,px;uniform vec4 dr,tq,bp[6];uniform vec3 c0;' + LAMPG + 'uniform highp sampler2D tm;attribute vec4 sd;varying vec2 u;varying vec4 c;float roof(vec2 p){return texture2D(tm,(p-tq.xy)*vec2(tq.z,-tq.z)+.5).r+tq.w;}float h1(float n){return fract(sin(n*91.345)*47453.5);}' + vs, fragmentShader: 'varying vec2 u;varying vec4 c;void main(){' + fs + '}' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; scene.add(m); return m; };
  /* Falling: a box of it that goes along with the camera, and a wider one round that. */
  const fall = make(N, `void main(){u=position.xy;vec3 f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);float far=step(.72,sd.w),q=fract(sd.w*37.3),sp=.84+.32*fract(sd.w*91.7);vec3 B=mix(vec3(22.,16.,22.),vec3(66.,30.,66.),far),v=vec3(dr.z,-19.*sp,dr.w),o=cameraPosition+f*B*.34,p=sd.xyz*B+vec3(dr.x,-19.*sp*t,dr.y);p=o+mod(p-o,B)-B*.5;
    float d=distance(p,cameraPosition),w0=mix(.0045,.009,far),w=max(w0,d*px*.8);vec3 dir=normalize(v),side=normalize(cross(dir,p-cameraPosition));c.rgb=c0*1.5+lampAt(p)*.5;c.a=mix(.58,.5,far)*pow(w0/w,.55)*smoothstep(.5,1.8,d)*smoothstep(B.x*.5,B.x*.36,distance(p.xz,o.xz))*min(1.,1.5*k+.25);
    gl_Position=q<k&&p.y>roof(p.xz)?projectionMatrix*viewMatrix*vec4(p-dir*mix(.46,1.1,far)*sp*u.y+side*w*u.x,1.):vec4(2.,2.,2.,1.);}`, 'gl_FragColor=vec4(c.rgb,c.a*(1.-abs(u.x))*smoothstep(0.,.25,u.y)*smoothstep(1.,.55,u.y));');
  /* Landing: on whatever is highest there, and on him. */
  const land = make(1400, `void main(){u=position.xy;vec3 f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);float n=t/(.26+.2*sd.w)+sd.z*31.,id=floor(n),a=n-id,s=.7+.6*fract(sd.w*17.);vec2 r=vec2(h1(id+sd.x*517.),h1(id*1.7+sd.y*331.));vec3 p;int b=int(sd.x*46.);bool on=fract(sd.w*37.3)<k;
    if(b<6){vec4 q=bp[b];vec2 e=(r-.5)*2.;p=q.xyz+vec3(e.x,-.6*dot(e,e),e.y)*q.w;on=on&&q.w>.01&&fract(sd.y*7.)<.6;s*=.7;}else{const float R=13.;vec2 o=cameraPosition.xz+f.xz*R*.55;p.xz=o+mod(r*2.*R-o,2.*R)-R;p.y=roof(p.xz);on=on&&p.y<cameraPosition.y+3.;}
    float d=distance(p,cameraPosition),w0=.07*s,w=max(w0,d*px*1.6);c.rgb=c0*1.6+lampAt(p)*.6;c.a=.8*(1.-a)*pow(w0/w,.9)*smoothstep(15.,8.,d)*smoothstep(.6,1.6,d);vec3 x=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));gl_Position=on?projectionMatrix*viewMatrix*vec4(p+x*w*1.2*position.x+vec3(0.,w*1.5*position.y-.01,0.),1.):vec4(2.,2.,2.,1.);u=vec2(u.x*1.2+4.*floor(h1(id*3.1+sd.z*77.)*32.),u.y*.998+floor(a*60.));}`, /* packed: which splash it is, and how far on */
    'float q=floor((u.x+2.)*.25),x=u.x-q*4.,y=fract(u.y),a=floor(u.y)/60.,e=smoothstep(.16+.6*a,0.,abs(x))*smoothstep(.3*(1.-a),0.,y)*.55*(1.-a);for(int i=0;i<4;i++){vec3 h=fract(sin(vec3(q,q+.37,q+.71)*(float(i)*17.3+12.9))*vec3(43.76,97.31,61.13));float b=clamp(a*1.3-.3*h.z,0.,1.);e+=smoothstep(.05+.07*h.z,.02,length(vec2(x-(h.x-.5)*(.25+1.7*b),y-4.*b*(1.-b)*(.3+.62*h.y))))*step(.001,b);}gl_FragColor=vec4(c.rgb,c.a*min(e,1.));');
  return { fall, land, N };
})();
const BODYW = [['head', 0, .42, .02, .2], ['sh_l', 0, .3, 0, .26], ['sh_r', 0, .3, 0, .26], ['torso', 0, 1.22, -.2, .3], ['el_l', 0, 0, 0, .14], ['el_r', 0, 0, 0, .14]]; // where it lands on him
const rainSoon = s => { RAIN.due = Math.max(RAIN.due, s); }; // it will rain in so many seconds, unless a storm is blowing then
function rainOff() { Object.assign(RAIN, { k: 0, wet: 0, pud: 0, ov: 0, bow: 0, t: 0, past: 99, due: 0, n: 0, arm: false, next: false }); AIR.wt.set(0, 0, 0, 0); rainMs.fall.visible = rainMs.land.visible = false; }
function stepRain(dt) {
  const R = RAIN, st = G.storm, e = CLK.e, open = 1 - G.indoor, s = settings.gfx;
  if (st > .3 && !R.arm) { R.arm = true; R.next = !R.n || Math.random() < .62; } // the first storm of a trip always ends in rain
  if (R.arm && st < .27) { R.arm = false; if (R.next && !R.t) R.due = Math.max(R.due, .01); }
  if (R.due > 0 && (R.due -= dt) <= 0) { R.due = 0; if (st < .35 && !R.t) { R.t = .001; R.len = mr(85, 125); R.n++; RAINU.t.value = 0; } }
  if (R.t) { R.t += dt * (st > .42 ? 5 : 1); if (R.t > R.len) { R.t = 0; R.past = 0; } } else R.past += dt;
  const on = R.t > 0, u = on ? R.t / R.len : 1, thin = ss(.46, .64, u), soon = !on && (R.arm && R.next && st < .55 || R.due > 0 && R.due < 14);
  R.ov = damp(R.ov, on ? lerp(1, .2, thin) : soon ? .85 : 0, on || soon ? .17 : .09, dt);
  R.k = damp(R.k, on ? ss(0, .07, u) * lerp(.84 + .16 * Math.sin(G.t * .31), .34, thin) * (1 - ss(.9, 1, u)) : 0, 1.1, dt); if (!on && R.k < .004) R.k = 0;
  const dry = CLK.key === 'sun' ? 1 : .55; R.wet = clamp(R.wet + (R.k > .04 ? R.k * dt / 11 : -dry * dt / 130)); R.pud = clamp(R.pud + (R.k > .04 ? R.k * dt / 34 : -dry * dt / 260));
  { const fresh = on ? thin : 1 - ss(8, 30, R.past), day = ss(1.5, 5, e), calm = 1 - ss(.1, .4, st); R.bow = damp(R.bow, Math.max(fresh * day, S.wardens.length > 3 ? .6 * day : 0) * calm, .4, dt); }
  AIR.wt.set(R.wet, R.pud, R.k, G.t % 1000);
  const see = R.k > .01; rainMs.fall.visible = rainMs.land.visible = see;
  if (see) {
    const U = RAINU, D = U.dr.value, w = 2.2 + 1.5 * Math.sin(G.t * .37) + 1.1 * Math.sin(G.t * .93); U.t.value += dt; D.z = w; D.w = w * .4; D.x += D.z * dt; D.y += D.w * dt; U.k.value = R.k; U.px.value = Math.tan(camera.fov * Math.PI / 360) / Math.max(200, lines || fullH()) * 2;
    const n = CLK.n, q = .5 + .5 * open; U.c0.value.setRGB((.5 * SK.mid.x + .75 * SK.hor.x + .012 * n) * q, (.5 * SK.mid.y + .75 * SK.hor.y + .015 * n) * q, (.5 * SK.mid.z + .75 * SK.hor.z + .021 * n) * q); if (thunder.flash > .01) U.c0.value.addScalar(thunder.flash * .3 * (settings.calm ? .3 : 1));
    rainMs.fall.geometry.instanceCount = { low: 600, medium: 1000, ultra: 3400, max: rainMs.N }[s] || (s === 'auto' && pace.lean ? 900 : 1700); rainMs.land.geometry.instanceCount = { low: 160, medium: 300, ultra: 900, max: 1400 }[s] || 480;
    BODYW.forEach(([b, x, y, z, r], i) => { const v = U.bp.value[i], B = golem.B[b]; if (!B || open < .5) { v.w = 0; return; } B.localToWorld(_p.set(x, y, z)); v.set(_p.x, _p.y, _p.z, r); });
    if (R.k > .3 && open > .6) { P.soak = Math.min(1, (P.soak || 0) + dt * .12); if (Math.random() < dt * 5 * R.k) audio.play('raindrop', { gain: mr(.03, .1), pan: mr(-.5, .5), wet: .1, rate: mr(.8, 1.5) }); }
    if (!S.sawRain && R.k > .5 && open > .6 && R.t > 7 && !story.length) { S.sawRain = 1; save(); tell(['Water. It comes out of the sky, and it does not burn.', 'The storms were always half rain. The ash drank it before it reached the ground.', 'You were built for dust. You stand there a while longer than you need to.']); }
  }
  if (!S.sawBow && R.bow > .6 && CLK.key === 'sun' && open > .6 && !story.length && G.fight < .2 && camera.getWorldDirection(_p).dot(LIGHT) < -.45) { S.sawBow = 1; save(); tell(['There is a word for that. You look it up.', 'It was never useful for anything. They kept it anyway, all of them, in every language.']); }
  if (R.wet > .2 && !see && Math.random() < dt * (.3 + 1.6 * G.indoor) * R.wet) { const a = mr(TAU), d = mr(2, 11); audio.play('raindrop', { x: P.x + Math.cos(a) * d, z: P.z + Math.sin(a) * d, reach: 26, gain: .22, wet: .5, rate: mr(.6, 1.2) }); }
}
