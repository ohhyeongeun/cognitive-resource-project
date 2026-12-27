// 자동 대전: node tools/sim.js [판수]
// 0번 자리 = 사람 자리(상대 계획을 감청으로 미리 읽음), 1번 자리 = 컴퓨터 자리
const SF=require('../core.js'),AI=require('../ai.js');
function play(seed,cfg={}){
  const S=SF.newGame({seed,diff:cfg.diff||'normal'});let errs=[];let maxBud=[0,0];
  while(!S.over){
    const o1=AI.plan(S,1,cfg.p1||{});
    const known=cfg.p0&&cfg.p0.blind?[]:SF.intercepts(S,0,SF.sanitize(S,1,o1));
    const o0=AI.plan(S,0,Object.assign({known},cfg.p0||{}));
    SF.resolve(S,o0,o1);
    errs=errs.concat(SF.check(S).map(x=>'t'+S.turn+' '+x));
    maxBud=maxBud.map((m,i)=>Math.max(m,S.bud[i]));
    if(S.turn>SF.MAXT+2){errs.push('no end');break}}
  return{win:S.over.win,turn:S.turn-1,why:S.over.why,errs,st:S.st,maxBud,vp:[SF.vp(S,0),SF.vp(S,1)]}}
function series(n,cfg,label){const c={0:0,1:0,'-1':0},len=[],errs=[];const why={};const st=[{},{}];
  for(let i=0;i<n;i++){const r=play(1000+i,cfg);c[r.win]++;len.push(r.turn);errs.push(...r.errs);const w=r.why.includes('함락')?'수도 함락':r.why.includes('기밀')?'기밀 승리':'점수 판정';why[w]=(why[w]||0)+1;
    for(const s of[0,1])for(const k in r.st[s])st[s][k]=(st[s][k]||0)+r.st[s][k]}
  const avg=a=>(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1);
  const fmt=o=>Object.entries(o).map(([k,v])=>k+':'+(v/n).toFixed(2)).join(' ');
  console.log(`${label}: 0번 ${(c[0]/n*100).toFixed(0)}% / 1번 ${(c[1]/n*100).toFixed(0)}% / 무 ${(c[-1]/n*100).toFixed(0)}%  평균 ${avg(len)}턴  ${JSON.stringify(why)}  오류 ${errs.length}`);
  if(process.env.V){console.log('  0번',fmt(st[0]));console.log('  1번',fmt(st[1]))}
  if(errs.length)console.log('  ',errs.slice(0,5));
  return c}
module.exports={play,series};
if(require.main===module){const n=+process.argv[2]||200;
  series(n,{},'대등 (둘 다 첩보 사용)');
  series(n,{p0:{blind:true}},'0번 첩보 안 씀');
  series(n,{p1:{blind:true}},'1번 첩보 안 씀');
  series(n,{p0:{blind:true},p1:{blind:true}},'둘 다 첩보 안 씀');
  series(n,{diff:'easy'},'쉬움');series(n,{diff:'hard'},'어려움');}
