// Follow the directed road graph. Only the closest traffic needs to be simulated.
import * as T from './three.js';
import {scene,texture,pi} from './city.js?v=5';
import {streets,links,delta,near,data,clamp} from './graph.js';
export const fleet=[];
const colors=[0xecebe9,0xb1bac2,0x1f364e,0xe3e9ea,0x52212a,0x606572,0xe5c274,0x303238,0x92afc6];
const models=[],lights=[];
let seed=2119;
function rnd(){return (seed=seed*16807%2147483647)/2147483647}
const lamp=()=>new T.MeshBasicMaterial();
const glass=new T.MeshPhongMaterial({color:0x132336,shininess:95,reflectivity:.37,combine:T.MixOperation});
const aluminum=new T.MeshPhongMaterial({color:0x66717c,shininess:64});
const black=new T.MeshBasicMaterial({color:0x14151a}),white=new T.MeshBasicMaterial({color:0xe8eded}),red=new T.MeshBasicMaterial({color:0xd20b13});
const rubber=new T.CylinderGeometry(.335,.335,.23,16),rim=new T.CylinderGeometry(.211,.211,.244,16);
const cube=new T.BoxGeometry(1,1,1);
const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(64,64,g=>{
 let p=g.createRadialGradient(32,32,2,32,32,32);p.addColorStop(0,'#010108ee');p.addColorStop(.6,'#010108a0');p.addColorStop(1,'#01010800');g.fillStyle=p;g.fillRect(0,0,64,64)
})});
function part(g,geo,m,x,y,z,w=1,h=1,d=1){
 let a=new T.Mesh(geo,m);a.scale.set(w,h,d);a.position.set(x,y,z);g.add(a);return a
}
function body(rows){
 const v=[],idx=[];
 for(let [y,w,a,b] of rows){
  let i=v.length/3;
  v.push(-w+.16,y,a,w-.16,y,a,w,y,a+.19,w,y,b-.19,w-.16,y,b,-w+.16,y,b,-w,y,b-.19,-w,y,a+.19);
  if(i)for(let j=0;j<8;j++){let k=i+j,l=i+(j+1)%8;idx.push(k,l,k-8,l,l-8,k-8)}
 }
 for(let k=v.length/3-8,j=1;j<7;j++)idx.push(k,k+j+1,k+j);
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();return geo
}
function design(suv){
 const r=suv?1.76:1.46,b=suv?1.97:1.43;
 const base=body([[.23,.82,-2,2],[.36,.93,-2.24,2.26],[.65,.946,-2.23,2.22],[.84,.918,-2.05,2.19],[.961,.876,-1.38,2.07]]);
 const roof=body([[r-.07,.742,-.57,b],[r,.705,-.51,b-.05],[r+.017,.496,-.35,b-.19]]);
 const window=body([[.96,.862,-1.355,2.066],[r-.07,.742,-.57,b]]);
 return [base,window,roof]
}
// Batch fixed parts together in local space to avoid a draw call for every light, wheel and body panel.
function combine(group,paint){
 for(let mat of [paint,aluminum,black,white,red]){
  const parts=group.children.filter(o=>o.material===mat),pos=[],norm=[];
  if(parts.length<=1)continue;
  for(let obj of parts){
   obj.updateMatrix();
   const geo=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone();
   geo.applyMatrix4(obj.matrix);pos.push(...geo.attributes.position.array);norm.push(...geo.attributes.normal.array);group.remove(obj);geo.dispose()
  }
  let out=new T.BufferGeometry();
  out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  part(group,out,mat,0,0,0)
 }
}
function auto(i){
 const g=new T.Group();scene.add(g);
 let paint=new T.MeshPhongMaterial({color:colors[i%colors.length],shininess:76,side:T.DoubleSide,envMap:scene.environment,reflectivity:.18,combine:T.MixOperation});
 const suv=i%4===1,[base,window,roof]=models[+suv];
 for(let geo of [base,window,roof])part(g,geo,geo===window?glass:paint,0,0,0);
 part(g,cube,black,0,.46,-2.241,.95,.24,.019);
 part(g,cube,white,0,.488,2.251,.53,.134,.04);
 part(g,cube,aluminum,0,.766,2.227,1.07,.026,.012);
 part(g,new T.PlaneGeometry(3.45,6.8),shadow,0,.026,0).rotation.x=-pi/2;
 for(let x of [-1,1]){
  for(let z of [-1.424,1.431]){
   part(g,rubber,black,x*.866,.34,z).rotation.z=pi/2;
   part(g,rim,aluminum,x*.873,.34,z).rotation.z=pi/2
  }
  part(g,cube,red,x*.611,.75,2.217,.495,.119,.056);
  part(g,cube,white,x*.619,.702,-2.188,.38,.116,.064);
  part(g,cube,paint,x*.929,1.048,-.78,.222,.106,.19);
  part(g,cube,paint,x*.799,suv?1.312:1.18,.394,.047,suv?.72:.469,.074).rotation.z=x*(suv?.161:.26)
 }
 combine(g,paint);return g
}
function signal(stop){
 let g=new T.Group(),m=lamp();scene.add(g);
 part(g,cube,aluminum,0,2.2,0,.11,4.4,.11);
 part(g,cube,black,0,4,0,.52,1.35,.3);
 let led=part(g,new T.SphereGeometry(.176,10,6),m,0,4,.14,1,1,.4);
 let {s,x,z}=stop,side=s.w+.74;
 g.position.set(x-side*s.dz,0,z+side*s.dx);g.rotation.y=-s.yaw;
 lights.push({g,m,led,x,z,h:Math.abs(s.dx)>.68})
}
export function initTraffic(){
 models.push(design(false),design(true));glass.envMap=scene.environment;glass.side=T.DoubleSide;
 for(let [x,z] of data.lights){const n=near(x,z);if(n&&n.d<13)signal(n)}
 for(let i=0;i<30;i++)fleet.push({g:auto(i),v:0,x:Infinity,z:0,lane:i%3,cruise:7+rnd()*6})
}
function assign(b,s,flip,q){
 b.s=s;b.dir=flip?-1:1;b.q=q;b.to=flip?s.i:s.j;
 b.yaw=s.yaw+(flip?pi:0);
 b.offset=s.one&&s.lanes>1?((b.lane%s.lanes+.5)*2/s.lanes-1)*s.w:s.one?0:Math.min(2,s.w*.47)
}
function pose(b,dt){
 let s=b.s,q=b.dir===1?b.q:s.length-b.q;
 b.a+=delta(b.yaw-b.a)*(1-Math.exp(-10*dt));
 b.side+=(b.offset-b.side)*(1-Math.exp(-6*dt));
 b.x=s.a[0]+q*s.dx+b.side*Math.cos(b.a);
 b.z=s.a[1]+q*s.dz+b.side*Math.sin(b.a);
 b.g.position.set(b.x,0,b.z);b.g.rotation.y=-b.a
}
function spawn(b,local,p,first){
 for(let i=0;i<20&&local.length;i++){
  const s=local[~~(rnd()*local.length)],q=rnd()*s.length;
  assign(b,s,!s.one&&rnd()>.5,q);b.side=b.offset;b.a=b.yaw;pose(b,0);
  const d=Math.hypot(p.x-b.x,p.z-b.z);
  if(d<(first?17:83)||d>185||fleet.some(o=>o!==b&&Math.hypot(b.x-o.x,b.z-o.z)<10))continue;
  b.g.visible=true;b.stalled=0;b.v=b.cruise;return
 }
 b.x=Infinity;b.g.visible=false
}
function advance(b){
 let i=b.to,cost=Infinity,next;
 for(let link of links[i]){
  if(link.reverse||link.s===b.s)continue;
  let a=link.s.yaw+(i===link.s.i?0:pi),v=Math.abs(delta(a-b.yaw))+rnd()*.86;
  if(v<cost){cost=v;next=link.s}
 }
 if(!next)return false;
 assign(b,next,next.j===i,b.q-b.s.length);return true
}
export function traffic(p,car,t,dt,first=false){
 let horizontal=t%22<11,local;
 for(const l of lights){
  l.g.visible=Math.hypot(l.x-p.x,l.z-p.z)<165;
  if(!l.g.visible)continue;
  l.stop=horizontal!==l.h;l.m.color.set(l.stop?0xff2c19:0x27ffae);l.led.position.y=l.stop?4.42:3.58
 }
 for(let b of fleet){
  if(first||Math.hypot(p.x-b.x,p.z-b.z)>193){
   if(!local)local=streets.filter(s=>s.length>12&&(s.main||s.w>4.2)&&Math.hypot(p.x-s.a[0],p.z-s.a[1])<192);
   spawn(b,local,p,first);continue
  }
  let vx=Math.sin(b.a),vz=-Math.cos(b.a),gap=100;
  function watch(o,width){
   let dx=o.x-b.x,dz=o.z-b.z,q=dx*vx+dz*vz;
   if(q>0&&q<gap&&Math.abs(dx*vz-dz*vx)<width)gap=q
  }
  watch(car,2.15);if(p!==car)watch(p,1.48);
  for(let o of fleet)if(o!==b){
   if(Math.cos(o.a-b.a)<.6&&b.stalled>1.75&&b.s.id>o.s.id)continue;
   watch(o,1.96)
  }
  for(let l of lights)if(l.g.visible&&l.stop&&l.h===(Math.abs(vx)>.68))watch(l,b.s.w+1);
  const speed=clamp((gap-5.4)*1.39,0,b.cruise);
  b.v+=clamp(speed-b.v,-16*dt,3.7*dt);b.q+=b.v*dt;
  b.stalled=b.v<.6?b.stalled+dt:0;
  if(b.stalled>17&&Math.hypot(b.x-p.x,b.z-p.z)>38){b.x=Infinity;b.g.visible=false;continue}
  while(b.q>=b.s.length)if(!advance(b)){b.x=Infinity;b.g.visible=false;break}
  if(b.g.visible)pose(b,dt)
 }
}
