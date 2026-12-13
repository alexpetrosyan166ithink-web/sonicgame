import {vehicle,overlaps,occupied,models} from './traffic.js'
export const homeGarage={x:0,z:-8.1,yaw:0,id:'garage',name:'Home garage'}
export const garageSign={x:3,z:-10.1}
export const atGarage=s=>!s.car&&Math.hypot(s.player.x-garageSign.x,s.player.z-garageSign.z)<1.5
const condition=c=>({engine:c.engine??100,fuel:c.fuel??100,dents:c.dents?JSON.parse(JSON.stringify(c.dents)):null,detached:c.detached?Object.fromEntries(Object.keys(c.detached).map(k=>[k,true])):null})
export function garageAction(s) {
 if(s.car&&Math.abs(s.car.speed)<.6&&Math.hypot(s.car.x-homeGarage.x,s.car.z-homeGarage.z)<2.1&&!s.car.homeSaved)
   return {kind:'saveCar',label:'Save this car in your home garage',button:'Save car'}
 if(atGarage(s))return {kind:'garage',label:'Home garage / Collect a saved car',button:'Garage'}
}
export const garageItems=s=>s.garage.filter(r=>r.location==='home').map(r=>({id:String(r.id),name:models[r.type].name,price:0}))
export function saveCar(s) {
 const c=s.car
 if(!c||garageAction(s)?.kind!=='saveCar'||c.type>=10)return false
 let record=s.garage.find(r=>r.id===c.garageId)
 if(!record) {
   if(s.garage.length>=8){s.notice('Garage full. Your collection holds eight cars.');return false}
   record={id:Math.max(0,...s.garage.map(r=>r.id))+1,type:c.type,paint:c.paint};s.garage.push(record)
 }
 Object.assign(record,{location:'home',condition:condition(c)})
 c.owned=true;c.garageId=record.id;c.homeSaved=true;s.saveVersion=(s.saveVersion||0)+1
 s.notice(models[c.type].name+' saved at home. Press E to get out.',4)
 return true
}
export function collectCar(s,id) {
 if(!atGarage(s)||s.ending)return false
 const record=s.garage.find(r=>r.id===Number(id)&&r.location==='home')
 if(!record)return false
 const existing=s.cars.find(c=>c.garageId===record.id)
 if(existing&&Math.hypot(existing.x-homeGarage.x,existing.z-homeGarage.z)>4){s.target={...existing,name:'Your '+models[record.type].name};s.notice('This car is already outside. Follow its marker.');return false}
 const car=Object.assign(vehicle(homeGarage.x,homeGarage.z,0,record.type,record.paint),record.condition||{},{owned:true,garageId:record.id,homeSaved:true})
 const blockers=[...s.cars,...s.patrols].filter(c=>overlaps(c,car))
 if(blockers.some(c=>c.driver||c.netOwner||c.unit||(!c.garageId&&c!==s.own))){s.notice('Move the car out of your garage first');return false}
 s.cars=s.cars.filter(c=>!blockers.includes(c)&&c!==existing)
 s.cars.push(car);s.own=car;s.started=true
 s.notice(models[record.type].name+' ready in your driveway',4)
 return true
}
export const carOffers=[
 {id:'canto',name:'Mercedes C-Class',price:1200,type:1,paint:6},
 {id:'juno',name:'Volkswagen Golf GTI',price:2800,type:5,paint:2},
 {id:'solara',name:'Lamborghini Huracan',price:18000,type:8,paint:7},
 {id:'tempest',name:'Ferrari 812',price:26000,type:9,paint:3}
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
 let homePlaced=false
 for(const record of s.garage) {
  if(record.location==='home') {
   if(homePlaced)continue
   s.cars=s.cars.filter(c=>c!==s.own)
   const car=Object.assign(vehicle(homeGarage.x,homeGarage.z,0,record.type,record.paint),record.condition||{},{owned:true,garageId:record.id,homeSaved:true})
   s.cars.push(car);s.own=car;s.started=true;homePlaced=true
   continue
  }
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
