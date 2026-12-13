import {data,points,streets,near,pins,dist,path,angle,clamp} from './graph.js';
const gold='#ffcf57',aqua='#64ffdf';
const map=document.createElement('canvas'),width=4630,height=2780;
let targets=[],view,route=[],last='';
export function prepareMap(){
 map.width=3704;map.height=2224;
 let g=map.getContext('2d');g.scale(.8,.8);g.translate(2750,1120);
 g.fillStyle='#101c32';g.fillRect(-2750,-1120,width,height);
 function poly(b,i,color){
  g.fillStyle=color;g.beginPath();for(;i<b.length;i+=2)g.lineTo(b[i],b[i+1]);g.closePath();g.fill()
 }
 for(let b of data.parks)poly(b,1,['#123636','#354453','#1a4567'][b[0]]);
 for(let b of data.buildings)poly(b,2,'#20324b');
 g.lineCap='round';
 for(let main of [0,1]){
  g.strokeStyle=main?'#849cb8':'#455a78';g.lineWidth=main?9:5;g.beginPath();
  for(let s of streets)if(s.main===main){g.moveTo(...s.a);g.lineTo(...s.b)}
  g.stroke()
 }
 targets=pins.map(([label,x,z])=>({...near(x,z,true),label}))
}
export function places(){return targets}
export function routeFrom(p,target){
 if(!target){last='';route=[];return}
 const n=near(p.x,p.z)||near(p.x,p.z,true);
 const key=n.s.id+'-'+target.s.id+'-'+target.q;
 if(last!==key){
  const s=n.s,goal=target.s;
  let result,best=Infinity;
  for(const u of [s.i,s.j])for(const v of [goal.i,goal.j]){
   const ids=path(u,v),ps=ids.map(i=>points[i]);
   let cost=0;
   for(let i=1;i<ps.length;i++)cost+=dist(ps[i-1],ps[i]);
   let a=u===s.i?n.q:s.length-n.q,b=v===goal.i?target.q:goal.length-target.q;
   cost+=a*(u===s.i&&s.one?12:1)+b*(v===goal.j&&goal.one?12:1);
   if(cost<best){result=ps;best=cost}
  }
  route=s===goal?[]:result;last=key
 }
 const start=[p.x,p.z],end=[target.x,target.z],full=[...route,end];
 while(full.length>1&&dist(start,full[0])<9)full.shift();
 let meters=dist(start,full[0]);
 for(let i=1;i<full.length;i++)meters+=dist(full[i-1],full[i]);
 return {meters,bearing:angle(start,full[0]),direct:dist(start,end),line:[start,...full]}
}
export function mapAt(e,canvas){
 if(!view)return;
 const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,z=e.clientY-r.top;
 for(const [left,top,w,h,pin] of view.hit)if(x>=left&&x<left+w&&z>=top&&z<top+h)return pin;
 let u=x/view.k-2750,v=z/view.k-1120;
 const n=near(u,v,true);return {...n,label:n.s.name||'Сонгосон цэг'}
}
export function paintMap(canvas,p,car,target,nav,cars,big=false){
 const w=big?canvas.clientWidth:360,h=big?canvas.clientHeight:360,res=big?Math.min(2,devicePixelRatio):1;
 if(canvas.width!==w*res||canvas.height!==h*res){canvas.width=w*res;canvas.height=h*res}
 let g=canvas.getContext('2d');g.setTransform(res,0,0,res,0,0);
 const k=big?w/width:1.31;
 g.fillStyle='#0b172a';g.fillRect(0,0,w,h);
 g.save();
 if(big){g.translate(2750*k,1120*k);view={k,hit:[]}}
 else {g.translate(w*.5,h*.5);g.rotate(-p.a);g.translate(-p.x*k,-p.z*k)}
 g.scale(k,k);g.drawImage(map,-2750,-1120,width,height);
 function dot(x,z,r,color,stroke=1.8){
  g.fillStyle=color;g.beginPath();g.arc(x,z,r/k,0,Math.PI*2);g.fill();
  if(stroke){g.lineWidth=stroke/k;g.strokeStyle='#0a0f1f';g.stroke()}
 }
 if(!big)for(const c of cars)if(c.g.visible)dot(c.x,c.z,3.4,'#ecf4ff',0);
 if(nav){
  g.lineCap='round';g.lineJoin='round';g.beginPath();
  for(let pt of nav.line)g.lineTo(...pt);
  for(let [col,thick] of [['#021421',big?6:12],[gold,big?3.3:7]]){
   g.strokeStyle=col;g.lineWidth=thick/k;g.stroke()
  }
  dot(target.x,target.z,big?7:12,gold)
 }
 if(p!==car)dot(car.x,car.z,big?6:10,'#ffffff');
 if(big){
  const boxes=[];
  for(let pin of targets){
   let {label,x,z}=pin;
   dot(x,z,4.5,pin===target?gold:'#c4e6fd');
   let u=(x+2750)*k,v=(z+1120)*k;
   g.save();g.setTransform(res,0,0,res,0,0);
   g.font='bold '+(w<680?11:13)+'px Arial';g.textBaseline='middle';
   let bw=g.measureText(label).width+12,l=clamp(u-bw/2,3,w-bw-3),top;
   for(let d of [-29,7,-53,31,-77,55]){
    let y=v+d;if(y<1||y>h-22)continue;
    if(!boxes.some(b=>l<b[0]+b[2]+3&&l+bw>b[0]-3&&y<b[1]+23&&y+23>b[1])){top=y;break}
   }
   view.hit.push([u-8,v-8,16,16,pin]);
   if(top!==undefined){
    g.strokeStyle='#b3c9dc88';g.beginPath();g.moveTo(u,v);g.lineTo(u,top+10);g.stroke();
    boxes.push([l,top,bw]);view.hit.push([l,top,bw,21,pin]);
    g.fillStyle='#071124ea';g.fillRect(l,top,bw,21);
    g.fillStyle=pin===target?gold:'#edfcff';g.fillText(label,l+6,top+11)
   }
   g.restore()
  }
 }
 g.translate(p.x,p.z);g.rotate(p.a);let size=(big?11:22)/k;
 g.scale(size,size);g.fillStyle=aqua;g.strokeStyle='#000b16';g.lineWidth=.21;
 g.beginPath();g.moveTo(0,-1.2);g.lineTo(.8,1);g.lineTo(0,.59);g.lineTo(-.8,1);g.closePath();g.fill();g.stroke();g.restore();
 if(!big){
  g.font='bold 22px Arial';g.textAlign='center';g.fillStyle='#fff';g.fillText('N',180-152*Math.sin(p.a),187-152*Math.cos(p.a))
 }
}
