import * as T from './three.js';
import {D} from './drive.js'; export const pi=Math.PI;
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
for(let i=-1;i<=6;i++)for(let j=-1;j<=4;j++){
 begin();block(52,0,52,86,.23,86,0x7888a4);block(52,.23,52,84,.055,84,0x465676);
 const edge=i<0||j<0||i===6||j===4;
 if(edge){
  for(let x=21;x<90;x+=29)for(let z=21;z<90;z+=29){
   ring(x,.25,z,6,6,2.6,0xb0c4d9,16);ring(x,2.85,z,6.5,1,2.1,0xd4d9ec,16);
   block(x,.3,z+6,1.6,2,.25,0xe69654);block(x,4,z,.27,2,.27,0x3c4453)
  }
 }else{
  for(let u=0;u<3;u++)for(let v=0;v<3;v++){
   const x=26+u*26,z=26+v*26;
   if(i===2&&j===2&&u>=1&&v>=1)continue;
   if(i===3&&j===1&&u<=1&&v>=1)continue;
   const h=9+Math.pow(rand(),1.85)*38+(j===1?8:0);
   tower(x,z,19+rand()*5,20+rand()*4,h,Math.floor(rand()*12))
  }
  if(i===2&&j===2){
   ring(68,.27,68,20,21,8,0x51abda,32);ring(68,8,68,22,9,7,0x6d93bd,32);ring(68,15,68,9,0,2,0xc6d7ff,32);
   for(let r of [7.7,8.5])ring(68,r,68,22,22,.22,0x63edff,32);
   block(68,9,88,15,3,.22,0xffffff,24)
  }
  if(i===3&&j===1){
   for(let y=0;y<12;y++){let r=17-y*.75;ring(37,.3+y*5,65+r*.42,r,r-.6,5,0x83badb,20,2);ring(37,y*5+5,65+r*.42,r,r,.24,0x8af7ff,24)}
  }
  for(let side of [14,90])for(let t of [26,52,78]){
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
const roadMat=new T.ShaderMaterial({
 uniforms:{wet:{value:reflection.texture},grain:{value:grain},size:{value:new T.Vector2()},driver:{value:new V()},brake:{value:1}},
 vertexShader:`varying vec2 pos;void main(){vec4 v=modelMatrix*vec4(position,1.);pos=v.xz;gl_Position=projectionMatrix*viewMatrix*v;}`,
 fragmentShader:`uniform sampler2D wet,grain;uniform vec2 size;uniform vec3 driver;uniform float brake;
 varying vec2 pos;
 float stripe(float x,float w){return 1.-smoothstep(w,w+max(.016,fwidth(x)),abs(x));}
 void main(){
  vec2 d=mod(pos+52.,104.)-52.;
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
 let p=camera.position;
 sky.position.set(p.x,p.y+292,p.z);moon.position.set(p.x+306,p.y+52,p.z-48);halo.position.copy(moon.position);
 snow.position.set(p.x,p.y,p.z);
 for(let i=1;i<pts.length;i+=3){pts[i]-=dt*(1.1+(i%7)*.21);if(pts[i]<-10)pts[i]+=32}
 flakes.attributes.position.needsUpdate=true;
 roadMat.uniforms.driver.value.set(x,z,a);roadMat.uniforms.brake.value=car.braking?1.32:.54;
 mirror.copy(camera);mirror.position.y=-p.y;
 const dir=camera.getWorldDirection(new V());dir.y*=-1;mirror.lookAt(dir.add(mirror.position));
 for(const tile of chunks)tile.visible=Math.hypot(x-tile.position.x-52,z-tile.position.z-52)<235;
 snow.visible=road.visible=false;
 renderer.setRenderTarget(reflection);renderer.render(scene,mirror);
 for(const tile of chunks)tile.visible=Math.hypot(x-tile.position.x-52,z-tile.position.z-52)<365;
 snow.visible=road.visible=true;renderer.setRenderTarget(null);renderer.render(scene,camera)
}
