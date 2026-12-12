import {streets,point,currentRoad,clamp,hazards} from './city.js';

export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function project(road,x,z){
 const r=streets[road],d=r.axis==='west'?-x:-z,p=point(road,d);
 return {road,d,lane:r.axis==='west'?p.z-z:x-p.x,distance:Math.abs(r.axis==='west'?p.z-z:x-p.x),p};
}
export function nearest(x,z,previous,yaw=0){
 let best;
 for(const [road,r] of Object.entries(streets)){
  const p=project(road,x,z);
  if(p.d<r.min-7||p.d>r.max+7)continue;
  const aligned=1-Math.abs(Math.cos(yaw-p.p.yaw));
  const score=p.distance+aligned*3+(road===previous?-.45:0);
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
const local=(p,o)=>({
 x:(p.x-o.x)*Math.cos(o.yaw)-(p.z-o.z)*Math.sin(o.yaw),
 z:(p.x-o.x)*Math.sin(o.yaw)+(p.z-o.z)*Math.cos(o.yaw)
});
const world=(p,x,z)=>({x:p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),z:p.z-x*Math.sin(p.yaw)+z*Math.cos(p.yaw)});
export function obstacles(t){
 const p=t.car||point(currentRoad(t),t.d,t.lane);
 const list=(t.nearby||[]).filter(o=>Math.hypot(o.x-p.x,o.z-p.z)<22);
 if(currentRoad(t)==='harbor')for(const h of hazards)if(Math.abs(h.d-t.d)<25){
  const q=point('harbor',h.d,h.side*2.54);
  list.push({...q,yaw:0,w:.99,l:2.15,id:'hazard'});
 }
 return list;
}
function overlaps(a,b){
 // Separating axes for two oriented vehicle footprints, including bumpers.
 const aw=1.09,al=2.42,bw=b.w||1.12,bl=b.l||2.44,d=angle(b.yaw-a.yaw);
 const q=local(b,a),cs=Math.abs(Math.cos(d)),sn=Math.abs(Math.sin(d));
 if(Math.abs(q.x)>=aw+bw*cs+bl*sn||Math.abs(q.z)>=al+bw*sn+bl*cs)return false;
 const v=local(a,b);
 return Math.abs(v.x)<bw+aw*cs+al*sn&&Math.abs(v.z)<bl+aw*sn+al*cs;
}
export function clearCar(p,list=[]){
 // Sample each long side too, so the car cannot cut over an inside curb.
 for(const x of [-1.09,0,1.09])for(const z of [-2.42,0,2.42]){
  const q=world(p,x,z);if(!paved(q.x,q.z))return false;
 }
 return !list.some(o=>overlaps(p,o));
}
export function ensureCar(t){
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
  const next={...car,x:car.x-Math.sin(a)*step,z:car.z-Math.cos(a)*step,yaw:angle(yaw)};
  if(!clearCar(next,list)){t.speed=0;t.bump=.35;break}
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
 const blocked=q=>!paved(q.x,q.z)||list.some(o=>{
  const a=local(q,o);return Math.abs(a.x)<(o.w||1.12)&&Math.abs(a.z)<(o.l||2.44);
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
