import * as T from './vendor/three.module.js';
import {roofModel,clayJar,gateModel} from './models.mjs';
import {softwareRenderer} from './software.mjs';
import {E,endings,echo} from './modern-story.mjs';
import {presentDay} from './modern-models.mjs';
import {historyCards,allRead,archiveNote} from './history.mjs';
import {makeResident} from './people.mjs';
const $=id=>document.getElementById(id), dialog=$('dialog'); let view=$('view');
const world=new T.Scene(), camera=new T.PerspectiveCamera(65,1,.07,110);
const ink=new T.Color(0x273d49); world.background=ink; world.fog=new T.FogExp2(ink,.028);
const cs=[], locs=[
 ['register','현장 태블릿',0,-3],['aunt','음성메시지',-4,-7],['door','공동 출입문',-4,-13],['stone','옛 경계석',-1,-17],['work','정비 작업일지',5,-17],['clerk','전직 서기',6,-20],['archive','마을 기록함',-3.0,-1.8],['survey','측량대',0,-23]
];
let seed=713;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const mat=(c,opts={})=>new T.MeshLambertMaterial({color:c,...opts});
const basalt=[0x383d3a,0x343936,0x474b43,0x4d4941].map(c=>mat(c,{flatShading:true}));
const soil=mat(0x404740),road=mat(0x6d6b54),timber=mat(0x3d2b23),plaster=mat(0xa09879),roof=mat(0x514b39),amber=new T.MeshBasicMaterial({color:0xffcf8a}),mapMat=mat(0xd6b886);
const cube=new T.BoxGeometry(), irregular=new T.DodecahedronGeometry(1,0), ball=new T.SphereGeometry(1,12,8);
function mesh(g,m,x,y,z,w=1,h=w,d=w){const a=new T.Mesh(g,m);a.scale.set(w,h,d);a.position.set(x,y,z);world.add(a);return a}
function box(m,x,y,z,w,h,d,solid=false){if(solid)cs.push([x-w/2,x+w/2,z-d/2,z+d/2]);return mesh(cube,m,x,y,z,w,h,d)}
function stone(x,y,z,w,h,d){const m=mesh(irregular,basalt[Math.floor(rand()*4)],x,y,z,w,h,d);m.rotation.y=rand()*Math.PI;return m}
function wall(x,z,n,vertical=false){const d=n*.53;cs.push(vertical?[x-.28,x+.28,z-.30,z+d-.18]:[x-.30,x+d-.18,z-.28,z+.28]);for(let k=0;k<3;k++)for(let j=0;j<n-(k%2);j++){const t=(j+(k%2)*.5)*.53;stone(x+(vertical?0:t)+(rand()-.5)*.15,.18+k*.29+(rand()-.5)*.10,z+(vertical?t:0)+(rand()-.5)*.1,.27+rand()*.105,.145+rand()*.06,.26+rand()*.1)}}
function hut(x,z,w,d){box(plaster,x,1,z,w,1.78,d,true);box(basalt[0],x,.13,z,w+.38,.26,d+.45);for(let j=0;j<3;j++){const px=x+w*(j-1)*.30;box(timber,px,1.01,z+d/2+.033,.64,1.26,.095);if(j===1){box(amber,px,1.17,z+d/2+.09,.48,.61,.023);for(const dl of [-.14,0,.14])box(timber,px+dl,1.17,z+d/2+.11,.022,.61,.03);box(timber,px,1.16,z+d/2+.11,.50,.024,.029)}}box(timber,x,.21,z+d*.5+.30,w,.11,.61);roofModel({mesh,mat,x,z,w,d});for(let i=0;i<3;i++)clayJar({mesh,mat,x:x-w*.38+i*.38,z:z+d*.5+.72,scale:.73+.18*i})}
function lamp(x,z,y=1.25){box(timber,x,y*.48,z,.075,y,.075);box(amber,x,y,z,.20,.29,.20);box(timber,x,y+.17,z,.30,.06,.30);const l=new T.PointLight(0xffae5a,14,6,2);l.position.set(x,y+.11,z);world.add(l)}
world.add(new T.HemisphereLight(0xb8ced8,0x756b56,1.25));const moon=new T.DirectionalLight(0xb0c5e4,1.35);moon.position.set(6,12,-8);world.add(moon);
box(soil,0,-.145,-9,44,.26,44).userData.floor=1; box(road,0,-.014,-9,2.8,.028,37).userData.floor=2;
box(road,-3.5,-.016,-13,6.8,.032,1.3).userData.floor=2;box(road,4,-.016,-17,8.2,.032,1.4).userData.floor=2;
const sea=mat(0x304d58,{emissive:0x19323a,emissiveIntensity:.5});box(sea,0,-.36,-44,140,.2,49).userData.floor=0;box(road,0,-.03,-26,35,.12,1.5).userData.floor=2;wall(-13,-27,50);
for(let i=0;i<14;i++){const x=(rand()-.5)*110;mesh(irregular,mat(0x263943),x,-2,-65-rand()*15,5+rand()*13,3+rand()*8,5+rand()*5)}
mesh(ball,new T.MeshBasicMaterial({color:0xe9d5aa,fog:false}),-13,14,-52,1.65);
const specks=new Float32Array(330);for(let i=0;i<specks.length;i+=3){specks[i]=(rand()-.5)*126;specks[i+1]=6+rand()*30;specks[i+2]=-31-rand()*39}
const stars=new T.BufferGeometry();stars.setAttribute('position',new T.BufferAttribute(specks,3));world.add(new T.Points(stars,new T.PointsMaterial({color:0xb9cbd9,size:.11,sizeAttenuation:true,fog:false})));
hut(-6,-5,3.8,3.1);hut(6,-8,4.4,3.2);hut(-7.4,-18,3.9,3.5);hut(9,-22,3.2,3);
wall(-8,-10,5);wall(2.4,-10,9);wall(2.25,-6,14,true);wall(-9,-15,8);wall(-3.9,-17.5,5);
wall(-10,-5,9,true);wall(-9,-1.1,8);wall(-1.95,-14.9,6,true);
gateModel({box,stone,mat,x:-6.6,z:-8.85});gateModel({box,stone,mat,x:6.3,z:-3.6});
for(let j=0;j<5;j++)clayJar({mesh,mat,x:-5.5-j*.41,z:-13.65-(j%2)*.31,scale:.82+(j%3)*.19});
for(let j=0;j<13;j++){let k=j/12;stone(-4.65+2.8*k,.045,-12.1+1.85*k,.24,.08,.28)}
let treeLeaf=mat(0x405847),treeBark=mat(0x554539);
for(const [tx,tz,s] of [[-10.6,-3,1.2],[8.6,-3,1.1],[-9.9,-16,1],[10,-14,.8]]){
 const trunk=mesh(new T.CylinderGeometry(.10,.19,2.6,8),treeBark,tx,1.3*s,tz,s);trunk.rotation.z=.11;
 for(let j=0;j<6;j++){let a=j*Math.PI/3;mesh(irregular,treeLeaf,tx+Math.cos(a)*.62*s,(2.49+rand()*.68)*s,tz+Math.sin(a)*.66*s,1.1*s,.59*s,1.05*s)}
}
box(timber,-5.15,1.02,-13,.22,2,.23,true);box(timber,-3.08,1.02,-13,.22,2,.23,true);box(timber,-4.1,2.04,-13,2.45,.27,.49);box(timber,-4.08,.57,-13,1.72,1.15,.13,true);box(amber,-4.39,.71,-12.91,.16,.075,.08);box(amber,-3.81,.71,-12.91,.16,.075,.08);
box(timber,.82,.55,-3,1,1.1,.74,true);box(mapMat,.80,1.12,-3,.52,.065,.42).rotation.y=.2;makeResident(world,.33,-4.25,'visitor');lamp(-.77,-3.14);
makeResident(world,-4,-7,'niece');lamp(-4.75,-6.9);lamp(-2.6,-12.67);stone(-1,.37,-17,.37,.54,.34);box(amber,-1,.41,-16.66,.14,.065,.05);
box(timber,5,.49,-17,1.2,.98,.68,true);box(mapMat,5,1.01,-17,.49,.075,.45);lamp(5.8,-16.6);
makeResident(world,6,-20,'retired');lamp(6.75,-20);
box(timber,.8,.52,-23,1.2,1.04,.86,true);box(mapMat,.8,1.065,-23,.82,.055,.59);lamp(-.85,-23);
for(let j=0;j<100;j++){const x=(rand()-.5)*39,z=5-rand()*29;if(Math.abs(x)>2)stone(x,-.048,z,.08+rand()*.17,.07,.14)}
for(let i=0;i<100;i++){const x=(rand()-.5)*62,z=-29-rand()*28;const glow=mat(i%3===0?0x8aabae:0x5a8089,{transparent:true,opacity:.40});box(glow,x,-.252,z,.25+rand()*2,.015,.039).userData.floor=3}
for(const [x,z] of [[.33,-4.25],[-4,-7],[6,-20]])cs.push([x-.14,x+.14,z-.12,z+.12]);
presentDay({box,mesh,mat,world});
box(timber,-3.35,.49,-1.84,.91,.98,.48,true);box(mapMat,-3.35,1.01,-1.84,.66,.057,.43);box(mapMat,-3.33,.76,-1.587,.43,.091,.025);lamp(-4.17,-1.84);
let renderer;try{renderer=new T.WebGLRenderer({canvas:view,antialias:true,powerPreference:'low-power'});}catch(e){const clean=view.cloneNode();view.replaceWith(clean);view=clean;renderer=softwareRenderer(view,world);view.dataset.renderMode='cpu';}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
function size(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/Math.max(1,innerHeight);camera.updateProjectionMatrix()}
addEventListener('resize',size);size();
view.addEventListener('webglcontextlost',e=>{e.preventDefault();$('failure').hidden=false;$('loadmsg').textContent='3D 장면이 중단되었습니다. 새로고침하거나 2D 판을 시작하세요.'});
$('failure').hidden=true;
const pinList=locs.map(([key,name,x,z])=>{const p=document.createElement('span');p.className='pin';p.textContent=name;$('markers').append(p);return {key,name,x,z,p}});
const player={x:0,z:0,yaw:0,pitch:0};const save='jeoseung-jido-3d-modern-v1';let state={seen:[],end:null,archive:[],archiveSaved:false};let known=new Set(locs.slice(0,6).map(a=>a[0]));
try{const v=JSON.parse(localStorage.getItem(save));if(v&&Array.isArray(v.seen)){state.seen=[...new Set(v.seen.filter(k=>known.has(k)))];state.end=Object.hasOwn(endings,v.end)?v.end:null;state.archive=historyCards.filter(c=>Array.isArray(v.archive)&&v.archive.includes(c.id)).map(c=>c.id);state.archiveSaved=allRead(state.archive)&&v.archiveSaved===true}}catch{}
const persist=()=>{try{localStorage.setItem(save,JSON.stringify(state))}catch{}};
const need=(...keys)=>keys.every(k=>state.seen.includes(k));
function update(){const n=state.seen.length;$('objective').textContent=state.end?'결말 기록됨 · 수첩 '+n+'/6':n+'/6 · '+(need('register','aunt','stone','door')?'해안 끝 측량대로':'마을 조사');$('notebook').textContent='수첩 '+n+'/6'}
const keys=new Set();let near=null,drag=null;
function look(x,y){player.yaw-=x*.0028;player.pitch=T.MathUtils.clamp(player.pitch-y*.0028,-1.08,1.08)}
function stop(){keys.clear();drag=null}
function open(title){stop();if(document.pointerLockElement===view)document.exitPointerLock();dialog.replaceChildren();const top=document.createElement('div');top.className='eyebrow';top.textContent='현재의 제주 · 썰물마을';dialog.append(top);const h=document.createElement('h2');h.textContent=title;h.id='dialog-title';dialog.setAttribute('aria-labelledby',h.id);dialog.append(h);if(!dialog.open)dialog.showModal();return dialog}
function para(t,cls){const p=document.createElement('p');p.textContent=t;if(cls)p.className=cls;dialog.append(p)}
function opts(){const x=document.createElement('div');x.className='options';dialog.append(x);return x}
function btn(p,t,f,c){const x=document.createElement('button');x.textContent=t;if(c)x.className=c;x.onclick=f;p.append(x);return x}
function link(p,t,href){const a=document.createElement('a');a.textContent=t;a.href=href;p.append(a)}
const shut=()=>{dialog.close();view.focus({preventScroll:true})};
function intro(){
 open('02:17, 지도에서 집 하나가 사라졌다.');
 para('야간 현장 확인 요청이 들어왔다. 오정녀, 17번지. 태블릿과 젖은 종이 한 장에 똑같은 이름이 찍혀 있다. 문 앞의 정녀가 말한다. “그 알림, 지난주엔 이모한테 갔어요. 이모는 이미 장례를 치렀는데.”');
 para('당신은 주소 불일치 신고를 확인하는 야간 현장조사원이다. 차량은 골목으로 못 들어온다. 태블릿을 챙기고, 돌담 안에 실제로 몇 집이 있는지 확인해야 한다.');
 para('PC: WASD로 걷고, 화면을 눌러 마우스로 둘러봅니다. 화면을 누른 채 끌거나 방향키로도 시점을 돌릴 수 있습니다. 단서 옆에서 E로 조사합니다.','source');
 para('휴대폰: 왼쪽 아래 방향 버튼을 누르고, 화면 빈 곳을 끌어 고개를 돌립니다. 단서 가까이에서 ‘살펴보기’를 누르세요. 한 손 조작은 조사와 이동을 번갈아 누르면 됩니다.','source');
 const o=opts();btn(o,'마을로 들어가기',shut,'primary');link(o,'기존 2D 판', './classic.html');
}
function notebook(){
 open('조사 수첩');para('진행은 이 브라우저에만 저장됩니다. 현대편의 기록은 이전 판과 별개입니다.','source');
 if(!state.seen.length)para('아직 기록한 단서가 없습니다.');
 for(const k of state.seen){para(E[k][0]+' · '+E[k][1],'source');para(E[k][2]);}
 para('길 안내: 입구 태블릿 → 왼쪽 집의 조카 → 공동 출입문 → 돌담 경계석 → 오른쪽 작업일지와 담당자 → 해안 끝 측량대.','source');
 const o=opts();btn(o,'마을로 돌아가기',shut,'primary');if(state.archive.length)btn(o,'마을 기록함 다시 열기',()=>archive());if(state.end)btn(o,'기록한 결말 보기',()=>ending(state.end));btn(o,'입구로 돌아가기 (단서 유지)',()=>{Object.assign(player,{x:0,z:0,yaw:0,pitch:0});shut()});
 link(o,'제주 건축·전승 자료와 모델 제작 노트','./references.html');para('가상의 마을·인물·의례적 규칙을 창작했습니다. 실제 굿의 재현이 아닙니다.','source');
}
function archive(selected=null){
 open('세 시대, 한 마을의 기록함');para('일제강점기와 해방 이후 제주4·3은 다른 시기의 역사입니다. 아래 문서·인물은 게임을 위해 창작했으며, 가족의 기억은 실제 구술 인용이 아닙니다.','source');
 if(selected){const c=historyCards.find(x=>x.id===selected);if(!state.archive.includes(c.id))state.archive.push(c.id);persist();para(c.tag,'source');para(c.text);}
 if(state.archiveSaved)para(archiveNote);
 const o=opts();for(const c of historyCards)btn(o,c.title+(state.archive.includes(c.id)?' · 읽음':''),()=>archive(c.id));
 if(allRead(state.archive)&&!state.archiveSaved)btn(o,'세 기록을 나란히 보존하기',()=>{state.archiveSaved=true;persist();archive()},'primary');
 btn(o,'마을로 돌아가기',shut);link(o,'실제 역사와 출처','./references.html#history');
}
function ending(k){state.end=k;persist();update();open(endings[k][0]);para(endings[k][1]);if(state.archiveSaved)para('당신이 남긴 별첨: '+archiveNote,'source');const after=document.createElement('details');const next=document.createElement('summary');next.textContent='다음 주 · 업무폰 기록';after.append(next);const evidence=document.createElement('p');evidence.textContent=echo;after.append(evidence);dialog.append(after);const o=opts();btn(o,'다른 경계 검토하기',survey,'primary');btn(o,'마을로 돌아가기',shut)}
function surveyDrawing(){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 360 141');svg.setAttribute('role','img');svg.setAttribute('aria-label','해안 측량도. 현재 길, 옛 담, 제방의 세 경계 후보는 아래 버튼에서 선택.');svg.style.cssText='display:block;width:100%;height:auto;border-radius:5px;background:#d6bd8b';
 svg.innerHTML='<path d="M0 107Q110 85 208 113T360 100V141H0Z" fill="#829c94"/><path d="M36 25h92v74H36Z M125 44h85v48h-85Z" fill="#b68f63" stroke="#5d4d36" stroke-width="2"/><path d="M145 0q-10 40 46 107" fill="none" stroke="#774132" stroke-width="4"/><path d="M33 83l95-17 36-31" fill="none" stroke="#554833" stroke-width="4" stroke-dasharray="5 4"/><path d="M203 117l157-18" stroke="#3e655f" stroke-width="4"/><g font-size="13" fill="#33281b" font-weight="bold"><text x="12" y="51">옛 돌담</text><text x="158" y="21">마을길</text><text x="274" y="97">제방</text></g>';dialog.append(svg);
}
function survey(){
 open('현장 확인을 마감하시겠습니까?');
 if(!need('register','aunt','stone','door')){para('현장 기록을 제출하려면 태블릿, 음성메시지, 공동 출입문, 옛 경계석을 먼저 확인해야 합니다. 진행 순서는 수첩에 적혀 있습니다.');btn(opts(),'마을로 돌아가기',shut,'primary');return}
 para('지도에 선을 하나 그어야 한다. 화면은 왜 집이 사라졌는지 묻지 않는다. 무엇을 기록에 남길지는 당신이 정한다.');surveyDrawing();const o=opts();
 btn(o,'현재 마을길 · 주소만 정정',()=>ending('corrected'));
 if(need('work','clerk'))btn(o,'옛 돌담 경계 · 거주 증언 함께 보존',()=>ending('restored'),'primary');
 else para('옛 경계에 거주 기록까지 남기려면 작업일지와 퇴직 담당자의 증언이 더 필요합니다.','source');
 btn(o,'제방 우회로 · 현장 재확인 요청',()=>ending('shelter'));
 btn(o,'판정을 보류하고 더 조사하기',shut);
}
function inspect(){
 if(!near||dialog.open)return;const k=near.key;if(k==='survey'){survey();return}if(k==='archive'){archive();return}
 if(k==='clerk'&&!need('work')){open(E[k][0]);para('“그 집은 비었습니다.” 서기가 당신 쪽을 보지 않고 말했다. 그의 도장이 찍힌 제방 작업일지를 먼저 확인해야 반문할 수 있다.');btn(opts(),'돌아가기',shut,'primary');return}
 if(!state.seen.includes(k))state.seen.push(k);persist();update();open(E[k][0]);para(E[k][1],'source');para(E[k][2]);btn(opts(),'수첩에 적고 계속',shut,'primary');
}
$('help').onclick=intro;$('notebook').onclick=notebook;$('use').onclick=inspect;
dialog.addEventListener('close',stop);
const activeKeys=['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown','e','j'];
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(dialog.open||!activeKeys.includes(k))return;if(e.target instanceof HTMLButtonElement&&['arrowup','arrowdown','arrowleft','arrowright'].includes(k))return;e.preventDefault(); if(k==='e'&&!e.repeat)inspect();else if(k==='j'&&!e.repeat)notebook();else keys.add(k)});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
view.onpointerdown=e=>{if(dialog.open||e.button!==0)return;view.focus({preventScroll:true});drag={id:e.pointerId,x:e.clientX,y:e.clientY,total:0,type:e.pointerType};try{view.setPointerCapture(e.pointerId)}catch{}};
view.onpointermove=e=>{if(dialog.open||document.pointerLockElement===view||drag?.id!==e.pointerId)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.total+=Math.abs(x)+Math.abs(y);look(x,y)};
view.onpointerup=e=>{if(drag?.id!==e.pointerId)return;const lock=drag.total<4&&drag.type==='mouse';drag=null;if(lock&&!document.pointerLockElement&&view.requestPointerLock){try{view.requestPointerLock()?.catch(()=>{})}catch{}}};view.onpointercancel=()=>{drag=null};
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===view&&!dialog.open)look(e.movementX,e.movementY)});
for(const el of document.querySelectorAll('[data-key]')){const k=el.dataset.key;el.onpointerdown=e=>{keys.add(k);try{el.setPointerCapture(e.pointerId)}catch{}};for(const typ of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(typ,()=>keys.delete(k));el.onkeydown=e=>{if(e.key===' '||e.key==='Enter')keys.add(k)};el.onkeyup=()=>keys.delete(k);el.onblur=()=>keys.delete(k)}
function walkable(x,z){if(x< -12.5||x>12.5||z< -25.8||z>3.8)return false;return !cs.some(([a,b,c,d])=>x>a-.25&&x<b+.25&&z>c-.25&&z<d+.25)}
const q=new T.Vector3(),dir=new T.Vector3();let before=performance.now(),lastLabel='';
function loop(now){
 requestAnimationFrame(loop);const dt=Math.min(.14,(now-before)/1000);before=now;
 if(!dialog.open){const speed=3.5*dt;player.yaw+=(Number(keys.has('arrowleft'))-Number(keys.has('arrowright')))*1.3*dt;player.pitch=T.MathUtils.clamp(player.pitch+(Number(keys.has('arrowup'))-Number(keys.has('arrowdown')))*dt,-1.08,1.08);
 let a=Number(keys.has('d'))-Number(keys.has('a')),b=Number(keys.has('w'))-Number(keys.has('s'));const len=Math.hypot(a,b)||1;a*=speed/len;b*=speed/len;
 const dx=a*Math.cos(player.yaw)-b*Math.sin(player.yaw),dz=-a*Math.sin(player.yaw)-b*Math.cos(player.yaw);
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));for(let i=0;i<n;i++){if(walkable(player.x+dx/n,player.z))player.x+=dx/n;if(walkable(player.x,player.z+dz/n))player.z+=dz/n;}
 }
 camera.position.set(player.x,1.63,player.z);camera.rotation.set(player.pitch,player.yaw,0,'YXZ');camera.updateMatrixWorld();camera.getWorldDirection(dir);
 near=null;let best=2.3;
 for(const it of pinList){
 const d=Math.hypot(player.x-it.x,player.z-it.z);if(d<best){best=d;near=it}
 const x=it.x-player.x,z=it.z-player.z,front=x*dir.x+z*dir.z;
 q.set(it.x,2.03,it.z).project(camera);
 const show=d>0.6&&d<13&&front>0&&Math.abs(q.x)<.94&&Math.abs(q.y)<.84;
 it.p.hidden=!show;if(show){it.p.style.left=((q.x+1)*50)+'%';it.p.style.top=((1-q.y)*50)+'%';it.p.classList.toggle('read',need(it.key))}
 }
 const label=near?near.name:'등불과 가로등을 따라 단서에 접근하세요';if(label!==lastLabel){$('hint').textContent=label;$('use').hidden=!near;lastLabel=label}
 renderer.render(world,camera);
}
update();intro();requestAnimationFrame(loop);

