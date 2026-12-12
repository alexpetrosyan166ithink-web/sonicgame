import {cook} from './progress.js';

export function askToCook(s,index,chef){
 if(![0,1].includes(chef)||!s.home||s.trip||s.houseJob||s.meal||s.hours>=19)return false;
 if(chef===1&&s.room!=='Dock')return false;
 if(!cook(s,index,chef===1?3:0))return false;
 s.meal.chef=chef;s.meal.ready=false;
 s.houseJob={chef,time:0,phase:'walking'};
 return true;
}

export function advanceHelpers(s,dt,floors,stairPoint){
 s.housemates??=[null,null];
 for(let i=0;i<2;i++){
  const minutes=(s.hours%1)*60;
  const visit=s.hours>=8&&(s.kitchenVisitUntil>s.hours||minutes>=38+i*2&&minutes<56+i);
  const assigned=s.meal?.chef===i;
  const desired=assigned?(i?'bbq':'kitchen'):visit&&!s.guests.includes(i)?'kitchen':null;
  let n=s.housemates[i];
  if(s.hours>=19)continue;
  if(!n?.active&&!desired)continue;
  if(!n?.active)n=s.housemates[i]={x:i?2.2:-.2,z:2.81,y:0,floor:0,active:true,target:'',path:[]};
  const floor=desired==='kitchen'?1:0;
  const destination=desired==='kitchen'?[i?.2:-1.2,i?2.65:2.2]:desired==='bbq'?[11.52,1.8]:[i?2.2:-.2,2.81];
  const key=(desired||'lounge')+floor;
  if(n.stair){
   n.stair.time=Math.min(1,n.stair.time+dt/3.75);
   const point=stairPoint(n.stair.up?n.stair.time:1-n.stair.time);
   Object.assign(n,point);
   if(n.stair.time===1){
    n.floor=n.stair.up?1:0;n.stair=null;n.target='';n.path=[];
   }
   continue;
  }
  if(n.target!==key){
   n.target=key;n.arrived=false;
   n.stage=n.floor===floor?'room':'stairs';
   n.path=floors[n.floor].route(n.x,n.z,n.stage==='stairs'?(n.floor?'Stairs down':'Stairs up'):destination).map(({x,z})=>({x,z}));
  }
  const next=n.path[0];
  if(next){
   const dx=next.x-n.x,dz=next.z-n.z,distance=Math.hypot(dx,dz);
   const step=Math.min(distance,dt*2.9);
   if(distance>0)[n.x,n.z]=floors[n.floor].move(n.x,n.z,dx/distance*step,dz/distance*step);
   n.y=n.floor*3.5;
   if(Math.hypot(n.x-next.x,n.z-next.z)<.02)n.path.shift();
  }
  if(!n.path.length){
   if(n.stage==='stairs'){n.stair={time:0,up:!n.floor};continue}
   n.arrived=true;
   if(!desired){n.active=false;continue}
   if(s.houseJob?.chef===i){
    s.houseJob.phase='cooking';s.houseJob.time=Math.min(8,s.houseJob.time+dt);
    if(s.houseJob.time>=8){s.houseJob=null;s.meal.ready=true}
   }
  }
 }
 return s.housemates;
}
