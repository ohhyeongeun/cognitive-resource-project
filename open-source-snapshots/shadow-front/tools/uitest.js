// 화면 조작 시험: node tools/uitest.js <jsdom 설치 폴더>
// 실제 페이지(index.html)를 jsdom에 띄우고 버튼·지도 클릭만으로 여러 판을 끝까지 둔다.
const path=require('path'),fs=require('fs');
const {JSDOM}=require(path.join(process.argv[2]||'.','node_modules','jsdom'));
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let errors=[];
function load(){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/'});
  const w=dom.window;w.addEventListener('error',e=>errors.push(e.message));w.HTMLElement.prototype.scrollIntoView=function(){};w.matchMedia=()=>({matches:false});
  return w}
const click=(w,el)=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const q=(w,s)=>w.document.querySelector(s);
const assert=(c,m)=>{if(!c)throw new Error(m)};
let games=0,wins={0:0,1:0,'-1':0},turnsTot=0,checks=0;
for(let g=0;g<6;g++){const w=load();const G=w.__sf;
  click(w,q(w,`[data-diff="${['easy','normal','hard'][g%3]}"]`));click(w,q(w,'#startBtn'));
  assert(!q(w,'#title').classList.contains('on'),'title still shown');
  while(!G.S.over){const S=G.S,SF=w.SF;
    // 1) 우리 지역 하나를 지도에서 눌러 징집
    const mine=S.reg.map((r,i)=>r.own===0?i:-1).filter(i=>i>=0);
    const front=mine.filter(i=>SF.MAP[i].adj.some(j=>S.reg[j].own!==0));
    const r=front[S.turn%front.length]??mine[0];
    click(w,q(w,`#map path[data-r="${r}"]`));assert(q(w,'#pane h2').textContent===SF.MAP[r].name,'region pane');
    let guard=0;while(q(w,`[data-act="rec"][data-d="1"]:not([disabled])`)&&guard++<3)click(w,q(w,`[data-act="rec"][data-d="1"]`));
    // 2) 공격: 이웃 중 추정이 약한 곳으로 병력 전부-1
    const tg=SF.MAP[r].adj.filter(t=>S.reg[t].own!==0).sort((a,b)=>SF.estimate(S,0,a).v-SF.estimate(S,0,b).v)[0];
    if(tg!=null&&S.reg[r].tr>=SF.estimate(S,0,tg).v*1.6+1){for(let i=0;i<S.reg[r].tr-1;i++){const b=q(w,`[data-act="mv"][data-t="${tg}"][data-d="1"]`);if(!b||b.disabled)break;click(w,b)}}
    // 3) 요원: 지도에서 요원 표시를 눌러 적 수도 쪽으로 이동, 도착하면 기밀 탈취
    for(const a of SF.agentsOf(S,0)){const el=q(w,`#map [data-ag="${a.id}"]`);assert(el,'agent marker');click(w,el);
      if(S.reg[a.loc].own===1){const t=q(w,`[data-act="task"][data-id="${a.id}"][data-task="${a.loc===SF.CAP[1]?'steal':S.turn%2?'intercept':'recon'}"]`);if(t)click(w,t)}
      else{const nx=SF.stepToward(a.loc,SF.CAP[1]);const b=q(w,`[data-act="amove"][data-id="${a.id}"][data-to="${nx}"]`);assert(b,'move btn');click(w,b)}}
    // 4) 요원 모집, 문서 검증, 공작 하나씩
    click(w,q(w,'[data-tab="agents"]'));const hire=q(w,'[data-act="hire"]');if(hire&&!hire.disabled&&!hire.classList.contains('on')&&S.bud[0]-SF.cost(G.ord)>=12)click(w,hire);
    const un=S.docs[0].filter(d=>!d.ok);if(un.length>=3){const id=un[0].from;if(S.ag.find(a=>a.id===id&&a.alive)){click(w,q(w,`.agc[data-id="${id}"]`));const v=q(w,`[data-act="op"][data-k="vet"][data-r="${id}"]`);if(v&&!v.classList.contains('on'))click(w,v)}}
    click(w,q(w,`#map path[data-r="${front[0]}"]`));const fk=q(w,'[data-act="fake"]');if(fk&&S.turn%3===0)click(w,fk);
    const dc=q(w,'[data-act="op"][data-k="decoy"]');if(dc&&S.turn%4===1)click(w,dc);
    // 5) 명령서·브리핑 탭이 그려지는지
    click(w,q(w,'[data-tab="orders"]'));assert(q(w,'.olist'),'orders list');
    click(w,q(w,'[data-tab="brief"]'));
    const spentBefore=SF.cost(G.ord);assert(spentBefore<=S.bud[0],'overspent in UI');
    const t0=S.turn;click(w,q(w,'#go'));checks++;
    assert(G.S.over||G.S.turn===t0+1,'turn did not advance');
    const errs=SF.check(G.S);assert(!errs.length,'invariant '+errs.join(','));
    assert(w.document.querySelectorAll('#map path.rg').length===SF.MAP.length,'map regions');
    if(G.S.turn>SF.MAXT+2)throw new Error('no end')}
  assert(q(w,'#end').classList.contains('on'),'end screen');
  games++;wins[G.S.over.win]++;turnsTot+=G.S.turn-1;
  console.log(`판 ${g+1} (${['쉬움','보통','어려움'][g%3]}): ${q(w,'#endH').textContent} · ${q(w,'#endWhy').textContent}`);
  click(w,q(w,'#again'));assert(q(w,'#title').classList.contains('on'),'back to title');}
console.log(`UI 시험 ${games}판, ${checks}턴 클릭 진행, 스크립트 오류 ${errors.length}`);if(errors.length)console.log(errors.slice(0,5));
process.exit(errors.length?1:0);
