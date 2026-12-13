import * as T from './three.js';
import {scene,texture,surface,setMapCenter,climate,pi} from './city.js?v=5';
import {data,points,streets,near,indoors,dist} from './graph.js';
let seed=1377;
function random(){return (seed=seed*16807%2147483647)/2147483647}
const signs=['ДЭЛГҮҮР','КОФЕ','ЗОЧИД БУУДАЛ','НОМЫН ДЭЛГҮҮР','ТАЛХ НАРИЙН БООВ','ЭМИЙН САН','ЦАЙНЫ ГАЗАР','24 ЦАГ','БУУЗ','ХУУШУУР','ХОТЫН НОМЫН САН','СҮҮДРИЙН ХОТ','УЛСЫН ИХ ДЭЛГҮҮР','ТӨВ ШУУДАН','BLUE SKY','УЛААНБААТАР'];
const panels=texture(2048,2048,g=>{
 for(let k=0;k<16;k++){
  g.save();g.translate((k%4)*512,Math.floor(k/4)*512);
  if(k>=12){
   for(let i=0;i<4;i++){
    const t=(k-12)*4+i;g.fillStyle=['#0b272d','#5a201b','#172635','#18222b'][t%4];g.fillRect(0,i*128,512,128);
    g.fillStyle=['#ffe3af','#ffc98b','#f1eecd','#83dccc'][t%4];g.shadowColor=g.fillStyle;g.shadowBlur=8;g.textAlign='center';g.font='bold 60px Arial';g.fillText(signs[t],256,i*128+86,484);g.shadowBlur=0
   }
   g.restore();continue
  }
  const glass=k<4;
  g.fillStyle=['#45576a','#344f63','#1d2d3b','#62797e','#b09075','#e1ceaa','#ccc3b8','#9a7462','#c7bfaf','#a3a4a1','#bda388','#aa664d'][k];
  g.fillRect(0,0,512,512);
  for(let l=0;l<260;l++){g.fillStyle='rgba(22,31,39,'+random()*.046+')';g.fillRect(random()*512,0,1+random()*3,512)}
  let cols=glass?8:4,rows=4;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   let w=512/cols,h=512/rows,x=i*w,y=j*h,m=glass?2:20,r=glass?3:23,a=w-2*m,b=h-2*r;
   g.fillStyle='#101b2744';g.fillRect(x,y,w,3);g.fillRect(x,y,1.6,h);
   g.fillStyle='#0c1523';g.fillRect(x+m-2,y+r-2,a+4,b+4);
   g.fillStyle=glass?'#688699':'#e2d8c8';g.fillRect(x+m,y+r,a,b);
   const grad=g.createLinearGradient(x,y,x+15,y+h);
   const lit=random()<.17;
   grad.addColorStop(0,lit?'#ffde9d':glass?'#738da1':'#42617b');grad.addColorStop(1,lit?'#e1975f':glass?'#2b4454':'#1d2835');
   g.fillStyle=grad;g.fillRect(x+m+3,y+r+3,a-6,b-6);
   if(random()<.42){g.fillStyle='#d6cdb55e';g.fillRect(x+m+4,y+r+3,a-8,b*random()*.7)}
   g.fillStyle=glass?'#202e37':'#c9cbc6';g.fillRect(x+w*.5,y+r,3,b);g.fillRect(x+m,y+r+b*.34,a,2);
   g.fillStyle='#080c1577';g.fillRect(x+m,y+r,a,6);
   if(!glass){g.fillRect(x+m-4,y+r+b+2,a+9,5);g.fillStyle='#ffefd8';g.fillRect(x+m-6,y+r+b,a+12,3)}
   if(k>=8&&i%3===0){
    g.fillStyle='#111a2870';g.fillRect(x+5,y+94,w-5,34);g.fillStyle='#a8a7a2';g.fillRect(x+5,y+87,w-7,30);
    for(let q=0;q<9;q++){g.fillStyle='#626969';g.fillRect(x+7+q*14,y+87,2,28)}
   }
  }
  g.restore()
 }
});
const facades=new T.ShaderMaterial({
 uniforms:{panels:{value:panels},phase:{value:0},mist:{value:scene.fog.color},density:{value:.003}},
 side:T.DoubleSide,
 vertexShader:`attribute float kind;varying vec2 st;varying vec3 p;varying float tile;void main(){tile=kind;st=uv;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D panels;uniform float phase,density;uniform vec3 mist;varying vec2 st;varying vec3 p;varying float tile;
 void main(){
 float t=floor(tile+.1);
 vec2 q=(vec2(mod(t,4.),3.-floor(t/4.))+clamp(fract(st),.004,.996))/4.;
 if(t>=12.&&!gl_FrontFacing)q.x=(mod(t,4.)+.5)*.5-q.x;
 vec3 sampleColor=texture2D(panels,q).rgb;
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 vec3 v=normalize(cameraPosition-p);
 float sun=max(0.,dot(n,normalize(vec3(-.9,.55,.4))));
 vec3 light=mix(vec3(.46,.59,.74),vec3(1.15,1.,.83),sun)*(.56+.44*smoothstep(0.,18.,p.y));
 vec3 material=sampleColor*light;
 if(t<3.5){
  vec3 r=reflect(-v,n);
  material+=vec3(.24,.34,.45)*(.25+smoothstep(-.08,.36,r.y))*(.6+.4*sin(16.*r.x+4.*r.y))*smoothstep(.018,.18,sampleColor.b);
  material+=vec3(1.,.84,.53)*pow(max(0.,dot(r,normalize(vec3(-.9,.55,.4)))),60.)*.8;
 }
 if(phase>1.5)material*=vec3(.14,.19,.34);
 else if(phase>.5)material*=vec3(.89,.71,.61);
 if(t>=12.||sampleColor.r>sampleColor.b*2.1&&sampleColor.r>.69)material=sampleColor*(phase>1.5?1.45:1.);
 float d=distance(cameraPosition,p)*density;
 gl_FragColor=vec4(mix(material,mist,1.-exp(-d*d)),1.);
 #include <colorspace_fragment>
 }`
});
const district=new Map(),plain=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const twig=texture(512,768,g=>{
 g.translate(256,762);
 function branch(x,y,a,l,n){
  const X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;
  g.strokeStyle=n>3?'#352f2b':'#483b30';g.lineWidth=Math.max(1,n*n*.36);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  if(n<=0){g.fillStyle='rgba(106,83,44,.55)';g.fillRect(x,y,5,4);return}
  branch(X,Y,a+(random()-.5)*.43,l*.81,n-1);
  for(let s of [-1,1])branch(x+(X-x)*.86,y+(Y-y)*.86,a+s*(.27+random()*.58),l*(.47+random()*.37),n-1)
 }
 branch(0,0,0,161,8)
});
const leaves=new T.MeshBasicMaterial({map:twig,side:T.DoubleSide,alphaTest:.25});
function bin(x,z){
 const i=Math.floor(x/150),j=Math.floor(z/150),key=i+j*100;
 if(!district.has(key))district.set(key,{x:i*150+75,z:j*150+75,wall:{p:[],k:[],uv:[]},solid:{p:[],c:[]},trees:{p:[],uv:[]},meshes:[]});
 return district.get(key)
}
function quad(arr,a,b,c,d,idx,u=1,v=1,start=0){
 arr.p.push(...a,...b,...c,...a,...c,...d);
 if(arr.uv)arr.uv.push(.001,start+.002,u-.001,start+.002,u-.001,start+v-.002,.001,start+.002,u-.001,start+v-.002,.001,start+v-.002);
 if(arr.k)for(let j=0;j<6;j++)arr.k.push(idx);
 if(arr.c){const rgb=new T.Color(idx).toArray();for(let j=0;j<6;j++)arr.c.push(...rgb)}
}
function pole(tile,x,z,h,w,c){
 const s=tile.solid;
 quad(s,[x-w,0,z],[x+w,0,z],[x+w,h,z],[x-w,h,z],c);
 quad(s,[x,0,z-w],[x,0,z+w],[x,h,z+w],[x,h,z-w],c)
}
function tree(x,z){
 const r=near(x,z);if(r&&r.d<r.s.w-.3)return;
 const t=bin(x,z),h=6+random()*7;
 for(let i=0;i<3;i++){
  let a=pi*i/3,u=Math.cos(a)*h*.37,v=Math.sin(a)*h*.37;
  quad(t.trees,[x-u,0,z-v],[x+u,0,z+v],[x+u,h,z+v],[x-u,h,z-v],0)
 }
}
function building([height,type,...coords]){
 const n=coords.length/2;
 if(n<3)return;
 let center=new T.Vector2(),poly=[];
 for(let i=0;i<n;i++){const p=new T.Vector2(coords[2*i],coords[2*i+1]);center.add(p);poly.push(p)}
 center.multiplyScalar(1/n);
 const tile=bin(center.x,center.y),blue=height>90&&Math.hypot(center.x-126,center.y-57)<40;
 const facade=blue?1:height>32||type===1?Math.floor(random()*4):Math.floor(4+random()*8);
 const top=(x,z,y)=>blue?[126+(x-126)*(1-.73*(y/height)**2)+.06*y,y,57+(z-57)*(1-.53*y/height)]:[x,y,z];
 const road=near(center.x,center.y);
 for(let i=0;i<n;i++){
  const p=poly[i],q=poly[(i+1)%n],len=p.distanceTo(q),a=p.x,b=p.y,x=q.x,z=q.y;
  if(len<.08)continue;
  const levels=blue?10:1;
  for(let k=0;k<levels;k++){
   let lo=height*k/levels,hi=height*(k+1)/levels;
   quad(tile.wall,top(a,b,lo),top(x,z,lo),top(x,z,hi),top(a,b,hi),facade,Math.max(.17,len/13),Math.max(.24,height/(13*levels)))
  }
  if(len>8&&height>5&&road&&random()<.44){
   const u=(x-a)/len,v=(z-b)/len,scale=Math.min(7,len*.35);
   let l=Math.floor(random()*12);
   if(blue)l=14;
   if(Math.hypot(center.x+802,center.y)<80)l=12;
   if(Math.hypot(center.x+104,center.y+24)<31)l=13;
   const nx=(a+x)*.5,nz=(b+z)*.5;
   for(let s of [-.09,.09]){
    const f=(t,y)=>[nx+t*u+s*v,y,nz+t*v-s*u];
    quad(tile.wall,f(-scale,3.2),f(scale,3.2),f(scale,5),f(-scale,5),12+Math.floor(l/4),1,.25,.75-.25*(l%4))
   }
  }
 }
 for(const tri of T.ShapeUtils.triangulateShape(poly,[])){
  for(let j of tri){let p=poly[j];tile.solid.p.push(...top(p.x,p.y,height));tile.solid.c.push(.25,.26,.265)}
 }
}
const paths=[],lines=[],walks=[];
export function build(){
 for(const b of data.buildings)building(b);
 for(const p of data.trees)tree(...p);
 for(const s of streets){
  let [x,z]=s.a,[u,v]=s.b;
  if(!s.main)continue;
  if(s.length>10){
   const side=s.one?1:random()>.5?1:-1;
   for(let q=8;q<s.length;q+=16){
    const X=x+s.dx*q-s.dz*side*(s.w+3.35),Z=z+s.dz*q+s.dx*side*(s.w+3.35);
    if(!indoors(X,Z))tree(X,Z)
   }
   if(s.length>21){
    const X=x+s.dx*6-s.dz*side*(s.w+1),Z=z+s.dz*6+s.dx*side*(s.w+1),t=bin(X,Z);
    pole(t,X,Z,8,.088,0x445462);
    const A=X+s.dz*side*2.85,B=Z-s.dx*side*2.85;
    quad(t.solid,[X,7.8,Z],[A,8.15,B],[A,8.34,B],[X,8,Z],0x49545f);
    quad(t.solid,[A-.42,8.13,B-.29],[A+.42,8.13,B-.29],[A+.42,8.13,B+.29],[A-.42,8.13,B+.29],0xffedbe)
   }
  }
 }
 for(const [x,z] of data.cross){let r=near(x,z);if(r&&r.d<4.5)walks.push(r)}
 for(const tile of district.values()){
  for(let [a,mat] of [[tile.wall,facades],[tile.solid,plain],[tile.trees,leaves]]){
   if(!a.p.length)continue;
   let geo=new T.BufferGeometry();
   for(let [key,name,size] of [['p','position',3],['uv','uv',2],['c','color',3],['k','kind',1]])if(a[key])geo.setAttribute(name,new T.Float32BufferAttribute(a[key],size));
   let mesh=new T.Mesh(geo,mat);tile.meshes.push(mesh);mesh.visible=false;scene.add(mesh)
  }
  delete tile.wall;delete tile.solid;delete tile.trees
 }
}
let ox=Infinity,oz=Infinity,old=-1;
export function update(x,z){
 for(const tile of district.values()){
  const d=Math.hypot(x-tile.x,z-tile.z);
  for(const m of tile.meshes)m.visible=d<(m.material===leaves?245:535)
 }
 facades.uniforms.phase.value=climate;facades.uniforms.density.value=scene.fog.density;
 if(Math.hypot(x-ox,z-oz)<58&&old===climate)return;
 old=climate;ox=Math.round(x);oz=Math.round(z);
 const g=surface.getContext('2d'),scale=surface.width/420;
 g.setTransform(scale,0,0,scale,(210-ox)*scale,(210-oz)*scale);
 g.fillStyle=climate===2?'#b8c6d7':'#968d7a';g.fillRect(ox-211,oz-211,422,422);
 function shape(arr,start,dx=0,dz=0){
  g.beginPath();
  for(let i=start;i<arr.length;i+=2)g.lineTo(arr[i]+dx,arr[i+1]+dz);
  g.closePath();g.fill()
 }
 for(let a of data.parks){g.fillStyle=['#70794f','#bdb4a5','#436581'][a[0]];shape(a,1)}
 const visible=streets.filter(s=>Math.abs(s.a[0]-ox)<230+s.length&&Math.abs(s.a[1]-oz)<230+s.length);
 function line(s,w,color,offset=0){
  let x=-s.dz*offset,z=s.dx*offset;
  g.lineWidth=w;g.strokeStyle=color;g.beginPath();g.moveTo(s.a[0]+x,s.a[1]+z);g.lineTo(s.b[0]+x,s.b[1]+z);g.stroke()
 }
 g.lineCap='round';g.setLineDash([]);
 for(const s of visible)line(s,s.w*2+5.1,'#beb6a9');
 for(const s of visible)line(s,s.w*2+.54,'#e1ded4');
 for(const s of visible)line(s,s.w*2,'#45474d');
 g.lineCap='butt';
 for(let s of visible){
  if(!s.one&&s.w>4.4){line(s,.15,'#e8c986',.12);line(s,.15,'#e8c986',-.12)}
  if(s.length>12){
   for(let sign of [-1,1])line(s,.18,'#d3cec0',sign*(s.w-.31));
   g.setLineDash([3,4]);
   for(let k=1;k<s.lanes;k++)if(s.one||k*2!==s.lanes)line(s,.17,'#deddd2',(k*2/s.lanes-1)*s.w);
   g.setLineDash([])
  }
 }
 g.fillStyle='#d3d0bc';
 for(const {s,x:u,z:v} of walks){
  if(Math.abs(u-ox)>217||Math.abs(v-oz)>217)continue;
  g.save();g.translate(u,v);g.rotate(s.yaw);for(let i=-s.w+.25;i<s.w-.6;i+=1.15)g.fillRect(i,-1.8,.57,3.6);g.restore()
 }
 for(const b of data.buildings){
  if(Math.abs(b[2]-ox)>400||Math.abs(b[3]-oz)>400)continue;
  let h=b[0]*.84;
  g.fillStyle=climate===2?'#0c132233':'#131c384f';
  shape(b,2,h,-h*.46);
  g.fillStyle='#080e2144';g.strokeStyle='#10131e44';g.lineWidth=2.75;shape(b,2);g.stroke()
 }
 setMapCenter(ox,oz)
}
