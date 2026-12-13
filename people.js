import * as T from './three.js';
import {scene,texture,pi} from './city.js?v=5';
import {D,nearest,spanX,spanZ,clamp} from './drive.js?v=4';

const fabric=new Map();
function material(color){
 if(!fabric.has(color))fabric.set(color,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
 return fabric.get(color)
}
function group(parent,x=0,y=0,z=0){
 const obj=new T.Group();parent.add(obj);obj.position.set(x,y,z);return obj
}
const sphere=new T.SphereGeometry(1,16,12);
function piece(parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,typeof mat==='number'?material(mat):mat);
 m.position.set(x,y,z);parent.add(m);return m
}
function oval(p,c,x,y,z,w,h,d){
 const m=piece(p,sphere,c,x,y,z);m.scale.set(w,h,d);return m
}
// Contour rings give each garment a different silhouette.
function cut(parent,col,rings){
 const p=[],idx=[],n=16;
 rings.forEach(([y,w,d,z=0],i)=>{
  for(let j=0;j<n;j++){
   const a=j*2*pi/n;p.push(w*Math.cos(a),y,z+d*Math.sin(a));
   if(i){const u=(i-1)*n+j,v=(i-1)*n+(j+1)%n;idx.push(u,u+n,v,v,u+n,v+n)}
  }
 });
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(p,3));mesh.setIndex(idx);mesh.computeVertexNormals();return piece(parent,mesh,col)
}
const ink=0x13192b,jeans=0x203052,coat=0x147179,trim=0xffa836,glove=0x15172c,skin=0xd29061;
const root=group(scene),hips=group(root,0,.921),torso=group(hips),head=group(torso,0,.71,-.014);
const shade=texture(64,64,g=>{
 const a=g.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#02071acf');a.addColorStop(1,'#02061100');
 g.fillStyle=a;g.fillRect(0,0,64,64)
});
piece(root,new T.PlaneGeometry(1.15,1.46),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.011,0).rotation.x=-pi/2;
oval(hips,jeans,0,.027,0,.173,.152,.134);
cut(torso,ink,[[-.035,.19,.149],[.07,.212,.155],[.38,.227,.163],[.49,.24,.141],[.55,.085,.104]]);
for(let j=0;j<4;j++){
 const w=.208+j*.009,y=.014+j*.119;
 cut(torso,j===3?ink:coat,[[y,w-.012,.148],[y+.026,w,.164],[y+.094,w,.161],[y+.127,w-.01,.15]])
}
cut(torso,trim,[[.348,.23,.162],[.367,.23,.162]]);
cut(torso,0x20374e,[[.45,.2,.16,.025],[.484,.241,.19,.046],[.57,.21,.174,.041],[.602,.155,.143,.024],[.58,.09,.11]]);
cut(torso,trim,[[.515,.136,.147],[.551,.149,.154],[.609,.127,.136]]);
const patch=texture(256,190,g=>{
 g.fillStyle='#101931';g.fillRect(0,0,256,190);g.fillStyle='#ffbf51';g.font='italic 900 136px Arial';g.textAlign='center';g.fillText('04',128,124);
 g.fillStyle='#ddfbfc';g.font='bold 28px Arial';g.fillText('U L A A N B A A T A R',128,165,224)
});
piece(torso,new T.PlaneGeometry(.245,.18),new T.MeshBasicMaterial({map:patch}),0,.212,.169);
oval(head,skin,0,0,0,.123,.157,.13);
oval(head,skin,0,-.02,-.121,.023,.028,.023);
oval(head,ink,0,-.063,-.116,.028,.005,.006);
for(let s of [-1,1]){
 oval(head,ink,s*.049,.008,-.119,.018,.008,.009);
 oval(head,ink,s*.048,.035,-.117,.026,.006,.008);
 oval(head,skin,s*.117,-.005,0,.017,.03,.016)
}
cut(head,ink,[[.022,.131,.14],[.107,.134,.144],[.174,.106,.119],[.206,.046,.066],[.21,0,0]]);
cut(head,0x314360,[[.031,.131,.146],[.04,.142,.15],[.097,.138,.149],[.105,.131,.14]]);
oval(head,trim,0,.071,.149,.027,.021,.004);
const limbs=[];
for(const s of [-1,1]){
 const thigh=group(hips,.096*s,-.017),shin=group(thigh,0,-.414),boot=group(shin,0,-.39);
 cut(thigh,jeans,[[-.455,.072,.081],[-.362,.09,.09],[-.112,.103,.118],[.034,.089,.104]]);
 cut(shin,jeans,[[-.388,.067,.072],[-.28,.071,.078],[-.116,.087,.105],[.02,.083,.09]]);
 cut(boot,ink,[[-.075,.084,.151,-.046],[-.025,.084,.148,-.044],[.025,.075,.093],[.115,.07,.078]]);
 cut(boot,0xaab2bd,[[-.094,.085,.15,-.046],[-.069,.087,.156,-.046]]);
 const upper=group(torso,s*.231,.456),lower=group(upper,0,-.294);
 upper.rotation.z=s*.107;
 cut(upper,ink,[[-.315,.079,.085],[-.15,.087,.097],[.022,.094,.098],[.07,.056,.064],[.078,0,0]]);
 cut(upper,trim,[[-.161,.093,.104],[-.135,.093,.104]]);
 cut(lower,coat,[[-.27,.061,.064],[-.21,.078,.083],[-.07,.086,.093],[.023,.079,.086]]);
 oval(lower,glove,0,-.308,0,.061,.093,.063);
 limbs.push({s,thigh,shin,boot,upper,lower})
}
let phase=0;
export function character(walker,dt,t){
 root.visible=!!walker;if(!walker)return;
 const {x,z,a,v}=walker,run=Math.abs(v)>3,amp=Math.min(Math.abs(v)/1.5,1);
 phase+=dt*v*(run?2.26:4.75);
 root.position.set(x,ground(x,z),z);root.rotation.y=-a;
 hips.position.y=.92+Math.sin(t*2.4)*.004-amp*(run?.075:.034)*Math.pow(Math.cos(phase),2);
 torso.rotation.x=-amp*(run?.215:.056);torso.rotation.y=Math.cos(phase)*amp*.105;
 head.rotation.x=-torso.rotation.x*.75;head.rotation.y=Math.sin(t*.98)*.075;
 for(const l of limbs){
  const gait=amp*l.s*Math.sin(phase),bend=amp*Math.max(0,Math.cos(phase)*l.s);
  l.thigh.rotation.x=gait*(run?.93:.56)+.1*amp;
  l.shin.rotation.x=-.055-(run?1.25:.72)*bend;
  l.boot.rotation.x=-l.thigh.rotation.x*.75-l.shin.rotation.x*.5;
  l.upper.rotation.x=-gait*(run?.84:.48)-(run?.38:.1)*amp;
  l.lower.rotation.x=.18+(run?1.05:.23)*amp
 }
}
const curb=(x,z)=>Math.min(Math.abs(x-nearest(x)),Math.abs(z-nearest(z)));
export function ground(x,z){return curb(x,z)>9?.294:0}
export function walkable(x,z){
 if(x< -11.65||x>spanX+11.65||z< -11.65||z>spanZ+11.65)return false;
 if(curb(x,z)<11.65)return true;
 const u=x-3*D,v=z-D;
 if(u>11&&u<93&&v>45&&v<93&&Math.hypot(u-52,v-67)>5.8)return true;
 return false
}
export function exitPoint(car){
 for(const side of [-1,1]){
  const x=car.x+side*1.78*Math.cos(car.a),z=car.z+side*1.78*Math.sin(car.a);
  if(walkable(x,z))return {x,z,a:car.a,v:0}
 }
}
export function stride(w,car,keys,dt){
 const turn=+keys.has('KeyD')-keys.has('KeyA'),forward=+keys.has('KeyW')-keys.has('KeyS');
 w.a+=turn*2.55*dt;
 const run=keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('Space');
 w.v=forward*(run?5.55:2);
 const x=w.x+Math.sin(w.a)*w.v*dt,z=w.z-Math.cos(w.a)*w.v*dt;
 function ok(u,v){
  const a=u-car.x,b=v-car.z;
  return walkable(u,v)&&(Math.abs(a*Math.cos(car.a)+b*Math.sin(car.a))>1.27||Math.abs(a*Math.sin(car.a)-b*Math.cos(car.a))>2.7)
 }
 if(ok(x,w.z))w.x=x;
 if(ok(w.x,z))w.z=z
}
// One instanced draw for the coats, hats, trousers and moving limbs of passers-by.
const crowd=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshLambertMaterial(),512);
scene.add(crowd);crowd.frustumCulled=false;
const pose=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4(),color=new T.Color();
export function passersBy(x,z,t,rider){
 let count=0;
 function person(u,v,rot,swatch,step){
  if(count>500||Math.hypot(u-x,v-z)>68)return;
  pose.position.set(u,ground(u,v),v);pose.rotation.y=rot;pose.updateMatrix();
  function draw(c,h,w,d,X,Y,Z,r=0){
   part.position.set(X,Y,Z);part.rotation.x=r;part.scale.set(w,h,d);part.updateMatrix();
   matrix.multiplyMatrices(pose.matrix,part.matrix);crowd.setMatrixAt(count,matrix);crowd.setColorAt(count++,color.set(c))
  }
  draw(swatch,.43,.226,.18,0,1.114,0);draw(skin,.162,.127,.13,0,1.592,0);
  draw(ink,.114,.143,.146,0,1.697,0);
  for(let s of [-1,1]){
   draw(ink,.46,.091,.104,s*.096,.465,s*step*.21,-s*step*.48);
   draw(swatch,.34,.076,.095,s*.222,1.126,-s*step*.148,s*step*.48)
  }
 }
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){
  for(let k=0;k<6;k++){
   const n=i*65+j*11+k,r=(t*(1+n%6*.113)+n*31)%160,
   q=12+Math.min(r,160-r),p=k%2?11.06:92.94,h=k%3!==0;
   person(i*D+(h?q:p),j*D+(h?p:q),(h?-pi/2:pi)+(r>80?pi:0),[0xbd6143,0x36465a,0x566f84,0xc7ac76,0x922f54][n%5],Math.sin(t*5+n))
  }
 }
 if(rider)person(rider[0]*D+5,rider[1]*D-5,0,0xffac2f,0);
 crowd.count=count;crowd.instanceMatrix.needsUpdate=true;if(crowd.instanceColor)crowd.instanceColor.needsUpdate=true
}
