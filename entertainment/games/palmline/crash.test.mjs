import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,tick,use,interaction} from './game.js'
import {vehicle,overlaps,bulletDent} from './traffic.js'
import {attack} from './action.js'
import {deformPoint} from './dents.js'
import {buy,items} from './business.js'
import {blocked,route,home} from './plan.js'
import {highway} from './region.js'

const run=(s,t,keys={})=>{for(let i=0;i<Math.ceil(t*60);i++)tick(s,{forward:0,side:0,...keys},1/60)}
function drive(speed=24) {
 const s=newGame()
 s.car=s.own
 Object.assign(s.car,{x:36,z:0,yaw:0,speed})
 s.cars=[s.car];s.patrols=[];s.people=[];s.plan.walls=[]
 return s
}
test('ramming moves the target, transfers momentum and does not reverse the player',()=>{
 const s=drive(24),other=vehicle(36,-5.5,0,1,2)
 s.cars.push(other)
 run(s,.45)
 assert.ok(other.z<-7&&s.car.z<-.5)
 assert.ok(s.car.speed>2&&s.car.speed<22)
 assert.ok(!overlaps(s.car,other))
 assert.ok(s.car.dents.front&&other.dents.rear)
 assert.equal(s.stars,0)
 assert.equal(s.health,100)
})
test('a glancing scrape loses less speed than a direct concrete collision',()=>{
 const scrape=drive(),direct=drive()
 Object.assign(scrape.car,{x:35.8,yaw:.14})
 scrape.plan.walls=[{x:37.3,z:-10,w:.2,d:20,type:'wall'}]
 direct.plan.walls=[{x:36,z:-5.3,w:6,d:.2,type:'wall'}]
 run(scrape,.5);run(direct,.5)
 assert.ok(scrape.car.speed>17)
 assert.ok(Math.abs(direct.car.speed)<.5)
 assert.ok(scrape.car.dents.right)
 assert.ok(direct.car.dents.front)
 assert.ok(direct.car.z>-3.1)
})
test('corner impacts deform the contact area while the opposite corner keeps its shape',()=>{
 const s=drive()
 s.plan.walls=[{x:36.76,z:-5.4,w:.19,d:.2,type:'post'}]
 run(s,.3)
 const dent=s.car.dents.front
 assert.ok(dent.marks[0].center>.4)
 const right=deformPoint(.77,.62,-2.3,s.car.dents,4.6)
 const left=deformPoint(-.77,.62,-2.3,s.car.dents,4.6)
 assert.ok(right.z>-2.1)
 assert.equal(left.z,-2.3)
 assert.ok(right.wear>0&&left.wear===0)
})
test('repeated impacts keep distinct marks on the same panel',()=>{
 const c=vehicle(0,0,0,1,1)
 bulletDent(c,{x:.7,z:-2.4},{x:0,z:-1},.7)
 bulletDent(c,{x:-.7,z:-2.4},{x:0,z:-1},.7)
 assert.equal(c.dents.front.marks.length,2)
 const middle=deformPoint(0,.7,-2.4,c.dents,4.8)
 assert.equal(middle.z,-2.4)
 assert.ok(deformPoint(.7,.7,-2.4,c.dents,4.8).z>-2.4)
})
test('shots hit vehicle panels, spend ammo and are blocked by concrete',()=>{
 const s=drive(0)
 s.car=null;s.thirdPerson=false;s.pitch=-.21;s.pistol=true
 Object.assign(s.player,{x:36,z:3,yaw:0})
 Object.assign(s.own,{x:36,z:-2})
 const ammo=s.ammo
 attack(s)
 assert.ok(s.own.dents.rear&&s.hitMarker)
 assert.equal(s.ammo,ammo-1)
 const old=s.own.dents
 s.cooldown=0;s.plan.walls=[{x:36,z:1,w:2,d:.15,type:'wall'}]
 attack(s)
 assert.equal(s.own.dents,old)
 s.ammo=0;s.cooldown=0
 attack(s)
 assert.equal(s.ammo,0)
})
test('bank, gun shop, barber and market have walkable entrances and working services',()=>{
 const s=newGame()
 s.cars=[];s.patrols=[];s.people=[]
 assert.equal(s.plan.businesses.length,5)
 for(const b of s.plan.businesses) {
   Object.assign(s.player,{x:b.door.x,z:b.door.z+1,yaw:0})
   assert.equal(interaction(s).kind,'businessDoor')
   assert.ok(blocked(s.plan,b.door.x,b.door.z,.3,false))
   use(s)
   assert.ok(b.door.open&&!blocked(s.plan,b.door.x,b.door.z,.3,false))
   Object.assign(s.player,b.counter)
   if(b.id==='bank') {
     const cash=s.cash
     use(s)
     assert.equal(s.stars,3)
     run(s,5.1)
     assert.equal(s.cash,cash+2400)
     use(s);run(s,.1)
     assert.equal(s.cash,cash+2400)
   } else {
     s.pistol=false
     use(s)
     assert.equal(s.store,b.id)
     s.health=25
     const item=items[b.id][0],cash=s.cash
     assert.ok(buy(s,item.id))
     assert.equal(s.cash,cash-item.price)
     if(b.id==='arms')assert.ok(s.pistol&&s.ammo>36)
     if(b.id==='barber'){assert.ok(buy(s,'buzz'));assert.equal(s.hair,'buzz')}
     if(b.id==='market')assert.equal(s.health,25+item.heal)
     s.store=null
   }
 }
})
test('wallet looting stays quiet but gas-station and house robberies summon patrols',()=>{
 const s=newGame()
 s.cars=[];s.people=[{x:0,z:.15,fall:2,style:3}];s.patrols=[]
 use(s)
 assert.equal(s.stars,0)
 const wallet=s.cash
 use(s)
 assert.equal(s.cash,wallet)
 Object.assign(s.player,{x:6.35,z:-37.9})
 use(s)
 assert.ok(s.stars===2&&s.cash===wallet+420)
 const amount=s.cash
 use(s)
 assert.equal(s.cash,amount)
 s.crimeDelay=0;s.stars=0
 const h=s.plan.houses[0]
 Object.assign(s.player,{x:h.door.x,z:h.door.z-1})
 use(s)
 assert.ok(h.door.open&&s.stars>0)
})
test('a robbery interrupted by leaving pays nothing and may be restarted',()=>{
 const s=newGame(),b=s.plan.businesses[0],cash=s.cash
 s.cars=[];s.people=[];s.patrols=[]
 Object.assign(s.player,b.counter)
 use(s);run(s,1)
 Object.assign(s.player,{x:36,z:0})
 run(s,.1)
 assert.equal(s.cash,cash)
 assert.equal(s.heist,null)
 Object.assign(s.player,b.counter)
 use(s);run(s,5.2)
 assert.equal(s.cash,cash+2400)
})
test('shop purchases check money and location, armor absorbs police damage',()=>{
 const s=newGame({cash:10}),b=s.plan.businesses.find(b=>b.id==='arms')
 Object.assign(s.player,b.counter)
 assert.equal(buy(s,'armor'),false)
 assert.equal(s.cash,10)
 s.cash=400
 assert.ok(buy(s,'armor'))
 const health=s.health
 s.damage(12,'Police fire')
 assert.ok(s.armor<100&&s.health>health-3)
 Object.assign(s.player,home)
 assert.equal(buy(s,'ammo'),false)
})
test('the expanded city and all six highway lanes remain traversable',()=>{
 const s=newGame()
 assert.equal(s.plan.blocks.length,150)
 assert.ok(s.plan.buildings.some(b=>b.h>150))
 for(const side of [-1,1])for(const lane of [4,8,12])for(let z=highway.north+65;z<highway.south-65;z+=12)
   assert.ok(!blocked(s.plan,highway.x+side*lane,z,1,true))
 for(const target of [{x:-566,z:520},{x:36,z:-1000},{x:108,z:980}]) {
   const points=route(home,target)
   assert.ok(points.length>1)
   for(const p of points)assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z))
 }
})
