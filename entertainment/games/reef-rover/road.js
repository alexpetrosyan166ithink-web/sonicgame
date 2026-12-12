// Distances run north along Coast Road. Keep the car, curbs, landmarks,
// navigation and the two walkable parking areas in one coordinate system.
export const length=132;
export const market=59;
export const atMarket=t=>t.mode==='foot'&&t.d===market;
export const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
export function roadX(d){
 const angle=Math.PI*clamp(d/length,0,1);
 return 7*Math.sin(angle)*Math.sin(2*angle);
}
export const slope=d=>(roadX(d+.1)-roadX(d-.1))*5;
const arc=[0];
for(let d=1;d<=length;d++)arc.push(arc[d-1]+Math.hypot(1,roadX(d)-roadX(d-1)));
export function navigation(t){
 const d=clamp(t.d,0,length),i=Math.floor(d);
 const travelled=arc[i]+(d-i)*((arc[i+1]??arc[i])-arc[i]);
 const bend=(slope(d+17*t.dir)-slope(d))*t.dir;
 const distance=t.shopStop?Math.abs(arc[market]-travelled):t.dir>0?arc[length]-travelled:travelled;
 return {distance:Math.ceil(distance),turn:distance<18?'Arriving':Math.abs(bend)<.15?'Straight':bend>0?'Bear right':'Bear left',
  destination:t.shopStop?'Coral Market':t.dir>0?'Marina · Your sub':'Island House',progress:travelled/arc[length]};
}

export const atPier=t=>t.d===length;
export const driverSide=t=>atPier(t)?1:-1;
export const vehicleX=t=>roadX(t.d)+t.lane;
export const carDoor=t=>vehicleX(t)+driverSide(t)*1.82;
export const nearCar=t=>t.mode==='foot'&&Math.abs(t.x-vehicleX(t))<2.65&&Math.abs(t.z)<2.06;
export const nearSub=t=>t.mode==='foot'&&atPier(t)&&t.x>16.6&&Math.abs(t.z)<1.91;
export const nearHouse=t=>t.mode==='foot'&&t.d===0&&t.x< -6.15&&Math.abs(t.z)<1.88;
export const nearMarket=t=>atMarket(t)&&t.x-roadX(market)< -6.15&&Math.abs(t.z)<1.88;
export const subX=21.62;

function park(t,d){
 t.mode='foot';t.d=d;t.speed=0;t.steer=0;t.walk=null;
 if(d!==market)t.dir=atPier(t)?-1:1;
 t.x=carDoor(t);t.z=.15;t.shopStop=false;
}
export function startTrip(pier=false,plan=null){
 const t={lane:1.52,plan};
 park(t,pier?length:0);
 t.returning=pier;t.shopStop=!!plan?.market;
 if(pier)t.x=18.1;
 return t;
}
export function sitInCar(t,hours){
 if(!nearCar(t)||(hours>=19&&t.d===0))return false;
 if(!atMarket(t))t.dir=atPier(t)?-1:1;
 if(hours>=19){t.dir=-1;t.shopStop=false}
 t.mode='drive';t.walk=null;t.speed=0;t.steer=0;
 return true;
}
export function turnCar(t,hours){
 if(t.mode!=='drive'||hours>=19)return;
 t.dir=-t.dir;t.shopStop=false;t.speed=t.steer=0;
}
export function shopStop(t){
 if(atMarket(t)||t.mode==='board')return;
 t.shopStop=!t.shopStop;
 if(t.shopStop){
  t.dir=t.d>market?-1:1;t.speed=t.steer=0;
 }
}
export function drive(t,dt,steer,gas,hours){
 if(t.mode!=='drive')return;
 if(hours>=19){t.dir=-1;t.shopStop=false;gas=Math.max(0,gas)}
 const previous=t.d;
 const target=gas>0?gas*17:gas*6;
 if(!target||t.speed*target<0)t.speed=0;
 if(target)t.speed+=clamp(target-t.speed,-dt*14,dt*14);
 t.steer=steer;
 const step=t.speed*dt;
 t.d=clamp(t.d+step*t.dir/Math.hypot(1,slope(t.d)),0,length);
 // The steering assist follows bends while the driver controls the lane.
 t.lane=clamp(t.lane+steer*step*t.dir*.42,-3.13,3.13);
 if(t.shopStop&&(t.d-market)*(previous-market)<=0){
  park(t,market);return 'market';
 }
 if(t.d===0||t.d===length){
  if(previous!==t.d||step||hours>=19&&t.d===0){
   park(t,t.d);t.returning=!atPier(t);
   return atPier(t)?'marina':'house';
  }
 }
}
export function clearFoot(t,x,z){
 const pier=atPier(t);
 const local=x-roadX(t.d);
 if(local< -7.75||local>(pier?18.52:7.62)||Math.abs(z)>(local>9?2.12:3.6))return false;
 return Math.abs(x-vehicleX(t))>=1.23||Math.abs(z)>=2.63;
}
export function walkTo(t,goal){
 if(t.mode!=='foot')return;
 const dest=goal==='car'?carDoor(t):atPier(t)?18.05:roadX(t.d)-7.4;
 const cross=(dest-vehicleX(t))*(t.x-vehicleX(t))<0;
 const path=[];
 if(cross||Math.abs(t.x-vehicleX(t))<1.23){
  const z=t.z<0?-3.11:3.11;
  // First step away from the parked car, then cross behind its bumper.
  if(t.x>8)path.push([8,0]);
  path.push([Math.min(t.x,8),z],[clamp(dest,-7,8),z]);
 }
 if(dest>9)path.push([8,0]);
 path.push([dest,0]);t.walk={goal,path};
}
export function walk(t,dt,mx,mz){
 if(t.mode!=='foot')return;
 if(mx||mz)t.walk=null;
 const dest=t.walk?.path[0];
 const step=dt*5.72;
 if(dest){
  const dx=dest[0]-t.x,dz=dest[1]-t.z,n=Math.max(step,Math.hypot(dx,dz),.00001);
  mx=dx/n;mz=dz/n;
 }
 const dx=mx*step,dz=mz*step;
 for(let i=0,n=Math.ceil(step/.14);i<n;i++){
  if(clearFoot(t,t.x+dx/n,t.z))t.x+=dx/n;
  if(clearFoot(t,t.x,t.z+dz/n))t.z+=dz/n;
 }
 if(dest&&Math.hypot(dest[0]-t.x,dest[1]-t.z)<.01){
  t.walk.path.shift();
  if(!t.walk.path.length){const goal=t.walk.goal;t.walk=null;return goal}
 }
}

export function convoy(t,i,crew,riding){
 const traveling=crew.includes(i)&&!riding.includes(i);
 const driving=traveling&&t.mode==='drive';
 const gap=7*(i+1);
 if(traveling&&atMarket(t))return {d:market+t.dir*gap,lane:-6.4,dir:t.dir,driving:false};
 if(!driving){
  const pier=traveling&&atPier(t);
  return {d:pier?length-gap:gap,lane:-6.4,dir:pier?-1:1,driving:false};
 }
 const remain=t.dir>0?length-t.d:t.d;
 const d=t.d+t.dir*gap*clamp(remain/14-1,-1,1);
 const move=clamp(Math.min((length-remain)/12,(remain-28)/17),0,1);
 return {d,lane:-6.4+move*move*(3-2*move)*(6.4+t.dir*1.72),dir:t.dir,driving:true};
}
