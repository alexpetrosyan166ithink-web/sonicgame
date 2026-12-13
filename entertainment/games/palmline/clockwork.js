import {distance} from './plan.js'
export const bed={x:1.8,z:1.95}
export const isNight=hour=>hour<6.5||hour>=19.5
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export function nightAmount(hour) {
 const h=((hour%24)+24)%24
 if(h<5||h>=21)return 1
 if(h<7.5)return 1-smooth((h-5)/2.5)
 return smooth((h-18)/3)
}
export const fadeNight=(current,target,seconds)=>target+(current-target)*Math.exp(-Math.max(0,seconds)/3.2)
export function setTime(s,hour) {s.clock=(hour+24)%24;s.night=isNight(s.clock);s.clockNight=s.night}
export function updateClock(s,dt) {
 if(s.night!==s.clockNight)setTime(s,s.night?21.3:17.7)
 setTime(s,s.clock+dt*24/1200)
}
export function sleepAction(s) {
 if(s.car||!s.night||Math.abs(s.player.x)>4.4||s.player.z<.3||s.player.z>4||distance(s.player,bed)>1.65)return null
 return {kind:'sleep',label:s.stars?'Lose the police before sleeping':'Sleep until morning',button:'Sleep'}
}
export function startSleep(s) {
 if(s.multiplayer){s.notice('Sleep is available in solo play. Time continues for everyone in a room.');return}
 if(s.stars){s.notice('Lose the police before sleeping');return}
 s.sleeping=2.4;s.pistol=false;s.swing=0;s.forwardSpeed=s.sideSpeed=s.pace=0
 s.gaitForward=s.gaitSide=0;s.walking=false
}
export function updateSleep(s,dt) {
 s.sleeping=Math.max(0,s.sleeping-dt)
 if(s.sleeping<.6)setTime(s,8)
 if(!s.sleeping){setTime(s,8);s.health=100;s.notice('Good morning  ·  Health restored',4)}
}
