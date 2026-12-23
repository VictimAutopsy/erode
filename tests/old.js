const mode=process.argv[2];
require('./shot')({viewport:{width:720,height:405}},async p=>{const Q=(f,a)=>p.evaluate(f,a),ok=(n,v)=>console.log(v===true?'ok  ':'FAIL',n,v===true?'':JSON.stringify(v));p.on('pageerror',e=>console.log('PE',e.stack.slice(0,500)));
await p.waitForTimeout(200);await Q(()=>{ERODE.G.hold=true;if(!window.NOLOW){for(let i=0;i<4&&ERODE.gfx().n!='Low';i++)document.getElementById('sGfx').click()}ERODE.begin()});await p.waitForTimeout(300);await Q(()=>ERODE.deploy('rail'));await p.waitForFunction(()=>ERODE.G.place=='world');
await Q(()=>{const s=document.createElement('style');s.textContent='#hud{visibility:hidden!important}';document.head.append(s);const E=ERODE,{P,G}=E;window.clr=()=>{for(const e of E.stalkers)e.recycle&&e.recycle();E.stalkers.length=0;G.echoOut=false;P.x=470;P.z=205;P.y=E.groundY(P.x,P.z);P.vx=P.vz=0;P.inv=0;P.held=null;G.mode='play';for(const k in E.subs.s){E.subs.s[k].base=90}};
window.run=(n,keep)=>{for(let i=0;i<n;i++){G.dirT=9;G.huntT=99;G.threat=Math.max(G.threat,0);if(keep)P.inv=9;E.step(1/60);E.updateCamera(1/60,1/60)}};
window.look=(x,z,d=6)=>{E.cam.yaw=Math.atan2(-(x-P.x),-(z-P.z));P.yaw=E.cam.yaw+Math.PI};
window.put=(K,dx,dz,...a)=>{const e=new E[K](P.x+dx,P.z+dz,...a);E.stalkers.push(e);return e};});
if(mode==='logic'){
 console.log(JSON.stringify(await Q(()=>{const E=ERODE,{P,G}=E,o={};clr();run(5);const s=put('Stalker',0,-9);s.yaw=0;const seen=[];let gl=0,h0=G.hits;for(let i=0;i<420;i++){run(1);if(seen[seen.length-1]!==s.state)seen.push(s.state);if(s.lit&&s.state==='tell')gl++}o.stalker=seen.join('>');o.hits=G.hits-h0;o.glintFrames=gl;return o})));
 console.log(JSON.stringify(await Q(()=>{const E=ERODE,{P,G}=E,o={};clr();run(5);const s=put('Listener',0,-5);s.cs=0;const seen=[];const h0=G.hits;let ring=0,maxFoot=0;for(let i=0;i<150;i++){run(1);if(seen[seen.length-1]!==s.state)seen.push(s.state);if(E.warnRings.some(q=>q.r.visible))ring++}o.still=[seen.join('>'),G.hits-h0,ring];
  clr();run(80,1);P.inv=0;const t=put('Listener',0,-5);t.cs=0;const h1=G.hits;for(let i=0;i<150;i++){if(i>20)E.input.y=-1;run(1)}E.input.y=0;o.walkedOut=G.hits-h1;
  clr();run(80,1);const u=put('Listener',0,-5);u.cs=0;run(20,1);const st=u.state;u.damage(100,1,0,u.x,u.y+6,u.z,false,false);o.shot=[st,u.state,E.warnRings.some(q=>q.r.visible)];return o})));
 console.log(JSON.stringify(await Q(()=>{const E=ERODE,{P,G}=E,o={};clr();G.threat=1.5;const a=put('Stalker',30,0),b=put('Stalker',30,60);a.state=b.state='prowl';let n=0;for(;n<40;n++){a.state='prowl';a.wake();if(a.howl)break}run(60,1);o.howl=[a.howl,a.sang,b.state];
  clr();const m=put('Mender',0,-8);for(const k in E.subs.s)E.subs.s[k].base=0;m.cd=0;let op=0,w=0;for(let i=0;i<260;i++){run(1);op=Math.max(op,m.op||0);if(m.warned)w=1}o.mender=[op.toFixed(2),w,!!P.held];P.held=null;
  clr();const e=put('Echo',0,-14);e.state='stalk';e.cd=0;let sl=0,se=new Set();for(let i=0;i<240;i++){run(1,1);if(E.sightLine.visible)sl++;se.add(e.state)}o.echo=[sl,[...se].join()];
  clr();E.input.fire=true;run(40,1);E.input.fire=false;const d=[];let jump=0,last=null;const g=()=>{const w=E.anim.gun.getWorldPosition(new E.V3());return w};for(let i=0;i<420;i++){run(1,1);E.golem.root.updateMatrixWorld(true);const w=g();if(last){const q=w.distanceTo(last);if(q>jump){jump=q;o.at=E.anim.draw.toFixed(2)}}last=w}o.gun=[jump.toFixed(3),E.anim.draw];return o})));
}else{
 const S={
  s1:()=>{const s=put('Stalker',2.4,-5);s.yaw=0;s.state='alert';s.t=s.t0=1.9;s.howl=true;run(58,1)},
  s2:()=>{const s=put('Stalker',2.6,-4.2);s.state='stalk';s.go('tell',.8);s.kind='arms';s.lit=false;ERODE.glint(s.limb(),s,1.1,.8,0,0xff6a1c);run(39,1)},
  s3:()=>{const s=put('Stalker',2.6,-4.2);s.state='stalk';s.go('tell',.8);s.kind='head';s.lit=false;run(39,1)},
  l1:()=>{const l=put('Listener',1.5,-6);l.cs=0;run(52,1)},
  l2:()=>{const l=put('Listener',1.5,-6);l.cs=0;run(78,1)},
  m1:()=>{const m=put('Mender',1.5,-6);for(const k in ERODE.subs.s)ERODE.subs.s[k].base=0;m.cd=0;run(24,1)},
  e1:()=>{const e=put('Echo',3,-9);e.state='stalk';e.cd=0;run(3,1);for(let i=0;i<60&&e.state!='tell';i++)run(1,1);run(30,1)},
 };
 for(let i=1;i<=6;i++)S['g'+i]=eval(`()=>{ERODE.input.fire=true;run(40,1);ERODE.input.fire=false;for(let i=0;i<700&&ERODE.anim.draw>${[1,.62,.4,.28,.14,0][i-1]};i++)run(1,1)}`);
 for(const n of mode.split(',')){await Q(f=>{clr();look(ERODE.P.x,ERODE.P.z-9);run(30,1);eval('('+f+')()');const E=ERODE;if(f.includes('input.fire')){const y=E.P.yaw,c=E.camera;c.position.set(E.P.x+Math.sin(y+2.5)*4.4,E.P.y+3.2,E.P.z+Math.cos(y+2.5)*4.4);c.lookAt(E.P.x,E.P.y+2.1,E.P.z);c.updateMatrixWorld()}E.G.mode='x'},S[n].toString().replace(/i-1/g,'i-1'));
  if(n[0]==='g')await Q(()=>{const E=ERODE,y=E.P.yaw,c=E.camera;window.keepCam=()=>{c.position.set(E.P.x+Math.sin(y+2.4)*4.6,E.P.y+3,E.P.z+Math.cos(y+2.4)*4.6);c.lookAt(E.P.x,E.P.y+2.1,E.P.z);c.updateMatrixWorld()};E.G.mode='x';keepCam()});
  await p.waitForTimeout(120);if(n[0]==='g')await Q(()=>keepCam());console.log(n,await Q(()=>{const e=ERODE.stalkers[0];return JSON.stringify([e&&e.state,e&&e.t,e&&e.lit,e&&[e.x-ERODE.P.x,e.z-ERODE.P.z],ERODE.glints.filter(g=>g.m.visible).map(g=>[g.t,g.d,g.star,g.m.position.x-ERODE.P.x,g.m.position.y-ERODE.P.y,g.m.position.z-ERODE.P.z,g.m.scale.x,g.m.material.uniforms.k.value])])}));await p.screenshot({path:'gal/o_'+n+'.jpg',type:'jpeg',quality:90,timeout:60000});await Q(()=>ERODE.G.mode='play')}
}});
