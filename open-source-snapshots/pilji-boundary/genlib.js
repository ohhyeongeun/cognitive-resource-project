// 필지: 경계를 긋다 — map generator (shared)
(function(root){
const C=root.ParcelCore||require('./core.js');const {T,rng,nbrs}=C;
const MAXA=9;
function makeMap(n,road,water,rand){const t=new Array(n*n).fill(T.LAND);
  if(road){const horiz=rand()<.5;const k=1+Math.floor(rand()*(n-2));
    for(let j=0;j<n;j++)t[horiz?k*n+j:j*n+k]=T.ROAD;
    if(n>=6){ // branch from main road to an edge
      const p=1+Math.floor(rand()*(n-2));const dir=rand()<.5?-1:1;
      for(let s=k+dir;s>=0&&s<n;s+=dir)t[horiz?s*n+p:p*n+s]=T.ROAD;}}
  if(water){if(n<7){ // pond 2-3 cells
      for(let a=0;a<40;a++){const i=Math.floor(rand()*n*n);if(t[i]!==T.LAND)continue;const ps=[i];for(const y of nbrs(i,n))if(t[y]===T.LAND&&ps.length<2+(rand()<.5?1:0))ps.push(y);if(ps.length>=2){ps.forEach(x=>t[x]=T.WATER);break}}}
    else{ // river from an edge, meandering, crossing road = bridge(road stays)
      const vert=rand()<.5;let c=Math.floor(rand()*n);const len=n;for(let s=0;s<len;s++){const i=vert?s*n+c:c*n+s;if(t[i]===T.LAND)t[i]=T.WATER;
        if(rand()<.4){const c2=Math.max(0,Math.min(n-1,c+(rand()<.5?-1:1)));const i2=vert?s*n+c2:c2*n+s;if(t[i2]===T.LAND)t[i2]=T.WATER;c=c2;}}}}
  return t}
const BUILD=['대','대','대','장','학','창','차','주'],FARMS=['전','답','과','임','목'];
// spec [n, 필지 수, 도로, 하천, 정형지, 지목(0 없음 / 숫자=도로 안 닿아도 되는 농지·임야 씨앗 수), 임야 위주]
function tryGen(spec,rand){const [n,k,road,water,rect]=spec;const free=spec[5]||0,forest=spec[6]||0;const t=makeMap(n,road,water,rand);const N=n*n;
  const land=[];for(let i=0;i<N;i++)if(t[i]===T.LAND)land.push(i);
  if(land.length<k*2||land.length>k*MAXA)return null;
  const asg=new Array(N).fill(-1);const fixed=[];const touchesRoad=i=>nbrs(i,n).some(y=>t[y]===T.ROAD);
  let nreg=0;
  if(rect){const want=2+(k>=8?1:0)+(rand()<.5?1:0);let guard=0;
    while(nreg<want&&guard++<200){const w=1+Math.floor(rand()*3),h=1+Math.floor(rand()*3);if(w*h<2||w*h>6)continue;
      const r0=Math.floor(rand()*(n-h+1)),c0=Math.floor(rand()*(n-w+1));let ok=true,tr=false;const cells=[];
      for(let r=r0;r<r0+h;r++)for(let c=c0;c<c0+w;c++){const i=r*n+c;if(t[i]!==T.LAND||asg[i]>=0)ok=false;cells.push(i);if(touchesRoad(i))tr=true}
      if(!ok||!tr)continue;cells.forEach(i=>asg[i]=nreg);fixed.push(true);nreg++;}
    if(nreg<2)return null;}
  // seeds
  const pool=land.filter(i=>asg[i]<0&&(!road||touchesRoad(i)));const far=land.filter(i=>asg[i]<0&&road&&!touchesRoad(i));let nf=0;
  while(nreg<k){if(free&&nf<free&&far.length){const j=Math.floor(rand()*far.length);const i=far.splice(j,1)[0];if(asg[i]>=0||nbrs(i,n).some(y=>asg[y]>=0))continue;asg[i]=nreg;fixed.push(false);nreg++;nf++;continue}
    if(!pool.length)return null;const j=Math.floor(rand()*pool.length);const i=pool.splice(j,1)[0];if(asg[i]>=0)continue;asg[i]=nreg;fixed.push(false);nreg++;}
  const size=new Array(k).fill(0);for(let i=0;i<N;i++)if(asg[i]>=0)size[asg[i]]++;
  for(;;){let rem=land.filter(i=>asg[i]<0).length;if(!rem)break;
    const order=[...Array(k).keys()].filter(r=>!fixed[r]).sort((a,b)=>size[a]-size[b]+(rand()-.5)*1.5);
    let grown=false;for(const r of order){if(size[r]>=MAXA)continue;const fr=[];
      for(let i=0;i<N;i++)if(asg[i]===r)for(const y of nbrs(i,n))if(t[y]===T.LAND&&asg[y]<0&&!fr.includes(y))fr.push(y);
      if(!fr.length)continue;let tot=0;const w=fr.map(y=>{let c=0;for(const z of nbrs(y,n))if(asg[z]===r)c++;const v=Math.pow(4,c-1)*(.5+rand());tot+=v;return v});
      let x=rand()*tot,j=0;for(;j<w.length-1;j++){x-=w[j];if(x<=0)break}asg[fr[j]]=r;size[r]++;grown=true;break}
    if(!grown)return null;}
  if(size.some(s=>s<2||s>MAXA))return null;
  const markers=[];for(let r=0;r<k;r++){const cells=[];for(let i=0;i<N;i++)if(asg[i]===r)cells.push(i);
    markers.push({cell:cells[Math.floor(rand()*cells.length)],area:size[r],rect:!!fixed[r]&&rect?1:0})}
  // also flag naturally-rectangular parcels in rect chapters? no: only carved ones
  if(free){// 지목: 도로에 안 닿은 필지는 농지·임야, 닿은 필지는 대부분 대지 계열
    let nfarm=0;markers.forEach((m,r)=>{const tr=[...Array(N).keys()].some(i=>asg[i]===r&&touchesRoad(i));
      if(!tr||rand()<.22){m.j=forest&&rand()<.6?'임':FARMS[Math.floor(rand()*FARMS.length)];nfarm++}else m.j=BUILD[Math.floor(rand()*BUILD.length)]});
    if(nfarm<1||nfarm>=k-1)return null}
  const lv={n,tiles:t,markers,hasRoad:!!road};const ch=C.check(lv,asg);if(!ch.done)return null;
  return {lv,asg,cost:ch.cost}}

// ---------- 합병 ----------
// spec [n, 필지 수, 도로, 하천, 지목 섞기, 조각 최대 칸]
function genMerge(spec,rand){const [n,k,road,water,jm,pmax]=spec;const g=tryGen([n,k,road,water,0],rand);if(!g)return null;
  const {lv,asg}=g,N=n*n;const pieces=new Array(N).fill(-1);let np=0;
  for(let r=0;r<k;r++){const left=new Set();for(let i=0;i<N;i++)if(asg[i]===r)left.add(i);
    while(left.size){const arr=[...left];const s0=arr[Math.floor(rand()*arr.length)];const want=2+Math.floor(rand()*(pmax-1));const cur=[s0];left.delete(s0);
      while(cur.length<want){const fr=[];for(const x of cur)for(const y of nbrs(x,n))if(left.has(y)&&!fr.includes(y))fr.push(y);if(!fr.length)break;const y=fr[Math.floor(rand()*fr.length)];cur.push(y);left.delete(y)}
      cur.forEach(x=>pieces[x]=np);np++}}
  // 조각은 하나의 필지 안에서만 만들어졌으니, 정답은 원래 필지들을 다시 묶는 것
  if(lv.markers.some(m=>{const p=pieces[m.cell];let c=0;for(let i=0;i<N;i++)if(pieces[i]===p)c++;return c===m.area}))return null; // 표지 조각이 곧 필지면 시시함
  // 지번 순서(북서→남동): 조각 번호를 첫 칸 순서로 다시 매김
  const ord=[],seen=new Set();for(let i=0;i<N;i++){const p=pieces[i];if(p>=0&&!seen.has(p)){seen.add(p);ord.push(p)}}
  const re=new Map(ord.map((p,j)=>[p,j]));for(let i=0;i<N;i++)if(pieces[i]>=0)pieces[i]=re.get(pieces[i]);
  let pj=null;if(jm){const set=['대','전','답'];const mj=lv.markers.map(()=>set[Math.floor(rand()*set.length)]);
    if(new Set(mj).size<2)return null;lv.markers.forEach((m,r)=>m.j=mj[r]);pj=new Array(np).fill(null);for(let i=0;i<N;i++)if(pieces[i]>=0)pj[pieces[i]]=mj[asg[i]]}
  lv.pieces=pieces;lv.pj=pj;lv.pcells=[...Array(np)].map(()=>[]);for(let i=0;i<N;i++)if(pieces[i]>=0)lv.pcells[pieces[i]].push(i);
  lv.markers.forEach(m=>{if(m.j&&FARMS.includes(m.j))m.j=m.j});
  const ch=C.check(lv,asg);if(!ch.done)return null;return {lv,asg,cost:ch.cost}}
// 합병 완전 탐색: 표지마다 조각을 묶은 후보 집합을 모두 만든 뒤, 모든 조각을 정확히 한 번씩 덮는 조합을 셈
function mergeSolve(lv,limit){const n=lv.n,N=n*n,M=lv.markers,P=lv.pcells,np=P.length;const adj=P.map(()=>new Set());
  for(let i=0;i<N;i++){const a=lv.pieces[i];if(a<0)continue;for(const y of nbrs(i,n)){const b=lv.pieces[y];if(b>=0&&b!==a)adj[a].add(b)}}
  const size=P.map(c=>c.length);const mpiece=M.map(m=>lv.pieces[m.cell]);const isM=new Set(mpiece);
  const cand=M.map((m,k)=>{const out=[],seen=new Set();const root=mpiece[k];
    const okP=p=>(p===root||!isM.has(p))&&!(m.j&&lv.pj&&lv.pj[p]!==m.j);
    (function grow(set,area){const key=[...set].sort((a,b)=>a-b).join(',');if(seen.has(key))return;seen.add(key);if(out.length>20000)return;
      if(area===m.area){const cells=[...set].flatMap(p=>P[p]);const t=lv.tiles;
        if(lv.hasRoad&&C.needsRoad(m)&&!cells.some(x=>nbrs(x,n).some(y=>t[y]===T.ROAD)))return;out.push([...set]);return}
      const fr=new Set();for(const p of set)for(const q of adj[p])if(!set.has(q)&&okP(q)&&area+size[q]<=m.area)fr.add(q);
      for(const q of fr){set.add(q);grow(set,area+size[q]);set.delete(q)}})(new Set([root]),size[root]);
    return out});
  const byPiece=[...Array(np)].map(()=>[]);cand.forEach((cs,k)=>cs.forEach((c,j)=>c.forEach(p=>byPiece[p].push([k,j]))));
  const owner=new Array(np).fill(-1),used=M.map(()=>false);let count=0,best=null,bestC=1e9,nodes=0,cut=false;const hist={};
  (function rec(){if(cut)return;if(++nodes>limit){cut=true;return}
    let pick=-1,pc=1e9;for(let p=0;p<np;p++){if(owner[p]>=0)continue;let c=0;for(const [k,j] of byPiece[p]){if(used[k])continue;if(cand[k][j].every(q=>owner[q]<0))c++}if(c<pc){pc=c;pick=p;if(!c)break}}
    if(pick<0){const asg=new Array(N).fill(-1);for(let p=0;p<np;p++)for(const x of P[p])asg[x]=owner[p];const cs=C.cost(lv,asg);count++;hist[cs]=(hist[cs]||0)+1;if(cs<bestC){bestC=cs;best=asg}return}
    if(!pc)return;
    for(const [k,j] of byPiece[pick]){if(used[k])continue;const c=cand[k][j];if(!c.every(q=>owner[q]<0))continue;c.forEach(q=>owner[q]=k);used[k]=true;rec();used[k]=false;c.forEach(q=>owner[q]=-1)}})();
  return {count,best,bestC,hist,cut,nodes,cands:cand.map(c=>c.length)}}

// ---------- 재개발(환지) ----------
// spec [n, owners, 체비지 수, 보류지 수, water]
function makeOrig(t,n,sol,owners,rand){const N=n*n;const cells=[];for(let i=0;i<N;i++)if(t[i]!==T.WATER)cells.push(i);
  const tsum=owners.reduce((a,o)=>a+o.area,0),r=tsum/cells.length;
  // 권리면적(종전 면적) = 환지면적 / 환지비율, 정수로 맞추되 합은 전체 칸 수
  const raw=owners.map(o=>o.area/r),cap=raw.map(Math.floor);let left=cells.length-cap.reduce((a,b)=>a+b,0);
  raw.map((v,k)=>[v-Math.floor(v),k]).sort((a,b)=>b[0]-a[0]).forEach(([,k])=>{if(left>0){cap[k]++;left--}});
  if(cap.some(c=>c<2))return null;
  for(let att=0;att<40;att++){const o=new Array(N).fill(-1);const size=cap.map(()=>1);let ok=true;
    owners.forEach((ow,k)=>{const mine=[];for(let i=0;i<N;i++)if(sol[i]===k&&o[i]<0)mine.push(i);if(!mine.length){ok=false;return}o[mine[Math.floor(rand()*mine.length)]]=k});
    if(!ok)continue;
    for(;;){let pick=-1,best=1e9,fr=null;
      for(let k=0;k<owners.length;k++){if(size[k]>=cap[k])continue;const f=[];for(let i=0;i<N;i++)if(o[i]===k)for(const y of nbrs(i,n))if(t[y]!==T.WATER&&o[y]<0&&!f.includes(y))f.push(y);
        if(!f.length)continue;const v=size[k]/cap[k]+rand()*.15;if(v<best){best=v;pick=k;fr=f}}
      if(pick<0)break;let tot=0;const w=fr.map(y=>{let c=0;for(const z of nbrs(y,n))if(o[z]===pick)c++;const v=Math.pow(2.2,c-1)*(.3+rand());tot+=v;return v});
      let x=rand()*tot,j=0;for(;j<w.length-1;j++){x-=w[j];if(x<=0)break}o[fr[j]]=pick;size[pick]++;}
    if(cells.every(i=>o[i]>=0))return {orig:o,cap,ratio:r}}
  return null}
function hwMap(n,roads,rand){const t=new Array(n*n).fill(T.LAND);
  // 새 도로망: 관통하는 큰길 하나 + 큰길에서 가장자리로 뻗는 길 roads-1개
  const horiz=rand()<.5;const k=1+Math.floor(rand()*(n-2));const at=(a,b)=>horiz?a*n+b:b*n+a;
  for(let j=0;j<n;j++)t[at(k,j)]=T.ROAD;const used=[];
  for(let b=1;b<roads;b++){for(let g=0;g<20;g++){const p=1+Math.floor(rand()*(n-2));if(used.some(q=>Math.abs(q-p)<2))continue;used.push(p);
    const dir=rand()<.5?-1:1;for(let s=k+dir;s>=0&&s<n;s+=dir)t[at(s,p)]=T.ROAD;break}}
  return t}
function blocks(t,n){const N=n*n,seen=new Array(N).fill(false),out=[];
  for(let i=0;i<N;i++){if(t[i]!==T.LAND||seen[i])continue;const q=[i],cs=[];seen[i]=true;while(q.length){const x=q.pop();cs.push(x);for(const y of nbrs(x,n))if(t[y]===T.LAND&&!seen[y]){seen[y]=true;q.push(y)}}
    let r0=n,r1=-1,c0=n,c1=-1;for(const x of cs){const r=(x/n)|0,c=x%n;r0=Math.min(r0,r);r1=Math.max(r1,r);c0=Math.min(c0,c);c1=Math.max(c1,c)}
    if((r1-r0+1)*(c1-c0+1)!==cs.length)return null;out.push([r0,c0,r1-r0+1,c1-c0+1])}
  return out}
// 블록을 직사각형 획지로 자름: 모든 획지는 2~MAXA칸, 도로에 닿음
function cutBlock(t,n,b,rand){const touch=([r,c,h,w])=>{for(let y=r;y<r+h;y++)for(let x=c;x<c+w;x++)if(nbrs(y*n+x,n).some(z=>t[z]===T.ROAD))return true;return false};
  const out=[];const rec=R=>{const [r,c,h,w]=R,A=h*w;
    if(A<=MAXA&&A>=2&&touch(R)&&(A<=3||rand()<.45))return out.push(R),true;
    const cuts=[];for(let i=1;i<h;i++)cuts.push([[r,c,i,w],[r+i,c,h-i,w]]);for(let i=1;i<w;i++)cuts.push([[r,c,h,i],[r,c+i,h,w-i]]);
    const ok=cuts.filter(([p,q])=>p[2]*p[3]>=2&&q[2]*q[3]>=2&&touch(p)&&touch(q));
    if(!ok.length){if(A<=MAXA&&A>=2&&touch(R))return out.push(R),true;return false}
    const [p,q]=ok[Math.floor(rand()*ok.length)];return rec(p)&&rec(q)};
  return rec(b)?out:null}
// spec [n, 도로 가지 수, 체비지 수, 보류지 수, 최소 필지, 최대 필지]
function genHw(spec,rand){const [n,roads,che,bo,kmin,kmax]=spec;const t=hwMap(n,roads,rand);const bl=blocks(t,n);if(!bl)return null;
  let rects=[];for(const b of bl){const r=cutBlock(t,n,b,rand);if(!r)return null;rects.push(...r)}
  if(rects.length<kmin||rects.length>kmax)return null;
  // 역할: 체비지는 3칸 이상, 나머지는 소유자
  const idx=[...rects.keys()].sort(()=>rand()-.5);const area=i=>rects[i][2]*rects[i][3];
  const cheI=idx.filter(i=>area(i)>=3).slice(0,che);if(cheI.length<che)return null;
  const boI=idx.filter(i=>!cheI.includes(i)&&area(i)>=3).slice(0,bo);if(boI.length<bo)return null;
  const own=idx.filter(i=>!cheI.includes(i)&&!boI.includes(i)).sort((a,b)=>{const ra=rects[a],rb=rects[b];return ra[0]*n+ra[1]-(rb[0]*n+rb[1])});
  const order=[...own,...cheI,...boI];const sol=new Array(n*n).fill(-1);
  order.forEach((ri,j)=>{const [r,c,h,w]=rects[ri];for(let y=r;y<r+h;y++)for(let x=c;x<c+w;x++)sol[y*n+x]=j});
  const markers=order.map((ri,j)=>({cell:-1,area:area(ri),rect:1,kind:j<own.length?'own':j<own.length+che?'che':'bo'}));
  const owners=markers.filter(m=>m.kind==='own');
  const og=makeOrig(t,n,sol,owners,rand);if(!og)return null;owners.forEach((m,j)=>m.orig=og.cap[j]);
  const L={n,tiles:t,markers,hasRoad:true,hw:1,orig:og.orig};const ch=C.check(L,sol);if(!ch.done)return null;
  return {lv:L,asg:sol,match:ch.match}}
// 모든 필지가 직사각형인 환지 단계의 완전 탐색: 가능한 배분 수와 최대 조응
function rectSolve(lv,limit){const n=lv.n,N=n*n,M=lv.markers,t=lv.tiles;const asg=new Array(N).fill(-1);const used=M.map(()=>false);
  const shapes=M.map(m=>{const s=[];for(let h=1;h<=m.area;h++)if(m.area%h===0)s.push([h,m.area/h]);return s});
  const nearRoad=new Array(N).fill(false);for(let i=0;i<N;i++)nearRoad[i]=nbrs(i,n).some(y=>t[y]===T.ROAD);
  let count=0,best=null,bestM=-1,nodes=0,cut=false;const hist={};
  function rec(start,match){if(cut)return;if(++nodes>limit){cut=true;return}
    let c=start;while(c<N&&(t[c]!==T.LAND||asg[c]>=0))c++;
    if(c>=N){count++;hist[match]=(hist[match]||0)+1;if(match>bestM){bestM=match;best=asg.slice()}return}
    const r0=(c/n)|0,c0=c%n;
    for(let k=0;k<M.length;k++){if(used[k])continue;const m=M[k];
      for(const [h,w] of shapes[k]){if(r0+h>n||c0+w>n)continue;let ok=true,road=false,mt=0;
        for(let y=r0;y<r0+h&&ok;y++)for(let x=c0;x<c0+w;x++){const i=y*n+x;if(t[i]!==T.LAND||asg[i]>=0){ok=false;break}if(nearRoad[i])road=true;if(lv.orig&&lv.orig[i]===k)mt++}
        if(!ok)continue;if(m.kind!=='bo'&&!road)continue;if(m.kind==='own'&&!mt)continue;
        for(let y=r0;y<r0+h;y++)for(let x=c0;x<c0+w;x++)asg[y*n+x]=k;used[k]=true;
        rec(c+1,match+(m.kind==='own'?mt:0));
        used[k]=false;for(let y=r0;y<r0+h;y++)for(let x=c0;x<c0+w;x++)asg[y*n+x]=-1;}}}
  rec(0,0);return {count,best,bestM,hist,cut,nodes}}

const api={makeMap,tryGen,MAXA,genHw,rectSolve,genMerge,mergeSolve,BUILD,FARMS};if(typeof module!=='undefined')module.exports=api;root.ParcelGen=api;
})(typeof globalThis!=='undefined'?globalThis:this);
