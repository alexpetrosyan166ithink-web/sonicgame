import * as R from './road.js';
import {routePoint,routeTo,legSign,clamp,point,hazards} from './city.js';
import {angle} from './vehicle.js';

// A test driver supplies steering and pedals through the same physics entry
// point as the keyboard. This is never imported by the shipped game.
export function controls(t){
 const route=routeTo(t.street,t.d,t.destination);
 if(!route.length)return {steer:0,gas:0};
 const dir=legSign(route[0]),look=6.5+Math.abs(t.speed)*.22;
 const virtual={...t,car:null,route,leg:0,dir,lane:dir*1.65};
 if(t.street==='harbor'&&t.d>210){
  const hazard=hazards.find(h=>(h.d-t.d)*dir> -5&&(h.d-t.d)*dir<60);
  if(hazard)virtual.lane=-hazard.side*1.85;
 }
 const target=routePoint(virtual,look),p=t.car;
 const dx=target.x-p.x,dz=target.z-p.z,distance=Math.max(1,Math.hypot(dx,dz));
 let error=angle(Math.atan2(-dx,-dz)-p.yaw);
 const reverse=Math.abs(error)>Math.PI/2;
 if(reverse)error=angle(error-Math.PI);
 const curvature=2*Math.sin(error)/distance;
 const maxWheel=.66/(1+(Math.abs(t.speed)/16)**1.4);
 return {steer:clamp(-Math.atan(curvature*2.77)/maxWheel*(reverse?-1:1),-1,1),gas:reverse?-.55:1};
}
export function finishDrive(t,hours=11,max=16000){
 for(let i=0;t.mode==='drive'&&i<max;i++){
  t.grace=1000;
  const c=controls(t);R.drive(t,.05,c.steer,c.gas,hours);
 }
 return t.mode==='foot';
}
