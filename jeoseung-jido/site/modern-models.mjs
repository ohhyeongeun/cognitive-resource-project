import * as T from './vendor/three.module.js';
// Fictional present-day street assets. Kept off the already-tested pedestrian route.
export function presentDay({box,mesh,mat,world}){
 const metal=mat(0x596566),carbon=mat(0x252c32),offwhite=mat(0xd6d8cf),
 blue=new T.MeshBasicMaterial({color:0x75c9de}),paper=mat(0xb9ae91),red=new T.MeshBasicMaterial({color:0xc67253}),
 grey=mat(0x42494e),led=new T.MeshBasicMaterial({color:0xc5eadf}),yellow=mat(0xa89654);
 const x=5.7,z=-1.1;
 // Village bus stop: pressed-metal frame, bench, pale panel, electronic arrival display.
 for(const b of [-1.12,1.12]) box(metal,x+b,1.1,z-.5,.08,2.2,.09,true);
 box(metal,x,2.22,z,2.62,.095,1.42);box(offwhite,x,1.54,z-.54,2.11,1.19,.05);box(carbon,x,1.99,z-.46,1.60,.31,.08);
 for(let i=0;i<7;i++){box(blue,x-.57+.19*i,2.01,z-.409,.082,.028,.004);if(i%2===0)box(blue,x-.57+.19*i,1.96,z-.407,.082,.019,.004)}
 box(metal,x,.49,z+.10,1.76,.10,.35,true);box(carbon,x-.62,.29,z+.10,.06,.40,.23);box(carbon,x+.62,.29,z+.10,.06,.40,.23);
 // Painted broken lane edges, modern lamp and camera, grouped at the new road.
 for(let i=0;i<12;i++){const zz=-.9-i*1.8;box(i<3?yellow:offwhite,1.29,.002,zz,.07,.006,.58).userData.floor=4}
 for(const zz of [-2.75,-17.0]){
  const xx=2.03;box(metal,xx,1.63,zz,.085,3.26,.085);const arm=box(metal,xx-.27,3.23,zz,.61,.055,.055);arm.rotation.z=.11;
  box(carbon,xx-.60,3.24,zz,.29,.088,.20);box(led,xx-.60,3.186,zz,.23,.024,.15);
  const l=new T.PointLight(0xb4e6ff,10,6,2);l.position.set(xx-.6,3.05,zz);world.add(l);
 }
 box(metal,2.23,1.64,-11.8,.078,3.28,.08);const cam=box(offwhite,2.06,2.97,-11.68,.24,.12,.40);cam.rotation.x=.25;box(carbon,2.06,2.925,-11.45,.162,.087,.025);box(red,2.10,2.926,-11.435,.023,.017,.008);
 // Tablet beside the incident sheet. Modern gate has mailbox and keypad outside the folktale's two latches.
 box(carbon,.52,1.144,-2.81,.29,.044,.43).rotation.y=-.14;box(blue,.52,1.170,-2.81,.23,.009,.34).rotation.y=-.14;
 box(grey,-3.36,1.23,-12.81,.35,.26,.16);box(carbon,-3.36,1.28,-12.72,.236,.043,.018);box(carbon,-4.94,1.30,-12.81,.13,.23,.09);box(blue,-4.94,1.33,-12.755,.085,.052,.016);
 for(let i=0;i<2;i++)box(paper,-5.28+i*.22,.17+i*.10,-12.51,.27,.34+i*.09,.24);
 const cone=new T.ConeGeometry(.18,.61,12);for(const [cx,cz] of [[3.9,-16.5],[6.4,-17.7],[2.3,-21.25]]){box(carbon,cx,.025,cz,.37,.05,.37);mesh(cone,red,cx,.33,cz);mesh(new T.CylinderGeometry(.082,.115,.085,12),offwhite,cx,.365,cz)}
}
