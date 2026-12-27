/* 그림자 전선 — 컴퓨터 상대 (같은 정보 규칙 아래에서만 판단) */
(function(root){
'use strict';
const SF=root.SF||(typeof require!=='undefined'?require('./core.js'):null);
const {MAP,CAP,COST,DIST,stepToward,estimate,rand}=SF;

/* opt.known: 엿들은 상대 명령 [{f,t,n}|{rec,n}], opt.blind: 첩보를 전혀 쓰지 않는 비교용,
   opt.aggr: 공격성(기본 1) */
function plan(S,s,opt){
  opt=opt||{};const e=1-s,R=S.reg,T=S.turn,blind=!!opt.blind;
  const O=SF.blank();let bud=S.bud[s];
  const mine=R.map((g,i)=>g.own===s?i:-1).filter(i=>i>=0);
  if(!mine.length)return O;
  const est=MAP.map((_,r)=>estimate(S,s,r,{noAgent:blind}));
  const ev=est.map(x=>x.v);
  // 엿들은 정보 반영
  let known=(opt.known||[]).slice();
  if(!blind&&s===1&&SF.hasEar(S,1))for(const f of S.fake[1])if(f.turn===T-1)known.push({f:f.f,t:f.t,n:f.n});
  const knownAtk=MAP.map(()=>0);
  for(const k of known){if(k.rec!=null)continue;
    if(R[k.f].own===e){const plausible=ev[k.f]>=k.n*.6;if(plausible||opt.trustAll){ev[k.f]=Math.max(0,ev[k.f]-k.n);if(R[k.t].own===s)knownAtk[k.t]+=k.n}}}
  // 위협
  const front=mine.filter(r=>MAP[r].adj.some(j=>R[j].own!==s));
  const enemyFront=mine.filter(r=>MAP[r].adj.some(j=>R[j].own===e));
  const th=MAP.map(()=>0),need=MAP.map(()=>0);
  for(const r of mine){const vs=MAP[r].adj.filter(j=>R[j].own===e).map(j=>Math.max(0,ev[j]-1)).sort((a,b)=>b-a);
    th[r]=(vs[0]||0)+.4*(vs[1]||0)+knownAtk[r];
    need[r]=Math.ceil(th[r]/(1.3+(MAP[r].cap?.2:0))*1.05);if(MAP[r].cap)need[r]=Math.max(need[r],3)}
  const left=R.map(g=>g.tr);
  // 1) 첩보: 검증·모집·배치
  const myAg=SF.agentsOf(S,s);
  if(!blind){
    for(let r=0;r<MAP.length;r++){const x=est[r];if(x.conflict&&x.agentId&&bud>=COST.vet+2){const a=S.ag.find(a=>a.id===x.agentId);if(a&&a.vet<T-3){O.ops.push({k:'vet',id:a.id});bud-=COST.vet}}}
    // 받은 문서 검증
    {const un={};for(const d of S.docs[s])if(!d.ok)un[d.from]=(un[d.from]||0)+1;
     const okN=S.docs[s].filter(d=>d.ok).length,tot=S.docs[s].length;
     for(const id in un){if(bud<COST.vet)break;if(un[id]>=3||tot>=SF.DOCWIN||(okN+un[id]>=SF.DOCWIN)){if(O.ops.some(o=>o.k==='vet'&&o.id===+id))continue;O.ops.push({k:'vet',id:+id});bud-=COST.vet}}}
    const want=opt.want||(T<5?2:T<10?3:4);
    if(!opt.noHire&&myAg.length<want&&bud>=COST.agent+2&&T<SF.MAXT-3&&R[CAP[s]].own===s){O.hire=1;bud-=COST.agent}
    // 목표 지점
    const eReg=R.map((g,i)=>g.own===e?i:-1).filter(i=>i>=0);
    const targets=[];
    if(eReg.length){
      const ic=eReg.slice().sort((a,b)=>score(b)-score(a))[0];
      function score(r){return MAP[r].adj.filter(j=>R[j].own!==e).length*2+MAP[r].adj.filter(j=>R[j].own===e).length-DIST[r][CAP[s]]*.3}
      const capE=R[CAP[e]].own===e?CAP[e]:eReg[0];
      if(!opt.noSteal)targets.push({r:capE,task:'steal'});
      targets.push({r:ic,task:'intercept'});
      targets.push({r:capE,task:opt.noSteal?'recon':'steal'});
      const fr=eReg.filter(r=>MAP[r].adj.some(j=>R[j].own===s)).sort((a,b)=>ev[b]*MAP[b].val-ev[a]*MAP[a].val);
      targets.push({r:fr[0]??eReg[0],task:T>8&&rand(S)<.5?'sabotage':'recon'});
      targets.push({r:fr[1]??fr[0]??eReg[0],task:'intercept'});
    }
    const free=myAg.slice();
    for(const tg of targets){if(!free.length)break;free.sort((a,b)=>DIST[a.loc][tg.r]-DIST[b.loc][tg.r]);const a=free.shift();
      if(a.loc===tg.r)O.agents.push({id:a.id,task:tg.task});
      else O.agents.push({id:a.id,task:tg.task,to:stepToward(a.loc,tg.r)})}
  }
  // 2) 징집 우선분: 부족한 곳
  const spendTroops=n=>{n=Math.min(n,Math.floor(bud/COST.troop));bud-=n*COST.troop;return n};
  const deficit=r=>need[r]-left[r]-(O.recruit[r]||0);
  const byDef=front.slice().sort((a,b)=>deficit(b)-deficit(a));
  for(const r of byDef){const d=deficit(r);if(d<=0)break;const n=spendTroops(Math.min(d,Math.floor(bud*.6/COST.troop)));if(n>0)O.recruit[r]=(O.recruit[r]||0)+n}
  // 3) 공격
  const aggr=opt.aggr||1.5;
  const avail=r=>Math.max(0,left[r]-Math.max(MAP[r].adj.some(j=>R[j].own===e)?Math.max(0,need[r]-(O.recruit[r]||0)):0,0));
  const cands=[];
  for(let b=0;b<MAP.length;b++){if(R[b].own===s)continue;const src=MAP[b].adj.filter(a=>R[a].own===s);if(!src.length)continue;
    const d=Math.max(0,ev[b]),mult=1.3+(MAP[b].cap?.2:0)+(R[b].own===e&&!blind?.1:0);
    const sure=R[b].own!==e||est[b].sure===2;
    const req=Math.max(1,Math.ceil((d*mult*(sure?1.1:1.4)+.5)/aggr*(sure?1:1.15))+(sure?0:1));
    const sc=MAP[b].val*2+(MAP[b].cap?12:0)+(MAP[b].hub?2:0)-req*.35+(R[b].own===-1&&T<8?1.5:0);
    cands.push({b,src,req,sc})}
  cands.sort((x,y)=>y.sc-x.sc);
  const targeted=new Set();
  for(const c of cands){let tot=c.src.reduce((t,a)=>t+avail(a),0);if(tot<c.req)continue;
    let want=Math.min(tot,c.req+2);const srcs=c.src.slice().sort((a,b)=>avail(b)-avail(a));
    for(const a of srcs){if(want<=0)break;const k=Math.min(avail(a),want);if(k>0){O.moves.push({f:a,t:c.b,n:k});left[a]-=k;want-=k}}
    targeted.add(c.b)}
  // 4) 후방 병력 전진
  const hot=mine.filter(r=>MAP[r].adj.some(j=>R[j].own!==s));
  for(const r of mine){if(hot.includes(r)||left[r]<=0)continue;
    let best=null,bd=1e9;for(const h of hot){const sc=DIST[r][h]*10-(need[h]-left[h]);if(sc<bd){bd=sc;best=h}}
    if(best==null)continue;let nx=null;for(const y of MAP[r].adj)if(R[y].own===s&&DIST[y][best]<DIST[r][best])nx=y;
    if(nx!=null){O.moves.push({f:r,t:nx,n:left[r]});left[r]=0}}
  // 전방끼리 재배치: 여유 있는 곳에서 부족한 이웃으로
  for(const r of hot){const sp=left[r]-need[r]-1;if(sp<=0)continue;const nb=MAP[r].adj.filter(j=>R[j].own===s&&need[j]-left[j]>0).sort((a,b)=>(need[b]-left[b])-(need[a]-left[a]))[0];
    if(nb!=null){const k=Math.min(sp,need[nb]-left[nb]);O.moves.push({f:r,t:nb,n:k});left[r]-=k;left[nb]+=k}}
  // 5) 공작
  if(!blind){
    const weak=enemyFront.filter(r=>deficit(r)>0).sort((a,b)=>deficit(b)-deficit(a));
    if(!opt.noDecoy&&weak.length&&deficit(weak[0])>=2&&bud>=COST.decoy+3){O.ops.push({k:'decoy',r:weak[0]});bud-=COST.decoy}
    if(!opt.noFake&&bud>=COST.fake+2&&rand(S)<.4){const opts=[];for(const a of enemyFront)for(const b of MAP[a].adj)if(R[b].own===e&&!targeted.has(b))opts.push([a,b]);
      if(opts.length){const[a,b]=opts[Math.floor(rand(S)*opts.length)];O.ops.push({k:'fake',f:a,t:b,n:Math.max(4,left[a]+2+Math.floor(rand(S)*3))});bud-=COST.fake}}
    for(const al of S.alert[s]){if(opt.noSweep||bud<COST.sweep+2)break;if(R[al.r].own===s&&!O.ops.some(o=>o.k==='sweep'&&o.r===al.r)){O.ops.push({k:'sweep',r:al.r});bud-=COST.sweep}}
    if(!opt.noCi&&bud>=10){const ciT=[CAP[s],...enemyFront.sort((a,b)=>MAP[b].val-MAP[a].val)].find(r=>R[r].own===s&&R[r].ci<(r===CAP[s]?2:1));if(ciT!=null){O.ops.push({k:'ci',r:ciT});bud-=COST.ci}}
  }
  // 6) 나머지 징집
  const keep=blind?0:2;
  const pri=front.slice().sort((a,b)=>(th[b]-left[b]-(O.recruit[b]||0))-(th[a]-left[a]-(O.recruit[a]||0)));
  let i=0;while(bud-keep>=COST.troop&&pri.length){const r=pri[i++%pri.length];O.recruit[r]=(O.recruit[r]||0)+1;bud-=COST.troop}
  if(!pri.length){while(bud>=COST.troop){O.recruit[CAP[s]]=(O.recruit[CAP[s]]||0)+1;bud-=COST.troop}}
  return O}

const API={plan};root.SFAI=API;if(typeof module!=='undefined')module.exports=API;
})(typeof globalThis!=='undefined'?globalThis:this);
