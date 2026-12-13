import {byId,clamp,coastBend,currentRoad,curve,destinations,point,legSign,limit,nextTurn,placeAt,routeTo,streets,traffic} from './city.js';
import {ensureCar,moveCar,sensors,relocateCar,safeRoadPose,clearCar,allObstacles} from './vehicle.js';
export {clamp};
export const length=132,market=59,subX=21.62;
export const roadX=coastBend;
export const slope=d=>(roadX(d+.1)-roadX(d-.1))*5;
export const atPier=t=>currentRoad(t)==='coast'&&t.d===length;
export const atHouse=t=>currentRoad(t)==='coast'&&t.d===0;
export const atMarket=t=>t.mode==='foot'&&['market','cafe'].includes(placeAt(t)?.kind);
export const driverSide=t=>atPier(t)||atHouse(t)&&t.lane< -4?1:-1;
export const baseX=t=>curve(currentRoad(t),t.d);
export const vehicleX=t=>baseX(t)+t.lane;
export const carDoor=t=>vehicleX(t)+(atHouse(t)?0:driverSide(t)*1.82);
export const carDoorZ=t=>atHouse(t)?1.82:0;
export const nearCar=t=>t.mode==='foot'&&Math.abs(t.x-vehicleX(t))<2.65&&Math.abs(t.z)<2.06;
export const nearSub=t=>t.mode==='foot'&&atPier(t)&&t.x>16.6&&Math.abs(t.z)<1.91;
export const nearDoor=t=>t.mode==='foot'&&t.x-baseX(t)<-6.15&&Math.abs(t.z)<(atHouse(t)?3.35:1.88);
export const nearHouse=t=>atHouse(t)&&nearDoor(t);
export const nearMarket=t=>atMarket(t)&&nearDoor(t);
export const target=t=>t.destination||byId[t.shopStop?'coral':t.dir===-1?'house':'marina'];
export const pedalInput=(axis,accelerator,reverse)=>reverse?-1:axis<0?axis:accelerator?1:axis;
export function navigation(t){
 const goal=target(t),leg=t.route?.[t.leg];
 const turn=nextTurn(t);
 const next=Math.abs((leg?.to??goal.d)-t.d);
 const distance=next+(t.route?.slice(t.leg+1).reduce((n,r)=>n+Math.abs(r.to-r.from),0)||0);
 const back=leg&&t.dir!==legSign(leg);
 return {distance:Math.ceil(distance),turn:back?'Turn around when safe':turn?turn+' in '+Math.ceil(next)+' m':distance<18?'Arriving · Slow down':'Straight',
  destination:goal.name,progress:t.d/length};
}
export function setRoute(t,dest){
 if(!dest||t.mode==='board'||t.mode==='store'||!streets[dest.road])return false;
 const route=routeTo(currentRoad(t),t.d,dest);
 if(!route.length)return false;
 t.route=route;t.leg=0;t.destination=dest;t.navTick=1;
 t.shopStop=dest.id==='coral';t.walk=null;
 return true;
}
function park(t,d){
 t.mode='foot';t.d=d;t.speed=0;t.steer=0;t.walk=null;
 t.car=null;t.trail=[];t.nearby=[];t.sensor=null;t.wheel=0;t.escorts=null;t.stuckFor=0;t.overlapTime=0;
 t.parked=placeAt(t)?.id||'pin';
 if(atHouse(t)||atPier(t))t.dir=atPier(t)?-1:1;
 if(atHouse(t))t.lane=-5.88;
 t.parkYaw=atHouse(t)?-Math.PI/2:null;
 t.x=carDoor(t);t.z=carDoorZ(t)+.15;t.shopStop=false;
 t.destination=null;t.route=null;t.leg=0;t.camera=0;
}
export function canPark(t){
 return t.mode==='drive'&&!t.police;
}
export function parkCar(t){
 if(!canPark(t))return false;
 const venue=destinations.find(p=>p.road===currentRoad(t)&&Math.abs(p.d-t.d)<9);
 let spot;
 if(venue){
  const lane=venue.id==='house'?-5.88:venue.id==='marina'?1.52:-3.45;
  const p=point(venue.road,venue.d,lane);
  p.yaw=venue.id==='house'?-Math.PI/2:p.yaw+(t.dir<0?Math.PI:0);
  if(clearCar(p,allObstacles(t)))spot={road:venue.road,d:venue.d,lane,dir:t.dir};
 }
 spot??=safeRoadPose(t,true);
 if(!spot)return false;
 t.street=spot.road;t.lane=spot.lane;t.dir=spot.dir;
 park(t,spot.d);
 if(atHouse(t)||atPier(t))t.returning=!atPier(t);
 return atHouse(t)?'house':atPier(t)?'marina':atMarket(t)?'market':'city';
}
export function recoverCar(t){
 if(t.mode!=='drive'||!relocateCar(t))return false;
 if(t.destination)setRoute(t,t.destination);
 return true;
}
export function detain(t){
 t.street='civic';t.lane=-3.45;t.dir=1;
 park(t,byId.police.d);t.mode='custody';t.returning=true;
}
export function startTrip(pier=false,plan=null){
 const t={lane:1.52,plan,street:'coast',clock:0,limited:true,dir:1};
 park(t,pier?length:0);
 t.returning=pier;
 if(plan?.market)setRoute(t,byId.coral);
 if(pier)t.x=18.1;
 return t;
}
export function sitInCar(t,hours){
 if(!nearCar(t)||(hours>=19&&atHouse(t)))return false;
 const dest=hours>=19?byId.house:t.destination||byId[t.shopStop?'coral':t.returning?'house':'marina'];
 if(!setRoute(t,dest))setRoute(t,byId[atHouse(t)?'marina':'house']);
 t.mode='drive';t.walk=null;t.speed=0;t.steer=0;ensureCar(t);
 return true;
}
export function turnCar(t,hours){
 if(t.mode!=='drive'||hours>=19)return;
 const endpoint=t.returning?'marina':'house';
 const goal=['marina','house'].includes(t.destination?.id)?byId[t.destination.id==='marina'?'house':'marina']:byId[endpoint];
 setRoute(t,goal);
 t.speed=t.steer=0;
}
export function shopStop(t){
 if(atMarket(t)||t.mode==='board')return;
 if(t.shopStop&&t.mode==='foot'){t.destination=null;t.route=null;t.shopStop=false;return}
 setRoute(t,t.shopStop?byId[t.returning?'house':'marina']:byId.coral);
}
export function drive(t,dt,steer,gas,hours,brake=false){
 if(t.mode!=='drive')return;
 dt=clamp(dt,0,.18);
 if(!t.route?.length)setRoute(t,target(t));
 if(hours>=19){
  if(atHouse(t)){park(t,0);return 'house'}
  if(t.destination?.id!=='house')setRoute(t,byId.house);
 }
 const road=currentRoad(t);
 const previous=t.d,top=t.limited===false?200:limit(road,t.d);
 // Strong steering naturally slows the car for a corner. Straight roads
 // retain the full selected speed, including the 200 mph ridge road.
 const corner=Math.abs(steer)>.22?7.1/Math.abs(steer):Infinity;
 const goal=t.destination,arrival=goal?.road===road&&Math.abs(goal.d-t.d)<12&&Math.abs(t.lane)<4.8&&!t.police;
 const desired=brake?0:gas>0?gas*Math.min(top*.44704,corner,arrival?4:Infinity):gas*6;
 if(!desired||t.speed*desired<0)t.speed=0;
 if(desired)t.speed+=clamp(desired-t.speed,-dt*38,dt*14);
 // Match the posted city limit on re-entry when the limiter is on.
 if(t.limited!==false)t.speed=Math.min(t.speed,top*.44704);
 t.bump=Math.max(0,(t.bump||0)-dt);
 const moved=moveCar(t,dt,steer);
 t.stuckFor=gas&&!brake&&moved<.002?(t.stuckFor||0)+dt:0;
 t.overlapTime=clearCar(t.car,allObstacles(t))?0:(t.overlapTime||0)+dt;
 if((t.stuckFor>2.2||t.overlapTime>1.3)&&recoverCar(t))return 'recovered';
 traffic(t,dt,currentRoad(t)===road?previous:t.d,t.speed);
 t.sensor=sensors(t);
 t.navTick=(t.navTick||0)-dt;
 if(goal&&(road!==currentRoad(t)||t.navTick<=0))setRoute(t,goal);
 if(arrival&&goal.road===currentRoad(t)&&Math.abs(goal.d-t.d)<2.1&&Math.abs(t.speed)<=4.01){
  t.speed=0;return parkCar(t);
 }
}
export function clearFoot(t,x,z){
 const pier=atPier(t);
 const local=x-baseX(t);
 if(local< -7.75||local>(pier?18.52:7.62)||Math.abs(z)>(local>9?2.12:3.6))return false;
 return Math.abs(x-vehicleX(t))>=(atHouse(t)?2.63:1.23)||Math.abs(z)>=(atHouse(t)?1.23:2.63);
}
export function walkTo(t,goal){
 if(t.mode!=='foot')return;
 const dest=goal==='car'?carDoor(t):atPier(t)?18.05:baseX(t)-7.4;
 const end=[dest,goal==='car'?carDoorZ(t):atHouse(t)?2.9:0];
 const w=atHouse(t)?2.8:1.4,h=atHouse(t)?1.4:2.8;
 const nodes=[[t.x,t.z],end,...[-1,1].flatMap(x=>[-1,1].map(z=>[vehicleX(t)+x*w,z*h])),[baseX(t)+7.5,0]];
 const costs=nodes.map(()=>Infinity),prev=[],seen=new Set();costs[0]=0;
 const clear=(a,b)=>{
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.12);
  for(let i=1;i<=n;i++)if(!clearFoot(t,a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;
  return true;
 };
 while(seen.size<nodes.length){
  const i=costs.reduce((best,c,k)=>!seen.has(k)&&(best<0||c<costs[best])?k:best,-1);
  if(i===1||i<0||!Number.isFinite(costs[i]))break;
  seen.add(i);
  for(let k=0;k<nodes.length;k++)if(!seen.has(k)&&clear(nodes[i],nodes[k])){
   const cost=costs[i]+Math.hypot(nodes[i][0]-nodes[k][0],nodes[i][1]-nodes[k][1]);
   if(cost<costs[k]){costs[k]=cost;prev[k]=i}
  }
 }
 if(!Number.isFinite(costs[1]))return;
 const path=[];for(let i=1;i!==0;i=prev[i])path.unshift(nodes[i]);
 t.walk={goal,path};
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
 if(traveling&&t.mode==='foot'&&!atPier(t)&&!atHouse(t))return {d:t.d+t.dir*gap,lane:-6.4,dir:t.dir,driving:false};
 if(!driving){
  const pier=traveling&&atPier(t);
  return {d:pier?length-gap:gap,lane:-6.4,dir:pier?-1:1,driving:false};
 }
 if(currentRoad(t)!=="coast"||t.route?.length>1)return {d:t.d-t.dir*gap,lane:t.lane,dir:t.dir,driving:true};
 const remain=t.dir>0?length-t.d:t.d;
 const d=t.d+t.dir*gap*clamp(remain/14-1,-1,1);
 const move=clamp(Math.min((length-remain)/12,(remain-28)/17),0,1);
 return {d,lane:-6.4+move*move*(3-2*move)*(6.4+t.dir*1.72),dir:t.dir,driving:true};
}
