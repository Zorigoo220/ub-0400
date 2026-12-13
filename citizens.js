import {face} from './detail.js';import {indoors,streets,near} from './graph.js';
import * as T from './three.js';
import {scene,texture,pi} from './city.js?v=5';


const fabric=new Map();
const weave=texture(256,256,(g,w,h)=>{
 const dt=g.createImageData(w,h);
 for(let i=0;i<w*h;i++){
  let l=155+Math.random()*95+18*Math.sin(i*1.6);dt.data.set([l,l,l,255],4*i)
 }
 g.putImageData(dt,0,0)
});
weave.wrapT=weave.wrapS=T.RepeatWrapping;
for(const color of [0x203052,0x147179,0x13192b,0x314360])fabric.set(color,new T.MeshStandardMaterial({color,side:T.DoubleSide,map:weave,bumpMap:weave,bumpScale:.001,roughness:.87}));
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
 const p=[],idx=[],uv=[],n=28;
 rings.forEach(([y,w,d,z=0],i)=>{
  for(let j=0;j<n;j++){
   const a=j*2*pi/n,fold=(1+.015*Math.sin(11*a+y*33));
   p.push(w*Math.cos(a)*fold,y,z+d*Math.sin(a)*fold);uv.push(j/n*3,y*3);
   if(i){const u=(i-1)*n+j,v=(i-1)*n+(j+1)%n;idx.push(u,u+n,v,v,u+n,v+n)}
  }
 });
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(p,3));mesh.setAttribute("uv",new T.Float32BufferAttribute(uv,2));mesh.setIndex(idx);mesh.computeVertexNormals();return piece(parent,mesh,col)
}
const ink=0x13192b,jeans=0x203052,coat=0x147179,trim=0xffa836,glove=0x15172c,skin=0xd29061;
const root=group(scene),hips=group(root,0,.921),torso=group(hips),head=group(torso,0,.71,-.014);
const shade=texture(64,64,g=>{
 const a=g.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#02071acf');a.addColorStop(1,'#02061100');
 g.fillStyle=a;g.fillRect(0,0,64,64)
});
piece(root,new T.PlaneGeometry(1.15,1.46),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.011,0).rotation.x=-pi/2;
oval(hips,jeans,0,.027,0,.173,.152,.134);
cut(torso,ink,[[-.026,.18,.122],[.07,.194,.139],[.38,.206,.138],[.474,.212,.129],[.55,.085,.104]]);
for(let j=0;j<4;j++){
 const w=.208+j*.009,y=.014+j*.119;
 cut(torso,j===3?ink:coat,[[y,w-.012,.148],[y+.026,w,.164],[y+.094,w,.161],[y+.127,w-.01,.15]])
}
cut(torso,trim,[[.349,.246,.174],[.366,.246,.174]]);
cut(torso,0x20374e,[[.45,.2,.16,.025],[.484,.241,.19,.046],[.57,.21,.174,.041],[.602,.155,.143,.024],[.58,.09,.11]]);
cut(torso,trim,[[.515,.136,.147],[.551,.149,.154],[.609,.127,.136]]);
const patch=texture(256,190,g=>{
 g.fillStyle='#101931';g.fillRect(0,0,256,190);g.fillStyle='#ffbf51';g.font='italic 900 136px Arial';g.textAlign='center';g.fillText('04',128,124);
 g.fillStyle='#ddfbfc';g.font='bold 28px Arial';g.fillText('U L A A N B A A T A R',128,165,224)
});
piece(torso,new T.PlaneGeometry(.245,.18),new T.MeshBasicMaterial({map:patch}),0,.212,.169);
const neighbors=[];
function makeNeighbor(i){
 const node=root.clone(true),a=[],b=[];
 root.traverse(c=>a.push(c));node.traverse(c=>b.push(c));
 const copy=c=>b[a.indexOf(c)];
 scene.add(node);
 const coatMaterial=new T.MeshStandardMaterial({color:0x854c36,map:weave,roughness:.84,side:T.DoubleSide});
 const pants=material([0x2d3041,0x342921,0x42516a][i%3]);
 for(const obj of b){
  if(obj.material===material(coat)||obj.material===material(ink)&&obj.parent===copy(torso))obj.material=coatMaterial;
  if(obj.material===material(jeans))obj.material=pants;
  if(obj===copy(badge))obj.visible=false
 }
 neighbors.push({node,hips:copy(hips),coatMaterial,limbs:limbs.map(l=>({s:l.s,thigh:copy(l.thigh),shin:copy(l.shin),upper:copy(l.upper),lower:copy(l.lower)}))});
 node.visible=false
}
export function fitFace(){
 const geom=face(),v=geom.attributes.position,colors=[];
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
  const c=new T.Color(0xc38661);
  if(z>-.012||y>.048)c.set(0x19161a);
  if(z<-.088&&Math.abs(y+.062)<.01&&Math.abs(x)<.026)c.set(0x996151);
  if(z<-.08&&Math.abs(y-.035)<.006&&Math.abs(Math.abs(x)-.04)<.022)c.set(0x332523);
  colors.push(...c.toArray())
 }
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 piece(head,geom,new T.MeshStandardMaterial({vertexColors:true,roughness:.76,side:T.DoubleSide}));
 for(const sign of [-1,1]){
  oval(head,0xb6a696,sign*.0375,.013,-.086,.016,.013,.016);
  oval(head,0x241922,sign*.0375,.012,-.101,.006,.006,.003)
 }
 for(let i=0;i<4;i++)makeNeighbor(i)
}
cut(head,ink,[[.039,.111,.133],[.097,.109,.128],[.155,.078,.098],[.19,.043,.05],[.195,0,0]]);
cut(head,0x314360,[[.041,.107,.138],[.051,.115,.144],[.091,.115,.143],[.102,.11,.137]]);
oval(head,trim,0,.07,.145,.016,.014,.004);
cut(torso,ink,[[.59,.101,.112],[.73,.082,.081]]);
const straps=new T.BoxGeometry();
for(let side of [-1,1]){
 const band=piece(torso,straps,ink,side*.161,.283,.129);band.scale.set(.039,.409,.029);band.rotation.z=side*-.12;
 const zip=piece(torso,straps,0x859496,side*.006,.245,-.168);zip.scale.set(.007,.45,.008)
}
oval(torso,ink,0,.198,.137,.194,.204,.085);
oval(torso,0x243946,0,.159,.196,.176,.125,.048);
const badge=torso.children.find(s=>s.material&&s.material.map===patch);
badge.position.set(0,.182,.248);badge.scale.setScalar(.65);
const limbs=[];
for(const s of [-1,1]){
 const thigh=group(hips,.096*s,-.017),shin=group(thigh,0,-.414),boot=group(shin,0,-.39);
 cut(thigh,jeans,[[-.455,.072,.081],[-.362,.09,.09],[-.112,.103,.118],[.034,.089,.104]]);
 cut(shin,jeans,[[-.388,.067,.072],[-.28,.071,.078],[-.116,.087,.105],[.02,.083,.09]]);
 cut(boot,ink,[[-.075,.084,.151,-.046],[-.025,.084,.148,-.044],[.025,.075,.093],[.115,.07,.078]]);
 cut(boot,0xaab2bd,[[-.094,.085,.15,-.046],[-.069,.087,.156,-.046]]);
 const upper=group(torso,s*.231,.456),lower=group(upper,0,-.294);
 upper.rotation.z=s*.107;
 cut(upper,ink,[[-.315,.079,.085],[-.15,.087,.097],[.022,.094,.098],[.066,.066,.074],[.078,.022,.034],[.081,0,0]]);
 cut(upper,trim,[[-.161,.093,.104],[-.135,.093,.104]]);
 cut(lower,coat,[[-.27,.061,.064],[-.21,.078,.083],[-.07,.086,.093],[.023,.079,.086]]);
 oval(lower,glove,0,-.308,0,.051,.094,.061);
 oval(lower,glove,-s*.017,-.305,-.046,.029,.047,.026);
 cut(lower,ink,[[-.278,.065,.066],[-.245,.071,.076]]);
 oval(shin,jeans,0,.011,.009,.079,.085,.087);
 oval(upper,ink,0,-.291,0,.078,.084,.084);
 oval(boot,ink,0,-.035,-.061,.083,.071,.133);
 for(let i=0;i<3;i++){
  let stripe=piece(boot,straps,0x4b5863,0,.022+i*.014,-.128+.018*i);
  stripe.scale.set(.091,.008,.011)
 }

 limbs.push({s,thigh,shin,boot,upper,lower})
}
let phase=0;
export function character(walker,dt,t){
 root.visible=!!walker;if(!walker)return;
 const {x,z,a,v}=walker,run=Math.abs(v)>3,amp=Math.min(Math.abs(v)/1.5,1);
 phase+=dt*v*(run?2.26:4.75);
 root.position.set(x,ground(x,z),z);root.rotation.y=-a;
 hips.position.y=.926+Math.sin(t*2.4)*.004-amp*(run?.075:.034)*Math.pow(Math.cos(phase),2);
 torso.rotation.x=-amp*(run?.215:.056);torso.rotation.y=Math.cos(phase)*amp*.105;
 head.rotation.x=-torso.rotation.x*.75;head.rotation.y=Math.sin(t*.98)*.075;
 for(const l of limbs){
  const gait=amp*l.s*Math.sin(phase),bend=amp*Math.max(0,Math.cos(phase)*l.s);
  l.thigh.rotation.x=gait*(run?.93:.56)+.1*amp;
  l.shin.rotation.x=-.055-(run?1.25:.72)*bend;
  l.boot.rotation.x=-l.thigh.rotation.x*.75-l.shin.rotation.x*.5;
  l.upper.rotation.x=-.095-gait*(run?.84:.48)-(run?.38:.1)*amp;
  l.lower.rotation.x=.265+(run?1.05:.23)*amp
 }
}

export function ground(){return 0}
export function walkable(x,z){return x>-2750&&x<1880&&z>-1120&&z<1660&&!indoors(x,z)}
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
 let count=0,used=0;for(let n of neighbors)n.node.visible=false;
 function person(u,v,rot,swatch,step){
  if(count>500||Math.hypot(u-x,v-z)>68)return;
  if(Math.hypot(u-x,v-z)<24&&used<neighbors.length){
   const pedestrian=neighbors[used++],g=pedestrian.node;
   g.visible=true;g.position.set(u,0,v);g.rotation.y=rot;
   const height=.92+swatch%11*.014;g.scale.set(.9+(swatch%5)*.045,height,.99);
   pedestrian.coatMaterial.color.set(swatch);
   pedestrian.hips.position.y=.927-.023*step*step;
   for(let l of pedestrian.limbs){
    let phase=l.s*step;
    l.thigh.rotation.x=phase*.481+.08;
    l.shin.rotation.x=-.082-Math.max(0,phase)*.23;
    l.upper.rotation.x=-.16-phase*.42;l.lower.rotation.x=.349+phase*.16
   }
   return
  }
  pose.position.set(u,ground(u,v),v);pose.rotation.y=rot;pose.updateMatrix();
  function draw(c,h,w,d,X,Y,Z,r=0){
   part.position.set(X,Y,Z);part.rotation.x=r;part.scale.set(w,h,d);part.updateMatrix();
   matrix.multiplyMatrices(pose.matrix,part.matrix);crowd.setMatrixAt(count,matrix);crowd.setColorAt(count++,color.set(c))
  }
  draw(swatch,.43,.226,.18,0,1.114,0);draw(skin,.162,.127,.13,0,1.592,0);
  draw(ink,.114,.135,.141,0,1.697,0);
  draw(0x39282b,.15,.112,.074,0,1.575,.07);
  draw(0x58473b,.074,.161,.164,0,1.415,0);
  for(let s of [-1,1]){
   draw(ink,.272,.086,.099,s*.096,.695,s*step*.11,-s*step*.48);
   draw(0x242b3b,.255,.069,.084,s*.096,.276,s*step*.191,-s*step*.37-.12);
   draw(0x111321,.075,.084,.157,s*.096,.075,s*step*.245-.044);
   draw(0x221b20,.075,.055,.05,s*.226,.822,-s*step*.27);
   draw(swatch,.34,.076,.095,s*.222,1.126,-s*step*.148,s*step*.48)
  }
 }
 if(rider)person(rider[0],rider[1],0,0xfaab31,0);
 for(const s of streets){
  if(s.length<17||Math.abs(s.a[0]-x)>72+s.length||Math.abs(s.a[1]-z)>72+s.length)continue;
  const n=s.id,span=s.length-6,cycle=(t*(1+n%4*.14)+n*53)%(2*span);
  const q=3+Math.min(cycle,2*span-cycle),offset=(s.w+1.55)*(s.one||n%2?1:-1);
  const X=s.a[0]+q*s.dx-offset*s.dz,Z=s.a[1]+q*s.dz+offset*s.dx;
  if(!indoors(X,Z)&&(near(X,Z,false,true)?.d??0)>(near(X,Z,false,true)?.s.w??0)+.3)person(X,Z,-s.yaw+(cycle>span?pi:0),[0x803f2d,0x344255,0x566f84,0xc7ac76,0x822846][n%5],Math.sin(t*5+n))
 }
 crowd.count=count;crowd.instanceMatrix.needsUpdate=true;if(crowd.instanceColor)crowd.instanceColor.needsUpdate=true
}
