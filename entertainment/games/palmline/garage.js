import {vehicle,overlaps,occupied} from './traffic.js'
export const carOffers=[
 {id:'canto',name:'Canto LX',price:1200,type:1,paint:6},
 {id:'juno',name:'Juno Sport',price:2800,type:5,paint:2},
 {id:'solara',name:'Solara R',price:18000,type:8,paint:7},
 {id:'tempest',name:'Tempest V12',price:26000,type:9,paint:3}
]
export const deliveryBays=[-22.9,-13.1].flatMap(z=>[-90,-82,-74,-66].map(x=>({x,z,yaw:Math.PI/2})))
function delivery(s,record) {
 for(const bay of deliveryBays) {
  const car=vehicle(bay.x,bay.z,bay.yaw,record.type,record.paint)
  if(occupied(s.plan,car)||[...s.cars,...s.patrols].some(c=>overlaps(car,c)))continue
  car.owned=true;car.garageId=record.id
  return car
 }
}
export function restoreGarage(s) {
 for(const record of s.garage) {
  const car=delivery(s,record)
  if(car)s.cars.push(car)
 }
}
export function purchaseCar(s,offer) {
 if(s.garage.length>=8){s.notice('Your collection holds eight purchased cars');return false}
 const record={id:Math.max(0,...s.garage.map(c=>c.id))+1,type:offer.type,paint:offer.paint}
 const car=delivery(s,record)
 if(!car){s.notice('Move a car out of the delivery bays first');return false}
 s.cash-=offer.price;s.garage.push(record);s.cars.push(car)
 s.target={x:car.x,z:car.z,name:offer.name+' delivery'}
 s.notice(offer.name+' purchased  ·  Collect your car outside',5)
 return true
}
