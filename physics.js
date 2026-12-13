// Drivetrain and tyre model. Speeds are metres per second, accelerations m/s².
// Each car has a torque curve, a gearbox and a grip limit, so it pulls hard in
// low gears, runs out of breath near the top, and slides if asked for too much.
const curve=r=>.62+.9*r-.75*r*r;
export const profiles=[
 {name:'UB • GT',top:52,power:15.2,grip:15.5,redline:7800,idle:950,gears:7,shift:.11,cyl:6},
 {name:'Prius 30',top:34,power:5.9,grip:12.5,redline:5200,idle:1000,gears:0,shift:0,cyl:4},
 {name:'Mark II',top:45,power:10,grip:14,redline:7000,idle:850,gears:5,shift:.28,cyl:6},
 {name:'Land Cruiser 300',top:40,power:9.5,grip:11.5,redline:5600,idle:750,gears:6,shift:.3,cyl:8}
];
// Top speed of each gear: low gears are short, high gears long.
const gearTop=(p,g)=>p.top*Math.pow(g/p.gears,.72);
// Aero drag is set so the car settles exactly at its top speed in its top gear.
for(const p of profiles){
 const ratio=p.gears?Math.pow(1/p.gears,.72):1/1.95;
 p.drag=(p.power*curve(.97)*Math.pow(ratio,.62)-.35)/(p.top*p.top)
}
export function reset(c){
 c.gear=1;c.rpm=0;c.shiftT=0;c.throttle=0;c.slip=0;c.skid=0;c.ax=0;c.ay=0
}
export function power(c,keys,dt,p){
 if(c.gear==null)reset(c);
 const gas=keys.has('KeyW'),back=keys.has('KeyS'),hand=keys.has('Space');
 const v=c.v,s=Math.abs(v);
 c.throttle+=((gas?1:0)-c.throttle)*(1-Math.exp(-dt*(gas?7:12)));
 let a=0;
 // Gearbox: rpm follows wheel speed within the current gear.
 let r;
 if(!p.gears){ // CVT holds the engine near its torque peak.
  r=Math.min(1,.28+.5*c.throttle+.32*s/p.top)
 }else{
  if(c.shiftT>0)c.shiftT-=dt;
  r=v>0?s/gearTop(p,c.gear):0;
  if(c.shiftT<=0&&v>.5){
   if(r>.94&&c.gear<p.gears){c.gear++;c.shiftT=p.shift;c.shifted=1}
   else if(c.gear>1&&s<gearTop(p,c.gear-1)*(c.throttle>.6?.82:.55)){c.gear--;c.shiftT=p.shift*.6;c.shifted=-1}
  }
  if(v<=.5&&!gas)c.gear=1;
  r=Math.max(p.idle/p.redline,v>0?s/gearTop(p,c.gear):0)
 }
 if(v<0)r=Math.max(p.idle/p.redline,s/8*.6);
 const rpm=Math.min(p.redline*1.02,Math.max(p.idle,r*p.redline));
 c.rpm+=(rpm-c.rpm)*(1-Math.exp(-dt*14));
 if(gas&&v>=-.3){
  const ratio=p.gears?gearTop(p,1)/gearTop(p,c.gear):1/(.55+1.4*s/p.top);
  let drive=c.shiftT>0?0:p.power*curve(Math.min(r,1))*Math.pow(ratio,.62)*c.throttle;
  if(r>=1&&p.gears&&c.gear===p.gears)drive*=.2; // limiter in top gear
  a+=Math.min(drive,p.grip*.72)
 }
 if(back){
  if(v>.4)a-=8+2.5*Math.min(1,s/20); // service brake
  else a-=3.6 // reverse
 }else if(gas&&v<-.3)a+=11;
 if(hand)a-=s>1?(c.slip?5.5:9):0;
 // Rolling resistance, aero drag and engine braking.
 const resist=.35+p.drag*v*v+(gas?0:.55+.012*s);
 a-=Math.sign(v)*Math.min(resist,s/dt);
 c.v=v+a*dt;
 if(Math.sign(c.v)!==Math.sign(v)&&v!==0&&!(back&&v<=.4)&&!(gas&&v<0))c.v=0;
 c.v=Math.max(-8,Math.min(p.top*1.02,c.v));
 c.ax+=(a-c.ax)*(1-Math.exp(-dt*6));
 c.braking=back&&v>.4||hand&&s>1||gas&&v<-.3;
 return a
}
// Yaw response limited by tyre grip; the handbrake lets the rear step out.
export function steer(c,keys,dt,p){
 const want=+keys.has('KeyD')-keys.has('KeyA'),hand=keys.has('Space');
 const s=Math.abs(c.v);
 c.turn+=(want-c.turn)*(1-Math.exp(-dt*(s>20?6:10)));
 const lock=.6/(1+s*.045);
 let yaw=c.turn*s/2.7*Math.tan(lock);
 let limit=p.grip/Math.max(s,1);
 if(hand&&s>7)limit*=1.9;
 let scrub=0;
 if(Math.abs(yaw)>limit){scrub=Math.abs(yaw)/limit-1;yaw=Math.sign(yaw)*limit}
 yaw*=Math.min(1,s*.35);
 c.a+=yaw*Math.sign(c.v)*dt;
 // Understeer bleeds speed; a drift bleeds more and swings the body sideways.
 if(scrub>0&&s>8)c.v-=Math.sign(c.v)*Math.min(scrub,1.5)*3.2*dt;
 const target=hand&&s>7&&want?want*Math.min(.62,.25+s*.012):0;
 c.slip+=(target-c.slip)*(1-Math.exp(-dt*(target?2.6:hand?1:2.2)));
 if(Math.abs(c.slip)<.002)c.slip=0;
 c.skid=Math.min(1,Math.abs(c.slip)*2.4+(scrub>0&&s>9?Math.min(scrub,1)*.7:0)+(c.braking&&s>12&&keys.has('KeyS')?.25:0));
 c.ay+=(yaw*s-c.ay)*(1-Math.exp(-dt*6));
 return want
}
