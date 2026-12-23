/* ---------- 4d. Air and light, for every material at once ----------
   Three things a standard renderer leaves out, added to its own building blocks so that everything drawn has them:
   the haze has the colour of the sky behind it, is thick in the low places and glows toward the sun; the sun's shadows reach the horizon
   (close by the sharp map, then a wide one, then the shadow of the land itself); and light from the sky only comes where there is sky above.
   The numbers live in AIR, one copy shared by all; 07c_light.js draws the maps, stepSky sets the colours. ---------- */
const SUN = new V3(.42, .1, -.9).normalize(), MOON = new V3(-.6, .5, .62).normalize();
/* The light comes from where the sun stands, only higher, so that its shadows fall the way the eye expects and still leave the ground lit. */
const LIGHT = (() => { const e = .6, l = Math.hypot(SUN.x, SUN.z); return new V3(SUN.x / l * Math.cos(e), Math.sin(e), SUN.z / l * Math.cos(e)); })();
const shared = v => { v.clone = () => v; if (v.isTexture) v.isRenderTargetTexture = false; return v; }; // three hands each material a copy of its numbers; these hand out themselves
const blankT = (fmt, type, a) => { const t = new THREE.DataTexture(a, 1, 1, fmt, type); t.needsUpdate = true; return t; };
const AIR = { key: .1, dust: .1, k: { sun: 1.6, hemi: 1.5, fill: .36, env: 1.45 }, glow: .012, hz: shared(new THREE.Vector4()), gl: shared(new THREE.Vector4(0, 0, 0, 1 / 26)), lo: shared(new THREE.Vector4()), hi: shared(new THREE.Vector4()), g2: shared(new THREE.Vector4()), sd: shared(new THREE.Vector4(SUN.x, SUN.y, SUN.z, 0)), // haze, its glow (w: one over its depth), sky low (w: where it lies), sky higher, glow above, sun (w: how much of the roofs counts)
  fm: shared(new THREE.Matrix4()), tp: shared(new THREE.Vector4(0, 0, 1 / 128, 0)), ls: shared(new THREE.Vector4(1 / 1804, .5, 0, 0)) }; // the wide shadow's matrix; the map from above: middle, one over its size, height it counts from; the land's shadow: scale, offset, on, wide shadow on
const farRT = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); farRT.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); farRT.depthTexture.compareFunction = THREE.LessEqualCompare; farRT.depthTexture.minFilter = farRT.depthTexture.magFilter = THREE.LinearFilter;
const FLT = renderer.extensions.has('OES_texture_float_linear') ? THREE.FloatType : THREE.HalfFloatType, topRT = [512, 256, 256].map(n => new THREE.WebGLRenderTarget(n, n, { type: FLT, depthBuffer: n > 256, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
const LSN = 451, landS = new THREE.DataTexture(new Uint16Array(LSN * LSN), LSN, LSN, THREE.RedFormat, THREE.HalfFloatType); landS.magFilter = landS.minFilter = THREE.LinearFilter;
for (const t of [farRT, topRT[2]]) renderer.initRenderTarget(t); renderer.setRenderTarget(null); for (const t of [farRT.depthTexture, topRT[2].texture, landS]) shared(t);
{ const U = { airHz: { value: AIR.hz }, airGl: { value: AIR.gl }, airLo: { value: AIR.lo }, airHi: { value: AIR.hi }, airG2: { value: AIR.g2 }, airSd: { value: AIR.sd } }, L = { airFm: { value: AIR.fm }, airTp: { value: AIR.tp }, airLs: { value: AIR.ls }, airFarT: { value: farRT.depthTexture }, airTopT: { value: topRT[2].texture }, airLandT: { value: landS } };
  for (const k of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'matcap', 'points', 'sprite', 'dashed']) Object.assign(THREE.ShaderLib[k].uniforms, U, ['lambert', 'phong', 'standard', 'physical', 'toon'].includes(k) ? L : {});
  const C = THREE.ShaderChunk, sw = (k, a, b) => { if (!C[k].includes(a)) throw new Error('chunk ' + k); C[k] = C[k].replace(a, b); };
  C.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying vec3 vAirW;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\n\tvAirW = ( vec4( mvPosition.xyz, 0. ) * viewMatrix ).xyz;\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor; uniform float fogDensity; varying vec3 vAirW; uniform vec4 airHz, airGl, airLo, airHi, airG2, airSd;
    vec3 airCol( vec3 v ) { float y = max( v.y, 0. ), s = max( dot( normalize( vec3( v.x, v.y * .6, v.z ) ), airSd.xyz ), 0. ), s2 = s * s, s5 = s2 * s2 * s;
      return mix( airHz.rgb + airGl.rgb * s5, mix( airLo.rgb, airHi.rgb, smoothstep( 0., .2, y ) ) + airG2.rgb * s5 * s2 * exp( - y * 3. ), smoothstep( - .02, .13, v.y ) ); }
    float airFog( vec3 w ) { float l = length( w ), a = ( cameraPosition.y - airLo.w ) * airGl.w, b = a + w.y * airGl.w, t = abs( b - a ) < .02 ? exp( - a ) : ( exp( - a ) - exp( - b ) ) / ( b - a ), q = fogDensity * l * clamp( t, .45, 1.5 ); return 1. - exp( - q * q ); }
  #endif`;
  C.fog_fragment = '#ifdef USE_FOG\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, airCol( normalize( vAirW ) ), airFog( vAirW ) );\n#endif';
  C.shadowmap_pars_fragment += `
  #if defined( USE_FOG )
    uniform highp sampler2D airTopT; uniform vec4 airTp;
    /* How much of the sky is over a spot: the heights round it, close by and further, against its own. */
    float airOpen( vec3 w ) { vec2 u = ( w.xz - airTp.xy ) * vec2( airTp.z, - airTp.z ) + .5, e = abs( u - .5 ); float f = smoothstep( .5, .44, max( e.x, e.y ) ) * airSd.w; if ( f <= 0. ) return 1.;
      vec4 m = texture2D( airTopT, u ); float h = w.y - airTp.w + .25; vec2 d = max( m.xz - h, 0. ), v = max( m.yw - m.xz * m.xz, .02 ), p = v / ( v + d * d ); return mix( 1., min( p.y, .35 + .65 * p.x ), f ); }
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      uniform highp sampler2DShadow airFarT; uniform highp sampler2D airLandT; uniform mat4 airFm; uniform vec4 airLs;
      float airShade( float s, vec2 near ) { vec2 e = abs( near - .5 ) * 2.; float f = smoothstep( .84, .97, max( e.x, e.y ) ); if ( f <= 0. ) return s; vec3 w = cameraPosition + vAirW; float q = 1.;
        if ( airLs.z > .5 ) { float h = texture2D( airLandT, w.xz * airLs.x + airLs.y ).r; q = smoothstep( h - 2.6, h + 1.4, w.y ); }
        if ( airLs.w > .5 ) { vec3 c = ( airFm * vec4( w, 1. ) ).xyz; vec2 g = abs( c.xy - .5 ) * 2.; float k = smoothstep( 1., .92, max( g.x, g.y ) ); if ( k > 0. ) { vec2 t = .75 / vec2( textureSize( airFarT, 0 ) ); float z = c.z - .0009; q = min( q, mix( 1., ( texture( airFarT, vec3( c.xy + t, z ) ) + texture( airFarT, vec3( c.xy - t, z ) ) + texture( airFarT, vec3( c.xy + vec2( t.x, - t.y ), z ) ) + texture( airFarT, vec3( c.xy + vec2( - t.x, t.y ), z ) ) ) * .25, k ) ); } }
        return mix( s, q, f ); }
    #endif
  #endif`;
  /* On the finest settings the edge of the sun's shadow is sharp where it starts and blurs with the distance to what throws it. */
  const SOFTN = Math.round(gfx().soft || 0); if (SOFTN) { C.shadowmap_pars_fragment += `
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    float airSoft( sampler2D m, vec2 sz, float bias, vec4 q ) {
      vec3 c = q.xyz / q.w, dx = dFdx( c ), dy = dFdy( c ); c.z += bias; vec2 e = abs( c.xy - .5 ); if ( max( e.x, e.y ) > .5 || c.z > 1. ) return 1.;
      float D = dx.x * dy.y - dx.y * dy.x; vec2 g = abs( D ) < 1e-12 ? vec2( 0. ) : clamp( vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / D, - 1.4, 1.4 );
      float j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2831853, d = 0., n = 0.;
      for ( int i = 0; i < ${Math.ceil(SOFTN * .6)}; i ++ ) { float a = float( i ) * 2.3999632 + j; vec2 o = vec2( cos( a ), sin( a ) ) * sqrt( ( float( i ) + .5 ) / ${Math.ceil(SOFTN * .6)}. ) * .012; float z = unpackRGBAToDepth( texture2D( m, c.xy + o ) ); if ( z < c.z + dot( o, g ) - .0006 ) { d += z; n += 1.; } }
      if ( n < .5 ) return 1.; float w = clamp( ( c.z - d / n ) * .11, 1.2 / sz.x, .012 ), s = 0.;
      for ( int i = 0; i < ${SOFTN}; i ++ ) { float a = float( i ) * 2.3999632 + j; vec2 o = vec2( cos( a ), sin( a ) ) * sqrt( ( float( i ) + .5 ) / ${SOFTN}. ) * w; s += step( c.z + dot( o, g ) - .0002, unpackRGBAToDepth( texture2D( m, c.xy + o ) ) ); }
      return s / ${SOFTN}.; }
  #endif`; }
  /* Lights: the sun gets the far shadows; whatever stands in for the sky is measured by how much of it is there. */
  sw('lights_fragment_begin', 'IncidentLight directLight;', '#ifdef USE_FOG\n\tfloat airO = airOpen( cameraPosition + vAirW + inverseTransformDirection( normal, viewMatrix ) * .9 );\n#else\n\tfloat airO = 1.;\n#endif\nfloat airK = .16 + .84 * airO;\nIncidentLight directLight;');
  sw('lights_fragment_begin', 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\t#endif',
    'float airS = ( directLight.visible && receiveShadow ) ? ' + (SOFTN ? 'airSoft( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, vDirectionalShadowCoord[ i ] )' : 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )') + ' : 1.0;\n\t\t#ifdef USE_FOG\n\t\tif ( receiveShadow ) airS = airShade( airS, vDirectionalShadowCoord[ i ].xy );\n\t\t#endif\n\t\tdirectLight.color *= airS;\n\t\t#else\n\t\tdirectLight.color *= airK;\n\t\t#endif');
  sw('lights_fragment_begin', '#if defined( RE_IndirectSpecular )', '#if defined( RE_IndirectDiffuse )\n\tirradiance *= airK;\n#endif\n#if defined( RE_IndirectSpecular )');
  C.lights_fragment_maps += '\n#if defined( RE_IndirectDiffuse ) && defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )\n\tiblIrradiance *= airK;\n#endif\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n\tradiance *= airK;\n#endif'; }
