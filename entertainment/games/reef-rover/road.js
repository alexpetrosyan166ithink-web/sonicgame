import {byId,clamp,coastBend,currentRoad,curve,hazards,legSign,limit,nextTurn,placeAt,routeTo,streets,traffic} from './city.js';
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
export const carDoor=t=>vehicleX(t)+driverSide(t)*1.82;
export const nearCar=t=>t.mode==='foot'&&Math.abs(t.x-vehicleX(t))<2.65&&Math.abs(t.z)<2.06;
export const nearSub=t=>t.mode==='foot'&&atPier(t)&&t.x>16.6&&Math.abs(t.z)<1.91;
export const nearDoor=t=>t.mode==='foot'&&t.x-baseX(t)<-6.15&&Math.abs(t.z)<1.88;
export const nearHouse=t=>atHouse(t)&&nearDoor(t);
export const nearMarket=t=>atMarket(t)&&nearDoor(t);
export const target=t=>t.destination||byId[t.shopStop?'coral':t.dir===-1?'house':'marina'];
export function navigation(t){
 const goal=target(t),leg=t.route?.[t.leg];
 const turn=nextTurn(t);
 const next=Math.abs((leg?.to??goal.d)-t.d);
 const distance=next+(t.route?.slice(t.leg+1).reduce((n,r)=>n+Math.abs(r.to-r.from),0)||0);
 return {distance:Math.ceil(distance),turn:turn?turn+' in '+Math.ceil(next)+' m':distance<18?'Arriving':'Straight',
  destination:goal.name,progress:t.d/length};
}
export function setRoute(t,dest){
 if(!dest||t.mode==='board'||t.mode==='store'||!streets[dest.road])return false;
 const route=routeTo(currentRoad(t),t.d,dest);
 if(!route.length)return false;
 const sign=legSign(route[0]);
 if(t.mode==='drive'&&sign!==t.dir){t.lane=-t.lane;t.speed=0}
 if(t.mode==='drive'&&route[0].road!==currentRoad(t)){
  t.street=route[0].road;t.d=route[0].from;t.lane=sign*1.76;
 }
 t.route=route;t.leg=0;t.dir=sign;t.destination=dest;
 t.shopStop=dest.id==='coral';t.walk=null;
 return true;
}
function park(t,d){
 t.mode='foot';t.d=d;t.speed=0;t.steer=0;t.walk=null;
 t.parked=placeAt(t)?.id||'pin';
 if(atHouse(t)||atPier(t))t.dir=atPier(t)?-1:1;
 if(atHouse(t))t.lane=-5.88;
 t.x=carDoor(t);t.z=.15;t.shopStop=false;
 t.destination=null;t.route=null;t.leg=0;t.camera=0;
}
export function startTrip(pier=false,plan=null){
 const t={lane:1.52,plan,street:'coast',clock:0,limited:true};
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
 t.mode='drive';t.walk=null;t.speed=0;t.steer=0;t.lane=atHouse(t)?-5.88:t.dir*1.76;
 return true;
}
export function turnCar(t,hours){
 if(t.mode!=='drive'||hours>=19)return;
 const dir=-t.dir;
 const endpoint=t.returning?'marina':'house';
 const goal=['marina','house'].includes(t.destination?.id)?byId[t.destination.id==='marina'?'house':'marina']:byId[endpoint];
 const route=routeTo(currentRoad(t),t.d,goal);
 if(route.length&&legSign(route[0])===dir)setRoute(t,goal);
 else{
  const road=currentRoad(t),d=dir>0?streets[road].max:streets[road].min;
  setRoute(t,{road,d,name:'Road end',id:'pin'});
 }
 t.speed=t.steer=0;
}
export function shopStop(t){
 if(atMarket(t)||t.mode==='board')return;
 if(t.shopStop&&t.mode==='foot'){t.destination=null;t.route=null;t.shopStop=false;return}
 setRoute(t,t.shopStop?byId[t.returning?'house':'marina']:byId.coral);
}
export function drive(t,dt,steer,gas,hours,brake=false){
 if(t.mode!=='drive')return;
 if(!t.route?.length)setRoute(t,target(t));
 if(hours>=19){
  if(atHouse(t)){park(t,0);return 'house'}
  if(t.destination?.id!=='house')setRoute(t,byId.house);
  gas=Math.max(0,gas);
 }
 const road=currentRoad(t),r=streets[road],leg=t.route?.[t.leg];
 if(!leg)return;
 const previous=t.d,top=t.limited===false?200:limit(road,t.d);
 const desired=brake?0:gas>0?gas*top*.44704:gas*6;
 if(!desired||t.speed*desired<0)t.speed=0;
 if(desired)t.speed+=clamp(desired-t.speed,-dt*38,dt*14);
 // Match the posted city limit on re-entry when the limiter is on.
 if(t.limited!==false)t.speed=Math.min(t.speed,top*.44704);
 t.steer=steer;
 const step=t.speed*dt,dir=t.dir;
 const raw=previous+step*dir;
 t.d=clamp(raw,r.min,r.max);
 t.lane=clamp(t.lane+steer*Math.sign(step)*Math.min(7*dt,Math.abs(step)*.42)*dir,-3.13,3.13);
 if(road==='coast'&&t.d<7){
  const u=clamp(t.d/7,0,1);
  t.lane=-5.88+(5.88+dir*1.76)*u*u*(3-2*u);
 }
 const end=step>0&&(raw-leg.to)*dir>=0;
 if(end)t.d=leg.to;
 t.bump=Math.max(0,(t.bump||0)-dt);
 if(road==='harbor')for(const obstacle of hazards){
  const ahead=(obstacle.d-previous)*Math.sign(step);
  if(ahead>2.8&&ahead<=2.8+Math.abs(step)&&t.lane*obstacle.side>-.27){
   t.bump=1.08;t.speed*=.21;t.lane=-obstacle.side*1.78;
  }
 }
 traffic(t,dt,previous,t.speed);
 if(end&&t.route[t.leg+1]){
  const next=t.route[++t.leg];
  t.dir=legSign(next);t.lane*=t.dir*dir;t.street=next.road;
  t.d=next.from+Math.min(Math.abs(next.to-next.from),Math.abs(raw-leg.to))*t.dir;
  return;
 }
 if(end||step<0&&(t.d===r.min||t.d===r.max)){
  park(t,t.d);
  if(atPier(t)||atHouse(t)){
   t.returning=!atPier(t);
   return atPier(t)?'marina':'house';
  }
  return atMarket(t)?'market':'city';
 }
}
export function clearFoot(t,x,z){
 const pier=atPier(t);
 const local=x-baseX(t);
 if(local< -7.75||local>(pier?18.52:7.62)||Math.abs(z)>(local>9?2.12:3.6))return false;
 return Math.abs(x-vehicleX(t))>=1.23||Math.abs(z)>=2.63;
}
export function walkTo(t,goal){
 if(t.mode!=='foot')return;
 const dest=goal==='car'?carDoor(t):atPier(t)?18.05:baseX(t)-7.4;
 const cross=(dest-vehicleX(t))*(t.x-vehicleX(t))<0;
 const path=[];
 if(cross||Math.abs(t.x-vehicleX(t))<1.23){
  const z=t.z<0?-3.11:3.11;
  // First step away from the parked car, then cross behind its bumper.
  if(t.x>8)path.push([8,0]);
  path.push([Math.min(t.x,8),z],[clamp(dest,-7.7,8),z]);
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
