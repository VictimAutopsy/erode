const {chromium,devices}=require('playwright');const fs=require('fs');
module.exports=async function(opts,fn){const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const c=await b.newContext(opts);const p=await c.newPage();const log=[];
// tests do not need every sound (and logic tests no pictures): answer those jobs at once instead of working them out. SOUND=1 keeps them
if(!process.env.SOUND)await p.addInitScript(nodraw=>{const RW=window.Worker;if(!RW)return;const II=window.ImageData;if(nodraw){window.ImageData=class{};const f=CanvasRenderingContext2D.prototype.putImageData;CanvasRenderingContext2D.prototype.putImageData=function(d){if(d instanceof II)return f.apply(this,arguments)}}
window.Worker=class{constructor(u){this.r=nodraw?null:new RW(u);if(this.r){this.r.onmessage=e=>this.onmessage&&this.onmessage(e);this.r.onerror=e=>this.onerror&&this.onerror(e)}}postMessage(m){const[id,k]=m;if((k==='t'||k==='m')&&this.r)return this.r.postMessage(m);const l=k==='t'?[1,1,1,1]:k==='m'?[]:Array.from({length:6},()=>new Float32Array(64));setTimeout(()=>this.onmessage&&this.onmessage({data:[id,l]}),0)}terminate(){this.r&&this.r.terminate()}}},!!process.env.NODRAW);
if(process.env.NODRAW)await p.addInitScript(()=>{for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[k]=()=>{}});p.on('console',m=>['error','warning'].includes(m.type())&&log.push(m.text().slice(0,600)));p.on('pageerror',e=>log.push('PAGEERR '+e.stack.slice(0,600)));
// a captured mouse makes the headless browser send itself mouse moves without end (two processors busy, gigabytes of them waiting while a picture is drawn): a stand-in that only says it is captured
await p.addInitScript(()=>{let l=null;const say=()=>setTimeout(()=>document.dispatchEvent(new Event('pointerlockchange')),0);Object.defineProperty(Document.prototype,'pointerLockElement',{configurable:true,get:()=>l});Element.prototype.requestPointerLock=function(){l=this;say();return Promise.resolve()};Document.prototype.exitPointerLock=function(){if(l){l=null;say()}}});
await p.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(__dirname+'/../lib/three.module.min.js')}));
await p.route('https://fonts.g*/**',r=>r.abort());
// surfaces are worked out by the graphics chip; done in software, small ones will do. TEX=1024 for the real size
await p.addInitScript(t=>{try{localStorage.setItem('erode.tex',t)}catch(e){}},process.env.TEX||'256');
if(process.env.INITJS)await p.addInitScript({path:process.env.INITJS});
await p.goto('file://'+(process.env.PG||require('path').join(__dirname,'../index.html')));
if(log.some(l=>/^PAGEERR/.test(l))){console.log('BROKEN PAGE '+log.join('\n'));return b.close()}
await Promise.race([p.waitForFunction('window.ERODE',null,{timeout:100000}),p.waitForEvent('pageerror',{timeout:101000}).then(()=>{throw Error('page error')})]).catch(e=>log.push('NOBOOT '+e.message));
try{await fn(p)}catch(e){log.push('TEST '+e.stack)}console.log([...new Set(log)].filter(x=>!/ERR_FAILED|GPU stall/.test(x)).join('\n')||'clean');await b.close();}