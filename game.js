import {stride,character,exitPoint,ground,passersBy} from './people.js?v=5';
import * as T from './three.js';
import {scene,camera,renderer,draw,resize,glow,pi} from './city.js?v=5';
import {player,other} from './cars.js?v=5';
import {names,stops,cars,stories,endings} from './story.js?v=4';
import {D,spanX,spanZ,clamp,nearest,delta,speeds,spawn,drive,resetRoad,route} from './drive.js?v=4';

const $=id=>document.getElementById(id);
let mode='menu',type=1,style=0,free=false,level=0,cash=35000,time=0,t=0,left=45,stun=0,notice=0,camAngle=pi/2,quality=1;
let car=spawn(),cop,traffic=[],last=0,slowFrames=0;
const models=cars.map((_,i)=>player(i)),keys=new Set(),gold='#ffce56',pink='#ff619c',mint='#70ffe2';
const patrol=other(0xe1e5ec,true);
for(let i=0;i<34;i++){
 const hor=i<16,sign=i%2===0?1:-1;
 traffic.push({obj:other([0xb85863,0xc5cadd,0x394a66,0x929aaf,0x38578d,0xe0a654][i%6]),hor,sign,line:(hor?i%5:i%7)*D,speed:7+(i*7)%9})
}
stops.push([1,3]);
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
function targets(){
 if(!free)return level===3?[3,4]:[level];
 if(job||waypoint){stops[5]=job?(job.aboard?job.dest:job.origin):waypoint;return [5]}
 return []
}
const money=()=>cash.toLocaleString('en-US')+' ₮';
const byId=i=>names[stops[i][1]][stops[i][0]];
const locationName=()=>names[nearest(hero().z)/D][nearest(hero().x)/D];
let walker=null,job=null,waypoint=null,trips=0,album=[],saveAt=0;
let footCamera=0,drag=null;
const hero=()=>walker||car;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const colors=['#69bcd5','#d33946','#eae4d8','#292d42','#ffab30','#32bc88'];
let paints=[0,1,2];
const sights=[
 [1,3,'Вокзал'],[2,2,'Гандан'],[3,2,'Сүхбаатарын талбай'],[3,3,'Цирк'],[4,4,'Зайсан']
];
const tripsList=[[3,2],[4,4],[1,3],[5,2],[2,2],[3,3],[6,1],[1,4]];
const slots=['ub0400.story.2','ub0400.free.2'];
function stored(i){
 try{
  const p=JSON.parse(localStorage.getItem(slots[i]));
  if(p&&p.car&&p.cop&&p.type>=0&&p.type<3&&p.level>=0&&p.level<4&&p.paints.length===3)return p
 }catch{}
}
function save(){
 if(!['play','pause','map','brief'].includes(mode))return;
 const state={car:{...car,v:0,turn:0,braking:false},cop,style,type,level,free,time,cash,left,paints,walker:walker&&{...walker,v:0},job,waypoint,trips,album};
 try{localStorage.setItem(slots[+free],JSON.stringify(state))}catch{}
 saveAt=time+5
}
function load(p){
 reset();
 ({type,style,car,level,free,time,cash,left,cop,walker,paints,waypoint,trips,album,job}=p);
 pick(type);camAngle=car.a;saveAt=time+5;
 if(!free&&level===3)left=Math.max(1,left);
 resume();say('Хадгалсан газраас үргэлжлүүллээ')
}
function restore(){
 const options=[];
 for(let i=0;i<2;i++){
  const p=stored(i);if(p)options.push([(i?'Чөлөөт аялал • '+p.trips+' хүргэлт':'Түүх • '+(p.level+1)+'-р даалгавар')+' / '+cars[p.type][0],()=>load(p)])
 }
 options.push(['Буцах',menu]);
 popup('restore','Хадгалсан тоглолт','Үргэлжлүүлэх','Энэ браузерт хадгалсан тоглолтоо сонгоорой.',options)
}
function chooseMode(explore){
 const previous=stored(+explore);
 if(!previous){start(explore);return}
 popup('restore','Хадгалсан тоглолт',explore?'Чөлөөт аялал':'Сүүдрийн хот','Шинээр эхэлбэл энэ горимын өмнөх хадгалалтыг солино.',[['Үргэлжлүүлэх',()=>load(previous)],['Шинээр эхлэх',()=>start(explore)],['Буцах',menu]])
}
function paint(n){
 paints[type]=n;models[type].userData.body.color.set(colors[n]);
 [...$('paints').children].forEach((b,i)=>{b.classList.toggle('picked',n===i);b.setAttribute('aria-pressed',String(n===i))})
}
colors.forEach((color,i)=>{
 const b=document.createElement('button');b.style.background=color;
 b.title=['Цэнхэр','Улаан','Сувдан цагаан','Хөх хар','Улбар шар','Ногоон'][i];
 b.setAttribute('aria-label',b.title);b.onclick=()=>paint(i);$('paints').append(b)
});
function toggleWalk(){
 if(mode!=='play')return;
 if(walker){
  if(gap(walker,car)>3.65){say('Машиндаа ойртоорой • '+Math.ceil(gap(walker,car))+' м');return}
  walker=null;camAngle=car.a;say(cars[type][0],1)
 }else{
  if(Math.abs(car.v)>1.4){say('Эхлээд машинаа зогсоогоорой');return}
  walker=exitPoint(car);
  if(!walker){say('Буух зай алга');return}
  car.turn=car.v=0;car.braking=false;footCamera=0;pitch=0;
  say('Камераа эргүүлэхийн тулд дэлгэц дээр чирээрэй',3)
 }
 clearKeys();save();hud()
}
function taxi(){
 if(!free||mode!=='play')return;
 if(job){
  popup('pause','Такси • '+job.fare.toLocaleString('en-US')+' ₮','Захиалга цуцлах уу?','Цуцалбал энэ аяллын хөлс орохгүй.',[['Үргэлжлүүлэх',resume],['Захиалга цуцлах',()=>{job=null;resume();save()}]]);return
 }
 if(walker){say('Машиндаа суугаад захиалга аваарай');return}
 const origin=[nearest(car.x)/D,nearest(car.z)/D];
 // Avoid assigning an impossible pickup behind a driver who has just started moving.
 if(Math.abs(car.x-nearest(car.x))>12)origin[0]=(Math.sin(car.a)>0?Math.ceil:Math.floor)(car.x/D);
 if(Math.abs(car.z-nearest(car.z))>12)origin[1]=(Math.cos(car.a)<0?Math.ceil:Math.floor)(car.z/D);
 let dest=tripsList[trips%tripsList.length];
 if(dest[0]===origin[0]&&dest[1]===origin[1])dest=tripsList[(trips+1)%tripsList.length];
 let fare=4500+2500*(Math.abs(origin[0]-dest[0])+Math.abs(origin[1]-dest[1]));
 const place=([x,z])=>names[z][x];
 popup('offer','Такси • Захиалга '+(trips+1),place(origin)+' → '+place(dest),'Хөлс '+fare.toLocaleString('en-US')+' ₮. Шар тэмдэг дээр зогсоод зорчигчоо суулгаарай. Буулгах газарт мөн зогсоно.',[
  ['Захиалга авах',()=>{waypoint=null;job={origin,dest,fare,aboard:false};resume();save()}],['Буцах',resume]])
}
function taxiTick(){
 if(!job||walker)return;
 const [i,j]=job.aboard?job.dest:job.origin;
 if(Math.hypot(car.x-i*D,car.z-j*D)>10||Math.abs(car.v)>1.35)return;
 car.v=0;beep(670,.25);
 if(!job.aboard){job.aboard=true;say(['Эртэч хүн байна шүү, жолооч оо!','Түгжрэхээс өмнө хөдөлцгөөе.','Энэ хот шөнөдөө гоё шүү.','Дулаахан машин байна.'][trips%4],2.5)}
 else{cash+=job.fare;trips++;say('Аялал дууслаа • +'+job.fare.toLocaleString('en-US')+' ₮',3);job=null}
 save()
}
function explore(){
 if(job){taxiTick();return}
 if(waypoint&&Math.hypot(hero().x-waypoint[0]*D,hero().z-waypoint[1]*D)<10){
  waypoint=null;say('Сонгосон газартаа ирлээ');save()
 }
 if(!walker)return;
 sights.forEach(([i,j,name],n)=>{
  if(album.includes(n)||Math.hypot(walker.x-i*D,walker.z-j*D)>24)return;
  album.push(n);const bonus=album.length===sights.length?30000:5000;cash+=bonus;
  say(name+' • '+album.length+'/5 • +'+bonus.toLocaleString('en-US')+' ₮',3.2);beep(820,.45);save()
 })
}
function setRoute(i,j){
 if(!free||job||mode!=='map')return;
 waypoint=waypoint&&waypoint[0]===i&&waypoint[1]===j?null:[i,j];
 resume();say(waypoint?names[j][i]+' • Чиглэл тогтоолоо':'Чиглэл ариллаа');save()
}
let mapScale=1;
$('bigmap').onclick=e=>{
 let b=$('bigmap').getBoundingClientRect();
 setRoute(clamp(Math.round(3+(e.clientX-b.left-b.width/2)*2/mapScale/D),0,6),clamp(Math.round(2+(e.clientY-b.top-b.height/2)*2/mapScale/D),0,4))
};
$('view').onpointerdown=e=>{
 if(mode!=='play'&&mode!=='photo')return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY};$('view').setPointerCapture(e.pointerId)
};
let pitch=0,photoYaw=0,photoTilt=0,returnMode='play';
function togglePhoto(){
 if(mode==='photo'){
  if(returnMode==='pause'){resume();pause()}else resume();
  return
 }
 if(!['play','pause'].includes(mode))return;
 returnMode=mode;photoYaw=hero().a+(walker?-.45:.65);photoTilt=.19;show('photo')
}
$('photoBack').onclick=togglePhoto;
$('snap').onclick=()=>{
 if(mode!=='photo')return;
 render(0);
 const image=document.createElement('canvas'),source=renderer.domElement;
 image.width=source.width;image.height=source.height;
 const ctx=image.getContext('2d');ctx.drawImage(source,0,0);
 const size=Math.max(14,Math.min(source.width,source.height)/26);
 ctx.shadowColor='#020612';ctx.shadowBlur=7;ctx.font=size+'px Exo, Arial';ctx.fillStyle='#ffd262';ctx.fillText('УБ 04:00',size,image.height-size*1.76);
 ctx.fillStyle='white';ctx.font='bold '+size*.63+'px Arial';ctx.fillText(locationName(),size,image.height-size*.86);
 image.toBlob(blob=>{
  if(!blob)return;
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='UB-0400-'+Date.now()+'.jpg';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'image/jpeg',.94)
};

let orbit=0,orbitWait=0;
$('view').onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id||(mode!=='play'&&mode!=='photo'))return;
 const vertical=(e.clientY-drag.y)*1.65/innerHeight;drag.y=e.clientY;
 const change=(drag.x-e.clientX)*5/innerWidth;
 if(mode==='photo'){photoYaw+=change;photoTilt=clamp(photoTilt-vertical,-.08,1.05)}
 else if(walker){walker.a+=change;pitch=clamp(pitch+vertical,-.46,.84)}
 else if(style!==2){orbit+=change;orbitWait=1.5}
 drag.x=e.clientX
};
$('view').onlostpointercapture=()=>{drag=null};
$('leave').onclick=toggleWalk;$('job').onclick=taxi;$('continue').onclick=restore;
window.addEventListener('pagehide',save);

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
 drag=null;keys.clear();document.querySelectorAll('#pad button').forEach(b=>b.classList.remove('active'))
}
function show(state){
 mode=state;clearKeys();$('photo').hidden=mode!=='photo';
 $('menu').hidden=mode!=='menu';$('hud').hidden=mode!=='play';$('panel').hidden=!['brief','pause','end','offer','restore'].includes(mode);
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
 type=(n+3)%3;paint(paints[type]);
 $('model').textContent=cars[type][0];$('spec').textContent=cars[type][1]+'   /   '+Math.round(speeds[type]*3.6)+' км/ц';
 [...$('dots').children].forEach((v,i)=>v.classList.toggle('on',i===type));
 models.forEach((o,i)=>o.visible=i===type)
}
function reset(){
 walker=job=waypoint=null;album=[];pitch=footCamera=orbit=orbitWait=saveAt=trips=0;
 car=spawn();camAngle=car.a;time=level=stun=notice=0;cash=35000;left=45;free=true;
 traffic.forEach((v,i)=>v.pos=((i*183+77)%((v.hor?spanX:spanZ)+25))-12);
 cop={x:0,z:0,gx:0,gz:0,dir:0};pick(type);style=0;
}
function menu(){reset();$('continue').hidden=!stored(0)&&!stored(1);show('menu')}
function brief(){
 const [s,title,body]=stories[level];car.v=car.turn=0;notice=0;
 beep(770,.45);popup('brief',s,title,body,[[level===3?'45 секундийг эхлүүлэх':'Замд гарах',resume]]);save()
}
function start(isFree){
 reset();free=isFree;if(free){resume();save();say('Таксигаар үйлчлэх эсвэл зураг дээр очих газраа сонгоорой',3)}else brief()
}
function resume(){show('play')}
function rescue(){
 if(walker)walker=null;else resetRoad(car);orbit=0;camAngle=car.a;resume();say('Замд буцлаа')
}
function pause(){
 if(mode!=='play')return;
 save();popup('pause','Түр зогссон • '+locationName(),cars[type][0],'W / S — хааз, тоормос ба ухрах. A / D — эргэх. Space — гар тоормос. C — камер солих. M — газрын зураг. F — буух, суух. Алхахдаа Shift дарвал гүйнэ. Чөлөөт аялалд T дарж таксины захиалга аваарай. Газрын зураг дээрх таван газарт явган очвол урамшуулалтай.',[['Үргэлжлүүлэх',resume],['Зургийн горим • P',togglePhoto],[walker?'Машиндаа буцах':'Замд буцах',rescue],['Эхлэл рүү',menu]])
}
function finish(i){
 if(i===1)cash+=50000000;
 try{localStorage.removeItem(slots[0])}catch{}
 beep(i===2?165:880,.55);
 popup('end','Төгсгөл '+['I','II','III'][i]+' • '+money(),...endings[i],[['Дахин тоглох',menu],['Чөлөөт аялал',()=>chooseMode(true)]])
}
function toggleMap(){
 if(mode==='map')resume();
 else if(mode==='play'){
  $('legend').textContent=free?(job?'Такси • '+(job.aboard?'Зорчигчоо буулгана':'Зорчигчоо суулгана'):'Очих газраа товш • Ногоон цэгт явган очих   '+album.length+'/5'):level===3?'Шар — Телевиз   /   Ягаан — Агуулах':'Зорьсон газар • '+byId(level);
  show('map')
 }
}
function changeCamera(){
 if(walker){pitch=0;footCamera=(footCamera+1)%2;say(footCamera?'Холын камер':'Ойрын камер',1);return}
 orbit=0;style=(style+1)%3;say(['Арын камер','Өндөр камер','Капотын камер'][style],1.3)
}
$('start').onclick=()=>chooseMode(false);$('free').onclick=()=>chooseMode(true);
$('prev').onclick=()=>pick(type-1);$('next').onclick=()=>pick(type+1);
$('map').onclick=toggleMap;$('closemap').onclick=resume;
$('pause').onclick=pause;$('camera').onclick=changeCamera;
const controls={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'};
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 const k=controls[e.code]||e.code;
 if(mode==='play'&&['KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft','ShiftRight'].includes(k)){e.preventDefault();keys.add(k);return}
 if(e.repeat)return;
 if(mode==='menu'&&(k==='KeyA'||k==='KeyD'))pick(type+(k==='KeyA'?-1:1));
 if(k==='KeyP'||k==='Escape'&&mode==='photo'){togglePhoto();return}
 if(k==='KeyF')toggleWalk();
 if(k==='KeyT')taxi();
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
 if(time>=saveAt)save();
 if(walker)stride(walker,car,keys,dt);
 const hit=!walker&&drive(car,type,keys,dt);
 if(hit&&stun<=0){beep(80);stun=1;if(Math.abs(car.v)<3)say('Гацсан бол замд буцах товчийг ашиглаарай.')}
 const model=models[type];
 for(let wheel of model.userData.wheels)wheel.rotation.x-=dt*car.v/.355;
 if(sound.ctx&&sound.enabled){
  sound.motor.frequency.setTargetAtTime(43+(Math.abs(car.v)%12)*5.3,sound.ctx.currentTime,.06);
  sound.gain.gain.setTargetAtTime(walker?0:.023+Math.abs(car.v)*.0015,sound.ctx.currentTime,.12)
 }
 for(const v of traffic){
  const len=(v.hor?spanX:spanZ)+40;
  const offset=v.line+(v.hor?1:-1)*v.sign*6.3;
  // Follow traffic in the same lane and yield to the player crossing it.
  let limit=v.speed;
  function follow(pos,buffer){
   const d=(pos-v.pos)*v.sign;
   if(d>0&&d<buffer+11)limit=Math.min(limit,Math.max(0,(d-buffer)*1.7))
  }
  if(Math.abs((v.hor?car.z:car.x)-offset)<2)follow(v.hor?car.x:car.z,5.5);
  if(walker&&Math.abs((v.hor?walker.z:walker.x)-offset)<1.75)follow(v.hor?walker.x:walker.z,4.3);
  for(const other of traffic)if(other!==v&&other.hor===v.hor&&other.line===v.line&&other.sign===v.sign)follow(other.pos,5.6);
  v.pos=(v.pos+v.sign*dt*limit+20+len)%len-20;
  const x=v.hor?v.pos:offset,z=v.hor?offset:v.pos;
  if(stun<=0&&Math.abs(car.v)>2&&Math.hypot(x-car.x,z-car.z)<2.74){
   car.v*=type===2?.7:.39;stun=1.25;beep(98);say('Мөргөлдлөө',1)
  }
 }
 if(free){explore();return}
 if(level>=2&&!walker)chase(dt);
 for(let i of targets()){
  const [x,z]=stops[i];
  if(Math.hypot(hero().x-x*D,hero().z-z*D)>12)continue;
  if(level===3){finish(i-3);return}
  level++;cash+=15000;stun=2;
  if(level===2){cop.x=cop.gx=car.x>spanX/2?nearest(car.x)-D:nearest(car.x)+D;cop.z=cop.gz=nearest(car.z)}
  brief();return
 }
}
function paintMap(big){
 const focus=hero();
 const canvas=$(big?'bigmap':'mini'),g=canvas.getContext('2d');
 if(big){canvas.width=canvas.clientWidth*2;canvas.height=canvas.clientHeight*2}
 const w=canvas.width,h=canvas.height,s=big?Math.min((w-112)/spanX,(h-80)/spanZ):1.12;
 if(big)mapScale=s;
 g.resetTransform();g.clearRect(0,0,w,h);g.translate(w/2,h/2);g.scale(s,s);
 if(big)g.translate(-spanX/2,-spanZ/2);else{g.rotate(-focus.a);g.translate(-focus.x,-focus.z)}
 const stroke=(pts,col,width)=>{
  g.strokeStyle=col;g.lineWidth=width;g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.stroke()
 };
 function dot(x,z,r,color){g.fillStyle=color;g.beginPath();g.arc(x,z,r,0,2*pi);g.fill()}
 for(let i=0;i<7;i++)stroke([[i*D,0],[i*D,spanZ]],'#405274',big?9:15);
 for(let j=0;j<5;j++)stroke([[0,j*D],[spanX,j*D]],'#405274',big?9:15);
 for(let id of targets()){
  let color=id===4?pink:gold;
  stroke(route(focus,stops[id]),color,5/s);
  dot(stops[id][0]*D,stops[id][1]*D,11/s,color)
 }
 if(free&&!job)sights.forEach(([u,v],n)=>{
  if(!album.includes(n)){dot(u*D,v*D,10/s,mint);dot(u*D,v*D,5/s,'#193e50')}
 });
 if(walker){
  dot(car.x,car.z,12/s,'#49a3ff');dot(car.x,car.z,6/s,'white')
 }
 if(big){
  g.textAlign='center';g.font='bold '+(w<1250?21:27)/s+'px Arial';
  names.forEach((row,j)=>row.forEach((name,i)=>{
   if((w<1300||h<590)&&!targets().includes(stops.findIndex(([x,z])=>x===i&&z===j))&&name!==locationName()&&!(free&&!job&&sights.some(([u,v])=>i===u&&j===v)))return;
   g.fillStyle='#f2f6ff';g.fillText(name,clamp(i*D,30/s,spanX-30/s),j*D+36/s,Math.min(D*.96,Math.max(144/s,D*.91)))
  }))
 }
 if(level>=2)dot(cop.x,cop.z,10/s,t%1<.5?'#ff5676':'#4ebaff');
 g.translate(focus.x,focus.z);g.rotate(focus.a);g.scale(1/s,1/s);
 g.beginPath();g.moveTo(0,-20);g.lineTo(15,17);g.lineTo(0,11);g.lineTo(-15,17);g.closePath();
 g.fillStyle=mint;g.strokeStyle='#041224';g.lineWidth=4;g.fill();g.stroke()
}
function label(el,str){if(el.textContent!==str)el.textContent=str}
function hud(){
 const focus=hero(),ids=targets(),onFoot=!!walker;
 $('hud').classList.toggle('foot',onFoot);
 $('job').hidden=!free||onFoot;
 $('run').hidden=!onFoot;
 label($('leave').lastElementChild,onFoot?'Суух':'Буух');
 label($('job').lastElementChild,job?'Цуцлах':'Такси');
 label($('chapter'),free?(job?'Такси • '+job.fare.toLocaleString('en-US')+' ₮':'Чөлөөт аялал'):level===3?'Үлдсэн хугацаа • '+Math.ceil(left)+' сек':'Даалгавар 0'+(level+1)+' / 04');
 const objective=job?(job.aboard?'Буулгах':'Суулгах')+' • '+byId(5):waypoint?'Очих газар • '+byId(5):locationName();
 label($('goal'),free?objective:stories[level][3]);
 label($('money'),money());label($('location'),locationName());
 label($('gear'),onFoot?'ТЭМҮҮЛЭН • '+Math.round(gap(walker,car))+' м':(car.v<-.1?'R':car.v>.1?'D':'N')+'   /   '+(level>=2?'МӨРДӨЛТ':cars[type][0]));
 label($('speed'),String(Math.round(Math.abs(car.v)*3.6)));
 $('meter').firstElementChild.style.width=(Math.abs(car.v)/speeds[type]*100)+'%';
 $('message').hidden=notice<=0;$('help').hidden=!onFoot&&time>11;
 if($('help').dataset.foot!==String(onFoot)){
  $('help').dataset.foot=onFoot;
  $('help').innerHTML=onFoot?'<kbd>W S</kbd> Алхах <kbd>A D</kbd> Эргэх <kbd>Shift</kbd> Гүйх <kbd>R</kbd> Машиндаа буцах':'<kbd>WASD</kbd> Жолоо <kbd>Space</kbd> Гар тоормос <kbd>R</kbd> Замд буцах'
 }
 label($('distance'),!ids.length?'04:'+String(Math.floor(time/30)%60).padStart(2,'0')+'  •  Такси '+trips+'   /   Аялал '+album.length+'/5':ids.map(i=>{
  let points=route(focus,stops[i]),dist=0;
  for(let j=1;j<points.length;j++)dist+=Math.hypot(points[j][0]-points[j-1][0],points[j][1]-points[j-1][1]);
  if(job&&dist<=10)return onFoot?'Машиндаа сууна уу':'Энд зогсоорой';
  return (level===3?byId(i)+' ':'')+Math.round(dist)+' м'
 }).join('   /   '));
 const findCar=onFoot&&!ids.length&&gap(walker,car)>3.65;
 $('guide').hidden=!findCar&&ids.length!==1;
 if(!$('guide').hidden){
  const [x,z]=findCar?[car.x,car.z]:route(focus,stops[ids[0]])[1],a=delta(Math.atan2(x-focus.x,focus.z-z)-focus.a);
  $('guide').style.left=50+Math.sin(a)*27+'%';$('guide').style.top=39-Math.cos(a)*15+'%';
  $('guide').firstElementChild.style.transform='rotate('+a+'rad)';
  $('guide').firstElementChild.style.background=findCar?'#64baff':gold
 }
 paintMap(false)
}
function render(dt){
 const {x,z,a}=car,menuMode=mode==='menu',narrow=innerWidth/innerHeight<.85;
 const model=models[type];model.position.set(x,0,z);model.rotation.order='YXZ';const pitchTarget=car.braking?.028:keys.has('KeyW')&&car.v>0?-.013:0;
 model.rotation.x+=(pitchTarget-model.rotation.x)*(1-Math.exp(-dt*9));
 model.rotation.y=-a;model.rotation.z=clamp(car.v*car.turn*.002,-.054,.054);
 model.visible=!!walker||style!==2||menuMode||mode==='photo';
 model.userData.taxi.visible=!!job;
 for(let wheel of model.userData.wheels)if(wheel.position.z<0){wheel.rotation.order='YXZ';wheel.rotation.y=-car.turn*.38}
 character(walker,dt,t);
 passersBy(hero().x,hero().z,t,job&&!job.aboard?job.origin:null);
 if(!drag&&orbitWait<=0)orbit*=Math.exp(-dt*4);
 orbitWait-=dt;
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
  group.visible=mode!=='photo'&&targets().includes(i);
  if(i===5&&group.visible)group.position.set(stops[i][0]*D,.04,stops[i][1]*D);badge.rotation.y=t*2;badge.position.y=5+Math.sin(t*3)*.42
 });
 camera.clearViewOffset();
 if(mode==='photo'){
  const focus=hero(),radius=walker?4.15:Math.max(7.1,4.92/camera.aspect),dist=radius*Math.cos(photoTilt),y=ground(focus.x,focus.z)+.96;
  camera.position.set(focus.x-Math.sin(photoYaw)*dist,y+radius*Math.sin(photoTilt),focus.z+Math.cos(photoYaw)*dist);
  camera.lookAt(focus.x,y,focus.z)
 }else if(menuMode){
  const dist=narrow?Math.max(8,4.7*innerHeight/innerWidth):6.85;
  const angle=.68+Math.sin(t*.22)*.2;
  camera.position.set(x-dist*Math.cos(angle),1.68+.21*Math.sin(t*.41),z+dist*Math.sin(angle));
  camera.lookAt(x,.83,z);
  camera.setViewOffset(innerWidth,innerHeight,narrow?0:-innerWidth*.218,narrow?innerHeight*.085:0,innerWidth,innerHeight)
 }else if(walker){
  const w=walker,si=Math.sin(w.a),co=Math.cos(w.a);
  let dist=footCamera?6.3:3.65;
  const height=ground(w.x,w.z);
  for(let j=1;j<=dist;j+=.25){
   const u=w.x-si*j,v=w.z+co*j;
   if(Math.min(Math.abs(u-nearest(u)),Math.abs(v-nearest(v)))>12&&!(u>3*D+12&&u<4*D-12&&v>D+46&&v<2*D-12)){dist=Math.max(.65,j-.3);break}
  }
  const nearAuto=gap({x:w.x-si*dist,z:w.z+co*dist},car)<3;
  camera.position.set(w.x-si*dist,height+(footCamera?3.9:2.08)+(nearAuto?.83:0),w.z+co*dist);
  camera.lookAt(w.x+si*2,height+1.04+Math.tan(pitch)*(dist+2),w.z-co*2)
 }else{
  camAngle+=delta(a-camAngle)*(1-Math.exp(-dt*8));
  const b=style===2?a:camAngle+orbit,dist=style===2?-1.12:style===1?10:narrow?8:7;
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
  if(mode==='photo')render(0);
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
