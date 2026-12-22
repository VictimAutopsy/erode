/* ---------- 8. Post: bloom, aberration, tunnel vision, glitch bands, grade ---------- */
const post = (() => {
  const cs = new THREE.Scene(), cc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new Mesh(tri); q.frustumCulled = false; cs.add(q);
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), main = rt({ depthBuffer: true, samples: 4 }), a = rt(), b = rt(), c = rt(), d = rt();
  const vs = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', mk = (fs, un) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false });
  const bright = mk('uniform sampler2D s;uniform vec2 px;varying vec2 u;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))*2.-1.;c+=min(texture2D(s,u+o*px).rgb,vec3(8.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.7,l),1.);}', { s: { value: null }, px: { value: new THREE.Vector2() } });
  const blur = mk('uniform sampler2D s;uniform vec2 px;varying vec2 u;void main(){vec3 c=texture2D(s,u).rgb*.227;c+=(texture2D(s,u+px*1.385).rgb+texture2D(s,u-px*1.385).rgb)*.316;c+=(texture2D(s,u+px*3.23).rgb+texture2D(s,u-px*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { s: { value: null }, px: { value: new THREE.Vector2() } });
  const fin = mk(`uniform sampler2D s,b1,b2;uniform float t,optic,flash,fl,asp,heat;varying vec2 u;float h(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 p=u,c=u-.5;float r=dot(c,c);float tk=floor(t*9.);float row=floor(u.y*110.);
      float band=step(1.-.075*optic-flash*.12,h(vec2(floor(u.y*26.),tk)))*step(.25,h(vec2(row,tk)));float side=smoothstep(.62-optic*.35,1.,u.x+flash);p.x+=band*side*(h(vec2(row,tk+3.))-.5)*.07;
      p=.5+(p-.5)*(1.+optic*.05*(r-.15));float ca=(.0016+optic*.013+flash*.009)*(.25+r*2.6);vec2 o=normalize(c+1e-5)*ca;
      vec3 k=vec3(texture2D(s,p+o).r,texture2D(s,p).g,texture2D(s,p-o).b);k+=texture2D(b1,p).rgb*.5+texture2D(b2,p).rgb*.55;
      k+=band*side*vec3(.1,.22,.2)*h(vec2(floor(u.x*220.),row+tk))*(optic+flash*.35);
      k*=1.42;k=aces(k);float g=dot(k,vec3(.3,.59,.11));k=mix(k,mix(vec3(.05,.03,.16),mix(vec3(.55,.12,.4),vec3(1.,.8,.35),smoothstep(.35,.9,g)),smoothstep(.02,.4,g)),heat*.72);k=mix(vec3(g),k,1.-.5*optic);k=pow(max(k,0.),vec3(1.05,1.06,1.05));
      float d=length(c*vec2(mix(1.,asp,.35),1.));k*=1.-smoothstep(mix(.42,.2,optic),mix(1.02,.62,optic),d)*mix(.72,.985,optic);
      k*=1.-fl*.32;k=pow(max(k,0.),vec3(1./2.2));k+=(h(u*vec2(913.,517.)+fract(t))-.5)*(.03+.05*optic+flash*.18);gl_FragColor=vec4(k,1.);}`, { s: { value: main.texture }, b1: { value: b.texture }, b2: { value: d.texture }, t: { value: 0 }, optic: { value: 0 }, flash: { value: 0 }, fl: { value: 0 }, asp: { value: 1 }, heat: { value: 0 } });
  const go = (m, tgt, src, x, y) => { if (src) { m.uniforms.s.value = src.texture; m.uniforms.px.value.set(x, y); } q.material = m; renderer.setRenderTarget(tgt); renderer.render(cs, cc); };
  return { u: fin.uniforms, size(w, h) { main.setSize(w, h); const W = Math.max(2, w >> 2), H = Math.max(2, h >> 2); a.setSize(W, H); b.setSize(W, H); c.setSize(W >> 2 || 1, H >> 2 || 1); d.setSize(W >> 2 || 1, H >> 2 || 1); },
    render() { renderer.info.reset(); renderer.shadowMap.autoUpdate = scaleQ > .8 || !!(shTick ^= 1); renderer.setRenderTarget(main); renderer.render(scene, camera); renderer.shadowMap.autoUpdate = false; go(bright, a, main, 1 / main.width, 1 / main.height); go(blur, b, a, 1 / a.width, 0); go(blur, a, b, 0, 1 / a.height); go(blur, b, a, 1.6 / a.width, 0); go(blur, c, b, 1 / c.width, 0); go(blur, d, c, 0, 1 / c.height); go(blur, c, d, 2 / c.width, 0); go(blur, d, c, 0, 2 / c.height); go(fin, null); renderer.shadowMap.autoUpdate = true; } };
})();
let scaleQ = 1, shTick = 0; const baseDpr = Math.min(devicePixelRatio || 1, 1.6);
function resize() { const w = innerWidth, h = innerHeight, pr = baseDpr * scaleQ; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.size(Math.max(2, Math.floor(w * pr)), Math.max(2, Math.floor(h * pr))); camera.aspect = w / h; camera.updateProjectionMatrix(); post.u.asp.value = w / h; }
