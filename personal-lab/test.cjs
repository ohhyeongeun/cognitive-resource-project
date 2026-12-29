// Run with node test.cjs
const assert=require('node:assert/strict')
const vm=require('node:vm')
const source=require('node:fs').readFileSync(__dirname+'/index.html','utf8').split('<script>')[1].split('</script>')[0]
const nodes={}
const node=id=>nodes[id]??={append(){},replaceChildren(){},reset(){},scrollIntoView(){}}
let saved=null
const ctx=vm.createContext({document:{getElementById:node,createElement:()=>node('temp')},localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},confirm:()=>true})
vm.runInContext(source,ctx)
const {plan,stats,valid}=ctx
for(let i=0;i<100;i++){
 const p=plan()
 for(let j=0;j<4;j++){
 assert.equal(new Set(p.slice(j*4,j*4+4)).size,4)
 assert.equal(new Set(p.filter((_,k)=>k%4===j)).size,4)
 }
 assert.equal(new Set(p.flatMap((x,k)=>k%4?[p[k-1]+'-'+x]:[])).size,12)
}
const rows=plan().map(id=>({id,n:10,good:id===2?8:9,min:[30,20,1,15][id],load:4}))
assert.ok(valid(rows[0]))
assert.ok(!valid({...rows[0],min:0}))
assert.ok(!valid({...rows[0],good:11}))
assert.equal(stats(rows,90).winner.id,3)
assert.equal(stats(rows,90).winner.rate,36)
assert.equal(stats(rows,91).winner,null)
assert.equal(stats(rows.slice(0,15),90).rounds,3)
assert.equal(stats(rows.slice(0,15),90).winner,null)
assert.equal(stats(rows.map(r=>({...r,min:15})),90).winner,null)
assert.equal(stats(rows.map(r=>({...r,good:0})),90).winner,null)
for(let i=0;i<16;i++){
 for(const [k,v] of Object.entries({task:'test',n:10,good:9,min:15,load:3}))node(k).value=v
 node('entry').onsubmit({preventDefault(){}})
}
assert.equal(JSON.parse(saved).rows.length,16)
assert.equal(node('entry').hidden,true)
node('undo').onclick()
assert.equal(JSON.parse(saved).rows.length,15)
node('reset').onclick()
assert.equal(JSON.parse(saved).rows.length,0)
console.log('PASS: balanced order, validation, rates, thresholds, ties, incomplete blocks, simulated UI and persistence')
