import * as T from './vendor/three.module.js';

const boxGeometry=new T.BoxGeometry(), ovalGeometry=new T.SphereGeometry(1,13,10);
const color=(c)=>new T.MeshLambertMaterial({color:c,flatShading:true});
const lit=(c)=>new T.MeshBasicMaterial({color:c});
const headGeometry=(older)=>bodyRings([
 [0,.048,.048,.015],[.029,older?.077:.071,.066,.006],[.073,.087,.081,.004],
 [.115,.092,.085,-.003],[.152,.085,.080,-.008],[.19,.069,.065,-.014],[.212,.009,.012,-.014]
],16);
function bodyRings(rs,n=14){
 const pos=[],ind=[];
 for(const [y,w,d,offset=0] of rs)for(let i=0;i<n;i++){const a=i/n*2*Math.PI;pos.push(w*Math.cos(a),y,d*Math.sin(a)+offset)}
 for(let j=0;j<rs.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;ind.push(a,a+n,b,b,a+n,b+n)}
 for(let i=1;i<n-1;i++)ind.push(0,i,i+1,(rs.length-1)*n,(rs.length-1)*n+i+1,(rs.length-1)*n+i);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();return g;
}
export function makeResident(world,x,z,role){
 const young=role==='niece',old=role==='retired';
 const p=new T.Group();p.position.set(x,0,z);p.rotation.y=young?.42:old?-.49:.13;world.add(p);
 const base=color(young?0x596459:old?0x514c45:0x3e5660), trim=color(young?0x424a40:old?0x343537:0x263a46),
 pants=color(young?0x292e35:old?0x4c5050:0x343b43), shoe=color(young?0x9b978c:0x22272a),
 skin=color(young?0xbd9478:old?0xa88268:0xb2927a), warm=color(young?0xa67560:0x936956),
 hair=color(young?0x292523:old?0x78746e:0x333331), eyes=color(0x332823), seam=color(0x948d7a);
 function obj(g,m,x,y,z,sx=1,sy=1,sz=1){const a=new T.Mesh(g,m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);p.add(a);return a}
 const o=(m,x,y,z,sx,sy,sz)=>obj(ovalGeometry,m,x,y,z,sx,sy,sz);
 const b=(m,x,y,z,sx,sy,sz)=>obj(boxGeometry,m,x,y,z,sx,sy,sz);
 function join(m,A,B,r1,r2){const a=new T.Vector3(...A),bb=new T.Vector3(...B),d=bb.clone().sub(a);const c=new T.Mesh(new T.CylinderGeometry(r2,r1,d.length(),10),m);c.position.copy(a).addScaledVector(d,.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());p.add(c);return c;}
 const h=young?1.64:old?1.66:1.76;const torso=young?.95:old?.98:1.02, shoulders=h-.36;
 for(const s of [-1,1]){
  const foot=[s*(young?.104:.122),.08,s===1?-.075:.075], knee=[s*.106,.48,-.003], hip=[s*.097,torso-.08,0];
  join(pants,foot,knee,.058,.070);join(pants,knee,hip,.072,.097);
  const sh=o(shoe,foot[0],.061,foot[2]+.062,.063,.053,.148);sh.rotation.y=-s*.1;
  o(trim,foot[0],.030,foot[2]+.067,.065,.023,.146);
 }
 obj(bodyRings([[0,.157,.096,-.012],[.065,.174,.121,-.012],[.20,.168,.125,.003],[shoulders-torso,.199,.101,0],[shoulders-torso+.053,.102,.074,.006]]),base,0,torso,0);
 const neck=h-.257;join(skin,[0,neck-.067,0],[0,neck+.06,.013],.048,.054);
 const chin=h-.216,faceZ=young?.029:old?.041:.018;
 obj(headGeometry(old),skin,0,chin,faceZ);
 o(hair,0,chin+.155,faceZ-.018,.093,.071,.078);
 if(young){o(hair,-.078,chin+.059,faceZ-.037,.034,.121,.067);o(hair,.079,chin+.065,faceZ-.041,.035,.126,.063);o(hair,0,chin+.024,faceZ-.075,.089,.113,.041);const fringe=o(hair,-.027,chin+.147,faceZ+.039,.063,.041,.049);fringe.rotation.z=.37;}
 if(old){o(hair,0,chin+.117,faceZ-.055,.089,.064,.045);o(trim,0,chin+.182,faceZ-.006,.105,.061,.107);b(trim,0,chin+.156,faceZ+.091,.178,.023,.118);}
 if(!young&&!old){o(trim,0,chin+.171,faceZ-.017,.113,.083,.098);o(hair,0,chin+.162,faceZ+.022,.081,.056,.059);}
 for(const s of [-1,1]){
  o(skin,s*.087,chin+.088,faceZ-.006,.013,.026,.02);o(eyes,s*.033,chin+.113,faceZ+.078,.011,.004,.006);
  const brow=b(hair,s*.035,chin+.123,faceZ+.078,.023,.005,.008);brow.rotation.z=s*.10;
  if(old){b(eyes,s*.034,chin+.115,faceZ+.086,.049,.004,.007);b(eyes,s*.059,chin+.104,faceZ+.086,.004,.025,.006);}
  const start=[s*.173,shoulders-.01,0], elbow=[s*(young?.222:.235),shoulders-.226,young?.075:-.002];
  const end=young?(s===1?[.08,shoulders-.26,.263]:[-.17,shoulders-.43,.079]):old?(s===1?[.221,shoulders-.45,.03]:[-.112,shoulders-.30,.22]):[s*.213,shoulders-.43,.035];
  join(base,start,elbow,.077,.062);o(base,...elbow,.057,.061,.056);join(base,elbow,end,.059,.040);
  const w=new T.Vector3(...end), d=w.clone().sub(new T.Vector3(...elbow)).normalize(),hand=w.clone().addScaledVector(d,.042);
  const cuff=w.clone().addScaledVector(d,-.020);join(trim,cuff.toArray(),w.toArray(),.043,.039);
  const f=o(skin,hand.x,hand.y,hand.z,.029,.053,.020);f.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d);
 }
 o(skin,0,chin+.083,faceZ+.088,.017,.021,.018);b(warm,0,chin+.047,faceZ+.070,.031,.005,.009);
 if(old)b(eyes,0,chin+.114,faceZ+.087,.021,.004,.006);
 b(trim,0,torso+.16,.122,.015,.31,.013);b(seam,0,shoulders-.07,.105,.014,.032,.008);
 for(const sign of [-1,1])b(trim,sign*.082,torso+.092,.117,.083,.015,.014).rotation.z=sign*.19;
 if(young){const screen=b(trim,.049,shoulders-.25,.295,.074,.142,.014);screen.rotation.x=-.48;const glass=b(lit(0x91b7c0),.048,shoulders-.251,.304,.064,.117,.009);glass.rotation.x=-.48;}
 if(old){b(color(0xc9bb9a),-.108,shoulders-.31,.253,.151,.203,.029).rotation.z=-.21; b(trim,-.135,shoulders-.106,.103,.069,.012,.016);}
 if(!old&&!young){b(color(0x9eacaa),-.100,shoulders-.055,.111,.059,.023,.015);}
 return p;
}
