import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,tick,use,interaction,reset} from './game.js'
import {buy} from './business.js'
import {overlaps} from './traffic.js'
import {bed,setTime,updateClock} from './clockwork.js'
import {updateAirSupport} from './response.js'

const run=(s,t)=>{for(let i=0;i<Math.ceil(t*60);i++)tick(s,{forward:0,side:0},1/60)}
test('ATM deposits and withdrawals preserve total money, save it and protect it from hospital fees',()=>{
 const s=newGame({cash:1200}),b=s.plan.businesses.find(b=>b.id==='bank')
 Object.assign(s.player,b.atm)
 use(s);assert.equal(s.store,'bank')
 assert.ok(buy(s,'deposit500'))
 assert.equal(s.cash,700);assert.equal(s.bank,500);assert.equal(s.stars,0)
 assert.ok(buy(s,'withdraw100'))
 assert.equal(s.cash,800);assert.equal(s.bank,400)
 assert.equal(buy(s,'withdraw500'),false)
 assert.ok(buy(s,'depositAll'))
 assert.equal(s.cash,0);assert.equal(s.bank,1200)
 assert.equal(buy(s,'deposit100'),false)
 const saved=newGame(JSON.parse(JSON.stringify({cash:s.cash,bank:s.bank,garage:s.garage})))
 assert.equal(saved.bank,1200)
 saved.damage(100,'Police fire');run(saved,4)
 assert.equal(saved.bank,1200);assert.equal(saved.cash,0)
 Object.assign(saved.player,saved.plan.businesses[0].atm)
 assert.ok(buy(saved,'withdrawAll'))
 assert.equal(saved.cash,1200);assert.equal(saved.bank,0)
})
test('buying a car charges once, creates an owned vehicle in a clear bay, and survives reload and reset',()=>{
 const s=newGame({cash:5000}),b=s.plan.businesses.find(b=>b.id==='dealer')
 assert.equal(buy(s,'canto'),false)
 Object.assign(s.player,b.counter);use(s)
 assert.equal(s.store,'dealer')
 assert.ok(buy(s,'canto'));assert.equal(s.cash,3800)
 const car=s.cars.find(c=>c.garageId)
 assert.ok(car.owned&&car.type===1)
 assert.ok(![...s.cars,...s.patrols].some(c=>c!==car&&overlaps(c,car)))
 assert.ok(buy(s,'juno'));assert.equal(s.cash,1000)
 assert.equal(buy(s,'solara'),false)
 const saved=newGame({cash:s.cash,garage:JSON.parse(JSON.stringify(s.garage))})
 assert.equal(saved.cars.filter(c=>c.garageId).length,2)
 reset(saved)
 assert.equal(saved.garage.length,2)
 assert.equal(saved.cars.filter(c=>c.garageId&&c.owned).length,2)
})
test('night advances automatically and sleeping at home restores health at morning without losing savings',()=>{
 const s=newGame({cash:800,bank:1500})
 setTime(s,19.49);updateClock(s,1)
 assert.ok(s.night)
 Object.assign(s.player,bed);s.health=40
 assert.equal(interaction(s).kind,'sleep')
 use(s);assert.ok(s.sleeping)
 run(s,2.6)
 assert.ok(!s.sleeping&&!s.night&&Math.abs(s.clock-8)<.01)
 assert.equal(s.health,100);assert.equal(s.bank,1500);assert.equal(s.cash,800)
 assert.equal(interaction(s),null)
 setTime(s,22);s.stars=1;use(s)
 assert.equal(s.sleeping,0)
 s.stars=0;Object.assign(s.player,{x:36,z:-18});use(s)
 assert.equal(s.sleeping,0)
})
test('bank robbery dispatches existing SWAT vans and launches a helicopter without teleporting them',()=>{
 const s=newGame(),b=s.plan.businesses.find(b=>b.id==='bank')
 const swat=s.patrols.filter(c=>c.swat),origins=swat.map(c=>({...c})),air={...s.aircraft}
 Object.assign(s.player,b.counter);use(s)
 assert.ok(s.bankAlert&&s.stars===3)
 run(s,.1)
 assert.ok(s.police.some(c=>c.swat)&&s.aircraft.active)
 for(const [i,c]of swat.entries())assert.ok(Math.hypot(c.x-origins[i].x,c.z-origins[i].z)<2)
 assert.ok(Math.hypot(s.aircraft.x-air.x,s.aircraft.z-air.z)<4)
 for(let i=0;i<1800;i++)updateAirSupport(s,1/60)
 assert.ok(Math.hypot(s.aircraft.x-air.x,s.aircraft.z-air.z)>100)
 assert.ok(Math.hypot(s.aircraft.x-s.player.x,s.aircraft.z-s.player.z)<70)
 s.health=10000;b.door.open=true
 for(let i=0;i<1350;i++)tick(s,{forward:0,side:0},1/30)
 assert.ok(s.police.some(c=>c.swat&&c.officer?.aim),'SWAT must reach the bank through real traffic and enter its door')
 s.stars=0
 updateAirSupport(s,.1)
 assert.ok(!s.aircraft.spotted&&!s.bankAlert)
})
