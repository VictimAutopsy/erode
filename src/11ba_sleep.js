/* ---------- 11ba. What the sleepers and the glass round them look like ----------
   The shapes come from 01d; here is the paint. A face, a knitted jumper, a flowered dress are worked out for every dot on the screen, from the place that dot has on a body at rest.
   The water in a pod takes light away and gives some back, by how far one looks through it; the lamp in the lid does the rest. ---------- */
const podU = { t: { value: 0 } }, PODR = .7, PODT = 1.17; /* how wide the glass is inside, and half of how high */
/*<F*/
/* light in the water: lit(p): how much of the lamp gets to a height; wet(p, v): how far the look goes through water from p on, out toward the eye */
const PODG = `
  float podLit(float y){return .22+1.05*exp(-(1.-y)*1.9);}
  float podWay(vec3 q,vec3 v){float a=max(dot(v.xz,v.xz),1e-5),b=dot(q.xz,v.xz),c=dot(q.xz,q.xz)-${(PODR * PODR).toFixed(3)};float t=(-b+sqrt(max(b*b-a*c,0.)))/a;return clamp(t,0.,2.6);}
  vec3 podSink(vec3 hue,float d){return exp(-d*(1.3-hue)*vec3(.95,.8,.8));}
  float podNet(vec3 p,float t){vec2 u=p.xz*7.+p.y*vec2(1.6,-1.1);float a=ns(u+vec2(t*.35,-t*.22)),b=ns(u*1.27+vec2(-t*.27,t*.3)+9.);return pow(1.-min(1.,abs(a-b)*2.6),5.);}`;
const FOLKG = `uniform vec3 uC[8];uniform vec4 uP,uF,uG,uH;uniform float uT;varying vec4 a0,a1,vS,vI;varying vec3 vR,wP,wC;
  vec3 hueR(vec3 c,float a){vec3 k=vec3(.57735);float C=cos(a);return max(c*C+cross(k,c)*sin(a)+k*dot(k,c)*(1.-C),0.);}
  float sdL(vec2 p,vec2 a,vec2 b){vec2 g=p-a,h=b-a;return length(g-h*clamp(dot(g,h)/dot(h,h),0.,1.));}
  /* a face in heads (0 the middle, chin at -.5): x how high it stands, y lashes and nostrils, z lips, w brows */
  vec4 faceAt(vec3 p){float fr=smoothstep(.1,.2,p.z);if(fr<=0.)return vec4(0.);vec2 q=vec2(abs(p.x),p.y);float kid=uH.y,old=uG.w,fem=uG.z;vec4 o=vec4(0.);
    vec2 e=q-vec2(.137*uH.w,uG.x-.004);float u=e.x/.066,on=smoothstep(1.15,.9,abs(u)),ls=-.026*(1.-u*u)+.006*u;float L=e.y-ls;
    o.y=on*(smoothstep(.0085,.0015,abs(L+.001))+.7*smoothstep(.012,.0,abs(L+.009))*smoothstep(.35,.6,ns(vec2(q.x*330.+q.y*120.,3.)))*(.5+.5*fem));o.x-=.0045*on*exp(-L*L/.00005);
    float F=e.y-(.03*(1.-u*u*.75)+.004);o.x-=.004*on*exp(-F*F/.00006)*(1.-.4*kid);o.x-=old*.003*on*exp(-pow(e.y+.05+.012*u*u,2.)/.0001);
    float bt=clamp((q.x-.05*uH.w)/(.165*uH.w),0.,1.),by=uG.x+.078+.034*sin(bt*2.3)-.012*bt+.006*kid,bw=mix(.021,.007,bt)*(1.-.3*fem-.25*kid);float bh=ns(vec2(q.x*150.-q.y*190.,q.y*40.));o.w=smoothstep(bw,bw*.35,abs(q.y-by)+(bh-.5)*.008)*smoothstep(-.0,.06,(q.x-.042*uH.w)*4.)*smoothstep(.228*uH.w,.2*uH.w,q.x)*(.55+.45*bh);o.x+=o.w*.0012;
    float mw=.098-.018*kid-.006*fem,um=q.x/mw,mo=smoothstep(1.08,.86,um),mY=uG.y-.004*um*um+.003*cos(um*4.);float M=p.y-mY;o.x-=.005*mo*exp(-M*M/.00005);o.y=max(o.y,.4*mo*exp(-M*M/.00002));
    float up=.027*(1.-um*um)*(1.-.28*exp(-um*um/.02))*(1.+.18*fem)+.002,dn=.036*(1.-um*um*um*um)*(1.+.15*fem)*(1.-.25*um);float lip=smoothstep(-.004,.006,M>0.?up-M:dn+M)*mo;o.z=lip;o.x+=.0032*lip*(M>0.?sqrt(clamp(1.-M/up,0.,1.)):.4+.6*sin(clamp(-M/dn,0.,1.)*3.14));o.x-=.003*exp(-(q.x*q.x*30.+pow((p.y-uG.y-.052)*26.,2.)));
    vec3 n=vec3(q.x-.021,p.y-uH.z+.052,p.z-.352);o.y+=(.8-.35*kid)*smoothstep(1.,.35,length(n/vec3(.0135,.013,.024)));
    o.x-=(.0015+.006*old)*exp(-pow(sdL(q,vec2(.062,-.18),vec2(.125,-.315))/.011,2.));
    if(old>0.){float w=ns(vec2(p.x*6.,p.y*9.))*2.;o.x+=old*.0007*sin(p.y*105.+w*4.5+cos(p.x*9.)*1.8)*smoothstep(.1,.16,p.y)*smoothstep(.33,.26,p.y);o.x-=old*.0025*exp(-pow(sdL(q,vec2(.215,uG.x),vec2(.265,uG.x+.03))/.006,2.));o.x-=old*.0025*exp(-pow(sdL(q,vec2(.215,uG.x-.012),vec2(.262,uG.x-.03))/.006,2.));}
    return o*vec4(fr,fr,fr,fr);}
  /* cloth: x how high it stands, y how bright the yarn is, z how much of the second colour */
  vec3 clothAt(float k,vec3 q,float btn,float arm){float c=q.x+q.z*.85*sign(q.x+.0001),y=q.y;if(arm>.5&&abs(q.x)>.128*uF.w)c=.054*atan(q.z,abs(q.x)-.168*uF.w)+3.*sign(q.x);else if(arm<.5&&y<-.13*uF.w)c=.078*atan(abs(q.x)-.09*uF.w,q.z)+3.*sign(q.x);else c=.15*atan(q.x*.75,q.z);float w=ns(vec2(c*190.,y*90.)),f=ns(vec2(c*21.,y*19.));vec3 o=vec3(w*.0004,.84+.17*f+.12*w,0.);
    if(k<.5){}
    else if(k<1.5){float s=abs(fract(c*34.)-.5);o.z=.5*smoothstep(.36,.42,s);}
    else if(k<2.5){float u=fract(c/.054)-.5,v=y*96.,sv=sin(v),cv=cos(v);float br=max(smoothstep(.17,.09,abs(u-.11*sv))*(.62+.38*cv),smoothstep(.17,.09,abs(u+.11*sv))*(.62-.38*cv)),rib=.5+.5*sin(c*560.),st=.5+.5*sin(y*640.+abs(fract(c*89.)-.5)*7.);o.x+=br*.0042+rib*.0011*(1.-br)+st*.0006;o.y*=.7+.36*br+.1*st;}
    else if(k<3.5){o.x+=ns(vec2(c*140.,y*130.))*.0014;o.y*=.74+.45*ns(vec2(c*85.,y*80.));}
    else if(k<4.5){vec2 g=vec2(c,y)/.036;g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),p=fract(g)-.5-(vec2(hs(i),hs(i+7.))-.5)*.4;float a=atan(p.y,p.x)+hs(i+3.)*6.3,r=length(p);o.z=smoothstep(.04,-.04,r-.17-.035*cos(a*5.))*(1.-.7*smoothstep(.08,.04,r))*step(.25,hs(i+9.));}
    else if(k<5.5){o.x+=sin((c+y)*1500.)*.00025;o.y*=.8+.42*smoothstep(.25,.85,ns(vec2(c*7.,y*4.5)))+.06*sin((c+y)*1100.);}
    else if(k<6.5)o.z=smoothstep(.46,.5,abs(fract(y*15.)-.5)*2.);
    else if(k<7.5){vec2 g=smoothstep(.44,.52,abs(fract(vec2(c,y)*26.)-.5)*2.);o.z=(g.x+g.y)*.42;}
    else {vec2 g=abs(fract(vec2(c,y)*10.)-.5);o.z=.3*(smoothstep(.27,.29,g.x)+smoothstep(.27,.29,g.y));o.y*=1.-.35*max(smoothstep(.04,.03,g.x),smoothstep(.04,.03,g.y));}
    if(arm>.5)o.z*=smoothstep(.07,.12,length(vec2(abs(q.x)-.16*uF.w,(y-.425*uF.w)*.85)));
    if(btn>.5&&q.z>.03&&y>-.08){float x=btn>1.5?abs(q.x)-.045:q.x-.006;o.x-=.0016*smoothstep(.0035,.0,abs(q.x-.02));vec2 b=vec2(x,(fract(y/.088)-.5)*.088);float r=length(b);o.x+=.0028*smoothstep(.0088,.0066,r);o.z=mix(o.z,2.,smoothstep(.0092,.0078,r));}
    return o;}`;
function folkMat(o, M) {
  const m = new THREE.MeshStandardMaterial({ roughness: .62, side: THREE.DoubleSide }), has = n => o.wear.some(w => w[0] === n), U = { uT: podU.t, uC: { value: o.c.map(h => new THREE.Color(h || 0x777777)) }, uP: { value: new THREE.Vector4(...o.pat, has('shirt') || has('pyjamas') ? 1 : 0) }, uF: { value: new THREE.Vector4(M[12], M[13], M[14], M[17]) }, uG: { value: new THREE.Vector4(folkEye(o), folkLip(o), o.fem || 0, o.old || 0) }, uH: { value: new THREE.Vector4(o.stub || 0, o.kid || 0, -.165 + .03 * (o.kid || 0), o.wide || 1) }, uB: { value: new THREE.Vector2(has('cardigan') || has('waistcoat') ? 1 : has('coat') ? 2 : 0, o.beard || 0) } };
  m.customProgramCacheKey = () => 'folk'; m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 m0,m1,shd,rst,iA;uniform float uT;varying vec4 a0,a1,vS,vI;varying vec3 vR,wP,wC;`).replace('#include <begin_vertex>', `#include <begin_vertex>
      a0=m0;a1=m1;vS=shd;vR=rst.xyz;vI=iA;{float ph=iA.x*40.,t=uT;vec3 q=position;float fre=.006+.012*min(1.,dot(q.xz,q.xz)*5.+max(0.,-q.y)*.8);
      transformed+=vec3(sin(t*.55+ph+q.y*2.6),.4*sin(t*.42+ph*1.7+q.x*3.1),sin(t*.47+ph*.6+q.y*2.1+q.x*1.3))*fre;transformed.y+=.011*sin(t*.33+ph*2.);
      float h=shd.w*rst.y*rst.y;transformed+=vec3(sin(t*.8+ph+q.y*7.+q.x*5.),.5*sin(t*.6+q.x*9.+ph),cos(t*.7+ph*1.3+q.y*6.))*.03*h;float a=.06*sin(t*.13+ph*1.3),ca=cos(a),sa=sin(a);transformed.xz=mat2(ca,-sa,sa,ca)*transformed.xz;}
      #ifdef USE_INSTANCING
        wC=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;wP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #else
        wC=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;wP=(modelMatrix*vec4(transformed,1.)).xyz;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + PODG + FOLKG + `uniform vec2 uB;vec3 fAlb,fSkn,fHar;
      vec3 skinOf(float t){t*=3.;return t<1.?mix(vec3(.72,.5,.385),vec3(.56,.36,.25),t):t<2.?mix(vec3(.56,.36,.25),vec3(.35,.205,.13),t-1.):mix(vec3(.35,.205,.13),vec3(.17,.095,.06),t-2.);}
      vec3 hairOf(float t){return t<1.5?vec3(.012,.009,.008):t<2.5?vec3(.05,.028,.016):t<3.5?vec3(.13,.062,.028):t<4.5?vec3(.2,.07,.024):t<5.5?vec3(.42,.27,.12):vec3(.4,.38,.35);}
     float fSk,fHair,fEdge,fBmp;
      vec3 bmp(vec3 n,vec2 d){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,n),r2=cross(n,sx);float D=dot(sx,r1);vec3 g=sign(D)*(d.x*r1+d.y*r2);return normalize(abs(D)*n-g);}`)
    .replace('#include <color_fragment>', `
      vec3 R=vR*2.,rx=dFdx(R),ry=dFdy(R);vec2 dh=vec2(0.);fEdge=1.;fBmp=0.;fSkn=vI.y>.005?skinOf(min(vI.y,.999)):uC[0];fHar=vI.z>.5?hairOf(vI.z):uC[4];
      if(vS.w>.5){ /* a ribbon of hair: strands, fewer toward the end */
        float u=vR.x,v=vR.y,sd=vR.z*61.;float n=ns(vec2(u*9.+sd,v*1.6+sd*.7)),n2=ns(vec2(u*23.+sd*3.,v*2.6));if(n*.65+n2*.45<v*.82-.1+.35*smoothstep(.36,.5,abs(u-.5)))discard;fSk=0.;fHair=1.;fAlb=fHar*(.6+.75*n2)*(.75+.5*fract(sd));if(a1.w>.5)fAlb=uC[7];
      }else{
        vec4 A=a0,B=a1;float mx=max(max(max(A.x,A.y),max(A.z,A.w)),max(max(B.x,B.y),max(B.z,B.w)));int g=A.x==mx?0:A.y==mx?1:A.z==mx?2:A.w==mx?3:B.x==mx?4:B.y==mx?5:B.z==mx?6:7;
        float s2=0.;for(int i=0;i<8;i++){float v=i<4?A[i]:B[i-4];if(i!=g)s2=max(s2,v);}fEdge=smoothstep(0.,.16,mx-s2);fSk=g==0?1.:0.;fHair=g==4?1.:0.;fAlb=g==0?fSkn:g==4?fHar:uC[g];
        vec3 hp=(R-vec3(0.,uF.y,uF.z))/uF.x,hx=rx/uF.x,hy=ry/uF.x;
        if(g==0){ float mot=ns(R.xy*60.+R.z*40.);fAlb*=.9+.16*mot;fAlb=mix(fAlb,fAlb*vec3(1.12,.86,.82),.5*ns(R.xy*14.+R.z*11.));
          if(hp.y>-.62){vec4 f=faceAt(hp),fx=faceAt(hp+hx),fy=faceAt(hp+hy);dh=(vec2(fx.x,fy.x)-f.x)*uF.x;vec2 q=vec2(abs(hp.x),hp.y);float front=smoothstep(.05,.2,hp.z);
            float red=.34*exp(-dot(q-vec2(.165,-.15),q-vec2(.165,-.15))/.008)*front+.3*smoothstep(.3,.36,q.x)+.3*exp(-dot(hp-vec3(0.,uH.z,.4),hp-vec3(0.,uH.z,.4))/.004);fAlb*=mix(vec3(1.),vec3(1.1,.72,.68),red);
            fAlb*=mix(vec3(1.),vec3(.8,.7,.74),.45*exp(-dot((q-vec2(.137,uG.x-.0))*vec2(1.,1.5),(q-vec2(.137,uG.x-.0))*vec2(1.,1.5))/.0042)*front);
            fAlb=mix(fAlb,fAlb*vec3(.84,.52,.5),f.z*.8);float jaw=smoothstep(-.13,-.22,hp.y-.1*smoothstep(.1,.28,q.x))*smoothstep(-.6,-.46,hp.y)*(1.-f.z);fAlb=mix(fAlb,mix(fAlb*.6,fHar,.4),jaw*uH.x*(.4+.6*ns(hp.xy*190.)));
            fAlb=mix(fAlb,mix(fHar,fAlb,.18)*.75,clamp(f.w,0.,1.)*(uG.w>.5?.55:.9));fAlb=mix(fAlb,vec3(.012,.006,.005),clamp(f.y,0.,1.)*.86);}
        }else if(g==4){vec2 c=hp.y>-.2||uB.y<.5?vec2(atan(hp.x,hp.z+.12)*13.,length(hp-vec3(0.,.35,-.25))*5.):vec2(hp.x*46.,hp.y*7.);float n=ns(vec2(c.x*2.3+ns(c*.7)*1.6,c.y)),n2=ns(vec2(c.x*6.,c.y*1.7+4.));fAlb*=.5+.6*n+.4*n2;vec2 cx=dFdx(c),cy=dFdy(c);dh=vec2(ns(vec2((c.x+cx.x)*2.3+ns((c+cx)*.7)*1.6,c.y+cx.y)),ns(vec2((c.x+cy.x)*2.3+ns((c+cy)*.7)*1.6,c.y+cy.y)))-n;dh*=.0035;}
        else if(g<4){float k=g==1?uP.x:g==2?uP.y:uP.z,bt=g==1?uP.w:g==3?uB.x:0.;float am=g==2?0.:1.;vec3 c=clothAt(k,R,bt,am),cx=clothAt(k,R+rx,bt,am),cy=clothAt(k,R+ry,bt,am);dh=vec2(cx.x-c.x,cy.x-c.x);float fade=smoothstep(.02,.004,length(rx)+length(ry));dh*=fade;fAlb=hueR(fAlb,vI.w*(g==3?1.:g==1?.7:.25))*mix(1.,c.y,.35+.65*fade);vec3 alt=dot(fAlb,vec3(.4,.5,.1))<.16?vec3(.42,.39,.32):fAlb*.3;fAlb=c.z>1.?mix(fAlb,vec3(.2,.16,.1),c.z-1.):mix(fAlb,alt,c.z);}
        else if(g==5)fAlb*=.7+.6*ns(R.xy*40.+R.z*30.);
      }
      fAlb*=mix(.45,1.,fEdge);diffuseColor.rgb=fAlb*mix(.4,1.,vS.x);`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(dot(dh,dh)>0.)normal=bmp(normal,clamp(dh,-.004,.004)*faceDirection);')
    .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      {vec3 L=vColor,n=(vec4(normal,0.)*viewMatrix).xyz,V=normalize(cameraPosition-wP),q=wP-wC;float mxL=max(max(L.r,L.g),max(L.b,.001)),y=clamp(q.y/${(2 * PODT).toFixed(2)}+.5,0.,1.),lt=podLit(y),net=podNet(wP,uT),ao=vS.x,nv=abs(dot(n,V));vec3 hue=L/mxL;
      float top=pow(max(n.y*.55+.45,0.),1.35)*vS.y*(.72+.75*net),fill=ao*(.3+.16*n.y),base=max(.35-n.y*.65,0.)*exp(-y*3.4)*.7*ao,rim=pow(1.-nv,2.6)*(.2+.8*ao)*.55;
      vec3 warm=mix(L,vec3(mxL),.38);vec3 c=fAlb*(warm*(top*lt*1.5+fill*(.35+lt*.6)+base*.8)+L*rim*(.4+lt*.6));
      if(fSk>.5){float thin=1.-vS.z;c+=fAlb*vec3(1.25,.32,.18)*mxL*(thin*.5*lt+.1*pow(max(.5-.5*n.y,0.),2.)*ao*lt);}
      vec3 H=normalize(V+vec3(0.,1.15,0.));float sp=max(dot(n,H),0.);c+=warm*vS.y*lt*ao*(fSk>.5?.3*pow(sp,34.)+.05*pow(sp,7.):fHair>.5?.1*pow(sp,12.):.035*pow(sp,5.));
      float d=podWay(q,V);gl_FragColor.rgb=(gl_FragColor.rgb*.55+c)*podSink(hue,d)+L*(1.-exp(-d*.55))*(.07+.2*lt*lt);}`); };
  return m;
}
/* The wall behind them, seen from within through the water, and the glass in front. Off: iced over and dark. */
const podBack = () => new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: podU.t }, vertexShader: 'attribute vec4 iA;varying vec3 w,c,L;varying vec4 I;void main(){I=iA;L=instanceColor;c=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `uniform float t;varying vec3 w,c,L;varying vec4 I;${NOISE}${PODG}
  void main(){vec3 q=w-c,V=normalize(cameraPosition-w);float mxL=max(max(L.r,L.g),max(L.b,.001)),y=clamp(q.y/${(2 * PODT).toFixed(2)}+.5,0.,1.),lt=podLit(y),d=podWay(q*.995,V),a=atan(q.x,q.z);vec3 hue=L/mxL;
    float rib=abs(fract(a*3.8197)-.5),seam=smoothstep(.47,.5,rib),bev=smoothstep(.40,.47,rib)-seam;float gr=ns(vec2(a*30.,q.y*14.)+I.x*9.);vec3 al=vec3(.2,.21,.2)*(.65+.5*gr);al*=1.-.75*seam+.5*bev;float ho=smoothstep(.02,.0,abs(abs(q.y)-.62)-.012);al*=1.-.5*ho;
    vec3 col=al*L*(lt*(.95+.8*podNet(w,t))+exp(-y*4.)*.5);col=col*podSink(hue,d)+L*(1.-exp(-d*.55))*(.085+.26*lt*lt);
    /* motes and bubbles on their way up */ for(int k=0;k<3;k++){float K=float(k);vec2 g=vec2(a*(5.+K*2.),q.y*(4.+K*1.6)-t*(.1+.05*K));vec2 i=floor(g),f=fract(g)-.5;float h=hs(i+I.x*31.+K*7.);vec2 o=vec2(sin(t*.7+h*40.)*.15+(h-.5)*.4,0.);float r=.035+.05*fract(h*7.),l=length(f-o);col+=L*step(.86,h)*(smoothstep(r,r*.6,l)*(.08+.2*smoothstep(r*.2,r,l))+.3*smoothstep(r*.4,0.,length(f-o-vec2(-r*.3,r*.35))));}
    gl_FragColor=vec4(col,1.);}` });
const podFront = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: podU.t, uE: podE }, vertexShader: 'attribute vec4 iA;varying vec3 w,c,L,n;varying vec4 I;varying vec2 u;void main(){u=uv;I=iA;L=instanceColor;c=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix*instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `uniform float t;uniform vec3 uE[3];varying vec3 w,c,L,n;varying vec4 I;varying vec2 u;${NOISE}${PODG}
  void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w),q=w-c,r=reflect(-V,N);float nv=max(dot(N,V),0.),f=.03+.97*pow(1.-nv,5.),mxL=max(max(L.r,L.g),L.b),on=smoothstep(.06,.2,mxL),y=q.y/${(2 * PODT).toFixed(2)}+.5,s=I.x*37.;vec2 p=vec2(atan(q.x,q.z)*.72,q.y);
    /* what it mirrors: the lit middle of the cave, the lamps, the dark above */ vec3 env=mix(uE[0],uE[1],smoothstep(-.25,.75,r.y))+uE[2]*pow(max(dot(r,normalize(vec3(-c.x+3000.,2.6,-c.z+2991.))),0.),24.)*2.2;
    float ice=ns(p*vec2(7.,9.)+s)*.55+ns(p*vec2(19.,24.)+s)*.3+ns(p*vec2(47.,60.)+s)*.15,fe=abs(fract(ns(p*vec2(16.,13.)+s)*3.+ns(p*41.+s)*.7)-.5)*2.;
    float ed=max(smoothstep(.22,.02,y),smoothstep(.86,1.02,y));ed=max(ed,smoothstep(.2,.02,min(u.x,1.-u.x))*.8);float fr=smoothstep(.62,1.12,ed+ice*.62);float full=1.-on;fr=mix(fr,max(fr,.72+.28*ice),full);
    float run=smoothstep(.985,1.,ns(vec2(p.x*46.+s,p.y*.7+s)))*smoothstep(.2,.7,y),wipe=smoothstep(.75,.35,ns(p*vec2(3.,2.4)+s*.3))*.05;
    vec3 iceC=(L*(.34+.4*podLit(clamp(y,0.,1.)))+uE[1]*.7+vec3(.012,.014,.016))*(.5+.55*ice+.1*pow(fe,9.));vec3 col=env*f+vec3(.5,.55,.6)*wipe*.1*(mxL+.1);float a=f*.35+wipe*.6;
    col=mix(col,iceC,fr);a=mix(a,mix(.62,.93,full),fr);col+=(L*.35+uE[1]*.2)*run*.3;a=max(a,run*.25);gl_FragColor=vec4(col,clamp(a,0.,1.));}` });
const podE = { value: [new THREE.Vector3(.03, .028, .025), new THREE.Vector3(.05, .06, .07), new THREE.Vector3(.9, .75, .5)] };
/*F>*/
