import {vehicle} from './traffic.js'
import {ground,seaLevel} from './plan.js'
export const vehicleHeight=(c,time)=>c.type===10?seaLevel+.1+Math.sin(time*3+c.z)*.055:c.flooded?seaLevel+.1-Math.min(1.85,c.flooded*.2):ground(c.x,c.z)
export const rental={x:202,z:-64,id:'rental',name:'Ocean Jet Rentals'}
export const launch={x:213,z:-64}
export function rentalAction(s) {
 if(s.car?.type===10&&Math.abs(s.car.speed)<1&&Math.hypot(s.car.x-launch.x,s.car.z-launch.z)<5)
   return {kind:'returnJet',label:'Return rented jet ski',button:'Return'}
 if(!s.car&&Math.hypot(s.player.x-rental.x,s.player.z-rental.z)<2.5)
   return {kind:'rentJet',label:'Rent a jet ski / $150 / No time limit',button:'Rent $150'}
}
export function rentJet(s) {
 if(rentalAction(s)?.kind!=='rentJet')return null
 const old=s.cars.find(c=>c.rental===(s.playerId||'local'))
 if(old){s.target={x:old.x,z:old.z,name:'Your rental jet ski'};s.notice('You already have a rental. Follow the marker.');return null}
 if(s.cash<150){s.notice('Jet ski rental costs $150');return null}
 const bay=[0,-4,4,-8,8].map(z=>({x:launch.x,z:launch.z+z})).find(p=>!s.cars.some(c=>Math.hypot(p.x-c.x,p.z-c.z)<3.4))
 if(!bay){s.notice('Launch area busy. Move a jet ski first.');return null}
 s.cash-=150
 const c=vehicle(bay.x,bay.z,Math.PI/2,10,5)
 c.owned=true;c.rental=s.playerId||'local';s.cars.push(c)
 return c
}
export function updateFlooding(s,dt) {
 for(const c of s.cars) {
   if(c.type===10||c.x<211.2&&!c.flooded)continue
   if(!c.flooded&&c===s.car)s.notice('Engine flooded! Press E to get out and swim.',5)
   c.flooded=(c.flooded||0)+dt;c.engine=0;c.speed*=Math.exp(-dt*1.8)
   c.kickX*=Math.exp(-dt*3);c.kickZ*=Math.exp(-dt*3)
   c.path=null;c.rejoin=null;c.driver=0
 }
}
