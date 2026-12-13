import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,tick,use,interaction} from './game.js'
import {vehicle,bulletDent} from './traffic.js'
import {enginePower} from './engine.js'
const run=(s,time,keys={})=>{for(let i=0;i<Math.ceil(time*60);i++)tick(s,{forward:0,side:0,...keys},1/60)}
function setup(speed=0) {
 const s=newGame();s.car=s.own;s.cars=[s.car];s.patrols=[];s.people=[];s.plan.walls=[]
 Object.assign(s.car,{x:36,z:0,yaw:0,speed})
 return s
}
test('light contacts leave the engine healthy but a heavy frontal crash causes mechanical damage without player injury',()=>{
 for(const speed of [6,40]) {
   const s=setup(speed);s.plan.walls=[{x:36,z:-5.4,w:8,d:.2,type:'wall'}]
   run(s,1)
   if(speed===6)assert.equal(s.car.engine,100)
   else assert.ok(s.car.engine<55&&s.car.engine>20)
   assert.equal(s.health,100);assert.equal(s.stars,0)
 }
})
test('engine damage reduces acceleration, can stall, and service restores power and missing doors',()=>{
 const healthy=setup(),damaged=setup(),stalled=setup()
 damaged.car.engine=28;stalled.car.engine=0
 for(const s of [healthy,damaged,stalled])run(s,2,{forward:1})
 assert.ok(damaged.car.speed<healthy.car.speed*.65)
 assert.equal(stalled.car.speed,0);assert.equal(enginePower(stalled.car),0)
 Object.assign(stalled.car,{x:0,z:-43,speed:0,detached:{leftDoor:{}}})
 Object.assign(stalled.player,{x:0,z:-43});stalled.car.dents={left:{amount:1}}
 assert.equal(interaction(stalled).kind,'service');use(stalled)
 assert.equal(stalled.car.engine,100);assert.equal(stalled.car.detached,null)
 assert.equal(enginePower(stalled.car),1)
})
test('shots can damage the front engine bay while rear and door shots remain body damage',()=>{
 const c=vehicle(0,0,0,1,2)
 bulletDent(c,{x:0,z:2.4},{x:0,z:-1},.65)
 bulletDent(c,{x:1,z:0},{x:-1,z:0},.65)
 assert.equal(c.engine,100)
 for(let i=0;i<12;i++)bulletDent(c,{x:0,z:-2.4},{x:0,z:1},.65)
 assert.equal(c.engine,0)
})
test('a hard side collision physically detaches the struck door while a gentle side collision keeps it attached',()=>{
 for(const speed of [6,40]) {
   const s=setup(speed),target=vehicle(36,-6,Math.PI/2,1,2)
   s.cars.push(target);run(s,1)
   if(speed===6)assert.equal(target.detached,null)
   else assert.ok(target.detached?.rightDoor||target.detached?.leftDoor)
   assert.equal(target.engine,100)
 }
})
