const {series}=require('./sim.js');const n=+process.argv[2]||300;
for(const k of ['noDecoy','noFake','noHire','noCi']){series(n,{p0:{[k]:true}},'0번 '+k)}
series(n,{p0:{noDecoy:true,noFake:true,noCi:true}},'0번 요원만');
