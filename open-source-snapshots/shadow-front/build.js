const fs=require('fs'),path=require('path');const d=__dirname;
let h=fs.readFileSync(path.join(d,'index.src.html'),'utf8');
for(const [k,f] of [['CORE','core.js'],['AI','ai.js'],['APP','app.js']]){const src=fs.readFileSync(path.join(d,f),'utf8');h=h.replace('/*'+k+'*/',()=>src)}
fs.writeFileSync(path.join(d,'index.html'),h);console.log('index.html bytes',h.length);
