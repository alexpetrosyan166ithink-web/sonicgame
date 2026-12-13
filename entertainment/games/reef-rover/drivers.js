import {routePoint,routeTo,legSign,upcoming,clamp} from './city.js';
import {moveCar,ensureCar,nearest,angle,sweptClear} from './vehicle.js';
const circuits=[
 [['coast',30,102],['harbor',0,72],['palm',102,30],['bay',72,0]],
 [['palm',30,174],['lake',72,144],['civic',174,30],['bay',144,72]],
 [['garden',-12,102],['harbor',-72,0],['coast',102,-12],['homeway',0,-72]]
];
export function driver(index){
 const path=circuits[index%3].map(([road,from,to])=>({road,from,to}));
 if(index%2)path.reverse().forEach(l=>{[l.from,l.to]=[l.to,l.from]});
 const k=Math.floor(index/2)%4,leg=path[k];
 const a={path,k,street:leg.road,d:leg.from+(leg.to-leg.from)*.35,dir:legSign(leg),clock:0,speed:0,pause:0,mode:'drive'};
 frame(a);return a;
}
function frame(a){
 const path=a.path,n=path.length,leg=path[a.k];
 a.street=leg.road;a.dir=legSign(leg);a.lane=2.15*a.dir;
 a.route=[path[(a.k+n-1)%n],leg,path[(a.k+1)%n]];a.leg=1;
 return routePoint(a);
}
export function driveNPC(a,dt,clock,others=[]){
 const prev=frame(a),oldD=a.d,oldK=a.k;a.clock=clock;
 const info=upcoming(a),stop=info&&info.gap<2.6&&
  (info.color==='red'||info.color==='amber'||info.color==='stop'&&a.pause<1);
 const blocked=others.some(o=>{
  const dx=o.x-prev.x,dz=o.z-prev.z;
  const ahead=-dx*Math.sin(prev.yaw)-dz*Math.cos(prev.yaw),side=dx*Math.cos(prev.yaw)-dz*Math.sin(prev.yaw);
  return Math.abs(side)<2.1&&ahead>0&&ahead<7.4;
 });
 if(stop&&info.color==='stop')a.pause+=dt;
 else if(!info||info.gap>4)a.pause=0;
 const leg=a.path[a.k],remaining=(leg.to-a.d)*a.dir;
 const desired=stop||blocked?0:remaining<10?4.2:7.2;
 a.speed+=clamp(desired-a.speed,-dt*28,dt*3.8);
 a.d+=a.speed*dt*a.dir;
 if((a.d-leg.to)*a.dir>=0){
  const extra=Math.abs(a.d-leg.to);a.k=(a.k+1)%a.path.length;
  const next=a.path[a.k];a.d=next.from+legSign(next)*extra;
 }
 let p=frame(a);
 if(!sweptClear(prev,p,others)){a.d=oldD;a.k=oldK;a.speed=0;p=frame(a)}
 const delta=Math.atan2(Math.sin(p.yaw-prev.yaw),Math.cos(p.yaw-prev.yaw));
 return {...p,steer:a.speed>0?clamp(delta/Math.max(.01,dt*a.speed)*2.77,-.6,.6):0};
}
export function followCar(a,trip,dt,gap,others){
 const car=ensureCar(a),trail=trip.trail||[];
 let traveled=0;for(let i=1;i<trail.length;i++)traveled+=Math.hypot(trail[i].x-trail[i-1].x,trail[i].z-trail[i-1].z);
 if(traveled<gap+3){a.speed=0;return car}
 const dest=routePoint(trip,-gap),goal=nearest(dest.x,dest.z,trip.street,dest.yaw);
 const route=routeTo(a.street,a.d,{road:goal.road,d:goal.d});
 if(!route.length||Math.hypot(car.x-dest.x,car.z-dest.z)<2){a.speed=0;return car}
 const dir=legSign(route[0]),look=6.5+Math.abs(a.speed)*.22;
 const target=routePoint({...a,car:null,route,leg:0,dir,lane:dir*1.65},look);
 const dx=target.x-car.x,dz=target.z-car.z,distance=Math.max(1,Math.hypot(dx,dz));
 let error=angle(Math.atan2(-dx,-dz)-car.yaw),reverse=Math.abs(error)>Math.PI/2;
 if(reverse)error=angle(error-Math.PI);
 const wheel=.66/(1+(Math.abs(a.speed)/16)**1.4);
 const steer=clamp(-Math.atan(2*Math.sin(error)/distance*2.77)/wheel*(reverse?-1:1),-1,1);
 const speed=reverse?-3.3:Math.min(89.408,Math.max(5,Math.abs(trip.speed)+3),Math.abs(steer)>.22?7.1/Math.abs(steer):89.408);
 a.speed+=clamp(speed-a.speed,-dt*38,dt*14);
 a.nearby=others;
 moveCar(a,dt,steer);return a.car;
}
