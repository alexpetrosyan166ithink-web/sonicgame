import {angle,clamp,distance} from './plan.js'
export const airBase={x:-442,z:120}
export const createAirSupport=()=>({...airBase,y:1.2,yaw:0,rotor:0,power:0,active:false,spotted:false})
export function updateAirSupport(s,dt) {
 const h=s.aircraft
 if(!s.stars)s.bankAlert=false
 if(s.bankAlert&&s.stars)h.active=true
 if(!h.active)return
 const pursuit=!!s.stars&&s.bankAlert
 const target=pursuit?{x:s.player.x+Math.cos(s.time*.19)*28,z:s.player.z+Math.sin(s.time*.19)*28}:airBase
 const gap=distance(h,target)
 let altitude=pursuit||gap>4?30:1.2
 if(altitude>2)for(const b of s.plan.buildings) {
   const dx=target.x-h.x,dz=target.z-h.z,len=dx*dx+dz*dz
   const t=len?clamp(((b.x-h.x)*dx+(b.z-h.z)*dz)/len,0,1):0
   if(Math.hypot(b.x-h.x-dx*t,b.z-h.z-dz*t)<Math.max(b.w,b.d)/2+22)altitude=Math.max(altitude,b.h+22)
 }
 h.y+=clamp(altitude-h.y,-dt*7,dt*12)
 h.power=Math.min(1,h.power+dt*.5)
 h.rotor+=dt*45*h.power
 if(h.y>=altitude-3&&gap>.2) {
   const speed=Math.min(gap,dt*(pursuit?30:24)),dx=(target.x-h.x)/gap,dz=(target.z-h.z)/gap
   h.x+=dx*speed;h.z+=dz*speed
   h.yaw+=angle(Math.atan2(dx,-dz)-h.yaw)*Math.min(1,dt*2.3)
 }
 const indoors=Math.abs(s.player.x)<5&&Math.abs(s.player.z)<4.5||s.plan.buildings.some(b=>Math.abs(s.player.x-b.x)<b.w/2&&Math.abs(s.player.z-b.z)<b.d/2)
 h.spotted=pursuit&&!indoors&&distance(h,s.player)<65
 if(!pursuit&&gap<1&&h.y<1.3){h.active=false;h.power=0;h.spotted=false;s.bankAlert=false}
}
