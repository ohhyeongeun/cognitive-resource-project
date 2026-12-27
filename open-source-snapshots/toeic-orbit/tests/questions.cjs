const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const vm = require("node:vm");
const {join} = require("node:path");
const sandbox = vm.createContext({});
vm.runInContext(readFileSync(join(__dirname, "../dist/bank.js"), "utf8"), sandbox);
for (let i=0;i<365;i++) {
  const day=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10);
  for (let level=0;level<3;level++) {
    const q=sandbox.makeSet(day,level);
    assert.equal(q.length,6);
    for (const item of q) {
      assert.equal(new Set(item.opts).size,4);
      assert.equal(item.opts.filter(x=>x===item.answer).length,1);
      assert.ok(item.why && !/[{}]/.test(item.pass));
    }
  }
}
console.log("Verified 1,095 generated sets (6,570 items).");
