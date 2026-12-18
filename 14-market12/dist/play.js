(()=>{'use strict';
const M=Market,{assets,scenarios,SEED}=M,$=x=>document.getElementById(x), STORE='market12-v1';
const screen=$('screen'), nf=new Intl.NumberFormat('ko-KR'),won=n=>nf.format(Math.round(n))+'원', pct=M.fmtPct, esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let s,index=0,home=true,amount='',hint='',feeMode='buy',task;
try{const data=JSON.parse(localStorage.getItem(STORE));if(data?.v===1&&scenarios[data.mode]&&data.tape?.length===12&&data.month>=0&&data.month<=12)s=data;}catch{}
function save(){try{if(s)localStorage.setItem(STORE,JSON.stringify(s));}catch{}}
const trend=x=>x>0?'pos':x<0?'neg':'';
function feedback(msg){clearTimeout(task);$('toast').textContent=msg;task=setTimeout(()=>{$('toast').textContent='';},2700);}
function chart(a,b=null,alt='월별 자산 추이'){
 const all=b?a.concat(b):a,lo=Math.min(...all),hi=Math.max(...all),gap=Math.max(.01,hi-lo),low=lo-gap*.14,span=gap*1.28;
 const pts=line=>line.map((n,i)=>(24+i*304/Math.max(1,line.length-1))+','+(104-(n-low)/span*87)).join(' ');
 const last=pts(a).split(' ').at(-1).split(',');
 return '<div class="mini-chart"><svg viewBox="0 0 350 118" preserveAspectRatio="none" role="img" aria-label="'+alt+'"><path d="M23 24H328M23 51H328M23 78H328M23 105H328" stroke="#43495c" stroke-dasharray="4 4"/>'+(b?'<polyline points="'+pts(b)+'" fill="none" stroke="#8db9ff" stroke-dasharray="4 4" stroke-width="2"/>':'')+'<polyline points="'+pts(a)+'" fill="none" stroke="#d9f585" stroke-width="3" stroke-linejoin="round"/><circle cx="'+last[0]+'" cy="'+last[1]+'" r="4" fill="#d9f585"/></svg><div class="chart-caption"><span>시작</span><span>'+s.month+'개월 경과</span></div></div>';
}
function detail(){
 const a=assets[index],value=M.worth(s,index);
 return '<section class="panel tradebox" aria-label="거래 주문" id="tradebox"><p class="kicker">'+a.icon+' / '+a.sector+'</p><h2>'+a.name+'<small>보유 '+won(value)+'</small></h2><p class="muted">'+a.desc+'</p><p>가상 가격지수 <strong>'+s.prices[index].toFixed(1)+'</strong> <small class="'+trend(s.last[0]?.moves[index]??0)+'">'+(s.last[0]?pct(s.last[0].moves[index]):'개장')+'</small></p><details><summary>자산 가격 추이</summary>'+chart(s.series[index],null,a.name+' 가상 가격 추이')+'</details><label for="amount">주문 금액 (원)</label><input id="amount" type="number" inputmode="numeric" min="1000" step="1" value="'+esc(amount)+'" placeholder="예: 1,000,000"><div class="tools">'+[20,50,100].map(n=>'<button data-size="'+n+'">'+n+'%</button>').join('')+'</div><p class="statusline" id="baseinfo">간편 금액 기준: '+(feeMode==='buy'?'매수 가능 현금':'팔 수 있는 평가액')+' <button class="ghost" data-do="toggle" type="button">기준 변경</button></p><p class="muted" id="fee" aria-live="polite"></p><div class="orders"><button data-trade="buy">매수</button><button data-trade="sell" '+(value<1000?'disabled':'')+'>매도</button></div></section>';
}
function summary(){
 const v=M.nav(s),x=M.verdict(s);return '<div class="summary"><div><span>총 평가액</span><strong>'+won(v)+'</strong></div><div><span>보유 현금</span><strong>'+won(s.cash)+'</strong></div><div><span>누적 수익률</span><strong class="'+trend(x.p)+'">'+pct(x.p)+'</strong></div></div>';
}
function portfolio(){
 const v=M.nav(s),a=M.verdict(s),parts=[{name:'현금',value:s.cash,color:'#98a2b7'},...assets.map((r,i)=>({...r,value:M.worth(s,i)}))];
 return '<section class="panel"><p class="kicker">PORTFOLIO</p><h2>자산 흐름</h2><p class="muted">내 자산 <strong>'+pct(a.p)+'</strong> · 시장 지수 '+pct(a.b)+' · 최대낙폭 '+a.d.toFixed(1)+'%</p>'+chart(s.nav,s.ref,'내 자산과 시장 지수의 비교')+'<div class="legend"><span>● 내 자산</span><span style="color:var(--blue)">┄ 시장 지수</span></div><div class="alloc" aria-hidden="true">'+parts.map(p=>'<span style="width:'+(100*p.value/v)+'%;background:'+p.color+'"></span>').join('')+'</div><div class="legend">'+parts.filter(p=>p.value>=1000).map(p=>'<span><i style="background:'+p.color+'"></i>'+p.name+' '+(100*p.value/v).toFixed(0)+'%</span>').join('')+'</div></section>';
}
function results(){
 const r=s.last[0];if(!r)return '';
 return '<section class="panel" id="settled"><p class="kicker">MONTH '+r.month+' / 마감 결과</p><h2>'+esc(r.headline)+'</h2><div class="moves">'+assets.map((a,i)=>'<span>'+a.icon+' <b class="'+trend(r.moves[i])+'">'+pct(r.moves[i])+'</b></span>').join('')+'</div></section>';
}
function end(){
 const z=M.verdict(s),m=scenarios[s.mode],diff=z.p-z.b;
 return summary()+'<section class="hero"><p class="kicker">12 / 12 · FINAL REPORT</p><h2>'+(z.win?'미션 성공':'미션 미달')+'</h2><p>'+m.desc+'</p><p>시장 대비 <b>'+ (diff>=0?'+':'')+diff.toFixed(1)+'%p</b> · 최대낙폭 <b>'+z.d.toFixed(1)+'%</b> · 거래 수수료 '+won(s.fees)+'</p></section>'+portfolio()+'<div class="orders"><button data-do="replay">같은 시장 재도전</button><button data-do="home">시나리오 선택</button></div>'+results();
}
function fee(){const elm=$('fee');if(!elm)return;const n=Number(amount);elm.textContent=n>=1000&&Number.isSafeInteger(n)?'수수료 '+won(n*M.FEE)+' · 매수 결제액 '+won(n*(1+M.FEE)):'거래당 수수료 0.1% · 최소 1,000원';}
function render(){
 if(home){screen.innerHTML='<section class="hero"><svg viewBox="0 0 400 250" aria-hidden="true"><defs><pattern id="hgrid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0V27" stroke="#74745e" fill="none"/></pattern></defs><rect width="400" height="250" fill="url(#hgrid)"/><path d="M0 182l51-12 41 21 38-64 48 17 49-59 38 24 62-75 73-10" stroke="#d9f585" stroke-width="6" fill="none"/><path d="M0 204l51-28 41 23 38-21 48 3 49-25 38 15 62-42 73 15" stroke="#8db9ff" stroke-width="4" fill="none"/></svg><p class="kicker">1,000만 원 / 12개월 / 가상 시장</p><h2>장 마감까지,<br>열두 번의 선택.</h2><p>자동차 주식과 비트코인을 사고팔며 같은 시장에서 다른 결과를 만들어 보세요.</p></section>'+ (s?'<button class="hot full" data-do="resume">'+(s.done?'지난 결과 보기':(s.month+1)+'개월 차 이어하기')+'</button>':'')+'<section class="panel"><p class="kicker">SELECT A SCENARIO</p><h2>미션 고르기</h2><div class="home-grid">'+Object.entries(scenarios).map(([k,x],i)=>'<button class="mode" data-mode="'+k+'"><div><b>'+x.name+'</b><span>'+x.desc+'</span></div><i>0'+(i+1)+'</i></button>').join('')+'</div></section>';return;}
 if(s.done){screen.innerHTML=end();return;}
 const [headline,body,topic]=M.briefing(s);const m=scenarios[s.mode];
 screen.innerHTML=summary()+'<div class="statusline"><span>'+m.name+' · '+(s.month+1)+' / 12개월</span><button data-do="home">미션 선택</button></div><section class="news"><p class="kicker">장 시작 전 / '+topic+'</p><h2>'+headline+'</h2><p>'+body+'</p></section>'+results()+'<div class="board"><section class="panel"><p class="kicker">MARKET</p><h2>거래 종목</h2>'+assets.map((a,i)=>'<button class="row" data-index="'+i+'" aria-pressed="'+(i===index)+'"><span><span class="ticker">'+a.icon+'</span>'+a.name+'<small>'+a.sector+' · '+won(M.worth(s,i))+'</small></span><b class="pct '+trend(s.last[0]?.moves[i]??0)+'">'+(s.last[0]?pct(s.last[0].moves[i]):'변동 없음')+'</b></button>').join('')+'</section>'+detail()+'</div><div class="dock"><p><b>'+(s.month+1)+'개월 차</b> · 미션 '+m.limit+'% 낙폭 한도</p><button class="hot" data-do="next">'+(s.month===11?'최종 정산':'다음 달')+'</button></div>'+portfolio()+'<details class="panel"><summary>거래 기록 '+s.trades.length+'건</summary>'+s.trades.map(([m,i,side,n])=>'<div class="entry"><span>'+m+'개월 · '+assets[i].name+' '+(side==='buy'?'매수':'매도')+'</span><b>'+won(n)+'</b></div>').join('')+'</details>';fee();
}
screen.oninput=e=>{if(e.target.id==='amount'){amount=e.target.value;fee();}};
screen.onclick=e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const data=b.dataset;
 if(data.index!==undefined){index=Number(data.index);amount='';feeMode='buy';render();screen.querySelector('[data-index="'+index+'"]').focus({preventScroll:true});if(window.innerWidth<660)$('tradebox').scrollIntoView({block:'nearest'});return;}
 if(data.size){amount=String(Math.floor(M.cap(s,index,feeMode)*Number(data.size)/100));$('amount').value=amount;fee();return;}
 if(data.trade){const direction=data.trade,n=Number(amount);if(!M.trade(s,index,direction,n)){feedback(n<1000?'최소 1,000원을 입력하세요.':direction==='buy'?'수수료를 포함한 현금이 부족해요.':'보유 평가액 이내의 정수 금액을 입력하세요.');return;}amount='';save();render();feedback(assets[index].name+' '+(direction==='buy'?'매수 ':'매도 ')+won(n)+' 체결');return;}
 if(data.mode){if(s&&!s.done&&s.month+s.trades.length>0&&!confirm('현재 판을 끝내고 새 미션을 시작할까요?'))return;s=M.start(data.mode);home=false;index=0;amount='';feeMode='buy';}
 else if(data.do==='toggle'){feeMode=feeMode==='buy'?'sell':'buy';const a=$('baseinfo');a.firstChild.textContent='간편 금액 기준: '+(feeMode==='buy'?'매수 가능 현금 ':'팔 수 있는 평가액 ');return;}
 else if(data.do==='home')home=true;
 else if(data.do==='resume')home=false;
 else if(data.do==='replay'){s=M.start(s.mode,s.seed);amount='';index=0;}
 else if(data.do==='next'){if(!M.step(s))return;amount='';save();render();if(!s.done){feedback(s.month+'개월 마감 · 자산 '+won(M.nav(s)));window.scrollTo(0,0);}else window.scrollTo(0,0);return;}
 else return;
 save();render();window.scrollTo(0,0);
};
$('how').onclick=()=>$('guide').showModal();render();
})();
