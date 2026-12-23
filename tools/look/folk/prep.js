const fs=require('fs'),R=__dirname+'/../../../src/';const w=(f,k='W')=>[...fs.readFileSync(R+f,'utf8').matchAll(new RegExp('/\\*<'+k+'\\*/([\\s\\S]*?)/\\*'+k+'>\\*/','g'))].map(m=>m[1]).join('\n');
const rock=fs.readFileSync(R+'06ab_rock.js','utf8').split('\n').find(l=>l.startsWith('const h3'));
const all=['01_core.js','01c_shape.js','01d_folk.js','06ab_rock.js','11bb_cave.js'].map(f=>w(f)).join('\n');const noise=fs.readFileSync(R+'04c_noise.js','utf8').split('\n')[0];
fs.writeFileSync('code.js',all+(/const h3 =/.test(all)?'':'\n'+rock)+'\n'+noise+'\nconst podU={t:{value:0}},PODR=.7,PODT=1.17;\n'+w('11ba_sleep.js','F')+'\n');
