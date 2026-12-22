/* Sky: smoke-streaked dusk. Also baked into the environment map so metal has something to reflect. */
const SUN = new V3(.42, .1, -.9).normalize();
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 }, sun: { value: SUN }, fog: { value: FOG }, st: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t,st;uniform vec3 sun,fog;varying vec3 d;
  float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(normalize(vec3(v.x,v.y*.6,v.z)),sun),0.);
  vec3 c=mix(vec3(.31,.18,.15),vec3(.1,.075,.09),smoothstep(0.,.42,y));c+=vec3(1.05,.36,.1)*pow(s,7.)*.55*exp(-y*3.);c+=vec3(1.3,.62,.25)*pow(s,60.)*.5;
  vec2 q=v.xz/(y+.16);float k=fb(q*vec2(.75,1.7)+vec2(t*.006,0.));float w=smoothstep(.42,.78,k)*smoothstep(.02,.2,y);c=mix(c,vec3(.075,.05,.058)+vec3(.55,.19,.08)*pow(s,3.)*.55,w*.8);
  c+=vec3(.5,.2,.11)*smoothstep(.36,.42,k)*smoothstep(.52,.43,k)*pow(s,2.)*.5*smoothstep(.03,.2,y);
  c=mix(c,c*vec3(1.35,.62,.5),st*.7);float ring=smoothstep(.02,0.,abs(fract(length(q)*.35-t*.05)-.5)-.02)*smoothstep(.7,1.,st);c+=vec3(.5,.09,.04)*ring*smoothstep(.1,.4,y)*.35;c=mix(fog*.95+vec3(.42,.13,.03)*pow(s,5.),c,smoothstep(-.02,.13,v.y));gl_FragColor=vec4(c,1.);}` });
const sky = new Mesh(new THREE.SphereGeometry(1300, 32, 20), skyMat); sky.frustumCulled = false;
{ const s = new THREE.Scene(); s.add(sky); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, .02, 1, 1500).texture; scene.environmentIntensity = 1.25; pm.dispose(); } scene.add(sky);
const hemi = new THREE.HemisphereLight(0xb3a6ac, 0x5c5048, 1.5), sun = new THREE.DirectionalLight(0xffb888, 4.4), fill = new THREE.DirectionalLight(0xbdb2c0, 1.1); scene.add(hemi, sun, sun.target, fill, fill.target);
const LIGHT = new V3(.72, .62, -.42).normalize(); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 190 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;

/* Weather and light follow the danger stage; the Hollow has neither. */
const FOGS = [[.42, .333, .315], [.4, .3, .27], [.4, .25, .2], [.36, .185, .14], [.3, .115, .09]].map(c => new Color(...c)); let skySt = 0;
function stepSky(dt) {
  if (G.place === 'hollow') { FOG.setRGB(.035, .032, .034); scene.fog.density = .012; sun.intensity = 1.5; sun.color.setHex(0xbfdbe6); fill.intensity = .75; hemi.intensity = .6; scene.environmentIntensity = .42; sky.visible = false; scene.background = FOG; return; } sky.visible = true; sun.color.setHex(0xffb888); scene.background = null; skySt = damp(skySt, clamp(G.threat, 0, 4.5), .5, dt); const i = Math.min(3, Math.floor(skySt)), pulse = G.threat >= 4 ? .5 + .5 * Math.sin(G.t * 1.6) : 0; FOG.copy(FOGS[i]).lerp(FOGS[i + 1], clamp(skySt - i)).multiplyScalar(.48); skyMat.uniforms.st.value = skySt / 4; scene.fog.density = .0048 + .0006 * skySt + .021 * G.storm; sun.intensity = lerp(4.4, 2.5, skySt / 4) * (1 - .55 * G.storm); hemi.intensity = lerp(1.5, 1.1, skySt / 4) + pulse * .25; fill.intensity = 1.1; scene.environmentIntensity = 1.25 - .1 * skySt;
  if (G.storm > .12 && !settings.calm || G.storm > .3) { const n = dt * 26 * G.storm, wx = 15, wz = 6; for (let k = 0; k < n || Math.random() < n - k; k++) { if (k > 3) break; const a = mr(TAU), d = mr(5, 22); smoke.spawn(P.x + Math.cos(a) * d - 8, P.y + mr(.5, 6), P.z + Math.sin(a) * d - 3, wx * mr(.7, 1.3), mr(-.5, 1), wz * mr(.6, 1.4), FOG.r * 1.5, FOG.g * 1.5, FOG.b * 1.5, .16, mr(2, 4.5), mr(1.2, 2.2), 1.4); } }
}
