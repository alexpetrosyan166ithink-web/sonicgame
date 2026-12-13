import {vehicle,overlaps,occupied,models} from './traffic.js'
import {homeGarage,homeBays,garageSign,garageSigns} from './parking.js'
export {homeGarage,homeBays,garageSign,garageSigns}
export const atGarage=s=>!s.car&&garageSigns.some(sign=>Math.hypot(s.player.x-sign.x,s.player.z-sign.z)<1.5)
export const garageRecord=record=>({...record,key:record.key||globalThis.crypto.randomUUID()})
const condition=c=>({engine:c.engine??100,fuel:c.fuel??100,dents:c.dents?JSON.parse(JSON.stringify(c.dents)):null,detached:c.detached?Object.fromEntries(Object.keys(c.detached).map(k=>[k,true])):null})
export function parkingBay(c) {
 if(!c||c.type>=10)return null
 const a=Math.abs(Math.cos(c.yaw)),b=Math.abs(Math.sin(c.yaw)),half=models[c.type].length/2+.045
 return homeBays.find(bay=>Math.abs(c.x-bay.x)+1.035*a+half*b<=bay.width/2-.04&&
   Math.abs(c.z-bay.z)+half*a+1.035*b<=bay.depth/2-.04)||null
}
const sameRecord=(c,record)=>c.garageKey===record.key
function assignBay(s,record,bay,yaw) {
 for(const other of s.garage)if(other!==record&&other.location==='home'&&other.bay===bay.id)delete other.bay
 Object.assign(record,{location:'home',bay:bay.id,yaw})
}
function availableCar(s,record) {
 const preferred=homeBays.find(b=>b.id===record.bay)
 for(const bay of [preferred,...homeBays.filter(b=>b!==preferred)].filter(Boolean)) {
  const car=Object.assign(vehicle(bay.x,bay.z,Number.isFinite(record.yaw)?record.yaw:bay.yaw,record.type,record.paint),record.condition||{},
    {owned:true,garageId:record.id,garageKey:record.key,garageBay:bay.id,homeSaved:true})
  if(parkingBay(car)?.id!==bay.id)car.yaw=bay.yaw
  if(occupied(s.plan,car)||[...s.cars,...s.patrols].some(c=>overlaps(c,car)))continue
  return {car,bay}
 }
}
export function garageAction(s) {
 const bay=parkingBay(s.car)
 if(bay&&Math.abs(s.car.speed)<.6&&!s.car.homeSaved)
   return {kind:'saveCar',label:'Save car in parking bay '+(bay.id+1),button:'Save car'}
 if(atGarage(s))return {kind:'garage',label:'Home garage / Eight parking bays',button:'Garage'}
}
export const garageItems=s=>s.garage.filter(r=>r.location==='home').map(r=>({id:String(r.id),name:models[r.type].name+(Number.isInteger(r.bay)?' / Bay '+(r.bay+1):''),price:0}))
export function saveCar(s) {
 const c=s.car
 if(!c||garageAction(s)?.kind!=='saveCar'||occupied(s.plan,c)||[...s.cars,...s.patrols].some(other=>other!==c&&overlaps(c,other)))return false
 const bay=parkingBay(c)
 let record=s.garage.find(r=>sameRecord(c,r))
 if(!record) {
   if(s.garage.length>=8){s.notice('Garage full. Your collection holds eight cars.');return false}
   record=garageRecord({id:Math.max(0,...s.garage.map(r=>r.id))+1,type:c.type,paint:c.paint});s.garage.push(record)
 }
 assignBay(s,record,bay,c.yaw);record.condition=condition(c)
 c.owned=true;c.garageId=record.id;c.garageKey=record.key;c.garageBay=bay.id;c.homeSaved=true;s.saveVersion=(s.saveVersion||0)+1
 s.notice(models[c.type].name+' saved in bay '+(bay.id+1)+'. Press E to get out.',4)
 return true
}
export function collectCar(s,id) {
 if(!atGarage(s)||s.ending)return false
 const record=s.garage.find(r=>r.id===Number(id)&&r.location==='home')
 if(!record)return false
 const existing=s.cars.find(c=>sameRecord(c,record))
 if(existing) {
  s.target={x:existing.x,z:existing.z,name:'Your '+models[record.type].name}
  const bay=parkingBay(existing)
  s.notice(bay?'Your car is in parking bay '+(bay.id+1):'This car is already outside. Follow its marker.',4)
  return !!bay
 }
 const ready=availableCar(s,record)
 if(!ready){s.notice('All home parking bays are occupied. Clear a space first.');return false}
 const {car,bay}=ready
 assignBay(s,record,bay,car.yaw)
 s.cars.push(car);s.started=true;s.saveVersion=(s.saveVersion||0)+1
 s.target={x:car.x,z:car.z,name:models[record.type].name+' / Bay '+(bay.id+1)}
 s.notice(models[record.type].name+' ready in parking bay '+(bay.id+1),4)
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
  car.owned=true;car.garageId=record.id;car.garageKey=record.key
  return car
 }
}
export function restoreGarage(s) {
 let homePlaced=false
 if(s.garage.some(r=>r.location==='home'))s.cars=s.cars.filter(c=>c!==s.own)
 // Honor assigned spaces before placing older saves that have no bay yet.
 for(const record of [...s.garage].sort((a,b)=>Number(Number.isInteger(b.bay))-Number(Number.isInteger(a.bay)))) {
  if(record.location==='home') {
   const ready=availableCar(s,record)
   if(!ready)continue
   const {car,bay}=ready
   Object.assign(record,{bay:bay.id,yaw:car.yaw})
   s.cars.push(car);if(!homePlaced)s.own=car;s.started=true;homePlaced=true
   continue
  }
  const car=delivery(s,record)
  if(car)s.cars.push(car)
 }
}
export function purchaseCar(s,offer) {
 if(s.garage.length>=8){s.notice('Your collection holds eight purchased cars');return false}
 const record=garageRecord({id:Math.max(0,...s.garage.map(c=>c.id))+1,type:offer.type,paint:offer.paint})
 const car=delivery(s,record)
 if(!car){s.notice('Move a car out of the delivery bays first');return false}
 s.cash-=offer.price;s.garage.push(record);s.cars.push(car)
 s.target={x:car.x,z:car.z,name:offer.name+' delivery'}
 s.notice(offer.name+' purchased  ·  Collect your car outside',5)
 return true
}
