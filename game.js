import * as T from './three.js';
import {scene,camera,renderer,draw,resize,glow,pi} from './city.js';
import {player,other} from './cars.js';
import {names,stops,cars,stories,endings} from './story.js';
import {D,spanX,spanZ,clamp,nearest,delta,speeds,spawn,drive,resetRoad,route} from './drive.js';

const $=id=>document.getElementById(id);
let mode='menu',type=1,style=0,free=false,level=0,cash=35000,time=0,t=0,left=45,stun=0,notice=0,camAngle=pi/2,quality=1;
let car=spawn(),cop,traffic=[],last=0,slowFrames=0;
const models=cars.map((_,i)=>player(i)),keys=new Set(),gold='#ffce56',pink='#ff619c',mint='#70ffe2';
const patrol=other(0xe1e5ec,true);
for(let i=0;i<34;i++){
 const hor=i<16,sign=i%2===0?1:-1;
 traffic.push({obj:other([0xb85863,0xc5cadd,0x394a66,0x929aaf,0x38578d,0xe0a654][i%6]),hor,sign,line:(hor?i%5:i%7)*D,speed:7+(i*7)%9})
}
const markers=stops.map(([x,z],i)=>{
 const group=new T.Group(),color=i===4?pink:gold;
 const ring=new T.Mesh(new T.RingGeometry(5.75,6.03,56),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
 ring.rotation.x=-pi/2;group.add(ring);
 const beam=new T.Mesh(new T.CylinderGeometry(5.7,5.9,1.5,48,1,true),new T.MeshBasicMaterial({color,transparent:true,opacity:.17,side:T.DoubleSide,depthWrite:false}));
 beam.position.y=.75;group.add(beam);
 const badge=new T.Mesh(new T.OctahedronGeometry(1.3),new T.MeshBasicMaterial({color,wireframe:false}));
 badge.scale.y=1.55;group.add(badge);glow(group,0,5,0,12,color,.58);
 group.position.set(x*D,.04,z*D);scene.add(group);
 return {group,badge}
});
const targets=()=>free?[]:level===3?[3,4]:[level];
const money=()=>cash.toLocaleString('en-US')+' ₮';
const byId=i=>names[stops[i][1]][stops[i][0]];
const locationName=()=>names[nearest(car.z)/D][nearest(car.x)/D];
const sound={enabled:false};
function beep(freq,duration=.15){
 if(!sound.enabled)return;
 let ctx=sound.ctx,osc=ctx.createOscillator(),gain=ctx.createGain();
 osc.frequency.value=freq;gain.gain.value=.085;gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);
 osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+duration)
}
$('audio').onclick=()=>{
 if(!sound.ctx){
  if(!window.AudioContext){say('Энэ браузер дуу дэмжихгүй байна.');return}
  let ctx=sound.ctx=new AudioContext(),osc=sound.motor=ctx.createOscillator(),v=sound.gain=ctx.createGain();
  v.gain.value=0;osc.type='triangle';osc.connect(v);v.connect(ctx.destination);osc.start()
 }
 sound.ctx.resume();sound.enabled=!sound.enabled;
 $('waves').setAttribute('d',sound.enabled?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6');
 $('audio').setAttribute('aria-label',sound.enabled?'Дуу унтраах':'Дуу асаах');beep(660)
};
function say(s,d=2){$('message').textContent=s;notice=d}
function clearKeys(){
 keys.clear();document.querySelectorAll('#pad button').forEach(b=>b.classList.remove('active'))
}
function show(state){
 mode=state;clearKeys();
 $('menu').hidden=mode!=='menu';$('hud').hidden=mode!=='play';$('panel').hidden=!['brief','pause','end'].includes(mode);
 $('atlas').hidden=mode!=='map';
 if(mode==='map')paintMap(true);
 if(mode==='play')hud();
 if(sound.ctx&&mode!=='play')sound.gain.gain.value=0
}
function popup(state,speaker,title,story,actions){
 $('speaker').textContent=speaker;$('heading').textContent=title;$('body').textContent=story;
 $('buttons').replaceChildren();actions.forEach(([text,action],i)=>{
  let b=document.createElement('button');b.textContent=text;b.onclick=action;if(!i)b.className='primary';$('buttons').append(b)
 });
 show(state)
}
function pick(n){
 type=(n+3)%3;
 $('model').textContent=cars[type][0];$('spec').textContent=cars[type][1]+'   /   '+Math.round(speeds[type]*3.6)+' км/ц';
 [...$('dots').children].forEach((v,i)=>v.classList.toggle('on',i===type));
 models.forEach((o,i)=>o.visible=i===type)
}
function reset(){
 car=spawn();camAngle=car.a;time=level=stun=notice=0;cash=35000;left=45;free=true;
 traffic.forEach((v,i)=>v.pos=((i*183+77)%((v.hor?spanX:spanZ)+25))-12);
 cop={x:0,z:0,gx:0,gz:0,dir:0};pick(type);style=0;
}
function menu(){reset();show('menu')}
function brief(){
 const [s,title,body]=stories[level];car.v=car.turn=0;notice=0;
 beep(770,.45);popup('brief',s,title,body,[[level===3?'45 секундийг эхлүүлэх':'Замд гарах',resume]])
}
function start(isFree){
 reset();free=isFree;if(free)resume();else brief()
}
function resume(){show('play')}
function rescue(){
 resetRoad(car);camAngle=car.a;resume();say('Замд буцлаа')
}
function pause(){
 if(mode!=='play')return;
 popup('pause','Түр зогссон • '+locationName(),cars[type][0],'W / S — хааз, тоормос ба ухрах. A / D — эргэх. Space — гар тоормос. C — камер солих. M — газрын зураг. Утсан дээр чиглэл болон хаазыг зэрэг дарна.',[['Үргэлжлүүлэх',resume],['Замд буцах',rescue],['Эхлэл рүү',menu]])
}
function finish(i){
 if(i===1)cash+=50000000;
 beep(i===2?165:880,.55);
 popup('end','Төгсгөл '+['I','II','III'][i]+' • '+money(),...endings[i],[['Дахин тоглох',menu],['Чөлөөт аялал',()=>start(true)]])
}
function toggleMap(){
 if(mode==='map')resume();
 else if(mode==='play'){
  $('legend').textContent=free?'Чөлөөт аялал':level===3?'Шар — Телевиз   /   Ягаан — Агуулах':'Зорьсон газар • '+byId(level);
  show('map')
 }
}
function changeCamera(){
 style=(style+1)%3;say(['Арын камер','Өндөр камер','Капотын камер'][style],1.3)
}
$('start').onclick=()=>start(false);$('free').onclick=()=>start(true);
$('prev').onclick=()=>pick(type-1);$('next').onclick=()=>pick(type+1);
$('map').onclick=toggleMap;$('closemap').onclick=resume;
$('pause').onclick=pause;$('camera').onclick=changeCamera;
const controls={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'};
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 const k=controls[e.code]||e.code;
 if(mode==='play'&&['KeyW','KeyS','KeyA','KeyD','Space'].includes(k)){e.preventDefault();keys.add(k);return}
 if(e.repeat)return;
 if(mode==='menu'&&(k==='KeyA'||k==='KeyD'))pick(type+(k==='KeyA'?-1:1));
 if(k==='KeyM')toggleMap();
 if(k==='Escape'){if(mode==='pause'||mode==='map')resume();else pause()}
 if(mode==='play'&&k==='KeyC')changeCamera();
 if(mode==='play'&&k==='KeyR')rescue()
});
addEventListener('keyup',e=>keys.delete(controls[e.code]||e.code));
for(const b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.k);b.classList.add('active')};
 b.onpointercancel=b.onlostpointercapture=b.onpointerup=()=>{keys.delete(b.dataset.k);b.classList.remove('active')};
 b.oncontextmenu=e=>e.preventDefault()
}
addEventListener('blur',()=>{clearKeys();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

function chase(dt){
 const p=cop;
 const dist=Math.hypot(p.gx-p.x,p.gz-p.z);
 if(dist<.5){
  p.x=p.gx;p.z=p.gz;
  const u=nearest(car.x)-p.x,v=nearest(car.z)-p.z;
  if(Math.abs(u)>Math.abs(v))p.gx+=D*Math.sign(u);else p.gz+=D*Math.sign(v)
 }else{
  p.dir=Math.atan2(p.gx-p.x,p.z-p.gz);
  p.x+=Math.sin(p.dir)*21*dt;p.z-=Math.cos(p.dir)*21*dt
 }
 if(Math.hypot(p.x-car.x,p.z-car.z)<4&&stun<=0){
  cash=Math.max(0,cash-5000);car.v*=.6;stun=3;say('Торгууль  −5,000 ₮');beep(155);
  p.x=p.gx=car.x>spanX/2?0:spanX;p.z=p.gz=nearest(car.z)
 }
}
function tick(dt){
 time+=dt;notice-=dt;stun-=dt;
 if(level===3&&(left-=dt)<=0){finish(2);return}
 const hit=drive(car,type,keys,dt);
 if(hit&&stun<=0){beep(80);stun=1;if(Math.abs(car.v)<3)say('Гацсан бол замд буцах товчийг ашиглаарай.')}
 const model=models[type];
 for(let wheel of model.userData.wheels)wheel.rotation.x-=dt*car.v/.355;
 if(sound.ctx&&sound.enabled){
  sound.motor.frequency.setTargetAtTime(43+(Math.abs(car.v)%12)*5.3,sound.ctx.currentTime,.06);
  sound.gain.gain.setTargetAtTime(.023+Math.abs(car.v)*.0015,sound.ctx.currentTime,.12)
 }
 for(const v of traffic){
  const len=(v.hor?spanX:spanZ)+40;
  v.pos=(v.pos+v.sign*dt*v.speed+20+len)%len-20;
  const {x,z}=v.obj.position;
  if(stun<=0&&Math.abs(car.v)>2&&Math.hypot(x-car.x,z-car.z)<2.74){
   car.v*=type===2?.7:.39;stun=1.25;beep(98);say('Мөргөлдлөө',1)
  }
 }
 if(level>=2)chase(dt);
 for(let i of targets()){
  const [x,z]=stops[i];
  if(Math.hypot(car.x-x*D,car.z-z*D)>12)continue;
  if(level===3){finish(i-3);return}
  level++;cash+=15000;stun=2;
  if(level===2){cop.x=cop.gx=car.x>spanX/2?nearest(car.x)-D:nearest(car.x)+D;cop.z=cop.gz=nearest(car.z)}
  brief();return
 }
}
function paintMap(big){
 const canvas=$(big?'bigmap':'mini'),g=canvas.getContext('2d');
 if(big){canvas.width=canvas.clientWidth*2;canvas.height=canvas.clientHeight*2}
 const w=canvas.width,h=canvas.height,s=big?Math.min((w-112)/spanX,(h-80)/spanZ):1.12;
 g.resetTransform();g.clearRect(0,0,w,h);g.translate(w/2,h/2);g.scale(s,s);
 if(big)g.translate(-spanX/2,-spanZ/2);else{g.rotate(-car.a);g.translate(-car.x,-car.z)}
 const stroke=(pts,col,width)=>{
  g.strokeStyle=col;g.lineWidth=width;g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.stroke()
 };
 function dot(x,z,r,color){g.fillStyle=color;g.beginPath();g.arc(x,z,r,0,2*pi);g.fill()}
 for(let i=0;i<7;i++)stroke([[i*D,0],[i*D,spanZ]],'#405274',big?9:15);
 for(let j=0;j<5;j++)stroke([[0,j*D],[spanX,j*D]],'#405274',big?9:15);
 for(let id of targets()){
  let color=id===4?pink:gold;
  stroke(route(car,stops[id]),color,5/s);
  dot(stops[id][0]*D,stops[id][1]*D,11/s,color)
 }
 if(big){
  g.textAlign='center';g.font='bold '+(w<1250?21:27)/s+'px Arial';
  names.forEach((row,j)=>row.forEach((name,i)=>{
   if((w<1300||h<590)&&!targets().includes(stops.findIndex(([x,z])=>x===i&&z===j))&&name!==locationName())return;
   g.fillStyle='#f2f6ff';g.fillText(name,clamp(i*D,30/s,spanX-30/s),j*D+36/s,Math.max(144/s,D*.92))
  }))
 }
 if(level>=2)dot(cop.x,cop.z,10/s,t%1<.5?'#ff5676':'#4ebaff');
 g.translate(car.x,car.z);g.rotate(car.a);g.scale(1/s,1/s);
 g.beginPath();g.moveTo(0,-20);g.lineTo(15,17);g.lineTo(0,11);g.lineTo(-15,17);g.closePath();
 g.fillStyle=mint;g.strokeStyle='#041224';g.lineWidth=4;g.fill();g.stroke()
}
function hud(){
 $('chapter').textContent=free?'Чөлөөт аялал':level===3?'Үлдсэн хугацаа • '+Math.ceil(left)+' сек':'Даалгавар 0'+(level+1)+' / 04';
 $('goal').textContent=free?locationName():stories[level][3];
 $('money').textContent=money();$('location').textContent=locationName();
 $('gear').textContent=(car.v<-.1?'R':car.v>.1?'D':'N')+'   /   '+(level>=2?'МӨРДӨЛТ':cars[type][0]);
 $('speed').textContent=Math.round(Math.abs(car.v)*3.6);
 $('meter').firstElementChild.style.width=(Math.abs(car.v)/speeds[type]*100)+'%';
 $('message').hidden=notice<=0;$('help').hidden=time>10;
 $('distance').textContent=free?'04:'+String(Math.floor(time/30)%60).padStart(2,'0')+'   •   −26°C':targets().map(i=>{
  let points=route(car,stops[i]),dist=0;
  for(let j=1;j<points.length;j++)dist+=Math.hypot(points[j][0]-points[j-1][0],points[j][1]-points[j-1][1]);
  return (level===3?byId(i)+' ':'')+Math.round(dist)+' м'
 }).join('   /   ');
 $('guide').hidden=free||level===3;
 if(!free&&level<3){
  const [x,z]=route(car,stops[level])[1],a=delta(Math.atan2(x-car.x,car.z-z)-car.a);
  $('guide').style.left=50+Math.sin(a)*27+'%';$('guide').style.top=39-Math.cos(a)*15+'%';
  $('guide').firstElementChild.style.transform='rotate('+a+'rad)'
 }
 paintMap(false)
}
function render(dt){
 const {x,z,a}=car,menuMode=mode==='menu',narrow=innerWidth/innerHeight<.85;
 const model=models[type];model.position.set(x,0,z);model.rotation.order='YXZ';model.rotation.set(car.braking?.014:0,-a,car.v*car.turn*.001);
 model.visible=style!==2||menuMode;
 for(let f of model.userData.flares)f.material.opacity=car.braking?1:.61;
 for(let v of traffic){
  let offset=v.line+(v.hor?1:-1)*v.sign*6.3;
  let u=v.hor?v.pos:offset,r=v.hor?offset:v.pos;
  v.obj.position.set(u,0,r);v.obj.rotation.y=v.hor?-v.sign*pi/2:v.sign===1?pi:0;
  v.obj.visible=Math.hypot(u-x,r-z)<155&&(!menuMode||Math.hypot(u-x,r-z)>17)
 }
 patrol.visible=level>=2;
 if(patrol.visible){
  patrol.position.set(cop.x,0,cop.z);patrol.rotation.y=-cop.dir;
  patrol.userData.flash.forEach((f,i)=>f.visible=Math.floor(t*6)%2===i)
 }
 markers.forEach(({group,badge},i)=>{
  group.visible=targets().includes(i);badge.rotation.y=t*2;badge.position.y=5+Math.sin(t*3)*.42
 });
 camera.clearViewOffset();
 if(menuMode){
  const dist=narrow?Math.max(8,4.7*innerHeight/innerWidth):6.85;
  const angle=.68+Math.sin(t*.22)*.2;
  camera.position.set(x-dist*Math.cos(angle),1.68+.21*Math.sin(t*.41),z+dist*Math.sin(angle));
  camera.lookAt(x,.83,z);
  camera.setViewOffset(innerWidth,innerHeight,narrow?0:-innerWidth*.218,narrow?innerHeight*.085:0,innerWidth,innerHeight)
 }else{
  camAngle+=delta(a-camAngle)*(1-Math.exp(-dt*8));
  const b=style===2?a:camAngle,dist=style===2?-1.12:style===1?10:narrow?8:7;
  const sx=Math.sin(b),cz=-Math.cos(b);
  // Keep the camera on the road side of facades. Raise it above kerbside pines.
  let camX=x-sx*dist,camZ=z-cz*dist;
  let clearance=Math.min(Math.abs(camX-nearest(camX)),Math.abs(camZ-nearest(camZ)));
  const lift=style===2?0:clamp((clearance-6.5)/3,0,1);
  if(clearance>10&&style!==2){
   if(Math.abs(camX-nearest(camX))<Math.abs(camZ-nearest(camZ)))camX=nearest(camX)+Math.sign(camX-nearest(camX))*10;
   else camZ=nearest(camZ)+Math.sign(camZ-nearest(camZ))*10
  }
  camera.position.set(camX,style===2?1.68:style===1?6.7+lift*2:3.15+lift*4,camZ);
  camera.lookAt(x+sx*(style===2?17:8-lift*6),style===2?.55:.84-lift*1.5,z+cz*(style===2?17:8-lift*6))
 }
 draw(car,dt)
}
function scale(){resize(quality);if(mode==='map')paintMap(true)}
addEventListener('resize',scale);
function frame(ms){
 const raw=(ms-last)/1000,dt=Math.min(.085,raw);last=ms;
 if(!document.hidden){
  if(mode==='play'||mode==='menu'){
   t+=dt;
   if(mode==='play'){
    for(let remain=dt;remain>0&&mode==='play';remain-=1/90)tick(Math.min(1/90,remain));
    if(mode==='play')hud()
   }
   if(raw>.041)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);
   if(slowFrames>14&&quality>.53){quality*=.78;slowFrames=0;scale()}
   render(dt)
  }
 }
 requestAnimationFrame(frame)
}
$('view').addEventListener('webglcontextlost',()=>{pause();$('loading').hidden=false;$('loading').querySelector('p').textContent='3D дүрслэл тасарлаа. Хуудсаа дахин ачаална уу.'});
scale();menu();render(0);$('loading').hidden=true;requestAnimationFrame(frame);
