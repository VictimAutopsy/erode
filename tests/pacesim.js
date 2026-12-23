// Automatic against pretend graphics chips. Each: ms = fixed + perMpx*Mpx + (rich shadows) - (lean savings); the page's own work; the screen's beat; hitches.
// The screen: a frame may start at a tick if fewer than Q frames are still being drawn. Q=1: strict (waits for each), Q=2: one drawn ahead
const fs=require('fs');const src=fs.readFileSync(__dirname+'/../src/07b_pace.js','utf8');const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));const Pace=new Function('clamp',src+';return Pace')(clamp);
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
function run(o,Q){const full=o.full,asp=o.asp||16/9,p=Object.assign(new Pace(),{fine:o.full>1000}),least=Math.min(full,clamp(full*.6,533,720)),worst=Math.min(least,400);p.range(full,least,worst,Math.min(full,1080));const T=(o.t||240)*1000,v=o.vs||16.667;let list=[],acc=0,n=0,chg=[],late=0,last=0,winT=0,busyTill=0,fin=[],sumPx=0;const hist=[];
 for(let t=v;t<T;t+=v){if(o.cap&&t-last<o.cap-1)continue;if(busyTill>t)continue;fin=fin.filter(f=>f>t);if(fin.length>=Q)continue;
  const dt=t-last;last=t;if(dt<200)list.push(dt);if(t>T/2){n++;if(dt>Math.max(v,16.7,o.cap||0)*1.4)late++;sumPx+=p.h}
  const load=o.scene?o.scene(t/1000):1,mpx=p.h*p.h*asp/1e6;const gpu=(o.drv||0)+(o.fix*(p.lean?.8:1)+(p.rich?1.2:0)+o.px*mpx*(p.lean?.93:1))*load*(1+(R()-.5)*.06);let js=(o.js||4)*(1+(R()-.5)*.3);if(o.hitch&&R()<o.hitch)js+=60;acc+=js;busyTill=t+js;fin.push(Math.max(fin.length?fin[fin.length-1]:0,t+js*.5)+gpu);
  if(t-winT>1500){winT=t;if(p.judge(list,acc/Math.max(1,list.length)))chg.push([Math.round(t/1000),p.h,p.lean,p.rich]);list=[];acc=0;hist.push(p.h)}}
 const tail=hist.slice(hist.length>>1),so=[...tail].sort((a,b)=>a-b),mid=so[so.length>>1];return{end:p.h,mid,lo:so[0],lean:p.lean,rich:p.rich,late:late/n*100,fps:n/(T/2000),later:chg.filter(c=>c[0]>T/2000).length,upBy:hist.findIndex(h=>h>=mid*.97)*1.5,log:chg.slice(0,9).map(c=>c.join('/')).join(' ')}}
const J=r=>r.later<=12;
const cases={
 'strong, 4K 60':{full:2160,fix:2,px:.8,want:r=>r.end===2160&&r.rich===1&&r.upBy<32},
 'strong, 4K 144':{full:2160,fix:2,px:.5,vs:6.944,want:r=>r.end===2160&&r.upBy<20},
 'middling, 4K 60':{full:2160,fix:3,px:3,want:r=>r.mid>1250&&r.mid<1700},
 'middling, 4K 120':{full:2160,fix:3,px:3,vs:8.333,want:r=>r.mid>=1080},
 'middling, 1440 60':{full:1440,fix:3,px:3.2,want:r=>r.mid>1200},
 'Deck at 800, comfortable':{full:800,asp:1.6,fix:4,px:9,want:r=>r.end===800},
 'Deck at 800, just too slow':{full:800,asp:1.6,fix:5,px:14,want:r=>r.mid>610&&r.mid<=800},
 'Deck at 800, slow':{full:800,asp:1.6,fix:6,px:22,want:r=>r.mid>=533},
 'Deck on a 1080 TV':{full:1080,fix:5,px:9,want:r=>r.mid>=648&&r.mid<900},
 'Deck on a 4K TV':{full:2160,fix:7,px:9,want:r=>r.mid>=720&&r.mid<900},
 'Deck OLED 90, room':{full:800,asp:1.6,fix:3,px:6,vs:11.11,want:r=>r.mid===800},
 'Deck OLED 90, between':{full:800,asp:1.6,fix:4,px:9,vs:11.11,want:r=>r.mid>=533},
 'Deck OLED 90, slow':{full:800,asp:1.6,fix:6,px:14,vs:11.11,want:r=>r.mid>=533},
 'heavy start, then fine':{full:1080,fix:4,px:3,scene:t=>t<9?3.5:1,want:r=>r.end===1080},
 'busy processor':{full:1080,fix:3,px:2,js:23,want:r=>r.end===1080},
 'busy driver, not the page':{full:1080,drv:22,fix:1,px:.6,want:r=>r.mid>=1000},
 'held to 40 frames':{full:800,asp:1.6,fix:3,px:4,cap:25,vs:25,want:r=>r.end===800},
 'held to 30 frames':{full:1080,fix:3,px:6,cap:33.3,want:r=>r.end===1080},
 'very weak':{full:1080,fix:14,px:40,want:r=>r.mid<=720},
 'heavy and light views in turn':{full:1080,fix:4,px:6,scene:t=>Math.floor(t/20)%2?1.35:.8,want:r=>r.mid>700,J:r=>r.later<=24},
 'hitches all the time':{full:1080,fix:3,px:3,hitch:.02,want:r=>r.end===1080},
};
let bad=0;for(const Q of [1,2]){console.log(Q===1?'-- waits for each frame':'-- one frame drawn ahead');for(const [k,o] of Object.entries(cases)){const r=run(o,Q),g=o.want(r)&&(o.J||J)(r);if(!g)bad++;console.log((g?'ok   ':'FAIL ')+k.padEnd(30),`end ${r.end} mid ${r.mid} lo ${r.lo} ${r.lean?'lean ':''}${r.rich?'rich ':''}| ${r.fps.toFixed(0)} fps, late ${r.late.toFixed(1)}% | changes later ${r.later}, there in ${r.upBy.toFixed(0)}s`,g&&!process.env.V?'':'\n       '+r.log)}}console.log(bad?bad+' BAD':'ALL GOOD');
