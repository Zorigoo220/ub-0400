import * as T from './three.js';
import {D} from './drive.js?v=4'; export const pi=Math.PI;
export const scene=new T.Scene(), camera=new T.PerspectiveCamera(58,1,.12,640);
export const renderer=new T.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true,alpha:false,powerPreference:'high-performance'});
const V=T.Vector3;
scene.fog=new T.FogExp2(0x655d86,.0058);
let seed=3801;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
export function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const skyTex=texture(4096,1024,(g,w,h)=>{
 let sky=g.createLinearGradient(0,0,0,915);
 for(let [f,c] of [[0,'#080e26'],[.46,'#101a40'],[.7,'#273469'],[.87,'#696598'],[.96,'#eb8a9a'],[1,'#ffb37f']])sky.addColorStop(f,c);
 g.fillStyle=sky;g.fillRect(0,0,w,h);
 for(let i=0;i<4200;i++){g.fillStyle='rgba(240,250,255,'+rand()*.74+')';g.fillRect(rand()*w,rand()*820,rand()*2.1,1.8)}
 for(let layer=0;layer<3;layer++){
  for(let i=0;i<w;i++){
   const a=i*2*pi/w;
   let y=800+42*layer+33*Math.sin(17*a+layer)+22*Math.sin(a*26)+7*Math.sin(a*93+2*layer)+6*Math.cos(a*166)+rand()*5;
   g.fillStyle=['#806f9b','#565689','#333d6a'][layer];g.fillRect(i,y,1,h-y);
   if(layer===2&&rand()<.44){g.fillStyle=rand()<.65?'#ffce80':'#e1f7ff';g.fillRect(i,y+rand()*58,2,1.4)}
  }
 }
});
const sky=new T.Mesh(new T.CylinderGeometry(470,470,770,96,1,true),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false}));
scene.add(sky);
const glowTex=texture(128,128,g=>{let p=g.createRadialGradient(64,64,0,64,64,64);for(let [k,a] of [[0,1],[.08,.8],[.18,.45],[.4,.15],[1,0]])p.addColorStop(k,'rgba(255,255,255,'+a+')');g.fillStyle=p;g.fillRect(0,0,128,128)});
export function glow(group,x,y,z,size,col,opacity=.7){
 let obj=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:col,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
 obj.scale.set(size,size,1);obj.position.set(x,y,z);group.add(obj);return obj
}
const moon=new T.Sprite(new T.SpriteMaterial({map:texture(128,128,g=>{g.fillStyle='#fff3d2';g.beginPath();g.arc(64,64,62,0,2*pi);g.fill()}),fog:false,transparent:true}));
moon.scale.set(21,21,1);scene.add(moon);const halo=glow(scene,0,0,0,118,0xffbfbe,.6);
scene.add(new T.HemisphereLight(0xc1d8ff,0xad72aa,1.65));
const sun=new T.DirectionalLight(0xffced0,1.8);sun.position.set(-80,100,50);scene.add(sun);
const fill=new T.DirectionalLight(0x6ebfff,1.45);fill.position.set(40,28,-40);scene.add(fill);

// Bake the city into a few geometry batches per district. Facades and shop fronts share one atlas.
const shops=['БУУЗ','ХААН БУУЗ','24 ЦАГ','ЗОЧИД БУУДАЛ','НОМИН','ЦАЙНЫ ГАЗАР','КАРАОКЕ','КОФЕ','ТАЛХ','ДЭЛГҮҮР','ЗОГСООЛ','УЛААНБААТАР','ЦИРК','ВОКЗАЛ','НАРАНТУУЛ','ЗАЙСАН','ТЕЛЕВИЗ','АГУУЛАХ','АПТЕК','МОНГОЛ'];
const neon=['#ff637d','#4bdeff','#ffd485','#74ffdb','#af94ff'];
const atlas=texture(2048,2048,g=>{
 for(let index=0;index<12;index++){
  let col=index%4,row=Math.floor(index/4);g.save();g.translate(512*col,512*row);
  g.fillStyle=['#1d2540','#35334c','#172844','#354461'][col];g.fillRect(0,0,512,512);
  let count=col===2?12:8;
  for(let y=0;y<16;y++)for(let x=0;x<count;x++){
   let s=512/count,u=x*s,v=y*32;
   g.fillStyle='#0d1a32';g.fillRect(u+2,v+1,s-4,28);
   let on=rand();g.fillStyle=on<.19?['#ffce8e','#ffe9bc','#ffad73','#abdfff'][Math.floor(rand()*4)]:on<.42?'#43648b':'#253959';
   g.fillRect(u+4,v+3,s-8,23);
   g.fillStyle='rgba(12,19,46,.45)';g.fillRect(u+4,v+3,s-8,rand()*17);g.fillRect(u+s/2,v+2,2,26);
   if(col===1){g.fillStyle='#54607a';g.fillRect(u,v+26,s,4)}
  }
  if(col===2||row===1){g.fillStyle=neon[index%5];g.fillRect(0,0,5,512);g.fillRect(0,0,512,5)}
  g.restore()
 }
 for(let i=0;i<shops.length;i++){
  const x=i%4*512,y=1536+Math.floor(i/4)*100;
  g.save();g.translate(x,y);g.fillStyle='#131b33';g.fillRect(0,0,512,100);
  g.fillStyle=neon[i%5];g.fillRect(0,3,512,4);g.fillRect(0,93,512,3);
  g.shadowBlur=14;g.shadowColor=g.fillStyle;g.font='900 62px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(shops[i],256,54,470);g.restore()
 }
});
let batch,lights;
const chunks=[];
function begin(){batch=[{p:[],c:[],uv:[]},{p:[],c:[],uv:[]}];lights=[]}
const plain=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),tex=new T.MeshBasicMaterial({map:atlas,vertexColors:true,side:T.DoubleSide});
const bulbs=new T.PointsMaterial({map:glowTex,size:5.4,vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.85});
function flush(x,z){
 const chunk=new T.Group();chunk.position.set(x,0,z);
 for(let b of batch){
  if(!b.p.length)continue;
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
  if(b.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
  chunk.add(new T.Mesh(geo,b.uv.length?tex:plain))
 }
 if(lights.length){
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(lights.flatMap(v=>v.slice(0,3)),3));geo.setAttribute('color',new T.Float32BufferAttribute(lights.flatMap(v=>new T.Color(v[3]).toArray()),3));chunk.add(new T.Points(geo,bulbs))
 }
 scene.add(chunk);chunks.push(chunk)
}
function quad(a,b,c,d,color,k=1,idx=-1,frac=1){
 let t=batch[+(idx>=0)],rgb=new T.Color(color).multiplyScalar(k).toArray();
 t.p.push(...a,...b,...c,...a,...c,...d);
 for(let j=0;j<6;j++)t.c.push(...rgb);
 if(idx>=0){
  let u=(idx%4*512+2)/2048,U=u+508/2048,v=1-(idx<12?Math.floor(idx/4)*512+2:1538+Math.floor((idx-12)/4)*100)/2048,V=v-(idx<12?508*frac:96)/2048;
  t.uv.push(u,V,U,V,U,v,u,V,U,v,u,v)
 }
}
function block(x,y,z,w,h,d,col,idx=-1,roof=0x8095af){
 let a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,f=y+h,q=idx<0?1:Math.min(1,h/47);
 quad([a,y,e],[b,y,e],[b,f,e],[a,f,e],col,1,idx,q);
 quad([b,y,c],[a,y,c],[a,f,c],[b,f,c],col,.81,idx,q);
 quad([b,y,e],[b,y,c],[b,f,c],[b,f,e],col,.78,idx,q);
 quad([a,y,c],[a,y,e],[a,f,e],[a,f,c],col,.91,idx,q);
 quad([a,f,c],[a,f,e],[b,f,e],[b,f,c],idx<0?col:roof,1.12)
}
function ring(x,y,z,r,R,h,c,n=12,idx=-1){
 for(let j=0;j<n;j++){
  let a=j*pi*2/n,b=(j+1)*pi*2/n;
  const pt=(q,t,u)=>[x+Math.cos(q)*t,u,z+Math.sin(q)*t];
  quad(pt(a,r,y),pt(b,r,y),pt(b,R,y+h),pt(a,R,y+h),c,.78+.22*Math.sin(a),idx)
 }
}
function pine(x,z,s){
 block(x,0,z,.21,s*.36,.21,0x302d42);
 for(let i=0;i<3;i++){let r=(.24-.044*i)*s,y=s*(.16+i*.21);
  ring(x,y,z,r,0,.45*s,0x17394c,7);ring(x,y+.09*s,z,r*.89,0,.38*s,0x9ab2cb,7)}
}
function lamp(t,side,turn){
 const x=turn?side:t,z=turn?t:side,k=side>50?1:-1,u=x+(turn?k*2.4:0),v=z+(turn?0:k*2.4);
 block(x,0,z,.16,7.5,.16,0x44506c);block(x,0,z,.37,1,.37,0x21283c);
 block((x+u)/2,7.4,(z+v)/2,turn?2.6:.14,.15,turn?.14:2.6,0x657691);
 block(u,7.26,v,turn?1.55:.52,.18,turn?.52:1.55,0xffebae);
 lights.push([u,7.15,v,0xffc46e])
}
function tower(x,z,w,d,h,style){
 block(x,.3,z,w,h,d,0xffffff,style);
 block(x,h+.25,z,w+.35,.32,d+.35,style%3===0?0x69e8ed:0x899cb8);
 block(x,h+.5,z,w*.48,2,d*.52,0x42516b);
 if(h>33){block(x,h+1,z,.19,6,.19,0x62718b);block(x,h+7,z,.38,.38,.38,0xff324a);lights.push([x,h+7,z,0xff3052])}
}
// Civic buildings are composed in local metres, with the street along z=104.
function flag(x,y,z){
 block(x,y,z,.13,7,.13,0xe5c398);
 for(let k=0;k<3;k++)block(x+.75+k*1.5,y+4.3,z,1.51,2.5,.11,k===1?0x3294fc:0xf12946);
 block(x+.75,y+4.8,z+.065,.43,1.46,.035,0xffda4d)
}
function clock(x,y,z,i,j){
 const face=new T.Mesh(new T.CircleGeometry(2.15,48),new T.MeshBasicMaterial({map:texture(256,256,g=>{
  g.fillStyle='#ffedbf';g.fillRect(0,0,256,256);g.translate(128,128);g.fillStyle='#211c23';
  for(let t=0;t<12;t++){g.fillRect(-4,-112,8,21);g.rotate(pi/6)}
  g.fillRect(-4,-88,8,93);g.rotate(2*pi/3);g.fillRect(-7,-61,14,67)
 })}));
 face.position.set(i*D+x,y,j*D+z);scene.add(face);
 lights.push([x,y,z+.12,0xffde89])
}
function station(){
 for(let x of [26,52,78])tower(x,27,22,24,16+x%13,7);
 block(52,.3,71,78,11,18,0xc58a70);
 for(let i=0;i<26;i++){
  const x=16+i*2.9;
  for(let k=0;k<2;k++){
   block(x,1.3+k*5,80,1.95,3.2,.36,0x392e41);
   block(x,1.47+k*5,80.22,1.6,2.83,.1,i%5?0xffbe71:0x947051);
   block(x,1.47+k*5,80.3,.09,2.83,.14,0x613e34)
  }
 }
 for(let x of [19,52,85]){
  block(x,.3,73,13,15,20,0xd4aa86);block(x,14.5,73,14,1,21,0xf8dcbe);
  block(x,1,83,8.1,7,.35,0x3f3943);
  for(let k=-2;k<=2;k++)ring(x+k*2.4,.32,84,.42,.34,9,0xffefd3);
  block(x,9.2,83,13,.7,4,0xf9debe);
  for(let u of [-3.5,0,3.5])block(x+u,10.35,83,2.3,3.3,.2,0xffcf82)
 }
 block(52,13,73,9,9,13,0xd9a675);block(52,22,73,10,1,14,0xffcf95);
 block(52,23,73,8,1,11,0x507579);ring(52,24,73,4,0,5,0x558484,8);
 flag(52,28.7,73);clock(52,18.7,79.61,1,2);
 block(52,10.1,83.8,15,3.85,.56,0xffffff,25);
 block(52,11.5,71,79,.54,19,0x83b2ad);
 for(let x=17;x<=88;x+=7){block(x,.28,87,.1,4,.1,0x20334a);block(x,4.25,87,.45,.42,.45,0xffd396);lights.push([x,4.45,87,0xffbe61])}
}
function square(){
 block(52,.27,52,83,.02,83,0x748098);
 for(let t=14;t<94;t+=6){block(t,.289,66,.06,.005,51,0xacb2c0);block(52,.289,t,80,.005,.06,0xacb2c0)}
 block(52,.29,24,77,16,22,0xc8c6b8);
 for(let x=16;x<90;x+=2.65){
  for(let y=2;y<15;y+=4)block(x,y,35,1.7,2.5,.24,0xf4b462);
  ring(x,.3,36.2,.45,.33,15.5,0xdadcde)
 }
 block(52,16,25,78,.7,24,0xffddae);
 for(let k=0;k<7;k++)block(52,.29+k*.325,37,36,.33,15-k,0x9fa9b6);
 block(52,2.4,37,28,13,1,0x2c2d41);
 for(let x of [38,41,44,60,63,66])ring(x,2.5,39,.73,.59,13.6,0xe8d8be);
 block(52,15.7,37,34,1,7,0xffd17e);
 for(let k=0;k<6;k++)block(52,16.7+k*.65,35,35-5*k,.68,11,0xdab587);
 flag(52,20.6,35);
 ring(52,2.6,39,3.35,3.35,3,0x866146);
 ring(52,5.6,39,3.7,1.8,4.1,0xcb9a5e);ring(52,9.7,39,1.3,1.1,2.15,0xb17a47);
 block(52,12,39,3.7,.58,3,0xeac077);
 // Equestrian monument in the open plaza.
 ring(52,.32,67,5.3,4.7,.7,0xc89772);block(52,1,67,6,2.8,3.6,0x815048);
 const bronze=0x354351;
 for(let side of [-1,1])for(let n of [50.6,53.4])block(n,3.8,67+side*.46,.34,1.85,.32,bronze);
 block(52,5.36,67,4.6,1.32,1.36,bronze);
 block(54,6.4,67,.92,1.06,1.09,bronze);block(54.6,7.32,67,1.7,.7,.97,bronze);
 ring(52,6.6,67,.78,.56,1.66,bronze);ring(52,8.26,67,.42,.39,.83,bronze);
 for(let n=14;n<=92;n+=9)for(let u of [16,88]){block(u,.3,n,.18,5,.18,bronze);lights.push([u,5.4,n,0xffc44e]);block(u,5.3,n,.64,.58,.64,0xffd780)}
}
function temple(){
 const cx=66,cz=67;
 for(let t=0;t<3;t++){
  let y=.3+t*9.2,w=31-6*t;
  block(cx,y,cz,w,7,w,0xba5336);block(cx,y+1,cz+w/2,w-2,4,.24,0xffbb5f);
  for(let x=-w/2;x<=w/2;x+=2.5)block(cx+x,y,cz+w/2+.23,.5,7,.62,0x8a2630);
  for(let i=0;i<6;i++){
   let width=w+7-i*3;
   block(cx,y+6+i*.63,cz,width,.64,width,i===0?0xffcd51:0x328576);
   if(!i)for(let s of [-1,1])for(let q of [-1,1])ring(cx+s*width/2,y+6,cz+q*width/2,1.1,0,3,0xffda76,6)
  }
 }
 ring(cx,27.8,cz,2,0,7,0xffcd57);
 for(let s of [-1,1])for(let n=0;n<3;n++){
  const x=cx+s*(5+5*n);block(x,.3,87,.18,6,.18,0x762631);ring(x,4,87,1.1,.87,1.52,0xff4831);
  lights.push([x,4.66,88,0xff6621])
 }
}
function zaisan(){
 ring(41,.05,44,31,15,10,0x536180,32);
 ring(41,10,44,15,0,.1,0x8496ac,32);
 for(let i=0;i<36;i++){
  const a=i*pi/18,x=41+13*Math.cos(a),z=44+13*Math.sin(a);
  block(x,17,z,2.38,3.15,2.38,[0xffc284,0x888d9b,0xcf8352,0x8c5864,0xdeb671,0x76a4bf][i%6]);
  if(i%4===0)ring(x,10,z,.42,.42,7,0xc0c0cd)
 }
 for(let h of [16.7,20.1])ring(41,h,44,14.4,14.4,.45,0xffdcaa,40);
 ring(52,9,38,2.5,1.3,22,0x94a1bf,7);block(53,28,38,4,4,1.6,0xbdc7cd);
 for(let i=0;i<23;i++)block(41,.3+i*.45,12+i*.76,6,.46,1.6,0xb2c4d2)
}
function blueSky(){
 for(let y=0;y<21;y++){
  const r=16-Math.pow(y/20,2)*12,u=34-y*.39;
  ring(u,.3+y*3.1,34,r,r-.24,3.1,0x326799,32);
  ring(u,3.12+y*3.1,34,r,r,.15,0x6cddff,32);
  for(let n=0;n<24;n++){
   const a=n*pi/12;block(u+r*Math.sin(a),y*3.1+.3,34+r*Math.cos(a),.19,3.1,.19,0x82c9ee)
  }
 }
}

if(!document.body.dataset.real)for(let i=-1;i<=6;i++)for(let j=-1;j<=4;j++){
 begin();block(52,0,52,86,.23,86,0x7888a4);block(52,.23,52,84,.055,84,0x465676);
 const edge=i<0||j<0||i===6||j===4;
 if(i===1&&j===2)station();
 else if(i===3&&j===1)square();
 else if(i===4&&j===4)zaisan();
 else if(edge){
  for(let x=21;x<90;x+=29)for(let z=21;z<90;z+=29){
   ring(x,.25,z,6,6,2.6,0xb0c4d9,16);ring(x,2.85,z,6.5,1,2.1,0xd4d9ec,16);
   ring(x,.7,z,6.04,6.04,.12,0x34628a,16);ring(x,2.48,z,6.04,6.04,.16,0x376380,16);
   block(x,.3,z+6,1.6,2,.25,0xe69654);block(x,4,z,.27,2,.27,0x3c4453)
  }
 }else{
  for(let u=0;u<3;u++)for(let v=0;v<3;v++){
   const x=26+u*26,z=26+v*26;
   if(i===2&&j===2&&u>=1&&v>=1)continue;
   if(i===3&&j===2&&u<=1&&v<=1||i===1&&j===1&&u>=1&&v>=1)continue;
   const h=9+Math.pow(rand(),1.85)*38+(j===1?8:0);
   tower(x,z,19+rand()*5,20+rand()*4,h,Math.floor(rand()*12))
  }
  if(i===2&&j===2){
   ring(68,.27,68,20,21,8,0x51abda,32);ring(68,8,68,22,9,7,0x6d93bd,32);ring(68,15,68,9,0,2,0xc6d7ff,32);
   for(let r of [7.7,8.5])ring(68,r,68,22,22,.22,0x63edff,32);
   block(68,9,88,15,3,.22,0xffffff,24)
  }
  if(i===3&&j===2)blueSky();
  if(i===1&&j===1)temple();
  for(let side of [14,90])for(let t of [26,52,78]){
   if(i===1&&j===1&&side===90&&t>26||i===3&&j===2&&side===14&&t<78||i===2&&j===2&&side===90&&t>26)continue;
   let idx=12+Math.floor(rand()*12);if(side===90&&i===1&&j===2&&t===26)idx=25;
   if(side===90&&i===2&&j===2&&t===78)idx=24;
   if(side===14&&i===5&&j===2)idx=26;
   block(t,.3,side,21,3.3,2,0xffdeae,2);block(t,3.6,side,20,2.85,2.2,0xffffff,idx);
   block(side,.3,t,2,3.3,21,0xb5ddff,1);block(side,3.6,t,2.2,2.8,20,0xffffff,12+Math.floor(rand()*12))
  }
 }
 for(let side of [9.7,94.3]){
  for(let t of [14,39,65,90]){lamp(t,side,false);lamp(t,side,true)}
  for(let t of [19,34,46,60,73,85]){pine(side,t,3+rand()*2.7);pine(t,side,3+rand()*2.7)}
  for(let t of [11,93]){
   block(t,0,side,.14,4,.14,0x24304c);block(t,3,side,.55,1.48,.54,0x15182b);
   let y=(t===11?3.3:4.15),col=t===11?0x55ffac:0xff384a;
   block(t,y,side,.58,.26,.58,col);lights.push([t,y+.1,side,col])
  }
 }
 flush(i*D,j*D)
}

const reflection=new T.WebGLRenderTarget(640,360,{depthBuffer:true});
const mirror=camera.clone();
const grain=texture(512,512,(g,w,h)=>{
 let data=g.createImageData(w,h);
 for(let i=0;i<data.data.length;i+=4){data.data[i]=rand()*255;data.data[i+1]=rand()*255;data.data[i+2]=rand()*255;data.data[i+3]=255}
 g.putImageData(data,0,0)
});
grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;
export const real=!!document.body.dataset.real;
export const surface=document.createElement('canvas');
surface.width=surface.height=real?2048:4;
export const mapSheet=new T.CanvasTexture(surface);
mapSheet.flipY=false;mapSheet.anisotropy=8;
const asphalt=real?new T.TextureLoader().load('asphalt.jpg'):grain;
asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;
const dayLight=new T.HemisphereLight(0xfff5e6,0x918d9c,1.34);
const skyBowl=real?new T.Mesh(new T.SphereGeometry(505,64,32),new T.MeshBasicMaterial({side:T.BackSide,fog:false,depthWrite:false})):null;
export let climate=0;
let skies=[];
export async function setupReal(){
 scene.add(skyBowl,dayLight);sky.visible=moon.visible=halo.visible=false;
 skies=await Promise.all(['afternoon.jpg','dawn.jpg'].map(async url=>{
  const tex=await new T.TextureLoader().loadAsync(url);
  tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;return tex
 }));
 weather(0)
}
export function weather(state){
 climate=state;
 sky.visible=moon.visible=halo.visible=state===2;
 skyBowl.visible=state!==2;
 if(state<2){skyBowl.material.map=skies[state];skyBowl.material.needsUpdate=true}
 skyBowl.rotation.y=.62;
 scene.environment=skies[state%2];scene.environmentIntensity=[1.25,.86,.32][state];
 dayLight.intensity=[1.45,.65,0][state];
 sun.intensity=[2.42,1.64,.6][state];fill.intensity=[.6,.42,.83][state];
 sun.position.set(-90,50,40);sun.color.set([0xffebbd,0xffbd8a,0x8ebdfe][state]);
 scene.fog.color.set([0xabc0d3,0xc5a59b,0x3c445e][state]);scene.fog.density=[.0032,.004,.005][state];
 roadMat.uniforms.mode.value=state;
 scene.background=scene.fog.color
}
export function setMapCenter(x,z){
 roadMat.uniforms.center.value.set(x,z);mapSheet.needsUpdate=true
}

const roadMat=new T.ShaderMaterial({
 uniforms:{sheet:{value:mapSheet},asphalt:{value:asphalt},center:{value:new T.Vector2()},mode:{value:0},wet:{value:reflection.texture},grain:{value:grain},size:{value:new T.Vector2()},driver:{value:new V()},brake:{value:1}},
 vertexShader:`varying vec2 pos;void main(){vec4 v=modelMatrix*vec4(position,1.);pos=v.xz;gl_Position=projectionMatrix*viewMatrix*v;}`,
 fragmentShader:`uniform sampler2D wet,grain,sheet,asphalt;uniform vec2 center;uniform float mode;uniform vec2 size;uniform vec3 driver;uniform float brake;
 varying vec2 pos;
 float stripe(float x,float w){return 1.-smoothstep(w,w+max(.016,fwidth(x)),abs(x));}
 void main(){
${real?`  vec2 coords=(pos-center)/420.+.5;
  vec3 paint=texture2D(sheet,coords).rgb;
  vec2 uv=gl_FragCoord.xy/size;uv.y=1.-uv.y;
  vec3 noise=texture2D(grain,pos*.12).rgb;
  float bump=texture2D(asphalt,pos/6.5).r;
  float pool=texture2D(asphalt,pos/26.).g;
  vec2 ripple=vec2(noise.x-.5,noise.g-.5)*vec2(.009,.049)*(.4+pool);
  vec3 light=texture2D(wet,uv+ripple).rgb*.63+texture2D(wet,uv+ripple*.3).rgb*.37;
  float paved=1.-smoothstep(.36,.48,paint.r);
  vec3 lightDir=mode<.5?vec3(1.,1.,1.):mode<1.5?vec3(.87,.77,.82):vec3(.235,.28,.41);
  vec3 road=paint*paint*lightDir*(.33+1.72*bump+.28*noise.g);
  float fres=pow(1.-clamp(cameraPosition.y/max(1.,distance(cameraPosition.xz,pos)),0.,1.),1.7);
  road+=paved*light*fres*(.14+.78*pool)*(mode<.5?.46:.96);
  vec2 r=pos-driver.xy;
  vec2 f=vec2(sin(driver.z),-cos(driver.z));
  float z=dot(r,f),x=abs(dot(r,vec2(-f.y,f.x)));
  road+=vec3(.28,.33,.4)*smoothstep(1.5,4.,z)*(1.-smoothstep(5.,20.,z))*(1.-smoothstep(.8,2.+max(z,0.)*.27,x))*(mode<.5?.1:.78);
  road+=vec3(.46,.008,.003)*brake*exp(-abs(z+2.38)*.93-abs(x-.64)*2.3)*(.5+noise.b);
  road*=.15+.85*smoothstep(.62,1.22,length(vec2(x/1.44,z/2.86)));
  road=mix(road,mode<.5?vec3(.32,.37,.42):mode<1.5?vec3(.35,.28,.23):vec3(.038,.049,.092),smoothstep(80.,209.,distance(cameraPosition.xz,pos)));
`:`  vec2 d=mod(pos+52.,104.)-52.;
  vec2 l=abs(d);float a=min(l.x,l.y),b=max(l.x,l.y);
  vec2 uv=gl_FragCoord.xy/size;uv.y=1.-uv.y;
  vec3 noise=texture2D(grain,pos*.104).rgb;
  float wave=texture2D(grain,pos*.007).r;
  vec2 ripple=(noise.rg-.5)*vec2(.022,.095)*(.52+wave);
  vec3 light=texture2D(wet,uv+ripple).rgb*.6+texture2D(wet,uv+ripple*.36).rgb*.4;
  vec3 base=vec3(.012,.019,.039)*(.54+.9*noise.b);
  float lamp=exp(-.043*(pow(abs(a-7.),2.)+pow(abs(mod(b-1.,26.)-13.),2.)));
  base+=vec3(.11,.064,.028)*lamp*(.65+noise.b);
  vec3 road=base+light*(.14+.30*wave)*(.69+.6*noise.b);
  float outOfJunction=smoothstep(12.,12.15,b);
  float white=max(stripe(a-8.48,.075),stripe(a-4.4,.068)*step(3.,mod(b,7.)))*outOfJunction;
  white=max(white,stripe(b-10.4,1.06)*step(.5,mod(a,1.18))*step(a,8.3));
  road=mix(road,vec3(.5,.57,.7),white*(.46+.42*noise.b));
  road=mix(road,vec3(1.,.53,.075),stripe(a-.16,.065)*outOfJunction*.76);
  vec2 r=pos-driver.xy;
  vec2 f=vec2(sin(driver.z),-cos(driver.z));
  float z=dot(r,f),x=abs(dot(r,vec2(-f.y,f.x)));
  road+=vec3(.34,.42,.5)*smoothstep(1.5,4.,z)*(1.-smoothstep(5.,23.,z))*(1.-smoothstep(.8,2.+max(z,0.)*.27,x));
  road+=vec3(.68,.005,.003)*brake*exp(-abs(z+2.8)*.77-abs(x-.7)*2.6)*(.5+noise.b);
  road*=.23+.77*smoothstep(.66,1.22,length(vec2(x/1.25,z/2.9)));
  road=mix(road,vec3(.13,.11,.23),smoothstep(67.,270.,distance(cameraPosition.xz,pos)));
`}
  gl_FragColor=vec4(road,1.);
  #include <colorspace_fragment>
 }`
});
const road=new T.Mesh(new T.PlaneGeometry(1300,1300),roadMat);road.rotation.x=-pi/2;road.position.set(310,0,210);scene.add(road);
const flakes=new T.BufferGeometry(),pts=new Float32Array(1450*3);
for(let i=0;i<pts.length;i++)pts[i]=rand()*44-22;
flakes.setAttribute('position',new T.BufferAttribute(pts,3));
const snow=new T.Points(flakes,new T.PointsMaterial({color:0xe0ebff,map:glowTex,size:.098,transparent:true,opacity:.81,depthWrite:false}));
snow.frustumCulled=false;scene.add(snow);
export function resize(quality=1){
 const w=innerWidth,h=innerHeight;
 camera.aspect=w/h;camera.fov=w/h<.85?69:56;camera.updateProjectionMatrix();
 const scale=Math.min(devicePixelRatio,1.65,Math.sqrt(2250000/(w*h)))*quality;
 renderer.setPixelRatio(scale);renderer.setSize(w,h,false);renderer.getDrawingBufferSize(roadMat.uniforms.size.value);
 reflection.setSize(Math.ceil(w*scale*.46),Math.ceil(h*scale*.46))
}
export function draw(car,dt){
 const {x,z,a}=car;
 let p=camera.position;if(real){road.position.set(p.x,0,p.z);skyBowl.position.copy(p)}
 sky.position.set(p.x,p.y+292,p.z);moon.position.set(p.x+306,p.y+52,p.z-48);halo.position.copy(moon.position);
 snow.position.set(p.x,p.y,p.z);
 for(let i=1;i<pts.length;i+=3){pts[i]-=dt*(1.1+(i%7)*.21);if(pts[i]<-10)pts[i]+=32}
 flakes.attributes.position.needsUpdate=true;
 roadMat.uniforms.driver.value.set(x,z,a);roadMat.uniforms.brake.value=car.braking?1.32:.54;
 mirror.copy(camera);mirror.position.y=-p.y;
 const dir=camera.getWorldDirection(new V());dir.y*=-1;mirror.lookAt(dir.add(mirror.position));
 for(const tile of chunks)tile.visible=Math.hypot(p.x-tile.position.x-52,p.z-tile.position.z-52)<235;
 snow.visible=road.visible=false;
 renderer.setRenderTarget(reflection);renderer.render(scene,mirror);
 for(const tile of chunks)tile.visible=Math.hypot(p.x-tile.position.x-52,p.z-tile.position.z-52)<365;
 snow.visible=!real||climate===2;road.visible=true;renderer.setRenderTarget(null);renderer.render(scene,camera)
}
