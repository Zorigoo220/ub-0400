// Coordinates are metres, speed is metres per second. Heading 0 is north.
export const D=104, spanX=6*D, spanZ=4*D;
export const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export const nearest=v=>Math.round(v/D)*D;
export const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const speeds=[34,45,31],accel=[10.5,14,9.4];
export function spawn(){
 return {x:D+16,z:D*3+2.35,a:Math.PI/2,v:0,turn:0,braking:false}
}
export function onRoad(x,z){
 return x>=-7.8&&x<=spanX+7.8&&z>=-7.8&&z<=spanZ+7.8&&
 Math.min(Math.abs(x-nearest(x)),Math.abs(z-nearest(z)))<=7.8
}
export function resetRoad(c){
 const [x,z]=[nearest(c.x),nearest(c.z)],horizontal=Math.abs(c.z-z)<Math.abs(c.x-x);
 const dir=Math.round(c.a/(Math.PI/2))*Math.PI/2;
 if(Math.min(Math.abs(c.z-z),Math.abs(c.x-x))<8){c.x=x;c.z=z;c.a=dir}
 else if(horizontal){c.z=z;c.a=Math.sin(c.a)<0?-Math.PI/2:Math.PI/2}
 else{c.x=x;c.a=Math.cos(c.a)<0?Math.PI:0}
 if(c.x<=0&&Math.sin(c.a)<-.5||c.x>=spanX&&Math.sin(c.a)>.5||c.z<=0&&Math.cos(c.a)>.5||c.z>=spanZ&&Math.cos(c.a)<-.5)c.a+=Math.PI;
 c.turn=c.v=0
}
export function drive(c,type,keys,dt){
 const gas=keys.has('KeyW'),reverse=keys.has('KeyS'),hand=keys.has('Space');
 const steer=+keys.has('KeyD')-keys.has('KeyA');
 const drag=hand?26:3+Math.abs(c.v)*.075;
 c.braking=hand||reverse&&c.v>0||gas&&c.v<0;
 if(hand||!gas&&!reverse)c.v=Math.sign(c.v)*Math.max(0,Math.abs(c.v)-drag*dt);
 else if(gas)c.v+=(c.v<0?24:accel[type])*dt;
 else c.v-=(c.v>0?23:7)*dt;
 c.v=clamp(c.v,-10,speeds[type]);
 c.turn+=(steer-c.turn)*(1-Math.exp(-dt*10));
 // Scrub speed when feeding steering into a fast corner.
 if(Math.abs(c.turn)>.42&&c.v>16)c.v=Math.max(16,c.v-(accel[type]+30)*dt);
 const moving=Math.min(1,Math.abs(c.v)*.22);
 c.a+=c.turn*dt*Math.sign(c.v)*moving*(hand?2.78:2.08-.012*Math.abs(c.v));
 // A light self-centring force lets a released steering key hold a straight road.
 if(!steer&&moving){
  const correction=Math.round(c.a*2/Math.PI)*Math.PI/2-c.a;
  if(Math.abs(correction)<.37)c.a+=correction*(1-Math.exp(-dt*4.6))
 }
 const x=c.x+Math.sin(c.a)*c.v*dt,z=c.z-Math.cos(c.a)*c.v*dt;
 if(onRoad(x,z)){c.x=x;c.z=z;return false}
 // Slide alongside a kerb rather than getting pinned against it.
 if(onRoad(x,c.z)&&Math.abs(x-c.x)>.001){c.x=x;c.a=Math.sin(c.a)>0?Math.PI/2:-Math.PI/2}
 else if(onRoad(c.x,z)&&Math.abs(z-c.z)>.001){c.z=z;c.a=Math.cos(c.a)>0?0:Math.PI}
 else{c.v*=-.16;return true}
 c.turn=0;c.v*=.61;return true
}
export function route(c,[i,j]){
 const X=i*D,Z=j*D,x=nearest(c.x),z=nearest(c.z);
 let points=[[c.x,c.z]];
 if(Math.abs(c.z-z)<8&&Math.abs(c.x-x)<8){
  if(X!==x&&Z!==z)points.push(Math.abs(Math.sin(c.a))>.5?[X,z]:[x,Z])
 }else if(Math.abs(c.z-z)<8){
  const toward=Math.sin(c.a)>0?Math.ceil(c.x/D):Math.floor(c.x/D);
  const via=Z!==z&&X!==x&&Math.sign(X-c.x)===Math.sign(Math.sin(c.a))?toward*D:X;
  points.push([via,z]);if(via!==X)points.push([via,Z])
 }else points.push([x,Z]);
 points.push([X,Z]);
 return points.filter((p,i)=>i===0||i===points.length-1||Math.hypot(p[0]-c.x,p[1]-c.z)>9)
}
