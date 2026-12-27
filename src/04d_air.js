/* ---------- 4d. Air and light, for every material at once ----------
   Three things a standard renderer leaves out, added to its own building blocks so that everything drawn has them:
   the haze has the colour of the sky behind it, is thick in the low places and glows toward the sun; the sun's shadows reach the horizon
   (close by the sharp map, then a wide one, then the shadow of the land itself); and light from the sky only comes where there is sky above.
   The numbers live in AIR, one copy shared by all; 07c_light.js draws the maps, stepSky sets the colours. ---------- */
const DAWN = new V3(.42, .1, -.9).normalize(), SUN = DAWN.clone(), MOON = new V3(-.6, .5, .62).normalize(); /* where the sun comes up never changes: the world is built round it. Where it is now, and the moon, move (04da) */
/* The light comes from where the sun stands, only higher, so that its shadows fall the way the eye expects and still leave the ground lit. */
const LIGHT = (() => { const e = .6, l = Math.hypot(SUN.x, SUN.z); return new V3(SUN.x / l * Math.cos(e), Math.sin(e), SUN.z / l * Math.cos(e)); })();
const shared = v => { v.clone = () => v; if (v.isTexture) v.isRenderTargetTexture = false; return v; }; // three hands each material a copy of its numbers; these hand out themselves
const blankT = (fmt, type, a) => { const t = new THREE.DataTexture(a, 1, 1, fmt, type); t.needsUpdate = true; return t; };
const AIR = { mo: shared(new THREE.Vector4(45, 72, 95, 140)), gr: shared(new THREE.Vector4(50, 79, 190, 232)), key: .1, dust: .1, moon: .16, k: { sun: 1.6, hemi: 1.5, fill: .36, env: 1.45 }, glow: .012, hz: shared(new THREE.Vector4()), gl: shared(new THREE.Vector4(0, 0, 0, 1 / 26)), lo: shared(new THREE.Vector4()), hi: shared(new THREE.Vector4()), g2: shared(new THREE.Vector4()), sd: shared(new THREE.Vector4(SUN.x, SUN.y, SUN.z, 0)), // haze, its glow (w: one over its depth), sky low (w: where it lies), sky higher, glow above, sun (w: how much of the roofs counts)
  fm: shared(new THREE.Matrix4()), tp: shared(new THREE.Vector4(0, 0, 1 / 128, 0)), ls: shared(new THREE.Vector4(1 / 1804, .5, 0, 0)), wt: shared(new THREE.Vector4()), lp: shared(new THREE.Vector4()), ld: shared(new THREE.Vector4(0, 0, -1, 0)), lm: shared(new THREE.Matrix4()) }; // (wt: how wet it is, how much stands in puddles, how hard it rains, time; lp: his lamp, where and how bright; ld: which way it points, does it throw shadows; lm: the matrix of those)
  // the wide shadow's matrix; the map from above: middle, one over its size, height it counts from; the land's shadow: scale, offset, on, wide shadow on
const farRT = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); farRT.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); farRT.depthTexture.compareFunction = THREE.LessEqualCompare; farRT.depthTexture.minFilter = farRT.depthTexture.magFilter = THREE.LinearFilter;
const FLT = renderer.extensions.has('OES_texture_float_linear') ? THREE.FloatType : THREE.HalfFloatType, topRT = [512, 256, 256].map(n => new THREE.WebGLRenderTarget(n, n, { type: FLT, depthBuffer: n > 256, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
const LSN = 451, landS = new THREE.DataTexture(new Uint16Array(LSN * LSN), LSN, LSN, THREE.RedFormat, THREE.HalfFloatType); landS.magFilter = landS.minFilter = THREE.LinearFilter;
const lampRT = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); lampRT.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); lampRT.depthTexture.compareFunction = THREE.LessEqualCompare; lampRT.depthTexture.minFilter = lampRT.depthTexture.magFilter = THREE.LinearFilter; // what his lamp sees
for (const t of [farRT, topRT[2], lampRT]) renderer.initRenderTarget(t); renderer.setRenderTarget(null); for (const t of [farRT.depthTexture, topRT[2].texture, landS, lampRT.depthTexture]) shared(t);
/* How his lamp falls on a spot: a bright middle and a wide, faint edge. For shaders of their own (rain, ash, smoke, water). */
const LAMPC = '(smoothstep(.55,.88,c)*.17+smoothstep(.8,.955,c)*.33+smoothstep(.93,.988,c)*.5)/(1.+d*.04+d*d*.0045)', LAMPG = 'uniform vec4 lp,ld;vec3 lampAt(vec3 p){if(lp.w<.01)return vec3(0.);vec3 l=p-lp.xyz;float d=length(l),c=dot(l/d,ld.xyz);return vec3(1.,.8,.52)*lp.w*' + LAMPC + ';}', LAMPU = { lp: { value: AIR.lp }, ld: { value: AIR.ld } };
{ const U = { airHz: { value: AIR.hz }, airGl: { value: AIR.gl }, airLo: { value: AIR.lo }, airHi: { value: AIR.hi }, airG2: { value: AIR.g2 }, airSd: { value: AIR.sd }, airGr: { value: AIR.gr }, airMo: { value: AIR.mo } }, L = { airFm: { value: AIR.fm }, airTp: { value: AIR.tp }, airLs: { value: AIR.ls }, airWt: { value: AIR.wt }, airLp: { value: AIR.lp }, airLd: { value: AIR.ld }, airLm: { value: AIR.lm }, airLampT: { value: lampRT.depthTexture }, airFarT: { value: farRT.depthTexture }, airTopT: { value: topRT[2].texture }, airLandT: { value: landS } };
  for (const k of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'matcap', 'points', 'sprite', 'dashed']) Object.assign(THREE.ShaderLib[k].uniforms, U, ['lambert', 'phong', 'standard', 'physical', 'toon'].includes(k) ? L : {});
  const C = THREE.ShaderChunk, sw = (k, a, b) => { if (!C[k].includes(a)) throw new Error('chunk ' + k); C[k] = C[k].replace(a, b); };
  /* Nothing jumps into sight: what stands in rows grows out of the ground with the distance. GROWS 1: small things, gone where the squares stop having them. GROWS 2: what comes with the ground, far off in the haze. */
  C.fog_pars_vertex = 'uniform vec4 airGr, airMo;\n#ifdef USE_FOG\n\tvarying vec3 vAirW;\n#endif'; C.begin_vertex += '\n#if defined( USE_INSTANCING ) && defined( GROWS )\n\t{ float gd = distance( ( modelMatrix * vec4( instanceMatrix[ 3 ].xyz, 1. ) ).xz, cameraPosition.xz ); transformed *= GROWS == 1 ? smoothstep( airGr.y, airGr.x, gd ) : smoothstep( airGr.w, airGr.z, gd ); }\n#endif'; C.fog_vertex = '#ifdef USE_FOG\n\tvAirW = ( vec4( mvPosition.xyz, 0. ) * viewMatrix ).xyz;\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor; uniform float fogDensity; varying vec3 vAirW; uniform vec4 airHz, airGl, airLo, airHi, airG2, airSd;
    vec3 airCol( vec3 v ) { float y = max( v.y, 0. ), s = max( dot( normalize( vec3( v.x, v.y * airG2.w, v.z ) ), airSd.xyz ), 0. ), s2 = s * s, s5 = s2 * s2 * s;
      return mix( airHz.rgb + airGl.rgb * s5, mix( airLo.rgb, airHi.rgb, smoothstep( 0., .2, y ) ) + airG2.rgb * s5 * s2 * exp( - max( y - airSd.y * .8, 0. ) * 3. ), smoothstep( - .02 + .12 * airHz.w, .13 + .75 * airHz.w, v.y ) ); }
    float airFog( vec3 w ) { float l = length( w ), a = ( cameraPosition.y - airLo.w ) * airGl.w, b = a + w.y * airGl.w, t = abs( b - a ) < .02 ? exp( - a ) : ( exp( - a ) - exp( - b ) ) / ( b - a ), q = fogDensity * l * clamp( t, .45, 1.5 ); return 1. - exp( - q * q ); }
  #endif`;
  C.fog_fragment = '#ifdef USE_FOG\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, airCol( normalize( vAirW ) ), airFog( vAirW ) );\n#endif';
  C.shadowmap_pars_fragment += `
  #if defined( USE_FOG )
    uniform highp sampler2D airTopT; uniform vec4 airTp, airWt, airLp, airLd; uniform highp sampler2DShadow airLampT; uniform mat4 airLm;
    /* His lamp: how much of it gets here, and from where. */
    float airLamp( vec3 w, vec3 n, out vec3 l ) { l = w - airLp.xyz; float d = length( l ), c = dot( l /= d, airLd.xyz ), s = airLp.w * ${LAMPC} * ( 1. - smoothstep( 40., 58., d ) );
      if ( s > .001 && airLd.w > .5 ) { vec4 q = airLm * vec4( w + n * ( .03 + d * .007 ), 1. ); q.xyz /= q.w; float z = q.z - .00012; vec2 t = 1.15 / vec2( textureSize( airLampT, 0 ) ), e = abs( q.xy - .5 ); s *= mix( 1., ( 2. * texture( airLampT, vec3( q.xy, z ) ) + texture( airLampT, vec3( q.xy + t, z ) ) + texture( airLampT, vec3( q.xy - t, z ) ) + texture( airLampT, vec3( q.x + t.x, q.y - t.y, z ) ) + texture( airLampT, vec3( q.x - t.x, q.y + t.y, z ) ) ) / 6., 1. - smoothstep( .46, .5, max( e.x, e.y ) ) ); }
      return s; }
    /* How much of the sky is over a spot: the heights round it, close by and further, against its own. */
    float airOpen( vec3 w ) { vec2 u = ( w.xz - airTp.xy ) * vec2( airTp.z, - airTp.z ) + .5, e = abs( u - .5 ); float f = smoothstep( .5, .44, max( e.x, e.y ) ) * airSd.w; if ( f <= 0. ) return 1.;
      vec4 m = texture2D( airTopT, u ); float h = w.y - airTp.w + .25; vec2 d = max( m.xz - h, 0. ), v = max( m.yw - m.xz * m.xz, .02 ), p = v / ( v + d * d ); return mix( 1., min( p.y, .35 + .65 * p.x ), f ); }
    /* In the Hollow there is no sky. What every small lamp gives is worked out beforehand (11cb) on a grid of places: for each colour how much comes, and from where. airTopT holds that instead. */
    vec3 airFrom, airFc; vec3 airVol( vec3 w, vec3 n ) { vec3 p = ( w - vec3( 2981., -1.2, 2969. ) ) / vec3( 1.1875, 1.42, 1.15625 ), E = vec3( 0. ); p.x = clamp( p.x, .5, 31.5 ); p.z = clamp( p.z, .5, 63.5 ); float y = clamp( p.y - .5, 0., 8.999 ), k = floor( y ); airFrom = airFc = vec3( 0. );
      for ( int i = 0; i < 3; i ++ ) { float t = float( i ) * 10. + k; vec4 a = texture2D( airTopT, vec2( mod( t, 8. ) * 32. + p.x, floor( t / 8. ) * 64. + p.z ) / 256. ); t += 1.; a = mix( a, texture2D( airTopT, vec2( mod( t, 8. ) * 32. + p.x, floor( t / 8. ) * 64. + p.z ) / 256. ), y - k );
        float l = length( a.yzw ), r = min( l / max( a.x, 1e-5 ), .96 ), q = .5 + .5 * dot( a.yzw, n ) / max( l, 1e-6 ), e = 1. + 2. * r, g = ( 1. - r ) / ( 1. + r ); E[ i ] = a.x * ( g + ( 1. - g ) * ( e + 1. ) * pow( q, e ) ); airFrom += a.yzw; airFc[ i ] = l * 4.; }
      float f = smoothstep( 3043., 3038., w.z ) * max( smoothstep( 3019.2, 3016.6, w.x ), step( w.z, 3023. ) ); airFrom *= f; airFc *= f; return mix( vec3( .012, .0105, .009 ), E, f ); /* in the tunnels there is only what the cart brings */ }
    /* Daylight comes down the old shaft and nowhere else: how much of it a spot could get. */
    float airBeam( vec3 w ) { return smoothstep( 4.3, 1.1, length( w.xz - vec2( 3000., 2990.6 ) - vec2( .36, -.34 ) * w.y ) ); }
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      uniform highp sampler2DShadow airFarT; uniform highp sampler2D airLandT; uniform mat4 airFm; uniform vec4 airLs;
      float airShade( float s, vec2 near ) { if ( airSd.w < 0. ) return s * airBeam( cameraPosition + vAirW ); vec2 e = abs( near - .5 ) * 2.; float f = smoothstep( .84, .97, max( e.x, e.y ) ); if ( f <= 0. ) return s; vec3 w = cameraPosition + vAirW; float q = 1.;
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
  sw('lights_fragment_begin', 'IncidentLight directLight;', `#ifdef USE_FOG
	vec3 airP = cameraPosition + vAirW, airN = inverseTransformDirection( normal, viewMatrix ), airV = vec3( 0. ); float airO = airOpen( airP + airN * .9 ), airK = .16 + .84 * airO; if ( airSd.w < 0. ) { airV = airVol( airP + airN * .25, airN ); airK = min( dot( airV, vec3( .3, .59, .11 ) ) * .8 + .015, 1.3 ); }
	#ifdef STANDARD
		float airQ = airWt.x < .004 ? 0. : airWt.x * smoothstep( .3, .8, airO ) * ( .45 + .55 * smoothstep( - .4, .6, airN.y ) ); /* rained on: darker, and it shines */
		if ( airQ > 0. ) { float r = material.roughness, k = smoothstep( .5, .88, r ); material.diffuseColor *= 1. - mix( .14, .46, k ) * airQ; material.roughness = max( r * mix( 1., mix( .42, .72, k ), airQ ), .05 ); material.specularColor += .07 * airQ * ( 1. - smoothstep( .06, .3, r ) ); } /* sand drinks it, metal and puddles do not */
	#endif
#else
	float airO = 1., airK = 1.; vec3 airV = vec3( 0. );
#endif
` + 'IncidentLight directLight;');
  sw('lights_fragment_begin', 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\t#endif',
    'float airS = ( directLight.visible && receiveShadow ) ? ' + (SOFTN ? 'airSoft( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, vDirectionalShadowCoord[ i ] )' : 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )') + ' : 1.0;\n\t\t#ifdef USE_FOG\n\t\tif ( receiveShadow || airSd.w < 0. ) airS = airShade( airS, vDirectionalShadowCoord[ i ].xy );\n\t\t#endif\n\t\tdirectLight.color *= airS;\n\t\t#else\n\t\tdirectLight.color *= airK;\n\t\t#endif');
  sw('lights_fragment_begin', '#if defined( RE_IndirectDiffuse )', '#if defined( USE_FOG ) && defined( RE_Direct )\n\t#ifdef STANDARD\n\tif ( airSd.w < 0. && dot( airFrom, airFrom ) > 1e-6 ) { vec3 d = reflectedLight.directDiffuse; directLight.direction = normalize( ( viewMatrix * vec4( airFrom, 0. ) ).xyz ); directLight.color = airFc; directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); reflectedLight.directDiffuse = d; }\n\t#endif\n\tif ( airLp.w > .002 ) { vec3 l; float s = airLamp( airP, airN, l ); if ( s > .0004 ) { directLight.direction = normalize( ( viewMatrix * vec4( - l, 0. ) ).xyz ); directLight.color = vec3( 1., .8, .52 ) * s; directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }\n#endif\n#if defined( RE_IndirectDiffuse )');
  sw('lights_fragment_begin', '#if defined( RE_IndirectSpecular )', '#if defined( RE_IndirectDiffuse )\n\tirradiance = irradiance * airK + airV;\n#endif\n#if defined( RE_IndirectSpecular )');
  C.lights_fragment_maps += '\n#if defined( RE_IndirectDiffuse ) && defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )\n\tiblIrradiance *= airK;\n#endif\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n\tradiance *= airK;\n#endif'; }
