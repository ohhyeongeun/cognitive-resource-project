/* 그림자 전선 — 규칙 엔진 (브라우저와 Node 공용) */
(function(root){
'use strict';
const W=1000,H=700,MAXT=20,MAXAG=4;
const COST={troop:3,agent:3,decoy:2,fake:1,ci:3,sweep:2,vet:2};
const P={det:.02,ciDet:.09,risk:{recon:.02,intercept:.03,steal:.05,sabotage:.09},heat:.02,sweepDet:.4,bw:3,bn:2,decoy:4,fore:.5,sab:2,def:1.3};
const SIDE=['청람 공화국','흑요 연방'];
const TASK={idle:'대기',recon:'정찰',intercept:'감청',steal:'기밀 탈취',sabotage:'파괴 공작',move:'이동 중'};
const DOCWIN=12;
const CODE=[['까치','수달','부엉이','고슴도치','두더지','너구리','박쥐','다람쥐'],['갈가마귀','살쾡이','늑대','올빼미','족제비','여우','독수리','승냥이']];

/* ---------- 지도 ---------- */
const HOME=[['청람성',130,350,3],['솔목',240,160,1],['은포',220,545,2],['가람진',330,285,1],['서림',345,445,1],['백운',395,105,2],['노을목',385,610,1]];
const ENEMY=['흑요성','갈대목','묵포','철령진','잿빛골','검운','서리목'];
function clip(poly,r,q){const out=[],f=p=>(p[0]-r.x)**2+(p[1]-r.y)**2-(p[0]-q.x)**2-(p[1]-q.y)**2;
  for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length],fa=f(a),fb=f(b);
    if(fa<=0)out.push(a);
    if((fa<0&&fb>0)||(fa>0&&fb<0)){const t=fa/(fa-fb);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
  return out}
function buildMap(){
  const R=[];
  HOME.forEach((b,i)=>R.push({name:b[0],x:b[1],y:b[2],val:b[3],home:0,cap:i===0}));
  R.push({name:'청석',x:480,y:205,val:2,home:-1});
  R.push({name:'화담',x:500,y:350,val:3,home:-1,hub:true});
  R.push({name:'붉은여울',x:520,y:495,val:2,home:-1});
  HOME.forEach((b,i)=>R.push({name:ENEMY[i],x:W-b[1],y:H-b[2],val:b[3],home:1,cap:i===0}));
  R.forEach((r,i)=>{r.id=i;let p=[[0,0],[W,0],[W,H],[0,H]];R.forEach((q,j)=>{if(i!==j)p=clip(p,r,q)});r.poly=p;r.adj=[]});
  for(const r of R){const p=r.poly;for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length];
    if(Math.hypot(a[0]-b[0],a[1]-b[1])<10)continue;const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],d=Math.hypot(m[0]-r.x,m[1]-r.y);
    for(const q of R)if(q!==r&&Math.abs(Math.hypot(m[0]-q.x,m[1]-q.y)-d)<0.5){if(!r.adj.includes(q.id))r.adj.push(q.id);if(r.id<q.id)(r.edges=r.edges||[]).push({q:q.id,a,b})}}}
  return R}
const MAP=buildMap();
const CAP=[0,MAP.findIndex(r=>r.home===1&&r.cap)];
function dist(a){const d=MAP.map(()=>1e9),q=[a];d[a]=0;while(q.length){const x=q.shift();for(const y of MAP[x].adj)if(d[y]>d[x]+1){d[y]=d[x]+1;q.push(y)}}return d}
const DIST=MAP.map((_,i)=>dist(i));
function stepToward(a,b){if(a===b)return a;let best=a;for(const y of MAP[a].adj)if(DIST[y][b]<DIST[best][b])best=y;return best}

/* ---------- 난수 ---------- */
function rand(S){let a=(S.rs=(S.rs+0x6D2B79F5)|0);let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function ri(S,lo,hi){return lo+Math.floor(rand(S)*(hi-lo+1))}

/* ---------- 게임 생성 ---------- */
function newGame(o={}){
  const S={turn:1,rs:(o.seed==null?Math.floor(Math.random()*4294967296):o.seed)>>>0,diff:o.diff||'normal',
    reg:MAP.map(r=>({own:r.home,tr:r.cap?6:r.home===-1?(r.hub?5:3):(r.val===2?3:2),ci:r.cap?1:0,sab:false,decoy:null,sweep:false})),
    bud:[6,6],docs:[[],[]],ag:[],nid:1,used:[0,0],intel:[[],[]],fake:[[],[]],alert:[[],[]],log:[],over:null,
    st:[0,1].map(()=>({won:0,lost:0,caught:0,turned:0,agLost:0,sab:0,intc:0,fore:0}))};
  if(S.diff==='hard')S.bud[1]+=3;
  hire(S,0);hire(S,1);
  observe(S,0);observe(S,1);
  return S}
function hire(S,s){const a={id:S.nid++,side:s,code:CODE[s][S.used[s]++%8]+(S.used[s]>8?'-'+Math.ceil(S.used[s]/8):''),loc:CAP[s],task:'idle',turned:false,alive:true,moved:false,vet:0,heat:0,since:S.turn};S.ag.push(a);return a}
function income(S,s){let v=0;S.reg.forEach((g,i)=>{if(g.own===s&&!g.sab)v+=MAP[i].val});
  if(s===1)v=Math.round(v*({easy:.8,normal:1,hard:1.25}[S.diff]||1));return v}
function vp(S,s){let v=0;S.reg.forEach((g,i)=>{if(g.own===s)v+=MAP[i].val});return v+S.docs[s].filter(d=>d.real).length}
function docCount(S,s){const D=S.docs[s];return{all:D.length,ok:D.filter(d=>d.ok).length}}
function agentsOf(S,s){return S.ag.filter(a=>a.side===s&&a.alive)}

/* ---------- 명령 비용·검증 ---------- */
function blank(){return{recruit:{},moves:[],agents:[],hire:0,ops:[]}}
function cost(O){let c=(O.hire?COST.agent:0);for(const k in O.recruit)c+=O.recruit[k]*COST.troop;for(const o of O.ops)c+=COST[o.k];return c}
function sanitize(S,s,O){
  O=O||blank();const R=S.reg,out=blank();let bud=S.bud[s];
  if(O.hire&&bud>=COST.agent&&agentsOf(S,s).length<MAXAG&&R[CAP[s]].own===s){out.hire=1;bud-=COST.agent}
  const seenOp=new Set();
  for(const o of O.ops||[]){if(bud<COST[o.k])continue;let ok=false;
    if(o.k==='decoy'||o.k==='sweep')ok=R[o.r]&&R[o.r].own===s&&!seenOp.has(o.k+o.r);
    if(o.k==='ci')ok=R[o.r]&&R[o.r].own===s&&R[o.r].ci<3&&!seenOp.has('ci'+o.r);
    if(o.k==='fake')ok=R[o.f]&&R[o.f].own===s&&R[o.t]&&R[o.t].own===1-s&&MAP[o.f].adj.includes(o.t)&&o.n>0&&!seenOp.has('fake');
    if(o.k==='vet'){const a=S.ag.find(a=>a.id===o.id);ok=a&&a.side===s&&a.alive&&!seenOp.has('vet'+o.id)}
    if(ok){seenOp.add(o.k+(o.r??o.id??''));out.ops.push(Object.assign({},o));bud-=COST[o.k]}}
  for(const k in O.recruit||{}){const r=+k;let n=Math.floor(O.recruit[k]);if(!(R[r]&&R[r].own===s)||n<=0)continue;
    n=Math.min(n,Math.floor(bud/COST.troop));if(n>0){out.recruit[r]=n;bud-=n*COST.troop}}
  const left=R.map(g=>g.tr);
  for(const m of O.moves||[]){const n=Math.floor(m.n);if(!(R[m.f]&&R[m.f].own===s&&MAP[m.f].adj.includes(m.t)&&n>0))continue;
    const k=Math.min(n,left[m.f]);if(k>0){left[m.f]-=k;out.moves.push({f:m.f,t:m.t,n:k})}}
  const done=new Set();
  for(const g of O.agents||[]){const a=S.ag.find(a=>a.id===g.id);if(!a||a.side!==s||!a.alive||done.has(a.id))continue;done.add(a.id);
    const o={id:a.id,task:TASK[g.task]&&g.task!=='move'?g.task:a.task};if(g.to!=null&&MAP[a.loc].adj.includes(g.to))o.to=g.to;out.agents.push(o)}
  return out}

/* ---------- 감청 ---------- */
const HUB=MAP.findIndex(r=>r.hub);
function covers(S,s){const c=new Set();if(S.reg[HUB].own===s)MAP[HUB].adj.forEach(j=>{if(S.reg[j].own===1-s)c.add(j)});for(const a of S.ag)if(a.side===s&&a.alive&&!a.moved&&a.task==='intercept'&&!a.turned&&S.reg[a.loc].own===1-s){c.add(a.loc);MAP[a.loc].adj.forEach(j=>c.add(j))}return c}
function hasEar(S,s){return S.reg[HUB].own===s||S.ag.some(a=>a.side===s&&a.alive&&!a.moved&&a.task==='intercept'&&S.reg[a.loc].own===1-s)}
/* s 가 상대 명령 eo 중 무엇을 엿들을 수 있나 (가짜 교신 포함) */
function intercepts(S,s,eo){const out=[];if(!eo)return out;const c=covers(S,s);
  for(const m of eo.moves)if(c.has(m.f))out.push({f:m.f,t:m.t,n:m.n});
  for(const k in eo.recruit)if(c.has(+k))out.push({rec:+k,n:eo.recruit[k]});
  if(hasEar(S,s))for(const o of eo.ops)if(o.k==='fake')out.push({f:o.f,t:o.t,n:o.n,fake:true});
  // 섞어서 진짜·가짜가 순서로 드러나지 않게
  out.sort((a,b)=>(a.f??a.rec)-(b.f??b.rec)||(a.t??0)-(b.t??0));
  return out.map(x=>{const y=Object.assign({},x);delete y.fake;y._fake=!!x.fake;return y})}

/* ---------- 정보 관측 ---------- */
function lie(S,v){return v>=4?Math.max(0,v-3-ri(S,0,1)):v+3+ri(S,0,2)}
function observe(S,s){
  const e=1-s,T=S.turn,I=S.intel[s];
  const eyes=new Set();for(const a of S.ag)if(a.side===s&&a.alive&&!a.turned&&!a.moved&&a.task==='recon'){eyes.add(a.loc);MAP[a.loc].adj.forEach(j=>eyes.add(j))}
  for(const r of MAP){const g=S.reg[r.id];
    if(g.own===s){I[r.id]={own:1,v:g.tr,t:T};continue}
    if(g.own===-1){I[r.id]={neu:1,v:g.tr,t:T};continue}
    const dec=g.decoy&&g.decoy.side===e?P.decoy:0;
    let border=null,agent=null;
    if(eyes.has(r.id)||r.adj.some(j=>S.reg[j].own===s)){const c=Math.max(0,g.tr+dec+ri(S,-P.bn,P.bn));border={lo:Math.max(0,c-P.bw),hi:c+P.bw}}
    for(const a of S.ag){if(a.side!==s||!a.alive||a.loc!==r.id||a.moved)continue;let v,exact=a.task==='recon';
      if(a.turned)v=lie(S,g.tr);else if(exact)v=g.tr+(dec&&rand(S)<.3?dec:0);else v=Math.max(0,g.tr+dec+ri(S,-1,1));
      if(!agent||(exact&&!agent.exact))agent={v,id:a.id,exact}}
    const prev=I[r.id]||{t:0};
    I[r.id]=(border||agent)?{border,agent,t:T}:Object.assign({},prev,{stale:1})}}
/* 정보 해석: s 가 보기에 r 의 병력 */
function estimate(S,s,r,opt){const g=S.reg[r],I=S.intel[s][r];opt=opt||{};
  if(g.own===s||g.own===-1)return{v:g.tr,lo:g.tr,hi:g.tr,sure:2,age:0};
  if(!I||!I.t)return{v:MAP[r].cap?7:4,lo:null,hi:null,sure:0,age:99,none:1};
  const age=S.turn-I.t,b=I.border,a=opt.noAgent?null:I.agent;
  let conflict=false;if(a&&b&&(a.v<b.lo-1||a.v>b.hi+1))conflict=true;
  let v,lo,hi,sure;
  if(a&&!conflict){v=a.v;lo=a.exact?a.v:a.v-1;hi=a.exact?a.v:a.v+1;sure=a.exact?2:1}
  else if(b){v=(b.lo+b.hi)/2;lo=b.lo;hi=b.hi;sure=1}
  else if(a){v=a.v;lo=a.v-1;hi=a.v+1;sure=0}
  else return{v:MAP[r].cap?7:4,lo:null,hi:null,sure:0,age:99,none:1};
  if(age>0){v+=age*.8;hi+=Math.ceil(age*1.5);sure=0}
  return{v,lo,hi,sure,age,conflict,agentId:a&&a.id}}

/* ---------- 전투 ---------- */
function fight(S,A,D,mult){ // 반환: [승자 0=공격 1=방어, 생존]
  if(A<=0)return[1,D];if(D<=0)return[0,A];
  const a=A*(0.8+0.4*rand(S)),d=D*mult*(0.8+0.4*rand(S));
  if(a>d)return[0,Math.max(1,Math.round(A*Math.sqrt(1-(d/a)**2)))];
  return[1,Math.max(0,Math.round(D*Math.sqrt(1-(a/d)**2)))]}

/* ---------- 턴 처리 ---------- */
function L(S,s,txt,k,r){S.log.push({turn:S.turn,s,txt,k:k||'i',r})}
function resolve(S,o0,o1){
  if(S.over)return S;
  const O=[sanitize(S,0,o0),sanitize(S,1,o1)],R=S.reg,T=S.turn;S.lastOrders=O;S.log=S.log.filter(x=>x.turn>=T-2);
  for(const s of[0,1])S.bud[s]-=cost(O[s]);
  S.ag.forEach(a=>a.moved=false);
  for(const s of[0,1]){if(O[s].hire){const a=hire(S,s);L(S,s,`새 요원 '${a.code}' 모집`,'ag',a.loc)}
    for(const g of O[s].agents){const a=S.ag.find(x=>x.id===g.id);if(a.task!==g.task)a.heat=0;a.task=g.task;if(g.to!=null){a.loc=g.to;a.moved=true;a.heat=0}}}
  // 공작·방첩
  for(const s of[0,1])for(const o of O[s].ops){const e=1-s;
    if(o.k==='decoy'){R[o.r].decoy={side:s,until:T+1};L(S,s,`${MAP[o.r].name}에 위장 부대 배치`,'op',o.r)}
    if(o.k==='ci'){R[o.r].ci++;L(S,s,`${MAP[o.r].name} 방첩 등급 ${R[o.r].ci}`,'op',o.r)}
    if(o.k==='sweep'){R[o.r].sweep=true;L(S,s,`${MAP[o.r].name} 방첩 수색 실시`,'op',o.r)}
    if(o.k==='fake'){S.fake[e].push({f:o.f,t:o.t,n:o.n,turn:T,src:s});L(S,s,`허위 교신 송출: ${MAP[o.f].name} → ${MAP[o.t].name} 공격 ${o.n}`,'op',o.t)}
    if(o.k==='vet'){const a=S.ag.find(x=>x.id===o.id);
      if(a.turned){a.alive=false;S.st[s].agLost++;L(S,s,`검증 결과: '${a.code}'는 이중간첩이었다. 관계를 끊었다`,'warn',a.loc);L(S,e,`포섭했던 상대 요원의 정체가 들통났다`,'ag',a.loc)}
      else{a.vet=T;L(S,s,`검증 결과: '${a.code}' 이상 없음`,'ag',a.loc)}
      const mine=S.docs[s].filter(d=>d.from===a.id&&!d.ok);const bad=mine.filter(d=>!d.real).length;mine.forEach(d=>d.ok=true);
      if(bad){S.docs[s]=S.docs[s].filter(d=>d.real);L(S,s,`'${a.code}'가 넘긴 문서 중 ${bad}건은 위조였다. 폐기했다`,'warn',a.loc)}
      else if(mine.length)L(S,s,`'${a.code}'의 문서 ${mine.length}건 진본 확인`,'ag',a.loc)}}
  S.fake.forEach((f,i)=>S.fake[i]=f.filter(x=>x.turn>=T-1));
  // 요원 적발
  for(const a of S.ag){if(!a.alive)continue;const g=R[a.loc],e=1-a.side;if(g.own!==e)continue;
    const ctrl=a.turned?e:a.side;if(ctrl===e)continue;
    const p=P.det+P.ciDet*g.ci+(P.risk[a.task]||0)+P.heat*a.heat+(g.sweep?P.sweepDet:0);
    if(rand(S)<p){S.st[e].caught++;
      if(g.ci>=2&&a.task!=='sabotage'&&rand(S)<.6){a.turned=true;S.st[e].turned++;L(S,e,`${MAP[a.loc].name}에서 상대 요원 '${a.code}' 체포, 이중간첩으로 포섭했다. 상대는 아직 모른다`,'ag',a.loc)}
      else{a.alive=false;S.st[a.side].agLost++;L(S,e,`${MAP[a.loc].name}에서 상대 요원을 체포했다`,'ag',a.loc);L(S,a.side,`요원 '${a.code}'와 연락이 끊겼다 (${MAP[a.loc].name})`,'warn',a.loc)}}}
  // 파괴 공작
  for(const a of S.ag){if(!a.alive||a.moved||a.task!=='sabotage')continue;const g=R[a.loc];if(g.own!==1-a.side)continue;
    if(a.turned){L(S,a.side,`'${a.code}' 보고: ${MAP[a.loc].name} 파괴 공작 성공`,'op',a.loc);continue}
    g.tr=Math.max(0,g.tr-P.sab);g.sab=true;S.st[a.side].sab++;
    L(S,a.side,`'${a.code}' 보고: ${MAP[a.loc].name} 파괴 공작 성공`,'op',a.loc);L(S,1-a.side,`${MAP[a.loc].name}에서 파괴 공작이 일어났다. 적 요원이 숨어 있다`,'warn',a.loc);S.alert[1-a.side].push({r:a.loc,turn:T})}
  // 기밀 탈취
  for(const a of S.ag){if(!a.alive||a.moved||a.task!=='steal')continue;const g=R[a.loc];if(g.own!==1-a.side)continue;
    const k=MAP[a.loc].cap?2:1;for(let i=0;i<k;i++)S.docs[a.side].push({real:!a.turned,from:a.id,turn:T,ok:false});
    L(S,a.side,`'${a.code}'가 ${MAP[a.loc].name}에서 기밀 문서 ${k}건을 빼냈다`,'op',a.loc);
    if(!a.turned){if(g.ci>=1){L(S,1-a.side,`${MAP[a.loc].name}에서 기밀이 새고 있다`,'warn',a.loc);S.alert[1-a.side].push({r:a.loc,turn:T})}else L(S,1-a.side,`어딘가에서 기밀이 새고 있다는 첩보가 있다`,'warn')}}
  for(const a of S.ag)if(a.alive&&!a.moved&&a.task!=='idle')a.heat++;
  // 이동·전투
  const fore=[covers(S,0),covers(S,1)];
  for(const s of[0,1])for(const m of O[s].moves){m.n=Math.min(m.n,R[m.f].tr);R[m.f].tr-=m.n}
  const arr=MAP.map(()=>[0,0]),from=MAP.map(()=>[[],[]]);
  for(const s of[0,1])for(const m of O[s].moves)if(m.n>0){arr[m.t][s]+=m.n;from[m.t][s].push(m.f)}
  for(const r of MAP){const g=R[r.id];const a=arr[r.id];
    for(const s of[0,1])if(a[s]&&g.own===s){g.tr+=a[s];a[s]=0}
    let att=-1,n=0;
    if(a[0]&&a[1]){const[w,k]=fight(S,a[0],a[1],1);att=w===0?0:1;n=k;
      L(S,0,`${r.name} 들판에서 양군 충돌, ${w===0?'우리가 이겼다':'우리가 밀렸다'}`,'b',r.id);L(S,1,`${r.name} 들판에서 양군 충돌, ${w===1?'우리가 이겼다':'우리가 밀렸다'}`,'b',r.id)}
    else if(a[0]){att=0;n=a[0]}else if(a[1]){att=1;n=a[1]}
    if(att<0||n<=0)continue;
    const d=g.own;let mult=P.def+(r.cap?.2:0);let fw=false;
    if(d>=0&&from[r.id][att].some(f=>fore[d].has(f))){mult+=P.fore;fw=true;S.st[d].fore++}
    const def=g.tr,[w,k]=fight(S,n,def,mult);
    const who=d<0?'중립군':SIDE[d];
    if(w===0){g.own=att;g.tr=k;g.ci=0;g.decoy=null;S.st[att].won++;if(d>=0)S.st[d].lost++;
      L(S,att,`${r.name} 점령 (공격 ${n} 대 방어 ${def}${fw?', 적이 미리 알고 있었다':''}) 남은 병력 ${k}`,'b',r.id);
      if(d>=0)L(S,d,`${r.name}을(를) 빼앗겼다 (적 ${n} 대 우리 ${def}${fw?', 감청 경보에도':''})`,'b',r.id)}
    else{g.tr=k;if(d>=0)S.st[d].won++;
      L(S,att,`${r.name} 공격 실패 (공격 ${n} 대 ${who} ${def}${fw?'. 적이 미리 대비하고 있었다. 작전이 샌 것 같다':''})`,'b',r.id);
      if(d>=0)L(S,d,`${r.name} 방어 성공 (적 ${n} 대 우리 ${def}${fw?', 감청으로 미리 대비':''})`,'b',r.id)}}
  // 징집
  for(const s of[0,1])for(const k in O[s].recruit)if(R[k].own===s)R[k].tr+=O[s].recruit[k];
  // 정리
  R.forEach(g=>{if(g.decoy&&g.decoy.until<=T)g.decoy=null;g.sweep=false});
  for(const a of S.ag){if(!a.alive)continue;const own=R[a.loc].own;if(a.turned&&own===a.side){/* 아군 땅으로 돌아오면 이중간첩도 그대로 */}}
  for(const s of[0,1])S.alert[s]=S.alert[s].filter(x=>x.turn>=T-2);
  // 승패
  const capLost=[R[CAP[0]].own!==0,R[CAP[1]].own!==1];
  if(capLost[0]&&capLost[1])S.over={win:-1,why:'양국 수도 동시 함락'};
  else if(capLost[1])S.over={win:0,why:`${MAP[CAP[1]].name} 함락`};
  else if(capLost[0])S.over={win:1,why:`${MAP[CAP[0]].name} 함락`};
  if(!S.over){const d=[0,1].map(s=>S.docs[s].filter(x=>x.ok&&x.real).length);
    if(d[0]>=DOCWIN&&d[1]>=DOCWIN)S.over={win:-1,why:'양측 모두 기밀 확보'};else if(d[0]>=DOCWIN)S.over={win:0,why:`검증된 기밀 ${DOCWIN}건 확보`};else if(d[1]>=DOCWIN)S.over={win:1,why:`상대가 검증된 기밀 ${DOCWIN}건 확보`}}
  S.turn++;
  for(const s of[0,1]){S.bud[s]+=income(S,s)}
  R.forEach(g=>g.sab=false);
  if(!S.over&&S.turn>MAXT){const v=[vp(S,0),vp(S,1)];S.over={win:v[0]>v[1]?0:v[1]>v[0]?1:-1,why:`${MAXT}턴 종료, 점수 ${v[0]} 대 ${v[1]}`}}
  observe(S,0);observe(S,1);
  return S}

/* ---------- 불변식 검사 (테스트용) ---------- */
function check(S){const errs=[];
  S.reg.forEach((g,i)=>{if(!(g.tr>=0)||!Number.isInteger(g.tr))errs.push('troops '+i+'='+g.tr);if(![-1,0,1].includes(g.own))errs.push('owner '+i);if(g.ci<0||g.ci>3)errs.push('ci '+i)});
  for(const s of[0,1]){if(S.bud[s]<0)errs.push('budget '+s+'='+S.bud[s]);if(agentsOf(S,s).length>MAXAG+1)errs.push('agents '+s)}
  for(const a of S.ag)if(a.loc<0||a.loc>=MAP.length)errs.push('agent loc');
  return errs}

const API={P,DOCWIN,HUB,docCount,W,H,MAXT,MAXAG,COST,SIDE,TASK,MAP,CAP,DIST,stepToward,rand,ri,newGame,income,vp,agentsOf,blank,cost,sanitize,intercepts,covers,hasEar,observe,estimate,resolve,check};
root.SF=API;if(typeof module!=='undefined')module.exports=API;
})(typeof globalThis!=='undefined'?globalThis:this);
