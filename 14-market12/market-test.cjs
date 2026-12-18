const A=require('./dist/engine'), x=require('node:assert/strict');
let checks=0;const test=(n,f)=>{f();console.log('OK',n);checks++};
const near=(a,b)=>x(Math.abs(a-b)<1e-6,[a,b].join(' != '));
test('hash seed produces identical scenario and tape',()=>{x.deepEqual(A.start('coin',55),A.start('coin',55));x.notDeepEqual(A.start('coin',55).tape,A.start('coin',56).tape)});
test('buy and sell include fees and reject bad amounts',()=>{const s=A.start('autos',1);x(!A.trade(s,0,'buy',1));x(!A.trade(s,0,'buy',A.SEED));x(!A.trade(s,0,'sell',1000));x(A.trade(s,0,'buy',1000000));near(s.cash,8999000);near(A.worth(s,0),1000000);x(A.trade(s,0,'sell',500000));near(s.cash,9498500);near(A.nav(s),9998500);near(s.fees,1500);x(!A.trade(s,0,'buy',Infinity));});
test('round escrow max purchase leaves nonnegative cash',()=>{const s=A.start();x(A.trade(s,2,'buy',A.cap(s,2,'buy')));x(s.cash>=0&&s.cash<2);});
test('cash interest, benchmark equivalence, and JSON state',()=>{const s=A.start('shield',7);x(A.step(s));near(s.cash,10010000);near(A.benchmark(s),10000000*s.prices[3]/100);const b=JSON.parse(JSON.stringify(s));A.step(s);A.step(b);x.deepEqual(s,b);});
test('all scenarios can finish exactly 12 turns with correct max drawdown',()=>{for(const m of Object.keys(A.scenarios))for(let k=1;k<=100;k++){const s=A.start(m,k);x(A.trade(s,0,'buy',2000000));x(A.trade(s,2,'buy',2000000));let peak=A.SEED,dd=(A.SEED-A.nav(s))/A.SEED;for(let month=0;month<12;month++){x(A.step(s));const v=A.nav(s);peak=Math.max(peak,v);dd=Math.max(dd,1-v/peak);x(s.prices.every(p=>p>0));}x(s.done);x(!A.step(s));x(!A.trade(s,0,'buy',1000));near(A.verdict(s).d,dd*100);}});
console.log(checks+' checks passed (300 full games).');
