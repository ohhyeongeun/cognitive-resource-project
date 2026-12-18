(function(root){
'use strict';
const SEED=10000000,FEE=0.001;
const assets=[
 {id:'auto',name:'한빛모터스',sector:'자동차',icon:'AUTO',color:'#8be2c7',vol:2.4,desc:'완성차. 판매량·환율·소비 경기에 민감합니다.'},
 {id:'ev',name:'류진EV',sector:'전기차',icon:'EV',color:'#bca7ff',vol:3.9,desc:'가상의 전기차 성장주. 보조금, 배터리 비용과 금리에 민감합니다.'},
 {id:'btc',name:'비트코인',sector:'가상 코인',icon:'BTC',color:'#f6c778',vol:6.4,desc:'이 게임의 가상 비트코인. 실제 시세를 가져오지 않습니다.'},
 {id:'idx',name:'시장 ETF',sector:'주식 지수',icon:'ETF',color:'#8db9ff',vol:1.4,desc:'넓게 분산된 게임 내 주식 지수. 비교 기준도 이 자산을 따라갑니다.'},
 {id:'bond',name:'국채 ETF',sector:'채권',icon:'BOND',color:'#c4d0d6',vol:.65,desc:'게임 내 중기 국채. 금리 방향에 민감하고 가격이 하락할 수도 있습니다.'}
];
const E=[
 ['충전망 투자 발표','전기차 인프라 지출이 예상보다 커질 수 있다는 소식입니다.','자동차 · 전기차',[2.8,5.7,0.4,1.2,-.3]],
 ['기준금리 깜짝 인상','시장은 동결을 예상했습니다. 차입 비용 상승을 반영하기 시작합니다.','금리 · 위험자산',[-2.0,-4.2,-6.1,-2.3,-1.5]],
 ['차량 리콜 뉴스','한빛모터스의 주력 차종에 대한 모의 리콜 조사입니다. 결과는 아직 정해지지 않았습니다.','자동차',[-6.1,.6,.3,-.9,.4]],
 ['기관 코인 수요 확대','가상 운용사들이 코인 익스포저를 늘렸다는 보고가 나왔습니다.','비트코인',[.2,1.3,9.6,1.2,-.6]],
 ['고용 지표 둔화','신규 고용이 줄고 가계 지출도 둔화할 수 있다는 전망입니다.','경기 · 국채',[-4.3,-4.8,-3.3,-2.9,1.9]],
 ['배터리 원재료 급락','배터리 비용 완화를 기대하지만 제조사 간 가격 경쟁도 남아 있습니다.','전기차',[1.2,5.9,.5,1.0,-.1]],
 ['디지털 자산 규제 논쟁','가상 거래 규칙 개정안이 공개되며 위험 프리미엄이 바뀝니다.','비트코인',[-.1,-1.6,-12.0,-1.3,.1]],
 ['소비 깜짝 반등','할부 판매와 내구재 수요 지표가 예상보다 높습니다.','자동차 · 주식',[4.8,3.5,2.8,2.7,-.4]],
 ['물가 둔화 신호','금리 하락 기대가 높아졌습니다. 지표의 지속 가능성은 아직 판단하기 어렵습니다.','국채 · 주식',[1.2,3.1,3.7,1.6,1.4]],
 ['공급망 병목','완성차 부품의 가상 인도 기간이 늘어납니다. 재고가 있는 업체도 있습니다.','자동차 · 전기차',[-3.8,-3.0,.3,-.9,.3]],
 ['해외 전기차 보조금 조정','한 시장에서 보조금 적용 차종이 달라집니다. 판촉 비용 변화가 관건입니다.','전기차',[-.7,-5.6,.5,-.8,.2]],
 ['엇갈린 실적 발표','일부 자동차 업체의 수익성은 개선됐지만 전체 시장 전망은 엇갈립니다.','자동차 · 시장',[3.8,-1.3,.8,.9,.1]],
 ['코인 차익 실현','가격이 오른 뒤 가상시장의 매도 물량이 늘었습니다.','비트코인',[.2,-.6,-8.1,-.6,.3]],
 ['자동차 수출 호조','해외 신규 주문이 모의 전망치를 웃돕니다.','자동차',[5.4,2.4,.1,1.6,-.1]],
 ['시장의 조용한 달','뚜렷한 방향을 정할 만한 신규 재료가 많지 않습니다.','전 자산',[.8,.5,.9,.6,.25]]
];
const scenarios={
 autos:{name:'전기차 전환기',desc:'시장 ETF를 이기면서 고점 대비 낙폭을 15% 이내로 관리하세요.',first:0,drift:[.5,1.6,.3,.4,.15],mode:'autos',limit:15},
 coin:{name:'비트코인 과열장',desc:'수익률 12% 이상, 최대낙폭 20% 이내가 목표입니다.',first:3,drift:[.35,.55,1.8,.35,.15],mode:'coin',limit:20},
 shield:{name:'침체 속 방어',desc:'최종 원금을 지키고 최대낙폭을 8% 이내로 묶으세요.',first:4,drift:[-1.15,-1.4,-.8,-.8,.4],mode:'shield',limit:8}
};
const rand=(seed)=>{let k=seed>>>0;return ()=>{k=(k+0x6D2B79F5)|0;let x=Math.imul(k^k>>>15,1|k);x^=x+Math.imul(x^x>>>7,61|x);return ((x^x>>>14)>>>0)/4294967296;};};
const round=(n)=>Math.round(n*100)/100;
const fmtPct=(n)=>((n>0?'+':'')+n.toFixed(1)+'%');
function start(mode='autos',seed=Date.now()){
 if(!Object.hasOwn(scenarios,mode))mode='autos';
 const sc=scenarios[mode],r=rand(seed), deck=E.map((_,i)=>i).filter(i=>i!==sc.first);
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 const ids=[sc.first,...deck.slice(0,11)];
 const tape=ids.map((id,m)=>({id,moves:assets.map((a,i)=>round(E[id][3][i]+sc.drift[i]+(r()+r()-1)*a.vol))}));
 return {v:1,mode,seed:Number(seed)>>>0,cash:SEED,units:[0,0,0,0,0],prices:[100,100,100,100,100],tape,month:0,peak:SEED,dd:0,fees:0,last:[],trades:[],nav:[SEED],ref:[SEED],series:assets.map(()=>[100]),done:false};
}
const worth=(s,i)=>s.units[i]*s.prices[i];
const nav=(s)=>s.cash+s.units.reduce((a,_,i)=>a+worth(s,i),0);
const benchmark=(s)=>SEED*s.prices[3]/100;
function mark(s){const n=nav(s);s.peak=Math.max(n,s.peak);s.dd=Math.max(s.dd,1-n/s.peak);}
function cap(s,i,side){return side==='buy'?Math.floor(s.cash/(1+FEE)+1e-7):Math.floor(worth(s,i)+1e-7);}
function trade(s,i,side,value){
 if(s.done||!Number.isInteger(i)||!assets[i]||!['buy','sell'].includes(side)||!Number.isSafeInteger(value)||value<1000||value>cap(s,i,side))return false;
 const f=value*FEE;
 if(side==='buy'){s.units[i]+=value/s.prices[i];s.cash-=value+f;}
 else{s.units[i]=Math.max(0,s.units[i]-value/s.prices[i]);s.cash+=value-f;}
 s.cash=Math.max(0,s.cash);s.fees+=f;mark(s);
 s.trades.unshift([s.month+1,i,side,value]);s.trades=s.trades.slice(0,16);
 return true;
}
function briefing(s){const e=E[s.tape[Math.min(11,s.month)].id];return [e[0],e[1],e[2]];}
function step(s){
 if(s.done)return false;
 const card=s.tape[s.month];s.prices=s.prices.map((p,i)=>p*(1+card.moves[i]/100));s.cash*=1.001;mark(s);
 const n=nav(s),ref=benchmark(s);
 s.series.forEach((line,i)=>line.push(s.prices[i]));
 s.nav.push(n);s.ref.push(ref);s.last.unshift({month:s.month+1,headline:E[card.id][0],moves:card.moves.slice(),value:n});
 s.month++;s.done=s.month===12;return true;
}
function verdict(s){
 const p=(nav(s)/SEED-1)*100,b=(benchmark(s)/SEED-1)*100,d=s.dd*100;
 const win=(s.mode==='autos'?p>b:s.mode==='coin'?p>=12:p>=0)&&d<=scenarios[s.mode].limit;
 return {p,b,d,win};
}
const api={assets,scenarios,SEED,FEE,fmtPct,start,nav,worth,trade,cap,step,briefing,benchmark,verdict};
if(typeof module!=='undefined')module.exports=api;else root.Market=api;
})(globalThis);
