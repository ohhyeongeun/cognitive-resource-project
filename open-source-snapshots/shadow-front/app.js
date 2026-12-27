/* 그림자 전선 — 화면과 조작 */
{
const {MAP,CAP,COST,TASK,MAXT,MAXAG,DOCWIN,HUB}=SF;
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S=null,aiO=null,intc=[],ord=null,sel=CAP[0],selAg=null,tab='region',diff='normal',fakeN=6,lastTurnLog=[];
const OWN=['우리 땅','흑요 연방','중립'];const ownName=o=>o===0?'청람 공화국':o===1?'흑요 연방':'중립';

/* ---------- 해안선 ---------- */
const COAST=(()=>{const pts=[];let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<72;i++){const t=i/72*Math.PI*2,w=1+.05*Math.sin(t*5+1)+.035*Math.sin(t*11)+(rnd()-.5)*.04;
    pts.push([500+Math.cos(t)*478*w,350+Math.sin(t)*330*w])}
  return 'M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L')+'Z'})();
const ISLES=[[60,90,22,14],[945,620,24,15],[880,70,14,9],[110,640,16,10],[505,28,10,7],[495,676,11,7]];

/* ---------- 명령 도우미 ---------- */
const spent=()=>SF.cost(ord),left=()=>S.bud[0]-spent();
const outOf=f=>ord.moves.filter(m=>m.f===f).reduce((t,m)=>t+m.n,0);
const mv=(f,t)=>ord.moves.find(m=>m.f===f&&m.t===t);
const agOrd=a=>{let o=ord.agents.find(x=>x.id===a.id);if(!o){o={id:a.id,task:a.task};ord.agents.push(o)}return o};
const hasOp=(k,r)=>ord.ops.findIndex(o=>o.k===k&&(o.r===r||o.id===r));
function afford(c){if(left()>=c)return true;toast('예산이 모자랍니다');return false}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),1800)}

/* ---------- 정보 표시 ---------- */
function intelOf(r){const g=S.reg[r];
  if(g.own===0)return{txt:String(g.tr),cls:'ex'};
  if(g.own===-1)return{txt:String(g.tr),cls:'ex'};
  const x=SF.estimate(S,0,r);
  if(x.none)return{txt:'?',cls:'unk',x};
  const lo=Math.max(0,Math.round(x.lo)),hi=Math.round(x.hi);
  const txt=x.sure===2&&!x.conflict&&x.age===0?String(lo):lo===hi?'≈'+lo:lo+'~'+hi;
  return{txt,cls:(x.age>0?'old ':'')+(x.sure===2&&x.age===0?'ex':'rng')+(x.conflict?' cf':''),x}}
const docs=()=>{const D=S.docs[0];return{all:D.length,ok:D.filter(d=>d.ok).length}};

/* ---------- 지도 ---------- */
function star(x,y,r){let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;p+=(i?'L':'M')+(x+Math.cos(a)*rr).toFixed(1)+','+(y+Math.sin(a)*rr).toFixed(1)}return p+'Z'}
function arrow(f,t,cls,label,off){const A=MAP[f],B=MAP[t];const dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy*(off||0),ny=ux*(off||0);
  const x1=A.x+ux*30+nx,lw=String(label).length*9+18,y1=A.y+uy*30+ny,x2=B.x-ux*34+nx,y2=B.y-uy*34+ny,mx=(x1+x2)/2,my=(y1+y2)/2;
  return `<g class="${cls}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><g transform="translate(${mx},${my})"><rect x="${-lw/2}" y="-12" width="${lw}" height="24" rx="12"/><text y="5">${esc(label)}</text></g></g>`}
function drawMap(){
  const R=S?S.reg:MAP.map(r=>({own:r.home,tr:0}));
  let h=`<defs><clipPath id="land"><path d="${COAST}"/>${ISLES.map(i=>`<ellipse cx="${i[0]}" cy="${i[1]}" rx="${i[2]}" ry="${i[3]}"/>`).join('')}</clipPath>
  <pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" class="hb"/><line x1="0" y1="0" x2="0" y2="9" class="hl"/></pattern>
  <marker id="ah0" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10Z" class="mk0"/></marker>
  <marker id="ah1" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10Z" class="mk1"/></marker>
  <marker id="ah2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10Z" class="mk2"/></marker></defs>
  <rect width="1000" height="700" class="sea"/>
  <g class="waves">${[120,260,400,540].map(y=>`<path d="M0,${y} q30,-8 60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0" transform="translate(${(y*7)%60-60},0)"/>`).join('')}</g>
  <g clip-path="url(#land)"><rect width="1000" height="700" class="landbase"/>`;
  const adjSel=S&&sel!=null&&R[sel].own===0?MAP[sel].adj:[];
  for(const r of MAP){const g=R[r.id];const unk=S&&g.own===1&&intelOf(r.id).cls.includes('unk');
    h+=`<path d="M${r.poly.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L')}Z" class="rg o${g.own}${unk?' fog':''}${sel===r.id?' sel':''}${adjSel.includes(r.id)?' near':''}" data-r="${r.id}"/>`;
    if(unk)h+=`<path d="M${r.poly.map(p=>p.join(',')).join('L')}Z" fill="url(#hatch)" class="nohit"/>`}
  // 경계선·전선
  for(const r of MAP)for(const e of r.edges||[]){const f=R[r.id].own!==R[e.q].own;h+=`<line x1="${e.a[0]}" y1="${e.a[1]}" x2="${e.b[0]}" y2="${e.b[1]}" class="${f?'front':'bd'}"/>`}
  h+=`</g><path d="${COAST}" class="coast"/>${ISLES.map(i=>`<ellipse cx="${i[0]}" cy="${i[1]}" rx="${i[2]}" ry="${i[3]}" class="isle"/>`).join('')}`;
  if(sel!=null){const r=MAP[sel];h+=`<path d="M${r.poly.map(p=>p.join(',')).join('L')}Z" class="selo" clip-path="url(#land)"/>`}
  // 이름·병력
  for(const r of MAP){const g=R[r.id];
    if(r.cap)h+=`<path d="${star(r.x-34,r.y-24,11)}" class="cap o${g.own}"/>`;
    if(r.hub)h+=`<g class="hub" transform="translate(${r.x-36},${r.y-30})"><line x1="0" y1="0" x2="0" y2="16"/><line x1="-6" y1="16" x2="6" y2="16"/><path d="M-7,-5 a10,10 0 0,1 14,0 M-11,-9 a16,16 0 0,1 22,0"/></g>`;
    h+=`<text x="${r.x}" y="${r.y+36}" class="nm">${esc(r.name)}</text><text x="${r.x}" y="${r.y+52}" class="vl">${'●'.repeat(r.val)}</text>`;
    if(S){const I=intelOf(r.id);const w=Math.max(30,I.txt.length*11+14);
      h+=`<g class="tb o${g.own} ${I.cls}" transform="translate(${r.x},${r.y})"><rect x="${-w/2}" y="-15" width="${w}" height="30" rx="15"/><text y="6">${esc(I.txt)}</text></g>`;
      const rc=ord&&ord.recruit[r.id];if(rc)h+=`<g class="rc" transform="translate(${r.x+w/2+4},${r.y-16})"><rect x="0" y="-10" width="28" height="20" rx="10"/><text x="14" y="5">+${rc}</text></g>`;
      if(ord&&hasOp('decoy',r.id)>=0)h+=`<text x="${r.x}" y="${r.y-24}" class="tag">위장 부대</text>`}}
  if(S){
    // 감청한 적 명령
    intc.forEach((m,i)=>{if(m.rec!=null)h+=`<text x="${MAP[m.rec].x}" y="${MAP[m.rec].y-26}" class="tag t1">징집 +${m.n}</text>`;else h+=arrow(m.f,m.t,'ar a1','감청 '+m.n,-10)});
    if(ord){ord.moves.forEach(m=>h+=arrow(m.f,m.t,'ar a0',String(m.n),8));
      ord.ops.filter(o=>o.k==='fake').forEach(o=>h+=arrow(o.f,o.t,'ar a2','가짜',0))}
    // 요원
    const mine=SF.agentsOf(S,0);const cnt={};
    for(const a of mine){const o=ord&&ord.agents.find(x=>x.id===a.id);const at=a.loc;cnt[at]=(cnt[at]||0)+1;const k=cnt[at]-1;const r=MAP[at];
      const x=r.x+24+k*22,y=r.y-30;
      if(o&&o.to!=null)h+=`<line x1="${x}" y1="${y}" x2="${MAP[o.to].x+20}" y2="${MAP[o.to].y-30}" class="agmv"/>`;
      h+=`<g class="ag${selAg===a.id?' on':''}" data-ag="${a.id}" transform="translate(${x},${y})"><circle r="11"/><text y="4">${esc(a.code[0])}</text></g>`}}
  $('map').innerHTML=h}

/* ---------- 옆 패널 ---------- */
function stepper(act,attrs,val,minus,plus){return `<span class="stp"><button data-act="${act}" ${attrs} data-d="-1" ${minus?'':'disabled'} aria-label="줄이기">−</button><b>${val}</b><button data-act="${act}" ${attrs} data-d="1" ${plus?'':'disabled'} aria-label="늘리기">+</button></span>`}
function opBtn(k,r,label,desc,disabled){const on=hasOp(k,r)>=0;return `<div class="op"><button data-act="op" data-k="${k}" data-r="${r}" class="${on?'on':''}" ${disabled&&!on?'disabled':''}>${on?'취소':label} <small>${COST[k]}</small></button><span>${desc}</span></div>`}
function paneRegion(){const r=MAP[sel],g=S.reg[sel];
  let h=`<div class="rh o${g.own}"><h2>${esc(r.name)}</h2><span>${ownName(g.own)} · 가치 ${r.val}${r.cap?' · 수도':''}${r.hub?' · 중앙 통신소':''}</span></div>`;
  if(r.hub)h+=`<p class="note">화담을 쥔 쪽은 이웃한 적 지역의 무전을 요원 없이도 감청한다.</p>`;
  if(g.own===0){const out=outOf(sel);
    h+=`<div class="big"><b>${g.tr}</b><span>병력${out?` · 출동 ${out}`:''}${ord.recruit[sel]?` · 징집 +${ord.recruit[sel]}`:''}</span></div>`;
    h+=`<h3>징집 <small>1명당 ${COST.troop}, 다음 턴부터 움직임</small></h3><div class="row">${stepper('rec',`data-r="${sel}"`,ord.recruit[sel]||0,ord.recruit[sel]>0,left()>=COST.troop)}</div>`;
    h+=`<h3>이동·공격 <small>이웃 지역으로 보낼 병력</small></h3>`;
    for(const t of r.adj){const m=mv(sel,t),n=m?m.n:0,I=intelOf(t),tg=S.reg[t];
      h+=`<div class="mvrow"><span><i class="dot o${tg.own}"></i>${esc(MAP[t].name)} <small>${tg.own===0?'아군':tg.own===-1?'중립 '+tg.tr:'추정 '+esc(I.txt)}</small></span>${stepper('mv',`data-f="${sel}" data-t="${t}"`,n,n>0,out<g.tr)}</div>`}
    h+=`<h3>방첩·공작</h3>`;
    h+=`<div class="op"><button data-act="op" data-k="ci" data-r="${sel}" class="${hasOp('ci',sel)>=0?'on':''}" ${g.ci>=3?'disabled':''}>${hasOp('ci',sel)>=0?'취소':'방첩 강화'} <small>${COST.ci}</small></button><span>방첩 등급 ${g.ci}/3. 숨은 적 요원을 잡을 확률이 오르고, 2등급부터는 잡은 요원을 이중간첩으로 돌릴 수 있다.</span></div>`;
    h+=opBtn('sweep',sel,'방첩 수색','이번 턴 이 지역의 적 요원 적발 확률을 크게 올린다.');
    h+=opBtn('decoy',sel,'위장 부대',`이번 턴과 다음 턴, 적의 관측에 병력이 ${SF.P.decoy}명쯤 더 많아 보인다. 현장에 침투한 정찰 요원에게는 잘 안 통한다.`);
    const en=r.adj.filter(t=>S.reg[t].own===1);
    if(en.length){const f=ord.ops.find(o=>o.k==='fake');
      h+=`<div class="op col"><span>허위 교신 <small>${COST.fake}</small>: 이곳에서 적 지역을 칠 것처럼 가짜 무전을 흘린다. 적이 감청하고 있으면 엉뚱한 곳에 병력을 묶는다.</span><div class="row">${en.map(t=>`<button data-act="fake" data-f="${sel}" data-t="${t}" class="${f&&f.f===sel&&f.t===t?'on':''}">→ ${esc(MAP[t].name)}</button>`).join('')}${stepper('fakeN','',fakeN,fakeN>1,fakeN<20)}</div></div>`}
  }else if(g.own===-1){h+=`<div class="big"><b>${g.tr}</b><span>중립 수비대 (공개 정보)</span></div><p class="note">중립 지역은 움직이지 않는다. 방어 보정 1.3배를 넘는 병력으로 들어가면 차지한다.</p>`}
  else{const I=intelOf(sel),raw=S.intel[0][sel]||{},x=I.x||{};
    h+=`<div class="big ${I.cls}"><b>${esc(I.txt)}</b><span>추정 병력${x.age>0&&!x.none?` · ${x.age}턴 묵은 정보`:''}${x.none?' · 정보 없음':''}</span></div>`;
    h+=`<h3>정보 출처</h3><ul class="src">`;
    if(raw.border)h+=`<li><b>국경 관측</b> ${raw.border.lo}~${raw.border.hi}명 <small>${raw.t===S.turn?'이번 턴':(S.turn-raw.t)+'턴 전'} · 범위가 넓고 위장에 속기 쉽다</small></li>`;
    if(raw.agent){const a=S.ag.find(q=>q.id===raw.agent.id);h+=`<li><b>요원 '${esc(a?a.code:'?')}' 보고</b> ${raw.agent.v}명 <small>${raw.agent.exact?'정찰 임무, 정확한 숫자':'다른 임무 중 목격, ±1'}${a&&a.vet?` · ${a.vet}턴 검증`:' · 미검증'}</small></li>`}
    if(!raw.border&&!raw.agent)h+=`<li>이번 턴 들어온 정보가 없다. 국경에 닿거나 요원을 보내야 보인다.</li>`;
    h+=`</ul>`;
    if(x.conflict)h+=`<p class="warn">요원 보고와 국경 관측이 크게 어긋난다. 요원이 포섭돼 거짓 보고를 하고 있거나, 적이 위장 부대를 썼을 수 있다. 요원 검증으로 가려낼 수 있다.</p>`;
    const ic=intc.filter(m=>m.f===sel||m.t===sel||m.rec===sel);
    if(ic.length)h+=`<h3>감청 보고</h3><ul class="src">${ic.map(m=>m.rec!=null?`<li>${esc(MAP[m.rec].name)}에서 징집 ${m.n}명</li>`:`<li>${esc(MAP[m.f].name)} → ${esc(MAP[m.t].name)} 병력 ${m.n} 이동 명령</li>`).join('')}</ul><p class="note">감청 내용에는 적이 흘린 가짜 교신이 섞일 수 있다. 출발지 병력 추정과 맞춰 보라.</p>`}
  const here=SF.agentsOf(S,0).filter(a=>a.loc===sel);
  if(here.length)h+=`<h3>이곳의 우리 요원</h3>`+here.map(a=>`<button class="chip" data-act="selag" data-id="${a.id}">${esc(a.code)} · ${TASK[agOrd0(a).task]}</button>`).join('');
  return h}
function agOrd0(a){return ord.agents.find(x=>x.id===a.id)||a}
function paneAgents(){const A=SF.agentsOf(S,0),d=docs();
  let h=`<div class="docs"><div><b>${d.ok}</b><span>검증된 기밀</span></div><div><b>${d.all}</b><span>받은 문서</span></div><div><b>${DOCWIN}</b><span>승리 목표</span></div></div>
  <p class="note">검증된 진본 기밀이 ${DOCWIN}건 모이면 적의 전쟁 계획을 꿰뚫어 승리한다. 포섭당한 요원은 위조 문서를 넘긴다. 검증하면 진위가 가려진다.</p>`;
  h+=`<div class="op"><button data-act="hire" class="${ord.hire?'on':''}" ${A.length>=MAXAG&&!ord.hire?'disabled':''}>${ord.hire?'모집 취소':'새 요원 모집'} <small>${COST.agent}</small></button><span>요원 ${A.length}/${MAXAG}. 새 요원은 다음 턴 청람성에 나타난다.</span></div>`;
  for(const a of A){const o=agOrd0(a),r=MAP[a.loc],un=S.docs[0].filter(x=>x.from===a.id&&!x.ok).length,g=S.reg[a.loc];
    h+=`<div class="agc${selAg===a.id?' on':''}" data-act="selag" data-id="${a.id}"><div class="agh"><i>${esc(a.code[0])}</i><b>${esc(a.code)}</b><span>${esc(r.name)} (${ownName(g.own)}) · ${a.heat}턴째 ${TASK[a.task]}</span></div>`;
    if(selAg===a.id){
      const tasks=g.own===1?['recon','intercept','steal','sabotage','idle']:['idle'];
      h+=`<h3>임무</h3><div class="row">${tasks.map(t=>`<button data-act="task" data-id="${a.id}" data-task="${t}" class="${o.task===t&&o.to==null?'on':''}">${TASK[t]}</button>`).join('')}</div>`;
      if(g.own!==1)h+=`<p class="note">임무는 적 지역에 들어가야 맡길 수 있다.</p>`;
      h+=`<h3>이동 <small>한 턴에 한 칸, 이동하는 턴엔 임무를 쉰다</small></h3><div class="row">${r.adj.map(t=>`<button data-act="amove" data-id="${a.id}" data-to="${t}" class="${o.to===t?'on':''}"><i class="dot o${S.reg[t].own}"></i>${esc(MAP[t].name)}</button>`).join('')}</div>`;
      h+=`<div class="op"><button data-act="op" data-k="vet" data-r="${a.id}" class="${hasOp('vet',a.id)>=0?'on':''}">${hasOp('vet',a.id)>=0?'취소':'요원 검증'} <small>${COST.vet}</small></button><span>${a.vet?`${a.vet}턴에 검증함. `:'아직 검증 안 함. '}이중간첩이면 관계를 끊고 위조 문서를 폐기한다.${un?` 미검증 문서 ${un}건.`:''}</span></div>`;
      h+=`<p class="note">${TASK.recon}: 그 지역 병력을 정확히 보고, 이웃 지역도 국경처럼 관측. ${TASK.intercept}: 그 지역과 이웃에서 나가는 적 명령을 미리 듣고, 그쪽에서 오는 공격을 미리 대비(방어 +${SF.P.fore}). ${TASK.steal}: 매 턴 기밀 1건(수도는 2건). ${TASK.sabotage}: 병력 −${SF.P.sab}, 그 지역 수입 차단. 같은 곳에 오래 머물수록, 위험한 임무일수록 잘 잡힌다.</p>`}
    h+=`</div>`}
  if(!A.length)h+=`<p class="note">요원이 없다. 새 요원을 모집하라.</p>`;
  return h}
function paneOrders(){let h=`<h3>이번 턴 명령서 <small>지출 ${spent()} / 예산 ${S.bud[0]}</small></h3><ul class="olist">`;let n=0;
  for(const k in ord.recruit){n++;h+=`<li><span>징집: ${esc(MAP[k].name)} +${ord.recruit[k]}</span><button data-act="del" data-kind="rec" data-r="${k}">삭제</button></li>`}
  ord.moves.forEach((m,i)=>{n++;h+=`<li><span>이동: ${esc(MAP[m.f].name)} → ${esc(MAP[m.t].name)} ${m.n}명${S.reg[m.t].own!==0?' (공격)':''}</span><button data-act="del" data-kind="mv" data-i="${i}">삭제</button></li>`});
  if(ord.hire){n++;h+=`<li><span>요원 모집</span><button data-act="hire">삭제</button></li>`}
  ord.agents.forEach(o=>{const a=S.ag.find(x=>x.id===o.id);if(o.to==null&&o.task===a.task)return;n++;h+=`<li><span>요원 '${esc(a.code)}': ${o.to!=null?esc(MAP[o.to].name)+'(으)로 이동':TASK[o.task]}</span><button data-act="del" data-kind="ag" data-id="${o.id}">삭제</button></li>`});
  ord.ops.forEach((o,i)=>{n++;const nm={decoy:'위장 부대',ci:'방첩 강화',sweep:'방첩 수색',vet:'요원 검증',fake:'허위 교신'}[o.k];
    const tx=o.k==='fake'?`${MAP[o.f].name} → ${MAP[o.t].name} ${o.n}명`:o.k==='vet'?S.ag.find(a=>a.id===o.id).code:MAP[o.r].name;
    h+=`<li><span>${nm}: ${esc(tx)}</span><button data-act="del" data-kind="op" data-i="${i}">삭제</button></li>`});
  if(!n)h+=`<li><span>아직 내린 명령이 없다. 지도에서 우리 지역을 눌러 시작하라.</span></li>`;
  h+=`</ul><p class="note">요원 임무는 바꾸지 않으면 지난 턴 임무를 그대로 이어간다. 남은 예산은 다음 턴으로 넘어간다.</p>`;
  return h}
function paneBrief(){const T=S.turn;let h='';
  const L=S.log.filter(x=>x.s===0&&x.turn===T-1);
  if(intc.length){h+=`<h3>감청 보고 <small>이번 턴 적의 명령</small></h3><ul class="src">${intc.map(m=>m.rec!=null?`<li data-act="sel" data-r="${m.rec}">${esc(MAP[m.rec].name)}에서 징집 ${m.n}명</li>`:`<li data-act="sel" data-r="${m.t}"><b>${esc(MAP[m.f].name)} → ${esc(MAP[m.t].name)}</b> 병력 ${m.n}</li>`).join('')}</ul><p class="note">감청 결과는 적이 흘린 가짜 교신일 수 있다.</p>`}
  else if(T>1)h+=`<p class="note">이번 턴 감청된 적 명령은 없다. 감청 요원을 적 전선에 두거나 화담을 차지하면 적 명령이 들린다.</p>`;
  if(T===1)h+=`<h3>작전 개시 전 브리핑</h3><ul class="src"><li>흑요 연방이 동쪽에서 국경을 맞대고 있다. 정면 병력 싸움만으로는 이기기 어렵다.</li><li>요원 '${esc(SF.agentsOf(S,0)[0].code)}'가 청람성에서 대기 중이다. 요원 탭에서 적지로 보내라.</li><li>중앙의 화담은 감청 기지다. 쥐면 이웃한 적 지역의 무전이 들린다.</li><li>적 요원도 우리 땅에서 기밀을 빼간다. 위쪽 '새어 나간 기밀'이 늘면 그 지역에 방첩 수색을 걸고, 수도의 방첩 등급을 올려라.</li><li>승리: 흑요성 함락, 검증된 기밀 ${DOCWIN}건, 또는 ${MAXT}턴 뒤 점수(땅의 가치 + 진본 기밀).</li></ul>`;
  if(L.length)h+=`<h3>${T-1}턴 결과</h3><ul class="log">${L.map(x=>`<li class="k${x.k}" ${x.r!=null?`data-act="sel" data-r="${x.r}"`:''}>${esc(x.txt)}</li>`).join('')}</ul>`;
  return h}
function render(){if(!S)return;drawMap();
  const d=docs(),v=[SF.vp(S,0)];
  $('hTurn').textContent=`${Math.min(S.turn,MAXT)} / ${MAXT}`;
  $('hBud').textContent=`${left()}`;$('hInc').textContent=`+${SF.income(S,0)}`;
  $('hDoc').textContent=`${d.ok} / ${DOCWIN}`;$('hDocAll').textContent=d.all>d.ok?`미검증 ${d.all-d.ok}`:'';
  const lk=S.docs[1].filter(x=>x.real).length;$('hLeak').textContent=`${lk} / ${DOCWIN}`;$('hLeak').classList.toggle('hot',lk>=DOCWIN/2);
  $('hVp').textContent=String(v[0]-S.docs[0].length+S.docs[0].filter(x=>x.ok).length);
  document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  $('pane').innerHTML=tab==='region'?paneRegion():tab==='agents'?paneAgents():tab==='orders'?paneOrders():paneBrief();
  $('spend').textContent=`지출 ${spent()} · 남음 ${left()}`;
  const cnt=Object.keys(ord.recruit).length+ord.moves.length+ord.ops.length+ord.hire+ord.agents.filter(o=>o.to!=null||o.task!==S.ag.find(a=>a.id===o.id).task).length;
  $('tabOrd').textContent=`명령서${cnt?' '+cnt:''}`;
  $('tabBrief').textContent=`브리핑${intc.length?' '+intc.length:''}`}

/* ---------- 조작 ---------- */
function act(el){const A=el.dataset.act,n=k=>+el.dataset[k];
  if(A==='rec'){const r=n('r'),d=n('d');if(d>0&&!afford(COST.troop))return;ord.recruit[r]=Math.max(0,(ord.recruit[r]||0)+d);if(!ord.recruit[r])delete ord.recruit[r]}
  else if(A==='mv'){const f=n('f'),t=n('t'),d=n('d');let m=mv(f,t);if(d>0&&outOf(f)>=S.reg[f].tr)return;if(!m){m={f,t,n:0};ord.moves.push(m)}m.n+=d;if(m.n<=0)ord.moves.splice(ord.moves.indexOf(m),1)}
  else if(A==='op'){const k=el.dataset.k,r=n('r'),i=hasOp(k,r);if(i>=0)ord.ops.splice(i,1);else{if(!afford(COST[k]))return;ord.ops.push(k==='vet'?{k,id:r}:{k,r})}}
  else if(A==='fake'){const f=n('f'),t=n('t'),i=ord.ops.findIndex(o=>o.k==='fake');const same=i>=0&&ord.ops[i].f===f&&ord.ops[i].t===t;
    if(i>=0)ord.ops.splice(i,1);if(!same){if(!afford(COST.fake))return;ord.ops.push({k:'fake',f,t,n:fakeN})}}
  else if(A==='fakeN'){fakeN=Math.max(1,Math.min(20,fakeN+n('d')));ord.ops.filter(o=>o.k==='fake').forEach(o=>o.n=fakeN)}
  else if(A==='hire'){if(ord.hire)ord.hire=0;else{if(!afford(COST.agent))return;ord.hire=1}}
  else if(A==='selag'){const id=n('id');selAg=selAg===id&&tab==='agents'&&el.classList.contains('agc')?null:id;tab='agents'}
  else if(A==='task'){const a=S.ag.find(x=>x.id===n('id')),o=agOrd(a);o.task=el.dataset.task;delete o.to}
  else if(A==='amove'){const a=S.ag.find(x=>x.id===n('id')),o=agOrd(a),t=n('to');if(o.to===t)delete o.to;else o.to=t}
  else if(A==='del'){const k=el.dataset.kind;if(k==='rec')delete ord.recruit[n('r')];if(k==='mv')ord.moves.splice(n('i'),1);if(k==='op')ord.ops.splice(n('i'),1);if(k==='ag')ord.agents=ord.agents.filter(o=>o.id!==n('id'))}
  else if(A==='sel'){sel=n('r');tab='region'}
  render()}
function select(r){sel=r;tab='region';render();if(innerWidth<900)$('side').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}

/* ---------- 턴 ---------- */
function beginTurn(){aiO=SF.sanitize(S,1,SFAI.plan(S,1,{}));intc=SF.intercepts(S,0,aiO);ord=SF.blank();selAg=null}
function endTurn(){if(!S||S.over)return;SF.resolve(S,ord,aiO);
  if(S.over){render();showEnd();return}
  beginTurn();tab='brief';render();$('map').classList.remove('pulse');void $('map').getBoundingClientRect();$('map').classList.add('pulse')}
function start(d){diff=d;S=SF.newGame({diff:d});sel=CAP[0];tab='brief';beginTurn();$('title').classList.remove('on');$('end').classList.remove('on');render()}
function showEnd(){const o=S.over,w=o.win;const st=S.st;const turned=S.ag.filter(a=>a.side===0&&a.turned);const forged=S.docs[0].filter(d=>!d.real).length;
  $('endH').textContent=w===0?'승리':w===1?'패배':'무승부';$('endWhy').textContent=o.why;
  $('endStats').innerHTML=[['점수',`${SF.vp(S,0)} 대 ${SF.vp(S,1)}`],['진본 기밀',`${S.docs[0].filter(d=>d.real).length} 대 ${S.docs[1].filter(d=>d.real).length}`],['잡아낸 적 요원',`${st[0].caught}명 (포섭 ${st[0].turned})`],['잃은 요원',`${st[0].agLost}명`],['감청으로 막아낸 공격',`${st[0].fore}회`],['포섭당한 채 남은 요원',turned.length?turned.map(a=>a.code).join(', '):'없음'],['손에 쥔 위조 문서',`${forged}건`]].map(r=>`<tr><th>${r[0]}</th><td>${esc(r[1])}</td></tr>`).join('');
  $('end').classList.add('on')}

/* ---------- 연결 ---------- */
$('map').addEventListener('click',e=>{const ag=e.target.closest('[data-ag]');if(ag&&S){selAg=+ag.dataset.ag;tab='agents';render();return}
  const p=e.target.closest('[data-r]');if(p&&S)select(+p.dataset.r)});
$('side').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled&&S)act(b);const t=e.target.closest('[data-tab]');if(t){tab=t.dataset.tab;render()}});
$('go').addEventListener('click',endTurn);
$('reset').addEventListener('click',()=>{if(!S)return;ord=SF.blank();render();toast('이번 턴 명령을 모두 지웠다')});
document.querySelectorAll('[data-diff]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-diff]').forEach(x=>x.classList.toggle('on',x===b));diff=b.dataset.diff}));
$('startBtn').addEventListener('click',()=>start(diff));
$('again').addEventListener('click',()=>{$('end').classList.remove('on');$('title').classList.add('on')});
$('endMap').addEventListener('click',()=>$('end').classList.remove('on'));
document.querySelectorAll('[data-help]').forEach(b=>b.addEventListener('click',()=>$('help').classList.add('on')));
$('helpClose').addEventListener('click',()=>$('help').classList.remove('on'));
$('newBtn').addEventListener('click',()=>$('title').classList.add('on'));
addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.modal.on').forEach(m=>{if(m.id!=='title'||S)m.classList.remove('on')})});
drawMap();
globalThis.__sf={get S(){return S},get ord(){return ord},get intc(){return intc},start,endTurn,act,select,render,setTab:t=>{tab=t;render()}};
}
