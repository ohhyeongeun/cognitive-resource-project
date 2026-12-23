const assert=require('node:assert/strict'),html=require('fs').readFileSync(__dirname+'/index.html','utf8');
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
scripts.forEach(s=>new Function(s));
const E=require('node:vm').runInNewContext(scripts[0]+';Engine');
console.log('players,seed,actions,phase');
for(let n=3;n<=5;n++)for(let seed=1;seed<=10;seed++){
 let x=seed,i=0;const rng=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
 const s=E.createGame({size:9,players:Array.from({length:n},(_,i)=>({color:i+1}))});
 while(s.phase==='play'&&i<300){let p=E.aiChoose(s,rng);if(p<0)E.pass(s);else E.play(s,p);i++}
 console.log([n,seed,i,s.phase].join(','));
}
