import * as T from './vendor/three.module.js';
// CPU fallback: rasterize the same three-dimensional meshes to Canvas 2D.
export function softwareRenderer(canvas,world){
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas unavailable');
 const verts=[],tri=[],lights=[];world.updateMatrixWorld(true);
 world.traverse(o=>{if(o.isPointLight)lights.push(o.position.clone());if(!o.isMesh)return;
 const g=o.geometry,p=g.attributes.position, idx=g.index;const start=verts.length;
 for(let i=0;i<p.count;i++)verts.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
 const groups=Array.isArray(o.material)?g.groups:[{start:0,count:idx?.count??p.count,materialIndex:0}];
 for(const group of groups){const m=Array.isArray(o.material)?o.material[group.materialIndex]:o.material;if(!m)continue;
 const end=group.start+group.count;
 for(let i=group.start;i+2<end;i+=3){
  const v=[i,i+1,i+2].map(j=>start+(idx?idx.getX(j):j));const [a,b,c]=v.map(j=>verts[j]);
  const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  const center=a.clone().add(b).add(c).divideScalar(3);
  let shade=.57+.30*Math.abs(normal.dot(new T.Vector3(.34,.82,.46)));let heat=0;
  for(const L of lights){const d=L.distanceToSquared(center);if(d<16)heat=Math.max(heat,.65/(1+d*.68))}
  const color=m.color.clone(); if(m.isMeshBasicMaterial)shade=1;else color.multiplyScalar(shade).add(new T.Color(1,.49,.22).multiplyScalar(heat*.46));
  color.convertLinearToSRGB();
  tri.push({v,center,normal,front:m.side===T.FrontSide,layer:o.userData.floor??9,c:[color.r*255,color.g*255,color.b*255],basic:m.isMeshBasicMaterial&&!m.fog});
 }
 }});
 const M=new T.Matrix4(),buf=new Float32Array(verts.length*3);let w=1,h=1,last=0;
 const rgb=(c,f)=>'rgb('+Math.round(c[0]*(1-f)+39*f)+','+Math.round(c[1]*(1-f)+61*f)+','+Math.round(c[2]*(1-f)+73*f)+')';
 return {setSize(W,H){const s=Math.min(1,1152/W,850/H);w=canvas.width=Math.max(1,Math.round(W*s));h=canvas.height=Math.max(1,Math.round(H*s))},setPixelRatio(){},
 render(s,camera){
  const now=performance.now();if(now-last<32)return;last=now;
  M.copy(camera.matrixWorldInverse);const m=M.elements,fx=camera.projectionMatrix.elements[0],fy=camera.projectionMatrix.elements[5];
  for(let i=0;i<verts.length;i++){const {x,y,z}=verts[i],j=i*3;buf[j]=m[0]*x+m[4]*y+m[8]*z+m[12];buf[j+1]=m[1]*x+m[5]*y+m[9]*z+m[13];buf[j+2]=-(m[2]*x+m[6]*y+m[10]*z+m[14])}
  const draw=[];
  for(const t of tri){
   if(t.front&&t.normal.x*(camera.position.x-t.center.x)+t.normal.y*(camera.position.y-t.center.y)+t.normal.z*(camera.position.z-t.center.z)<=0)continue;
   const [a,b,c]=t.v.map(j=>j*3),za=buf[a+2],zb=buf[b+2],zc=buf[c+2]; const z=(za+zb+zc)/3;
   if(Math.max(za,zb,zc)<.075||z>96)continue;
   const v=[a,b,c].map(j=>[buf[j],buf[j+1],buf[j+2]]),p=[];
   for(let i=0;i<3;i++){const u=v[i],k=v[(i+1)%3];if(u[2]>=.075)p.push(u);if((u[2]>=.075)!==(k[2]>=.075)){const f=(.075-u[2])/(k[2]-u[2]);p.push([u[0]+(k[0]-u[0])*f,u[1]+(k[1]-u[1])*f,.075])}}
   if(p.length<3)continue;const q=p.map(([x,y,d])=>[w/2*(1+x*fx/d),h/2*(1-y*fy/d)]);
   if(q.every(a=>a[0]<0)||q.every(a=>a[0]>w)||q.every(a=>a[1]<0)||q.every(a=>a[1]>h))continue;
   draw.push([z,q,t]);
  }
  ctx.fillStyle='#273d49';ctx.fillRect(0,0,w,h);draw.sort((a,b)=>a[2].layer-b[2].layer||b[0]-a[0]);
  for(const [z,q,t] of draw){ctx.fillStyle=rgb(t.c,t.basic?0:1-Math.exp(-Math.pow(Math.max(z,0)*.028,2)));ctx.beginPath();ctx.moveTo(...q[0]);for(let i=1;i<q.length;i++)ctx.lineTo(...q[i]);ctx.closePath();ctx.fill()}
 }};
}
