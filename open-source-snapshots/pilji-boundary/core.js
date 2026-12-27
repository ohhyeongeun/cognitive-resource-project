// 필지: 경계를 긋다 — core rules (shared by the page and the node tools)
(function(root){
const T={LAND:0,ROAD:1,WATER:2};
// 지목: 건축물을 짓는 땅(대지)은 도로에 닿아야 하고(건축법 44조 접도), 농지·임야는 아니어도 됨
const FARM='전답과목임';const needsRoad=m=>m.kind!=='bo'&&!(m.j&&FARM.includes(m.j));
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function nbrs(i,n){const r=(i/n)|0,c=i%n,o=[];if(r>0)o.push(i-n);if(r<n-1)o.push(i+n);if(c>0)o.push(i-1);if(c<n-1)o.push(i+1);return o}
// level: {n, tiles:[], markers:[{cell,area,rect,kind?,orig?}], hasRoad, orig?:[] (환지: 종전 토지 주인, -1 없음)}
// 환지 단계: marker.cell=-1 (위치 자유), kind 'own'|'che'(체비지)|'bo'(보류지)
// assign: array length n*n, -1 unassigned, else marker index
function cost(lv,asg){const n=lv.n;let s=0;for(let i=0;i<n*n;i++){if(lv.tiles[i]!==T.LAND)continue;const r=(i/n)|0,c=i%n;
  if(c<n-1&&lv.tiles[i+1]===T.LAND&&asg[i]!==asg[i+1])s++;
  if(r<n-1&&lv.tiles[i+n]===T.LAND&&asg[i]!==asg[i+n])s++;}return s}
function check(lv,asg){const n=lv.n,M=lv.markers,res=M.map(()=>({size:0,cells:[],markers:0}));
  let empty=0,land=0;
  for(let i=0;i<n*n;i++){if(lv.tiles[i]!==T.LAND)continue;land++;const a=asg[i];if(a<0){empty++;continue}res[a].size++;res[a].cells.push(i)}
  const mAt={};M.forEach((m,k)=>mAt[m.cell]=k);
  const out=res.map((p,k)=>{const m=M[k];const st={size:p.size,area:m.area,ok:false,errs:[]};
    if(p.size!==m.area)st.errs.push(p.size<m.area?'small':'big');
    // connectivity (floating owners in 환지 stages have no fixed cell: start from any of theirs)
    const s0=m.cell>=0?m.cell:p.cells[0];
    if(p.size){const set=new Set(p.cells),seen=new Set([s0]),q=[s0];while(q.length){const x=q.pop();for(const y of nbrs(x,n))if(set.has(y)&&!seen.has(y)){seen.add(y);q.push(y)}}
      if(seen.size!==p.size)st.errs.push('split');}
    // 환지: 새 필지가 자기 종전 토지와 겹친 칸 수(조응), 하나도 안 겹치면 오류
    if(lv.orig&&m.kind==='own'){let mt=0;for(const x of p.cells)if(lv.orig[x]===k)mt++;st.match=mt;if(p.size&&!mt)st.errs.push('far');}
    // 합병: 조각(종전 필지)은 통째로만 묶음, 지목이 다른 조각은 합병 불가
    if(lv.pieces&&p.size){const P=lv.pieces;const pc=new Set(p.cells.map(x=>P[x]));let cut=false,mix=false;
      for(const q of pc){if(lv.pcells[q].some(x=>asg[x]!==k))cut=true;if(m.j&&lv.pj&&lv.pj[q]&&lv.pj[q]!==m.j)mix=true}
      if(cut)st.errs.push('cut');if(mix)st.errs.push('mix');}
    if(lv.hasRoad&&needsRoad(m)){let touch=false;for(const x of p.cells){for(const y of nbrs(x,n))if(lv.tiles[y]===T.ROAD){touch=true;break}if(touch)break}
      st.road=touch;if(!touch)st.errs.push('noroad');}
    if(m.rect&&p.size){let r0=n,r1=-1,c0=n,c1=-1;for(const x of p.cells){const r=(x/n)|0,c=x%n;r0=Math.min(r0,r);r1=Math.max(r1,r);c0=Math.min(c0,c);c1=Math.max(c1,c)}
      if((r1-r0+1)*(c1-c0+1)!==p.size)st.errs.push('rect');}
    st.ok=st.errs.length===0;return st});
  const done=empty===0&&out.every(s=>s.ok);
  const match=lv.orig?out.reduce((a,p)=>a+(p.match||0),0):0;
  return {parcels:out,empty,land,done,cost:cost(lv,asg),match}}
// randomized growth from markers with exact target areas — used as solver + reference finder
function growSolve(lv,rand,tries,opt){const bias=opt&&opt.bias&&lv.orig;const n=lv.n,M=lv.markers,N=n*n;let best=null,bestCost=1e9,found=0;const costs=[];
  for(let t=0;t<tries;t++){const asg=new Array(N).fill(-1);const size=M.map(()=>1);M.forEach((m,k)=>asg[m.cell]=k);
    let ok=true;
    // order: repeatedly pick the parcel with the fewest options (most constrained) that still needs cells
    for(;;){let pick=-1,pf=null,minf=1e9;
      for(let k=0;k<M.length;k++){if(size[k]>=M[k].area)continue;const fr=[];
        for(let i=0;i<N;i++)if(asg[i]===k)for(const y of nbrs(i,n))if(lv.tiles[y]===T.LAND&&asg[y]<0&&fr.indexOf(y)<0)fr.push(y);
        if(fr.length===0){ok=false;break}
        if(fr.length<minf||(fr.length===minf&&rand()<.5)){minf=fr.length;pick=k;pf=fr}}
      if(!ok||pick<0)break;
      // weight by compactness
      let tot=0;const w=pf.map(y=>{let c=0;for(const z of nbrs(y,n))if(asg[z]===pick)c++;let v=Math.pow(3,c-1)*(0.5+rand());if(bias&&lv.orig[y]===pick)v*=4;tot+=v;return v});
      let r=rand()*tot,j=0;for(;j<w.length-1;j++){r-=w[j];if(r<=0)break}
      asg[pf[j]]=pick;size[pick]++;}
    if(!ok)continue;const ch=check(lv,asg);if(!ch.done)continue;found++;costs.push(ch.cost);
    if(ch.cost<bestCost){bestCost=ch.cost;best=asg.slice()}}
  return {best,bestCost,found,costs}}
const api={T,rng,nbrs,cost,check,growSolve,FARM,needsRoad};
if(typeof module!=='undefined')module.exports=api;root.ParcelCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
