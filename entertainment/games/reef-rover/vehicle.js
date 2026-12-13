import {streets,point,currentRoad,clamp,hazards,junctions} from './city.js';
import {onLand,landDistance,sceneryAt} from './city-ground.js';

export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function project(road,x,z){
 const r=streets[road],d=r.axis==='west'?-x:-z,p=point(road,d);
 return {road,d,lane:r.axis==='west'?p.z-z:x-p.x,distance:Math.abs(r.axis==='west'?p.z-z:x-p.x),p};
}
export function nearest(x,z,previous,yaw=0){
 let best;
 for(const [road,r] of Object.entries(streets)){
  const p=project(road,x,z);
  const aligned=1-Math.abs(Math.cos(yaw-p.p.yaw));
  const beyond=Math.max(r.min-p.d,0,p.d-r.max);
  const score=Math.hypot(p.distance,beyond)+aligned*3+(road===previous?-.45:0);
  if(!best||score<best.score)best={...p,score};
 }
 return best;
}
export function paved(x,z){
 // The three house bays and their driveway join Coast Road.
 if(x>=-8.65&&x<=5&&z>=-9.2&&z<=9.2)return true;
 for(const [road,r] of Object.entries(streets)){
  const p=project(road,x,z);
  if(p.d>=r.min-4.8&&p.d<=r.max+4.8&&p.distance<=4.98)return true;
 }
 return false;
}
const world=(p,x,z)=>({x:p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),z:p.z-x*Math.sin(p.yaw)+z*Math.cos(p.yaw)});
export function obstacles(t){
 const p=t.car||point(currentRoad(t),t.d,t.lane);
 const reach=6+Math.abs(t.speed||0)*.18;
 const list=[...(t.nearby||[]).filter(o=>Math.hypot(o.x-p.x,o.z-p.z)<22),...sceneryAt(p,reach)];
 if(currentRoad(t)==='harbor')for(const h of hazards)if(Math.abs(h.d-t.d)<25){
  const q=point('harbor',h.d,h.side*2.54);
  list.push({...q,yaw:0,w:.99,l:2.15,id:'hazard'});
 }
 return list;
}
const footprintCache=new WeakMap();
function footprint(p,w=1.09,l=2.42){
 w=p.w||w;l=p.l||l;const yaw=p.yaw||0,old=footprintCache.get(p);
 if(old&&old.yaw===yaw&&old.w===w&&old.l===l)return old;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const value={yaw,w,l,c,s,x:w*Math.abs(c)+l*Math.abs(s),z:w*Math.abs(s)+l*Math.abs(c)};
 footprintCache.set(p,value);return value;
}
export function overlapDepth(a,b){
 // Reject distant scenery using cached bounds before the oriented test.
 const u=footprint(a),v=footprint(b,1.12,2.44),dx=b.x-a.x,dz=b.z-a.z;
 if(Math.abs(dx)>=u.x+v.x||Math.abs(dz)>=u.z+v.z)return 0;
 const cs=Math.abs(u.c*v.c+u.s*v.s),sn=Math.abs(u.c*v.s-u.s*v.c);
 return Math.max(0,Math.min(
  u.w+v.w*cs+v.l*sn-Math.abs(dx*u.c-dz*u.s),
  u.l+v.w*sn+v.l*cs-Math.abs(dx*u.s+dz*u.c),
  v.w+u.w*cs+u.l*sn-Math.abs(-dx*v.c+dz*v.s),
  v.l+u.w*sn+u.l*cs-Math.abs(-dx*v.s-dz*v.c)));
}
export function clearCar(p,list=[]){
 // Sidewalks and open ground are drivable; water and solid scenery are not.
 for(const x of [-1.09,0,1.09])for(const z of [-2.42,0,2.42]){
  const q=world(p,x,z);if(!onLand(q.x,q.z))return false;
 }
 return ![...new Set([...list,...sceneryAt(p)])].some(o=>overlapDepth(p,o)>0);
}
function boundaryDepth(p){
 let sum=0;
 for(const x of [-1.09,0,1.09])for(const z of [-2.42,0,2.42]){
  const q=world(p,x,z);if(onLand(q.x,q.z))continue;
  let depth=landDistance(q.x,q.z);
  for(const [road,r] of Object.entries(streets)){
   const v=project(road,q.x,q.z);
   const width=road==='harbor'&&v.d>195?4.98:7.95;
   depth=Math.min(depth,Math.hypot(Math.max(v.distance-width,0),Math.max(r.min-4.8-v.d,0,v.d-r.max-4.8)));
  }
  sum+=depth;
 }
 return sum;
}
export function canAdvance(before,after,list){
 if(clearCar(after,list))return true;
 if(clearCar(before,list))return false;
 const a=boundaryDepth(before),b=boundaryDepth(after);
 if(b>a+.000001)return false;
 let improving=b<a-.000001;
 for(const o of new Set([...list,...sceneryAt(before),...sceneryAt(after)])){
  const old=overlapDepth(before,o),next=overlapDepth(after,o);
  if(next>old+.000001)return false;
  improving||=next<old-.000001;
 }
 // A moving vehicle can escape an existing overlap, never deepen it.
 return improving;
}
export function sweptClear(before,after,others){
 const distance=Math.hypot(after.x-before.x,after.z-before.z);
 const count=Math.max(1,Math.ceil(distance/.25)),turn=angle(after.yaw-before.yaw);
 for(let i=1;i<=count;i++){
  const u=i/count,p={...after,x:before.x+(after.x-before.x)*u,z:before.z+(after.z-before.z)*u,yaw:before.yaw+turn*u};
  for(const o of others)if(overlapDepth(p,o)>overlapDepth(before,o)+.000001)return false;
 }
 return true;
}
export function allObstacles(t){
 return [...(t.nearby||[]),...sceneryAt(ensureCar(t),6),...hazards.map(h=>({...point('harbor',h.d,h.side*2.54),yaw:0,w:.99,l:2.15,id:'hazard'}))];
}
export function safeRoadPose(t,parking=false){
 const car=ensureCar(t),obstacles=allObstacles(t);
 // Leave room to move after recovery, including when traffic surrounds a
 // collision-free car. Parking still uses the precise bumper clearance.
 const list=parking?obstacles:obstacles.map(o=>({...o,w:(o.w||1.12)+.25,l:(o.l||2.44)+2}));
 const roads=Object.keys(streets).sort((a,b)=>project(a,car.x,car.z).distance-project(b,car.x,car.z).distance);
 let best,score=Infinity;
 for(const road of roads){
  const r=streets[road],near=project(road,car.x,car.z);
  const offsets=[0,-4,4,-8,8,-12,12,-20,20,-32,32,-48,48,-80,80];
  for(const offset of offsets){
   const d=clamp(near.d+offset,r.min,r.max);
   if(junctions.some(j=>Math.abs(j.at[road]-d)<11))continue;
   const base=point(road,d),dir=Math.cos(car.yaw-base.yaw)>=0?1:-1;
   const house=road==='coast'&&d===0;
   const lane=parking?(house?-5.88:-3.45):dir*1.75;
   const p={...point(road,d,lane),yaw:parking&&house?-Math.PI/2:base.yaw+(dir<0?Math.PI:0),pitch:(base.pitch||0)*dir||0};
   const cost=Math.hypot(p.x-car.x,p.z-car.z)+(road===currentRoad(t)?0:4);
   if(cost>=score||!clearCar(p,list))continue;
   best={road,d,dir,lane,car:{...p,y:p.y||0}};score=cost;
  }
 }
 return best;
}
export function relocateCar(t){
 const safe=safeRoadPose(t);
 if(!safe)return false;
 Object.assign(t,{street:safe.road,d:safe.d,dir:safe.dir,lane:safe.lane,car:safe.car,
  speed:0,steer:0,wheel:0,bump:0,stuckFor:0,overlapTime:0,escorts:null,trail:[{...safe.car}],sensor:null});
 return true;
}
export function ensureCar(t){
 t.trail??=[];
 if(t.car&&Number.isFinite(t.car.x+t.car.z+t.car.yaw))return t.car;
 const p=point(currentRoad(t),t.d,t.lane);
 t.car={...p,y:p.y||0,yaw:t.parkYaw??(p.yaw+(t.dir<0?Math.PI:0)),pitch:(p.pitch||0)*(t.dir||1)||0};
 t.trail=[];
 return t.car;
}
export function moveCar(t,dt,steer){
 const car=ensureCar(t),list=obstacles(t),speed=t.speed||0;
 t.steer=clamp(steer,-1,1);
 const wheel=-t.steer*.66/(1+(Math.abs(speed)/16)**1.4);
 t.wheel=(t.wheel||0)+(wheel-(t.wheel||0))*Math.min(1,dt*12);
 const steps=Math.max(1,Math.ceil(Math.abs(speed)*dt/.22),Math.ceil(dt/.025));
 const delta=dt/steps;
 let distance=0;
 for(let i=0;i<steps;i++){
  const yaw=car.yaw+speed/2.77*Math.tan(t.wheel)*delta;
  const a=(yaw+car.yaw)*.5,step=speed*delta;
  let next={...car,x:car.x-Math.sin(a)*step,z:car.z-Math.cos(a)*step,yaw:angle(yaw)};
  if(!canAdvance(car,next,list)){
   const straight={...car,x:car.x-Math.sin(car.yaw)*step,z:car.z-Math.cos(car.yaw)*step};
   if(canAdvance(car,straight,list))next=straight;
   else{t.speed=0;t.bump=.35;break}
  }
  Object.assign(car,next);distance+=Math.abs(step);
 }
 const closest=nearest(car.x,car.z,currentRoad(t),car.yaw);
 if(closest){
  t.street=closest.road;t.d=clamp(closest.d,streets[t.street].min,streets[t.street].max);t.lane=closest.lane;
  t.dir=Math.cos(angle(car.yaw-closest.p.yaw))>=0?1:-1;
  car.y=closest.p.y||0;car.pitch=(closest.p.pitch||0)*t.dir||0;
  // Gentle straight-line assistance after releasing the steering wheel.
  // It never chooses an intersection and never rotates a stopped car.
  const aligned=closest.p.yaw+(t.dir<0?Math.PI:0),error=angle(aligned-car.yaw);
  if(!steer&&distance&&Math.abs(error)<.16){
   const next={...car,yaw:car.yaw+error*Math.min(1,dt*2)};
   if(clearCar(next,list))car.yaw=next.yaw;
  }
 }
 if(distance){
  const last=t.trail.at(-1);
  if(!last||Math.hypot(last.x-car.x,last.z-car.z)>.36){
   t.trail.push({...car});if(t.trail.length>130)t.trail.shift();
  }
 }
 return distance;
}
export function sensors(t){
 const p=ensureCar(t),list=obstacles(t);
 const blocked=q=>!onLand(q.x,q.z)||list.some(o=>{
  const f=footprint(o,1.12,2.44),x=q.x-o.x,z=q.z-o.z;
  if(Math.abs(x)>=f.x+.1||Math.abs(z)>=f.z+.1)return false;
  return Math.abs(x*f.c-z*f.s)<f.w+.1&&Math.abs(x*f.s+z*f.c)<f.l+.1;
 });
 const ray=(x,z,dx,dz)=>{
  for(let d=0;d<=5;d+=.2){
   const q=world(p,x+dx*d,z+dz*d);
   if(blocked(q))return Math.round(d*10)/10;
  }
  return 5;
 };
 const front=Math.min(...[-1,0,1].map(x=>ray(x,-2.45,0,-1)));
 const rear=Math.min(...[-1,0,1].map(x=>ray(x,2.45,0,1)));
 const left=Math.min(...[-1.9,0,1.9].map(z=>ray(-1.12,z,-1,0)));
 const right=Math.min(...[-1.9,0,1.9].map(z=>ray(1.12,z,1,0)));
 const travel=Math.abs(t.speed||0)<.2?Math.min(front,rear):t.speed<0?rear:front;
 const close=Math.min(travel,left<.8?left:5,right<.8?right:5);
 return {front,rear,left,right,close,warning:close<3.6};
}
