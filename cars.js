import * as T from './three.js';
import {scene, glow, texture, pi} from './city.js';
const environment=texture(1024,256,g=>{
 const grad=g.createLinearGradient(0,0,0,256);
 grad.addColorStop(0,'#364483');grad.addColorStop(.38,'#918ab7');grad.addColorStop(.53,'#211c38');grad.addColorStop(1,'#171222');g.fillStyle=grad;g.fillRect(0,0,1024,256);
 for(let i=0;i<42;i++){
  let x=i*25,y=30+(i*37)%62;
  g.fillStyle=i%2?'#161c39':'#32456e';g.fillRect(x,y,25,113-y);
  g.fillStyle=i%2?'#f79478':'#79deff';g.fillRect(x,y,25,2);
  for(let n=0;n<6;n++)g.fillRect(x+n*4,105-(i*n%4)*5,2,4);
 }
});
environment.mapping=T.EquirectangularReflectionMapping;
const cube=new T.BoxGeometry(),tire=new T.CylinderGeometry(.355,.355,.245,28),hub=new T.CylinderGeometry(.244,.244,.253,24);
const mat=(color,shine=34)=>new T.MeshPhongMaterial({color,shininess:shine,specular:0x71819b,side:T.DoubleSide});
const flat=color=>new T.MeshBasicMaterial({color});
const black=mat(0x080c15,6),dark=mat(0x162038),silver=mat(0x8c9db9),rubber=flat(0x070b11),red=flat(0xff142a),led=flat(0xff9f96),white=flat(0xf1ffff),blue=flat(0x398aff);
const plate=new T.MeshBasicMaterial({map:texture(256,72,g=>{
 g.fillStyle='#e6efff';g.fillRect(0,0,256,72);g.fillStyle='#101323';g.font='900 46px Arial';g.fillText('0400 УБА',26,53,220);
 for(let i=0;i<3;i++){g.fillStyle=i===1?'#227ccc':'#e13237';g.fillRect(5+i*5,21,5,28)}
})});
function put(parent,geometry,m,x,y,z){
 const part=new T.Mesh(geometry,m);part.position.set(x,y,z);parent.add(part);return part
}
export function box(group,m,x,y,z,w,h,l){
 let p=put(group,cube,m,x,y,z);p.scale.set(w,h,l);return p
}
// A sequence of bevelled horizontal body sections, from the sill to the roof.
function shell(g,m,rings){
 const pts=[];
 function rim([y,x,f,r,b=.15]){
  return [[-x+b,y,f],[x-b,y,f],[x,y,f+b],[x,y,r-b],[x-b,y,r],[-x+b,y,r],[-x,y,r-b],[-x,y,f+b]]
 }
 for(let i=1;i<rings.length;i++){
  let a=rim(rings[i-1]),b=rim(rings[i]);
  for(let j=0;j<8;j++){let k=(j+1)%8;pts.push(...a[j],...b[j],...b[k],...a[j],...b[k],...a[k])}
 }
 const top=rim(rings.at(-1));
 for(let i=1;i<7;i++)pts.push(...top[0],...top[i+1],...top[i]);
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals();put(g,geo,m,0,0,0)
}
function bar(g,m,a,b,w,h=w){
 let start=new T.Vector3(...a),end=new T.Vector3(...b),p=start.clone().lerp(end,.5);
 let part=box(g,m,p.x,p.y,p.z,w,h,start.distanceTo(end));part.lookAt(end)
}
export function player(type){
 const g=new T.Group(),wheels=[],flares=[];
 const suv=type===2,sedan=type===1,body=mat([0x69bcd5,0xd33946,0xeae4d8][type],65);
 const W=suv?1.02:.94,H=suv?1.21:sedan?.91:1.02,R=suv?1.93:sedan?1.4:1.57,B=suv?2.26:sedan?1.72:2.2,L=suv?2.44:2.27;
 const glass=mat(0x101e36,86); glass.envMap=body.envMap=environment; glass.reflectivity=.47;body.reflectivity=.145;glass.combine=body.combine=T.MixOperation;
 shell(g,black,[[.15,W-.14,-L+.09,L-.08],[.31,W-.02,-L,L]]);
 shell(g,body,[[.29,W-.02,-L,L],[H*.73,W,-L-.02,L+.01],[H-.04,W-.055,-L+.08,L-.04],[H,W-.085,-L+.33,L-.14]]);
 shell(g,glass,[[H,W-.08,-1.34,L-.16],[H+.035,W-.08,-1.25,B],[R-.055,W-.213,-.51,sedan?.92:suv?1.97:1.02]]);
 const back=sedan?.92:suv?1.97:1.02;
 shell(g,body,[[R-.055,W-.21,-.52,back],[R+.018,W-.25,-.44,back-.07]]);
 for(let s of [-1,1]){
  const a=s*(W-.084),b=s*(W-.197);
  bar(g,body,[a,H,-1.28],[b,R-.025,-.48],.064);
  bar(g,body,[a,H,B-.05],[b,R-.02,back-.06],.1);
  bar(g,black,[a,H,.22],[b,R,.22],.085);
  bar(g,silver,[a,H+.02,-1.19],[a,H+.02,B-.16],.021);
  box(g,black,s*W,.26,0,.06,.1,2.46);
  box(g,dark,s*(W+.047),H+.08,-.86,.26,.126,.22);
  box(g,body,s*(W+.05),H+.12,-.88,.268,.076,.2);
  if(suv)box(g,dark,s*.65,R+.07,.72,.055,.08,2.19);
  for(let z of [1.04,-.12])box(g,silver,s*(W-.025),H-.133,z,.05,.035,.2);
  for(let z of [-1.46,1.47]){
   const wheel=new T.Group();g.add(wheel);wheels.push(wheel);
   wheel.position.set(s*(W-.079),suv?.408:.352,z);
   if(suv)wheel.scale.set(1,1.16,1.16);
   put(wheel,tire,rubber,0,0,0).rotation.z=pi/2;
   put(wheel,hub,dark,0,0,0).rotation.z=pi/2;
   for(let j=0;j<6;j++)box(wheel,silver,s*.13,0,0,.018,.44,.028).rotation.x=j*pi/6
  }
  // Front light clusters, turn signals and LED strips
  box(g,white,s*.647,H-.208,-L+.005,.383,.102,.064);
  box(g,red,s*.656,H-.14,L-.014,.47,.183,.057);
  box(g,led,s*.656,H-.13,L+.019,.414,.032,.01);
  box(g,red,s*.856,H-.194,L-.028,.079,.267,.056);
  box(g,red,s*.702,.373,L+.01,.222,.026,.032);
  if(!sedan)box(g,red,s*.829,H-.014,L-.051,.09,.215,.055);
  flares.push(glow(g,s*.683,H-.13,L+.08,1.35,0xff1322,.63));
  box(g,black,s*.64,.209,L,.308,.1,.108);box(g,silver,s*.64,.209,L+.054,.24,.055,.015)
 }
 if(sedan){
  for(let s of [-1,1])box(g,black,s*.64,H+.083,1.99,.05,.211,.14);
  box(g,black,0,H+.181,2,1.89,.065,.24)
 }else box(g,body,0,R,back,1.55,.069,.291);
 box(g,black,0,H-.14,L-.022,.85,.129,.055);
 box(g,sedan?red:silver,0,H-.117,L+.013,1.12,.025,.01);
 box(g,silver,0,H-.149,L+.025,.108,.065,.024);
 box(g,black,0,.566,L+.012,.635,.201,.02);
 put(g,new T.PlaneGeometry(.592,.162),plate,0,.566,L+.025);
 box(g,black,0,.348,L+.001,1.01,.067,.045);
 box(g,black,0,.53,-L-.018,1.05,.334,.04);
 box(g,red,0,R-.063,back+.014,.49,.03,.041);
 g.userData={wheels,flares};scene.add(g);return g
}
export function other(color,cop=false){
 const g=new T.Group(),paint=mat(color);scene.add(g);
 box(g,black,0,.31,0,1.86,.55,4.02);
 box(g,paint,0,.664,0,1.889,.56,4.35);
 box(g,dark,0,1.117,.19,1.57,.49,2.64);
 box(g,paint,0,1.394,.19,1.599,.09,2.6);
 for(let s of [-1,1]){
  box(g,white,s*.65,.7,-2.19,.481,.155,.041);
  box(g,red,s*.65,.714,2.19,.448,.13,.043)
 }
 if(cop){box(g,red,-.34,1.51,0,.68,.145,.32);box(g,blue,.34,1.51,0,.68,.145,.32);
 g.userData.flash=[glow(g,-.32,1.65,0,6,0xff1111),glow(g,.32,1.65,0,6,0x2277ff)]}
 return g
}
