const fs=require('node:fs'),assert=require('node:assert/strict')
let html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8'),nodes={},document={body:{},getElementById(k){return nodes[k]??={value:'',dataset:{},elements:{t:{}},showModal(){},close(){}}}},window={scrollTo(){}},localStorage={},indexedDB={open:()=>({})},confirm=()=>true
new Function('document','window','localStorage','indexedDB','confirm','setInterval','assert',html.split('<script>')[1].split('</script>')[0]+`
let saved;db={transaction:()=>({objectStore:()=>({put:x=>saved=x})})}
seed();assert.equal(data.length,18);seed();assert.equal(data.length,18)
data=Array.from({length:10},(_,i)=>({id:uid(),name:'Task',t:'할일',date:day(),changed:day(),done:i<4?day():'',due:day(i-5),imp:5,urg:4,fit:5,rel:5}))
go(0);assert($('view').innerHTML.includes('40%'));assert(row(data[4]).includes('1일 지남'));assert(row(data[5]).includes('오늘 마감'));check(data[4].id);assert.equal(saved.data.filter(r=>r.done).length,5)
assert.equal(pct(15,20),'75%');assert.equal(pct(0,0),'기록 없음')
assert(row({t:'목표',start:20,target:60,v:40}).includes('50%'))
data.push(...['자산','예정','집중','집중','집중'].map((t,i)=>({t,v:[20000,7000,60,60,60][i],date:day()})))
go(0);assert($('view').innerHTML.includes('180분'));go(8);assert($('view').innerHTML.includes('20,000'));assert($('view').innerHTML.includes('7,000'))
for(let i=0;i<12;i++)go(i)
for(let t of types)edit(null,t)
assert(!esc('<img>').includes('<'));resetData();assert.equal(data.length,0)
const good={id:uid(),t:'목표',cat:'영어',date:'2026-12-01',name:'예시 목표',v:0,target:30};
const checkBackup=rows=>readBackup(JSON.stringify({noos:1,data:rows}));
assert.equal(checkBackup([good]).length,1);
assert.throws(()=>checkBackup([good,good]));assert.throws(()=>checkBackup([{...good,date:'2026-02-30'}]));
assert.throws(()=>checkBackup([{...good,v:'만 원'}]));assert.throws(()=>checkBackup([{...good,unknown:'unexpected'}]));
assert.throws(()=>checkBackup([null]));assert.throws(()=>readBackup(' '.repeat(2000001)));
assert.throws(()=>checkBackup([{...good,url:'file:///example'}]));
assert.throws(()=>checkBackup(Array.from({length:5001},()=>good)));
console.log('PASS: dashboard and 9 backup cases')
`)(document,window,localStorage,indexedDB,confirm,()=>{},assert)
