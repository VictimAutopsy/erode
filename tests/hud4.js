// words, marks and menus at any size, no 3D: node hud4.js title,hud,marks,aim,pause,load,atlas,report TAG  env VW VH DPR
const L=(process.argv[2]||'title,hud').split(','),T=process.argv[3]||'a',W=+(process.env.VW||3840),H=+(process.env.VH||2160);process.env.NODRAW='1';
require('./shot')({viewport:{width:W,height:H},deviceScaleFactor:+(process.env.DPR||1)},async p=>{const Q=(f,a)=>p.evaluate(f,a),S=async n=>{await p.waitForTimeout(350);await p.screenshot({path:`gal/h4_${T}_${n}.jpg`,type:'jpeg',quality:88,timeout:60000})};await p.waitForTimeout(400);
if(L.includes('title'))await S('title');await Q(()=>{ERODE.G.hold=true;ERODE.begin();window.E=ERODE;document.querySelector('#view').style.background='#4a4038'});await p.waitForTimeout(200);
if(L.some(l=>l!=='title')){await Q(()=>E.deploy('ash'));await p.waitForFunction(()=>E.G.place=='world'&&E.G.mode=='play',null,{timeout:60000});await Q(()=>{E.anim.stop('wake');for(let i=0;i<240;i++)E.step(1/60);E.subs.hit&&0;Object.assign(E.subs.s.optic,{hp:38});Object.assign(E.subs.s.leg_l,{hp:20});for(let i=0;i<20;i++)E.step(1/60)});
await Q(()=>{const s=E.S;s.on=['grapple','thermal','decoy'];E.P.bag.tape=3;E.P.bag.coil=2;E.P.bag.sensor=1})}
if(L.includes('hud')){await Q(()=>{E.say&&E.say('A LISTENER CALLS OUT','They are coming to where you were.',30);E.hint&&E.hint(12);E.G.hintT=40});await S('hud')}
if(L.includes('marks')){await Q(()=>{E.P.heat=6.4});await S('marks');await Q(()=>{E.P.heat=0})}
if(L.includes('aim')){await p.mouse.move(W/2,H/2);await Q(()=>{E.G.mode='play'});await p.evaluate(()=>dispatchEvent(new MouseEvent('mousedown',{button:2})));await p.waitForTimeout(1500);await S('aim');await p.evaluate(()=>dispatchEvent(new MouseEvent('mouseup',{button:2})))}
if(L.includes('pause')){await Q(()=>E.pause());await S('pause');await Q(()=>E.resume())}
if(L.includes('load')){await Q(()=>E.openLoad());await S('load');await Q(()=>E.closeLoad&&E.closeLoad());await p.waitForTimeout(200)}
if(L.includes('atlas')){await Q(()=>{E.G.mode='play';E.atlas()});await S('atlas');await Q(()=>E.closeAtlas&&E.closeAtlas())}});
