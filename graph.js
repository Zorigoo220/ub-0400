export const clamp=(x,l,r)=>Math.max(l,Math.min(r,x));
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const angle=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1]);
export const pins=[
 ['Сүхбаатарын талбай',38,-90],['Блю Скай',126,56],['Улсын их дэлгүүр',-802,0],['Гандан',-1659,-561],['Төмөр замын буудал',-2469,945],['Бөхийн өргөө',1364,-95],['Чойжин ламын сүм',200,220],['Тэнгис',-928,-643],['Төв шуудан',-104,-24],['МУИС',252,-610],['Шангри-Ла',340,422]
];
export let data,points,streets,links;
const spatial=new Map(),structures=new Map();
const key=(x,z)=>Math.floor(x/64)+Math.floor(z/64)*1000;
function index(map,x,z,u,v,thing){
 for(let i=Math.floor(x/64);i<=Math.floor(u/64);i++)for(let j=Math.floor(z/64);j<=Math.floor(v/64);j++){
  let k=i+j*1000;if(!map.has(k))map.set(k,[]);map.get(k).push(thing)
 }
}
export async function readCity(){
 let r=await fetch('ub.bin');
 const stream=r.body.pipeThrough(new DecompressionStream('gzip'));
 data=await new Response(stream).json();
 points=data.points;links=points.map(()=>[]);
 streets=data.edges.map(([i,j,w,n,one,lanes,main],id)=>{
  let a=points[i],b=points[j],length=dist(a,b),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  let seg={a,b,i,j,w,n,name:data.names[n],one,lanes,main,id,dx,dz,length,yaw:Math.atan2(dx,-dz)};
  links[i].push({to:j,s:seg,reverse:false});
  links[j].push({to:i,s:seg,reverse:!!one});
  index(spatial,Math.min(a[0],b[0])-28,Math.min(a[1],b[1])-28,Math.max(a[0],b[0])+28,Math.max(a[1],b[1])+28,seg);
  return seg
 });
 for(const b of data.buildings){
  let x=1e5,z=1e5,u=-1e5,v=-1e5;
  for(let i=2;i<b.length;i+=2){x=Math.min(x,b[i]);z=Math.min(z,b[i+1]);u=Math.max(u,b[i]);v=Math.max(v,b[i+1])}
  index(structures,x,z,u,v,b)
 }
}
export function indoors(x,z){
 for(let b of structures.get(key(x,z))||[]){
  let within=false;
  for(let i=2,j=b.length-2;i<b.length;j=i,i+=2){
   if((b[i+1]>z)!==(b[j+1]>z)&&x<(b[j]-b[i])*(z-b[i+1])/(b[j+1]-b[i+1])+b[i])within=!within
  }
  if(within)return true
 }
 return false
}
export function near(x,z,all=false,prefer=false){
 let best=null,cost=Infinity;
 for(const s of all?streets:spatial.get(key(x,z))||[]){
  const q=clamp((x-s.a[0])*s.dx+(z-s.a[1])*s.dz,0,s.length);
  const u=s.a[0]+q*s.dx,v=s.a[1]+q*s.dz,d=Math.hypot(x-u,z-v);
  const score=d-(prefer?s.w:.05*s.w);
  if(score<cost){cost=score;best={s,q,x:u,z:v,d,yaw:s.yaw,id:q*2<s.length?s.i:s.j}}
 }
 return best
}
// A* over the shared OSM junctions. The game allows two-way detours on disconnected one-way stubs.
export function path(from,to){
 if(from===to)return [from];
 const dest=points[to],cost=new Float64Array(points.length).fill(Infinity),prev=new Int32Array(points.length).fill(-1);
 const heap=[];
 function push(id,f){
  let i=heap.length;
  while(i>0){
   let j=(i-1)>>1;
   if(heap[j][1]<=f)break;
   heap[i]=heap[j];i=j
  }
  heap[i]=[id,f]
 }
 function pop(){
  const first=heap[0],end=heap.pop();
  if(heap.length){
   let i=0;
   for(;;){
    let j=i*2+1;if(j>=heap.length)break;
    if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;
    if(heap[j][1]>=end[1])break;
    heap[i]=heap[j];i=j
   }
   heap[i]=end
  }
  return first[0]
 }
 const seen=new Uint8Array(points.length);
 cost[from]=0;push(from,0);
 while(heap.length){
  const cur=pop();if(seen[cur])continue;seen[cur]=1;
  if(cur===to)break;
  for(const {to:j,s,reverse} of links[cur]){
   const next=cost[cur]+s.length*(reverse?19:s.main?1:1.12);
   if(next>=cost[j])continue;
   cost[j]=next;prev[j]=cur;push(j,next+dist(points[j],dest))
  }
 }
 const route=[];
 for(let i=to;i!==-1;i=prev[i])route.push(i);
 return route.reverse()
}
export function drive(c,keys,dt,top){
 const throttle=keys.has('KeyW'),reverse=keys.has('KeyS'),brake=keys.has('Space');
 const steering=+keys.has('KeyD')-keys.has('KeyA'),n=near(c.x,c.z,false,true);
 c.turn+=(steering-c.turn)*(1-Math.exp(-dt*12));
 c.braking=brake||reverse&&c.v>0||throttle&&c.v<0;
 const force=throttle?top*.32:reverse?-7:0;
 if(!force||brake||c.braking)c.v=Math.sign(c.v)*Math.max(0,Math.abs(c.v)-dt*(brake?28:c.braking?22:2+.084*Math.abs(c.v)));
 else c.v=clamp(c.v+dt*force,-10,top);
 if(Math.abs(c.turn)>.47&&c.v>14)c.v-=dt*35;
 const v=Math.abs(c.v);
 c.a+=c.turn*dt*Math.sign(c.v)*Math.min(1,v*.23)*(brake?2.7:2.05-.015*v);
 if(n&&!steering&&v>1){
  let e=delta(n.yaw-c.a);if(Math.abs(e)>Math.PI/2)e=delta(e+Math.PI);
  if(Math.abs(e)<.32)c.a+=e*(1-Math.exp(-5.8*dt))
 }
 const x=c.x+Math.sin(c.a)*c.v*dt,z=c.z-Math.cos(c.a)*c.v*dt;
 const next=near(x,z,false,true);
 if(next&&next.d<next.s.w-.65){c.x=x;c.z=z;return}
 if(!next||!n){c.v=0;return}
 const dot=Math.cos(c.a-next.yaw);
 if(Math.abs(dot)>.48&&next.q>.01&&next.q<next.s.length-.01){
  c.a=next.yaw+(dot<0?Math.PI:0);
  c.x=next.x+(x-next.x)*(next.s.w-.84)/next.d;c.z=next.z+(z-next.z)*(next.s.w-.84)/next.d;
  c.turn=0;c.v*=.75
 }else c.v*=-.13
}
