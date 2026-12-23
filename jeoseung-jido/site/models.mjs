import * as T from './vendor/three.module.js';
export function roofModel({mesh,mat,x,z,w,d}){
 const straw=[mat(0x8c6f44,{flatShading:true}),mat(0xa9844c,{flatShading:true}),mat(0x775e39,{flatShading:true})],rope=mat(0x513f29),edge=mat(0x6b5336);
 const W=w/2+.55,D=d/2+.46,ridge=Math.max(.36,W*.49),H=1.02,Y=1.84;
 const point=(t,u)=>{
  const loosen=Math.sin(Math.PI*t)*.025;const f=Math.pow(1-u,1.72);
  const cx=(t*2-1)*Math.max(Math.abs(Math.sin(2*Math.PI*t)),Math.abs(Math.cos(2*Math.PI*t)));
  const mx=Math.cos(2*Math.PI*t),mz=Math.sin(2*Math.PI*t);
  const a=Math.pow(Math.abs(mx),.57)*Math.sign(mx),b=Math.pow(Math.abs(mz),.57)*Math.sign(mz);
  return [x+a*(ridge+(W-ridge)*u),Y+H*f+loosen,z+b*D*u];
 };
 const verts=[],groups=[];const N=48,R=8;
 function face(a,b,c,tag){const i=verts.length/3;verts.push(...a,...b,...c);groups.push([i,3,tag])}
 for(let i=0;i<N;i++)for(let j=0;j<R;j++){
  const a=point(i/N,j/R),b=point((i+1)/N,j/R),c=point(i/N,(j+1)/R),d=point((i+1)/N,(j+1)/R);
  const tag=(i*73+j*47)%17===0?1:(i*19+j*5)%13===0?2:0;
  face(a,c,b,tag);face(c,d,b,tag);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();
 // Merge the handful of material groups, avoiding one draw call per straw patch.
 const ordered=[];for(let j=0;j<3;j++){const start=ordered.length;for(const [i,n,m] of groups)if(m===j)for(let k=0;k<n;k++)ordered.push(i+k);g.addGroup(start,ordered.length-start,j)}g.setIndex(ordered);straw.forEach(m=>m.side=T.DoubleSide);mesh(g,straw,0,0,0);
 function tube(points,r,m){const path=new T.CatmullRomCurve3(points.map(([a,b,c])=>new T.Vector3(a,b+.024,c)));mesh(new T.TubeGeometry(path,Math.min(64,points.length*2),r,4,false),m,0,0,0)}
 for(const k of [.38,.63,.84])tube(Array.from({length:N+1},(_,j)=>point(j/N,k)),.017,rope);
 tube(Array.from({length:N+1},(_,j)=>point(j/N,1)),.065,edge);
 for(let i=0;i<16;i++)tube(Array.from({length:8},(_,j)=>point(i/16,.12+.88*j/7)),.018,rope);
}
export function clayJar({mesh,mat,x,z,scale=1}){
 const profile=[[0,0],[.155,0],[.19,.05],[.26,.17],[.29,.32],[.27,.41],[.20,.49],[.15,.53],[.153,.58],[.132,.58],[.124,.54],[.14,.49]].map(([u,v])=>new T.Vector2(u,v));
 mesh(new T.LatheGeometry(profile,14),mat(0x6e4936),x,.025,z,scale,scale,scale);
 mesh(new T.TorusGeometry(.145,.015,6,14),mat(0xa57850),x,.025+.58*scale,z,scale,scale,scale).rotation.x=Math.PI/2;
}
export function gateModel({box,stone,mat,x,z}){
 const dark=mat(0x252926),wood=mat(0x765d41);
 for(const side of [-1,1]){
  stone(x+side*1.04,.55,z,.24,.66,.22);
  for(let l=0;l<3;l++)box(dark,x+side*.89,.28+l*.30,z+.16,.085,.089,.04);
 }
 for(let l=0;l<3;l++){const beam=box(wood,x,.28+l*.30,z+.135,1.86,.081,.087,l===0);beam.rotation.z=(l-1)*.011}
}

