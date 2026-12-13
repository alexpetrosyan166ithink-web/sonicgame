import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,reset} from './game.js'
import {vehicle,overlaps,occupied} from './traffic.js'
import {homeBays,garageSigns,garageAction,saveCar,collectCar,parkingBay} from './garage.js'
import {SharedWorld,applySnapshot} from './shared-world.js'

const savedCars=s=>s.cars.filter(c=>s.garage.some(r=>r.key===c.garageKey))
test('eight spaces and both access drives clear the city geometry even for a long van',()=>{
 const s=newGame()
 assert.equal(homeBays.length,8);assert.equal(parkingBay(s.own).id,0)
 for(const bay of homeBays)for(const yaw of [0,Math.PI])assert.equal(occupied(s.plan,vehicle(bay.x,bay.z,yaw,4,1)),false)
 for(const x of [-8.35,8.35])for(let z=-14;z<=18;z+=.2)assert.equal(occupied(s.plan,vehicle(x,z,Math.PI,4,1)),false)
})
test('eight saved cars reload together in their own bays, with separate paint, fuel and engine condition',()=>{
 const s=newGame();s.cars=s.cars.filter(c=>c!==s.own)
 const types=[0,1,2,3,4,5,6,9]
 for(const bay of homeBays) {
  const c=vehicle(bay.x,bay.z,bay.yaw,types[bay.id],bay.id+1)
  c.fuel=35+bay.id;c.engine=65+bay.id;s.cars.push(c);s.car=c
  assert.equal(garageAction(s).kind,'saveCar');assert.ok(saveCar(s))
 }
 const records=JSON.parse(JSON.stringify(s.garage)),loaded=newGame({garage:records})
 for(let pass=0;pass<2;pass++) {
  if(pass)reset(loaded)
  const current=loaded
  const cars=savedCars(current)
  assert.equal(cars.length,8);assert.equal(new Set(cars.map(c=>parkingBay(c).id)).size,8)
  for(const r of records) {
   const c=cars.find(c=>c.garageKey===r.key)
   assert.equal(parkingBay(c).id,r.bay);assert.equal(c.type,r.type);assert.equal(c.paint,r.paint)
   assert.equal(c.engine,r.condition.engine);assert.equal(c.fuel,r.condition.fuel)
   assert.ok(![...current.cars,...current.patrols].some(other=>other!==c&&overlaps(c,other)))
  }
 }
})
test('collecting a car never replaces a parked car, preserves current damage, and refuses a full lot',()=>{
 const s=newGame({garage:[{id:1,type:6,paint:3,location:'home'}]}),original=savedCars(s)[0]
 Object.assign(s.player,garageSigns[1]);original.engine=41
 assert.ok(collectCar(s,'1'));assert.equal(savedCars(s)[0],original);assert.equal(original.engine,41)
 s.cars=s.cars.filter(c=>c!==original)
 const blockers=homeBays.map(b=>vehicle(b.x,b.z,b.yaw,1,4));s.cars.push(...blockers)
 const before=s.cars.slice();assert.equal(collectCar(s,'1'),false);assert.deepEqual(s.cars,before)
 Object.assign(blockers[5],{x:36,z:-5})
 assert.ok(collectCar(s,'1'))
 const collected=savedCars(s)[0];assert.equal(parkingBay(collected).id,5)
 assert.ok(blockers.every(c=>s.cars.includes(c)))
 assert.equal(s.garage[0].bay,5);assert.equal(collectCar(s,'1'),true);assert.equal(savedCars(s).length,1)
})
test('old saves without bay numbers migrate all home cars while purchased cars stay at the dealer',()=>{
 const s=newGame({garage:[{id:1,type:6,paint:3,location:'home'},{id:2,type:8,paint:7,location:'home'},{id:3,type:1,paint:6}]})
 assert.equal(savedCars(s).length,3)
 assert.equal(savedCars(s).filter(c=>parkingBay(c)).length,2)
 assert.equal(new Set(s.garage.map(r=>r.key)).size,3)
 assert.ok(s.garage.filter(r=>r.location==='home').every(r=>Number.isInteger(r.bay)))
})
test('moving a saved car to another space updates its bay without creating a new record; sideways cars cannot save across bays',()=>{
 const s=newGame({garage:[{id:1,type:6,paint:3,location:'home'}]}),c=savedCars(s)[0]
 s.car=c;c.homeSaved=false;Object.assign(c,{x:homeBays[7].x,z:homeBays[7].z,yaw:Math.PI/2})
 assert.equal(parkingBay(c),null);assert.equal(saveCar(s),false)
 c.yaw=homeBays[7].yaw;assert.ok(saveCar(s));assert.equal(s.garage.length,1);assert.equal(s.garage[0].bay,7)
 c.homeSaved=false;c.speed=3;assert.equal(saveCar(s),false)
})
test('friends can each collect car number one without claiming or deleting the other player\'s car',()=>{
 const s=newGame({garage:[{id:1,type:1,paint:3,location:'home'}]}),world=new SharedWorld(s,'host','Timmy')
 world.add('guest','Kevin',{garage:[{id:1,type:9,paint:7,location:'home'}]})
 const g=world.players.get('guest').s;Object.assign(g.player,garageSigns[1])
 g.store='garage';world.action('guest','buy','1')
 assert.equal(s.cars.filter(c=>c.garageId===1).length,2)
 assert.equal(new Set(s.cars.filter(c=>c.garageId===1).map(c=>c.garageKey)).size,2)
 assert.equal(s.cars.find(c=>c.garageKey===s.garage[0].key).type,1)
 assert.equal(s.cars.find(c=>c.garageKey===g.garage[0].key).type,9)
 const client=newGame();applySnapshot(client,structuredClone(world.snapshot('guest',true)))
 assert.equal(client.cars.filter(c=>c.garageKey===g.garage[0].key).length,1)
 world.action('guest','buy','1');assert.equal(s.cars.filter(c=>c.garageId===1).length,2)
})
