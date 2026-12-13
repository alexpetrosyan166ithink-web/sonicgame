import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,tick,use,reset,interaction} from './game.js'
import {jump} from './jump.js'
import {floorboard,transferStash} from './stash.js'
import {homeGarage,garageSign,saveCar,collectCar} from './garage.js'
import {rental,launch} from './marina.js'
import {registerCash,buy} from './business.js'
import {vehicle,overlaps} from './traffic.js'
import {separateCars} from './collision.js'
import {blocked} from './plan.js'
const idle={forward:0,side:0,turn:0,brake:0,sprint:0}
const run=(s,seconds,input={})=>{for(let t=0;t<seconds;t+=1/60)tick(s,{...idle,...input},1/60)}
function quiet(){const s=newGame();s.cars=[];s.people=[];s.patrols=[];return s}

test('jump lifts the player, cannot double jump or pass walls, then lands and can jump again',()=>{
 const s=quiet();Object.assign(s.player,{x:0,z:0,yaw:0});s.plan.walls=[{x:0,z:-.7,w:4,d:.1,type:'wall'}]
 assert.equal(jump(s),true);run(s,.26,{forward:1,sprint:1})
 assert.ok(s.jumpHeight>.6&&s.jumpHeight<.8);assert.equal(jump(s),false);assert.ok(s.player.z>-.31)
 run(s,.6);assert.equal(s.jumpHeight,0);assert.equal(s.jumpSpeed,0);assert.equal(jump(s),true)
 s.car=vehicle(0,0,0,0,1);assert.equal(jump(s),false)
})
test('cash can only move through an open floorboard nearby, survives death and reload, and cannot be duplicated',()=>{
 const s=quiet();Object.assign(s.player,floorboard)
 assert.equal(transferStash(s,'depositAll'),false)
 use(s);assert.equal(s.stashOpen,true);use(s);assert.equal(s.store,'stash')
 assert.ok(transferStash(s,'deposit500'));assert.equal(s.stash,500);assert.equal(s.cash,750)
 assert.ok(transferStash(s,'withdraw100'));assert.equal(s.stash,400);assert.equal(s.cash,850)
 s.stashOpen=false;assert.equal(transferStash(s,'withdrawAll'),false)
 s.damage(100,'Police fire');run(s,4)
 assert.equal(s.stash,400);assert.equal(s.stashOpen,false)
 const saved=newGame({stash:s.stash,cash:s.cash});assert.equal(saved.stash,400)
 Object.assign(saved.player,floorboard);use(saved);assert.ok(transferStash(saved,'withdrawAll'));assert.equal(saved.stash,0)
 assert.equal(transferStash(saved,'withdrawAll'),false)
})
test('a stolen car saved at home keeps its model, color and engine condition after reload and can be collected',()=>{
 const s=quiet(),c=vehicle(homeGarage.x,homeGarage.z,0,6,3)
 s.cars=[c];s.car=c;c.engine=64;Object.assign(s.player,c)
 assert.ok(saveCar(s));assert.equal(s.garage.length,1);assert.equal(c.owned,true)
 assert.equal(saveCar(s),false)
 const saved=newGame({garage:JSON.parse(JSON.stringify(s.garage))})
 assert.equal(saved.own.type,6);assert.equal(saved.own.engine,64);assert.equal(saved.own.paint,3)
 Object.assign(saved.player,garageSign);assert.ok(collectCar(saved,String(s.garage[0].id)))
 assert.equal(saved.cars.filter(c=>c.garageId).length,1)
 assert.ok(!saved.cars.some(c=>c!==saved.own&&overlaps(c,saved.own)))
})
test('grocery, arms, barber and dealership registers pay once and summon police; purchases remain available unarmed',()=>{
 for(const id of Object.keys(registerCash)) {
  const s=quiet(),b=s.plan.businesses.find(b=>b.id===id);Object.assign(s.player,b.counter)
  s.pistol=true;use(s);assert.equal(s.stars,2);assert.ok(s.heist)
  run(s,3.1);assert.equal(s.cash,1250+registerCash[id]);assert.ok(s.robbed.has(id))
  use(s);run(s,.2);assert.equal(s.cash,1250+registerCash[id]);assert.equal(s.bankAlert,false)
  s.pistol=false;use(s);assert.equal(s.store,id)
  if(id==='market'){s.health=20;assert.ok(buy(s,'water'));assert.equal(s.health,30)}
 }
})
test('rental costs once, rides beyond the old ocean edge, returns at the launch, and cars flood instead of hitting a water wall',()=>{
 const s=quiet();s.cars.push(vehicle(0,0,0,1,1));Object.assign(s.player,rental);use(s)
 assert.equal(s.car.type,10);assert.equal(s.cash,1100)
 Object.assign(s.car,{x:5000,z:2600,yaw:Math.PI/2});Object.assign(s.player,s.car)
 run(s,1,{forward:1});assert.ok(s.car.x>5000&&s.car.engine===100)
 Object.assign(s.car,{...launch,speed:0});Object.assign(s.player,s.car);use(s)
 assert.equal(s.car,null);assert.equal(s.cars.length,1);assert.equal(s.swimming,false)
 const c=vehicle(207,-64,Math.PI/2,1,1);s.car=c;s.cars=[c];Object.assign(s.player,c);c.speed=22
 run(s,1,{forward:1});assert.ok(c.x>211.2);assert.equal(c.engine,0);assert.ok(c.flooded>0)
 run(s,2);use(s);run(s,.1);assert.equal(s.car,null);assert.equal(s.swimming,true)
 assert.equal(blocked(s.plan,50000,50000,.3,false,true),false)
})
test('overlapping cars in a pile-up separate and can reverse away without passing through a nearby wall',()=>{
 const s=quiet();s.plan.walls=[{x:32,z:0,w:.2,d:20,type:'wall'}]
 const a=vehicle(35,0,0,1,1),b=vehicle(35,-3.8,.08,4,2),c=vehicle(35,-7.8,-.1,6,3)
 s.car=a;s.cars=[a,b,c];Object.assign(s.player,a)
 for(let i=0;i<12;i++)separateCars(s)
 assert.ok(!overlaps(a,b)&&!overlaps(b,c)&&!overlaps(a,c))
 assert.ok(s.cars.every(c=>c.x>33.15))
 const before=a.z;run(s,.6,{forward:-1});assert.ok(a.z>before+.2)
 assert.equal(s.stars,0);assert.equal(s.health,100)
})
