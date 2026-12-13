import * as T from './three.js';
import {scene,camera,renderer,draw,resize,glow,setupReal,weather,climate,pi} from './city.js?v=5';
import {readCity,streets,near,indoors,drive,delta,dist,clamp,angle} from './graph.js';
import {build,update} from './district.js';
import {concept,loadDetails} from './detail.js';
import {fitFace,character,passersBy,exitPoint,stride} from './citizens.js';
import {player} from './cars.js?v=5';
import {prepareMap,paintMap,routeFrom,mapAt,places} from './gps.js';
import {initTraffic,traffic,fleet} from './traffic.js';
import {profiles} from './physics.js?v=1';
const $=id=>document.getElementById(id),keys=new Set();
const specs=[['UB • GT','Спорт купе',52,3.8],['Prius 30','Хотын хэтчбек',34,9.4],['Mark II','Спорт седан',45,5.7],['Land Cruiser 300','Жийп',40,7.3]];
const paints=['#c71d25','#ecede9','#243042','#197a9c','#ed951b','#127961','#8562c8'];
const skies=['Өдөр','Нар мандах үе','Цастай шөнө'];
const cameras=['Арын камер','Өндөр камер','Урд камер'];
const format=n=>Math.round(n).toLocaleString('en-US')+' ₮';
const distance=n=>n>999?(n/1000).toFixed(1)+' км':Math.round(n)+' м';
const nameAt=p=>near(p.x,p.z)?.s.name||closest(p)[0].label+' орчим';
const hero=()=>walker||car;
const separation=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const closest=p=>[...places()].sort((a,b)=>separation(p,a)-separation(p,b));
let type=0,paint=0,mode='menu',walker=null,job=null,car,models,style=0,cash=35000,trips=0,visited=[];
let yaw=0,drag,orbit=0,tilt=0,orbitWait=0,styleFoot=0,t=0,notice=0,help=0,quality=1,prev=0,frames=0,slow=0;
let target=null,nav=null,saveTime=0,saved,routeTime=0,contact=0,tip='',first=true;
const susp={p:0,pv:0,r:0,rv:0};let fovExtra=0,camLag=0,shake=0;
const storage='ub5.central';
function readSave(){
 try{
  const s=JSON.parse(localStorage.getItem(storage));
  if(!s||!specs[s.type]||!paints[s.paint]||!Number.isFinite(s.x+s.z+s.a+s.cash+s.trips)||!Array.isArray(s.visited))return;
  if(!near(s.x,s.z)||near(s.x,s.z).d>12)return;
  return s
 }catch{}
}
function save(){
 if(!car||mode==='menu')return;
 saved={x:car.x,z:car.z,a:car.a,type,paint,cash,trips,visited,climate,pin:target&&!job?[target.x,target.z,target.label]:null,
  ride:job?[job.dest.label,job.reward,job.aboard,job.rider,target.x,target.z]:null};
 try{localStorage.setItem(storage,JSON.stringify(saved))}catch{}
}
function say(s,d=2.9){
 $('message').textContent=s;notice=d;$('message').hidden=false
}
function clearKeys(){
 drag=null;keys.clear();document.querySelectorAll('#pad button').forEach(b=>b.classList.remove('active'))
}
function navigate(){
 nav=routeFrom(hero(),target);
 if(mode==='map')paintMap($('bigmap'),hero(),car,target,nav,fleet,true)
}
function show(to){
 mode=to;clearKeys();
 for(let [id,s] of Object.entries({menu:'menu',atlas:'map',hud:'play',panel:'pause',photo:'photo'}))$(id).hidden=to!==s;
 if(to==='map'){
  $('clear').hidden=!target||!!job;
  $('legend').textContent=job?'Таксины чиглэл · '+target.label:'Нэр эсвэл зам дээр дарж очих газраа сонгоно уу';
  navigate()
 }
 if(to==='play'){navigate();hud()}
 if(sound.gain)sound.gain.gain.value=0
}
function setPaint(n){
 paint=n;models[type].userData.body.color.set(paints[n]);
 Array.from($('paints').children).forEach((el,i)=>{el.classList.toggle('picked',i===n);el.setAttribute('aria-pressed',i===n)})
}
function choose(n){
 type=(n+models.length)%models.length;
 models.forEach((m,i)=>m.visible=i===type);
 $('model').textContent=specs[type][0];$('spec').textContent=specs[type][1]+'  /  '+Math.round(3.6*specs[type][2])+' км/ц  ·  0–100: '+specs[type][3]+' с';
 setPaint(paint)
}
function position(n,a=n.yaw,side=0){
 return {x:n.x+Math.cos(a)*side,z:n.z+Math.sin(a)*side,a,turn:0,v:0,braking:false}
}
function menu(){
 save();walker=job=target=nav=null;orbit=tilt=style=notice=0;t=0;
 const n=near(-148,29,true);car=position(n,n.yaw,1.76);yaw=car.a;
 weather(0);choose(type);first=true;show('menu');
 $('continue').hidden=!saved;
 if(saved)$('continue').textContent='Үргэлжлүүлэх · '+specs[saved.type][0]
}
function start(resume=false){
 if(resume&&saved){
  const s=saved;choose(s.type);setPaint(s.paint);
  car=position(s,s.a);weather(s.climate);yaw=car.a;first=true;
  if(Array.isArray(s.ride)){
   const [label,reward,aboard,rider,x,z]=s.ride,dest=places().find(o=>o.label===label);
   if(dest&&Number.isFinite(x+z+reward)&&Array.isArray(rider)){
    job={dest,reward,aboard,rider};
    target=aboard?dest:{...near(x,z,true),label:'Зорчигчоо ав'}
   }
  }
  if(s.pin)target={...near(s.pin[0],s.pin[1],true),label:s.pin[2]}
 }
 first=true;help=10;show('play');save();
 if(job)say('Таксины аялал · '+target.label);
 else say(innerWidth<900?'Газрын зураг дээр очих цэгээ сонгоорой':'M · Газрын зураг дээр очих цэгээ сонгоорой',4)
}
function recover(){
 if(walker){walker=null;say('Машиндаа суулаа')}
 else{
  const n=near(car.x,car.z,true,true);
  let a=n.yaw;
  if(!n.s.one&&Math.cos(car.a-a)<0)a+=pi;
  car=position(n,a);say('Замд буцлаа')
 }
 for(let b of fleet)if(separation(b,car)<10){b.g.visible=false;b.x=Infinity}
 yaw=car.a;orbit=tilt=0;navigate()
}
function toggleFoot(){
 if(!walker){
  if(Math.abs(car.v)>2.1)return say('Зогсоод машинаасаа бууна уу');
  if(job)return say('Таксины аяллаа эхлээд дуусгана уу');
  walker=exitPoint(car);
  if(!walker)return say('Арай зайтай газар зогсоорой');
  car.v=car.turn=0;say(innerWidth<900?'Гүйх товчийг дарж хурдаа нэмээрэй':'Shift · Гүйх   /   F · Машиндаа суух')
 }else{
  if(separation(walker,car)>4.6)return say('Машин '+distance(separation(walker,car))+' зайд байна. R дарж буцна уу.');
  walker=null
 }
 orbit=tilt=0;yaw=hero().a;navigate();hud()
}
function taxi(){
 if(walker)return say('Машиндаа суугаарай');
 if(job){target=job=null;navigate();hud();save();say('Дуудлагыг цуцаллаа');return}
 const ahead=near(car.x+Math.sin(car.a)*55,car.z-Math.cos(car.a)*55,true,true);
 const s=ahead.s,sign=Math.cos(car.a-s.yaw)<0?-1:1;
 const rider=[ahead.x-sign*s.dz*(s.w+.9),ahead.z+sign*s.dx*(s.w+.9)];
 const options=closest(ahead).filter(p=>separation(p,ahead)>155&&separation(p,ahead)<2800);
 const dest=options[trips%Math.min(options.length,6)]||places()[1];
 job={rider,dest,aboard:false,reward:3500+Math.round(separation(ahead,dest)*.033)*100};
 target={...ahead,label:'Зорчигчоо ав'};navigate();hud();save();say('Шар тэмдэг дээр зогсоорой');
 beep(770)
}
function arrived(dt){
 routeTime-=dt;
 if(routeTime<=0){navigate();routeTime=.18}
 if(!target||separation(hero(),target)>12)return;
 if(job){
  if(Math.abs(car.v)>2){tip='Зогсоорой';return}
  if(!job.aboard){
   job.aboard=true;target=job.dest;say('Зорчигч суулаа · '+target.label+' хүрнэ',3.5);beep(590);navigate();save();return
  }
  trips++;cash+=job.reward;say('Аялал амжилттай · +'+format(job.reward))
 }else say('Очих газартаа ирлээ · '+target.label);
 job=null;target=null;navigate();beep(960);save()
}
function collect(){
 const place=closest(hero())[0];
 if(separation(hero(),place)<25&&!visited.includes(place.label)){
  visited.push(place.label);cash+=2000;save();
  say(place.label+'  ·  '+visited.length+'/11  ·  +2,000 ₮');beep(800)
 }
}
function toggleMap(){if(mode==='play')show('map');else if(mode==='map')show('play')}
$('bigmap').onclick=e=>{
 if(job){$('legend').textContent='Таксины дуудлага идэвхтэй байна. T дарж цуцалж болно.';return}
 target=mapAt(e,$('bigmap'));if(!target)return;
 show('play');say('Чиглэл · '+target.label);save()
};
$('clear').onclick=()=>{target=null;show('play');save()};
function changeSky(){
 weather((climate+1)%3);say(skies[climate]);save()
}
function changeCamera(){
 if(walker){styleFoot=1-styleFoot;say(styleFoot?'Холын камер':'Ойрын камер')}
 else {style=(style+1)%3;say(cameras[style])}
 orbit=tilt=0;yaw=hero().a
}
function photo(){
 orbit=0;tilt=0;
 if(mode==='photo')show('play');
 else if(mode==='play'||mode==='pause')show('photo')
}
function pause(){
 if(mode!=='play')return;
 save();show('pause');
 $('speaker').textContent='УБ 04:00   /   '+skies[climate];
 $('heading').textContent='Түр завсарлага';
 $('body').textContent='Таксины аялал '+trips+'   •   Үзсэн газар '+visited.length+'/11\nM · Газрын зураг    L · Цаг агаар    C · Камер\nF · Суух, буух    T · Такси    R · Замд буцах';
 $('buttons').replaceChildren();
 for(let [title,fn] of [['Үргэлжлүүлэх',()=>show('play')],['Зураг авах',photo],['Замд буцах',()=>{recover();show('play')}],['Гарааш руу буцах',menu]]){
  let b=document.createElement('button');b.textContent=title;b.onclick=fn;if(!$('buttons').children.length)b.className='primary';$('buttons').append(b)
 }
}
const sound={enabled:false};
function beep(freq,duration=.15){
 if(!sound.enabled)return;
 let ctx=sound.ctx,osc=ctx.createOscillator(),gain=ctx.createGain();
 osc.frequency.value=freq;gain.gain.value=.075;gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);
 osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+duration)
}
function thud(level){
 if(!sound.enabled)return;
 const ctx=sound.ctx,src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
 src.buffer=sound.noise;f.type='lowpass';f.frequency.value=260;
 g.gain.value=Math.min(.5,.08+level*.02);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.45);
 src.connect(f);f.connect(g);g.connect(ctx.destination);src.start();src.stop(ctx.currentTime+.5)
}
// Engine: harmonics at the firing frequency through a throttle-opened filter,
// plus tyre squeal and wind built from filtered noise.
$('audio').onclick=()=>{
 if(!sound.ctx){
  if(!window.AudioContext)return say('Браузер дуу дэмжихгүй байна.');
  const ctx=sound.ctx=new AudioContext(),master=sound.gain=ctx.createGain();
  master.gain.value=0;master.connect(ctx.destination);
  const tone=sound.tone=ctx.createBiquadFilter();tone.type='lowpass';tone.Q.value=4;tone.connect(master);
  sound.osc=[['sawtooth',1,.55],['sawtooth',.5,.7],['square',2,.12],['triangle',.25,.6]].map(([type,mul,level])=>{
   const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;g.gain.value=level;o.connect(g);g.connect(tone);o.start();return [o,mul]
  });
  const n=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=n.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  sound.noise=n;
  const bed=(type,freq,q)=>{
   const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
   src.buffer=n;src.loop=true;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.value=0;
   src.connect(f);f.connect(g);g.connect(ctx.destination);src.start();return g
  };
  sound.tyre=bed('bandpass',1150,6);sound.wind=bed('lowpass',420,.7)
 }
 sound.ctx.resume();sound.enabled=!sound.enabled;
 $('waves').setAttribute('d',sound.enabled?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6');
 $('audio').setAttribute('aria-label',sound.enabled?'Дуу унтраах':'Дуу асаах');beep(660)
};
function audio(){
 if(!sound.gain)return;
 const now=sound.ctx.currentTime,v=Math.abs(car.v),p=profiles[type],rpm=car.rpm||p.idle;
 const on=sound.enabled&&!walker&&mode==='play',fire=rpm/60*p.cyl/2,load=car.throttle||0;
 for(const [o,mul] of sound.osc)o.frequency.setTargetAtTime(fire*mul,now,.03);
 sound.tone.frequency.setTargetAtTime(240+load*1500+rpm/p.redline*1100,now,.05);
 const dip=car.shiftT>0?.45:1;
 sound.gain.gain.setTargetAtTime(on?(.022+load*.03+rpm/p.redline*.018)*dip:0,now,.04);
 sound.tyre.gain.setTargetAtTime(on&&v>4?(car.skid||0)*.09:0,now,.06);
 sound.wind.gain.setTargetAtTime(on?Math.min(.07,(v/45)**2*.07):0,now,.2)
}
$('snap').onclick=()=>{
 render(0);
 const canvas=document.createElement('canvas'),src=renderer.domElement;
 canvas.width=src.width;canvas.height=src.height;
 let g=canvas.getContext('2d'),size=Math.max(16,Math.min(src.width,src.height)/26);
 g.drawImage(src,0,0);g.shadowColor='#021229';g.shadowBlur=7;
 g.font=size+'px Exo, Arial';g.fillStyle='#ffd262';g.fillText('УБ 04:00',size,src.height-size*2);
 g.fillStyle='#fff';g.font='bold '+size*.55+'px Arial';g.fillText(nameAt(hero()),size,src.height-size*1.19);
 g.font=size*.42+'px Arial';g.fillText('© OpenStreetMap contributors  •  Car Concept © 2024 Darmstadt Graphics Group GmbH, CC BY 4.0',size,src.height-size*.45,src.width-size*2);
 canvas.toBlob(blob=>{
  if(!blob)return;
  let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='UB-0400-'+Date.now()+'.jpg';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'image/jpeg',.94)
};
function bind(){
 paints.forEach((c,i)=>{
  let b=document.createElement('button');b.style.background=c;b.onclick=()=>setPaint(i);
  b.setAttribute('aria-label',['Улаан','Цагаан','Хөх хар','Цэнхэр','Шар','Ногоон','Нил ягаан'][i]);$('paints').append(b)
 });
 $('start').onclick=()=>start();$('continue').onclick=()=>start(true);
 $('free').onclick=()=>location.href='night.html?v=5';
 $('prev').onclick=()=>choose(type-1);$('next').onclick=()=>choose(type+1);
 $('radar').onclick=$('closemap').onclick=$('map').onclick=toggleMap;
 $('pause').onclick=pause;$('camera').onclick=changeCamera;$('sky').onclick=changeSky;
 $('job').onclick=taxi;$('leave').onclick=toggleFoot;$('photoBack').onclick=photo;
 const controls={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'};
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const k=controls[e.code]||e.code;
  if(mode==='play'&&['KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft','ShiftRight'].includes(k)){e.preventDefault();keys.add(k);return}
  if(e.repeat)return;
  if(mode==='menu'&&(k==='KeyA'||k==='KeyD'))choose(type+(k==='KeyA'?-1:1));
  if(k==='Escape'){
   if(['pause','map'].includes(mode))show('play');else if(mode==='photo')photo();else pause();return
  }
  if(k==='KeyM')toggleMap();
  if(k==='KeyP')photo();
  if(mode==='play')({KeyC:changeCamera,KeyL:changeSky,KeyT:taxi,KeyF:toggleFoot,KeyR:recover})[k]?.()
 });
 addEventListener('keyup',e=>keys.delete(controls[e.code]||e.code));
 for(let b of document.querySelectorAll('[data-k]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.k);b.classList.add('active')};
  b.onpointercancel=b.onlostpointercapture=b.onpointerup=()=>{keys.delete(b.dataset.k);b.classList.remove('active')};
  b.oncontextmenu=e=>e.preventDefault()
 }
 $('view').onpointerdown=e=>{
  if(mode!=='play'&&mode!=='photo')return;
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};$('view').setPointerCapture(e.pointerId)
 };
 $('view').onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const change=(drag.x-e.clientX)*5/innerWidth,vertical=(drag.y-e.clientY)*1.45/innerHeight;
  if(walker&&mode==='play')walker.a+=change;else orbit+=change;
  tilt=clamp(tilt+vertical,-.22,1.05);
  orbitWait=1.75;drag.x=e.clientX;drag.y=e.clientY
 };
 $('view').onlostpointercapture=()=>{drag=null};
 addEventListener('resize',()=>{resize(quality);if(mode==='map')navigate()});
 addEventListener('pagehide',save);addEventListener('blur',()=>{clearKeys();pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
}
function label(id,text){if($(id).textContent!==text)$(id).textContent=text}
function hud(){
 const p=hero(),s=Math.round(Math.abs(p.v)*3.6),street=nameAt(p),place=closest(p)[0];
 label('chapter',job?'Такси · '+format(job.reward):target?'Чиглэл':'Чөлөөт аялал');
 label('goal',target?target.label:street);
 label('distance',tip||(nav?distance(nav.meters)+'  •  '+(job&&!job.aboard?'Зорчигч':'Зам дагуу'):skies[climate]+'  •  '+visited.length+'/11 газар'));
 label('location',place.label);
 label('speed',String(s));const pr=profiles[type],gear=car.v<-.01?'R':!s&&!keys.has('KeyW')?'P':pr.gears?String(car.gear||1):'D';
 label('gear',walker?'Машин · '+distance(separation(p,car)):gear+'  /  '+specs[type][0].toUpperCase());
 label('money',format(cash));const rev=clamp((car.rpm||0)/pr.redline,0,1);$('meter').firstElementChild.style.width=(rev*100)+'%';$('meter').classList.toggle('red',rev>.9);
 $('run').hidden=!walker;$('hb').hidden=!!walker;$('job').hidden=!!walker;
 $('leave').lastElementChild.textContent=walker?'Суух':'Буух';$('job').lastElementChild.textContent=job?'Цуцлах':'Такси';
 $('hud').classList.toggle('foot',!!walker);
 $('help').hidden=help<=0||!!walker;$('message').hidden=notice<=0;
 let dir=nav?.bearing;
 if(dir==null&&walker&&separation(p,car)>5)dir=angle([p.x,p.z],[car.x,car.z]);
 $('guide').hidden=dir==null;
 if(dir!=null)$('guide').firstElementChild.style.transform='rotate('+delta(dir-yaw-orbit)+'rad)';
 paintMap($('mini'),p,car,target,nav,fleet)
}
function tick(dt){
 t+=dt;notice-=dt;help-=dt;saveTime-=dt;contact-=dt;tip='';
 if(keys.size)help-=dt*2;
 let p=hero();traffic(p,car,t,dt,first);first=false;
 let left=dt;
 while(left>0){
  let step=Math.min(1/90,left);left-=step;
  if(walker)stride(walker,car,keys,step);
  else{
   const x=car.x,z=car.z;drive(car,keys,step,profiles[type]);
   for(const b of fleet){
    if(!b.g.visible||Math.abs(b.x-car.x)>5||Math.abs(b.z-car.z)>5)continue;
    let u=b.x-car.x,v=b.z-car.z,s=Math.sin(car.a),c=Math.cos(car.a);
    if(Math.abs(u*s-v*c)<4.28&&Math.abs(u*c+v*s)<1.95&&u*u+v*v<(b.x-x)**2+(b.z-z)**2){
     car.x=x;car.z=z;
     if(contact<=0&&Math.abs(car.v)>5){beep(94,.21);contact=1;car.hit=Math.abs(car.v)}
     car.slip=0;
     if(Math.abs(car.v)>3)car.v*=-.24;
     else {car.v=0;if(Math.abs(car.turn)>.2)car.a+=step*car.turn*(keys.has('KeyS')?-1:1)}
     break
    }
   }
  }
 }
 if(!walker&&car.hit>5)thud(car.hit);
 yaw+=delta(p.a-yaw)*(1-Math.exp(-dt*(walker?23:9)));
 if(!drag&&(orbitWait-=dt)<=0){orbit*=Math.exp(-dt*4);tilt*=Math.exp(-dt*4)}
 arrived(dt);collect();if(saveTime<=0){saveTime=5;save()}
 audio();hud()
}
const marker=new T.Group();
function makeMarker(){
 scene.add(marker);
 const mat=new T.MeshBasicMaterial({color:0xffce56,transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide});
 const ring=new T.Mesh(new T.RingGeometry(2.63,2.92,48),mat);ring.rotation.x=-pi/2;marker.add(ring);
 let pin=new T.Mesh(new T.OctahedronGeometry(.43),mat);pin.scale.y=1.7;pin.position.y=2.45;marker.add(pin);
 glow(marker,0,2.4,0,3.2,0xffae00,.81)
}
function render(dt){
 const p=hero(),{x,z}=p,g=models[type],showroom=mode==='menu',portrait=innerWidth/innerHeight<.85;
 update(x,z);
 if(first){traffic(p,car,t,0,true);first=false}
 if(showroom)for(let b of fleet)b.g.visible=Number.isFinite(b.x)&&separation(b,car)>10;
 g.position.set(car.x,0,car.z);g.rotation.order='YXZ';
 // Spring-damped body: squats under power, dives under braking, leans in corners.
 const sdt=Math.min(dt,1/30),speed=Math.abs(car.v);
 const pitchTo=showroom?0:clamp(-(car.ax||0)*.0032,-.05,.055),rollTo=showroom?0:clamp((car.ay||0)*.0036,-.065,.065);
 susp.pv+=(95*(pitchTo-susp.p)-10*susp.pv)*sdt;susp.p+=susp.pv*sdt;
 susp.rv+=(80*(rollTo-susp.r)-9*susp.rv)*sdt;susp.r+=susp.rv*sdt;
 g.rotation.y=-(car.a+(car.slip||0)*Math.sign(car.v||1));g.rotation.z=susp.r;g.rotation.x=susp.p;
 g.position.y=Math.abs(susp.p)*.4+(speed>3&&!showroom?Math.sin(t*23+car.x)*.004*Math.min(1,speed/20):0);
 g.visible=style!==2||showroom||!!walker||mode==='photo';
 g.userData.taxi.visible=!!job;
 for(let f of g.userData.flares)f.material.opacity=car.braking?.99:climate===2?.7:.38;
 for(let w of g.userData.wheels){
  w.rotation.order='YXZ';w.rotation.x-=dt*car.v/.373;
  if(w.position.z<0)w.rotation.y=-car.turn*.6/(1+speed*.045)+(car.slip||0)*.8
 }
 character(walker,dt,t);passersBy(x,z,t,job&&!job.aboard?job.rider:null);
 marker.visible=!!target&&mode!=='photo';
 if(marker.visible){marker.position.set(target.x,.045,target.z);marker.children[1].position.y=2.4+Math.sin(t*3)*.22;marker.rotation.y=t}
 let a=yaw+orbit,d=walker?styleFoot?5.1:3.45:style===1?10.2:7.22;
 let h=walker?styleFoot?3:2:style===1?5.5:2.59,look=walker?1.04:1.09,lead=walker?1.8:7;
 if(showroom){
  a=car.a-.88+Math.sin(t*.21)*.162;
  d=portrait?Math.max(6.65,4.37/camera.aspect):Math.max(5.48,8.76/camera.aspect);
  h=type===3?1.66:1.32;look=type===3?.94:.72;lead=0;
  if(portrait)look-=d*.126
 }else if(mode==='photo'){
  a=p.a+orbit;d=walker?2.85:5.6;h=walker?1.51:1.39;look=walker?.98:.72;lead=0
 }else if(!walker&&style===2){
  a=car.a;d=-1.6;h=[1.12,1.33,1.26,1.72][type];lead=14;look=.82
 }
 // Chase camera: pulls back and widens with speed, lags under acceleration, shakes on impact.
 const chase=!showroom&&mode!=='photo'&&!walker&&style!==2;
 if(car.hit){shake=Math.max(shake,Math.min(.35,car.hit*.025));car.hit=0}
 shake*=Math.exp(-sdt*5);
 camLag+=((chase?clamp((car.ax||0)*.07,-.55,.8):0)-camLag)*(1-Math.exp(-sdt*3));
 fovExtra+=((chase?clamp((speed-8)*.3,0,14):0)-fovExtra)*(1-Math.exp(-sdt*2.5));
 if(chase){d+=speed*.04+camLag;h+=-speed*.008;lead+=speed*.15}
 if(!showroom){h=Math.max(.36,h+Math.sin(tilt)*d);d*=Math.cos(tilt)}
 if(d>0&&!showroom)for(let q=.44;q<=d;q+=.42)if(indoors(x-q*Math.sin(a),z+q*Math.cos(a))){d=q-.33;break}
 const jitter=chase?shake+clamp((speed-24)*.0012,0,.025):0;
 camera.position.set(x-d*Math.sin(a)+(Math.random()-.5)*jitter,h+(Math.random()-.5)*jitter,z+d*Math.cos(a)+(Math.random()-.5)*jitter);
 camera.lookAt(x+lead*Math.sin(a),look,z-lead*Math.cos(a));
 const fov=(innerWidth/innerHeight<.85?69:56)+fovExtra;
 if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
 if(showroom&&!portrait)camera.rotateY(Math.atan(.182*camera.aspect));
 draw(car,dt)
}
function frame(ms){
 let lapse=prev?(ms-prev)*.001:0,dt=clamp(lapse,0,.1);prev=ms;
 if(!document.hidden){
  if(mode==='play')tick(dt);
  if(mode==='menu'){t+=dt;traffic(car,car,t,dt,first);first=false}
  if(mode==='play'||mode==='menu'||mode==='photo')render(mode==='photo'?0:dt);
  if(lapse>.045)slow++;
  if(++frames>=45){
   if(slow>31&&quality>.62){quality-=.15;resize(quality)}
   slow=frames=0
  }
 }
 requestAnimationFrame(frame)
}
await Promise.all([readCity(),setupReal(),loadDetails(),document.fonts.load('18px Exo')]);
build();fitFace();prepareMap();initTraffic();makeMarker();
models=[concept(scene.environment),player(0),player(1),player(2)];scene.add(models[0]);
bind();saved=readSave();if(saved){cash=saved.cash;trips=saved.trips;visited=saved.visited}
resize(quality);menu();render(0);$('loading').hidden=true;requestAnimationFrame(frame);
