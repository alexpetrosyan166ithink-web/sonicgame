import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,tick,use} from './game.js'
import {vehicle,bulletDent} from './traffic.js'
import {breakParts,panelAt,fragmentPose} from './wreckage.js'
const run=(s,time)=>{for(let i=0;i<time*60;i++)tick(s,{forward:0,side:0},1/60)}
function impact(speed,yaw=0) {
 const s=newGame();s.car=s.own;s.cars=[s.car];s.patrols=[];s.people=[]
 Object.assign(s.car,{x:36,z:0,yaw,speed})
 s.plan.walls=[{x:36,z:-5.4,w:8,d:.2,type:'wall'}]
 return s
}
test('light bumps, repeated taps, bullets and fast glancing scrapes keep panels attached',()=>{
 const s=impact(7);run(s,.7)
 assert.ok(s.car.dents);assert.equal(s.car.detached,null);assert.equal(s.wreckage.length,0)
 for(let i=0;i<20;i++) {
   breakParts(s,s.car,{point:{x:36,z:s.car.z-2.3},n:{x:0,z:1},width:1.8},7,{x:0,z:-7},4.6)
   bulletDent(s.car,{x:36,z:s.car.z-2.3},{x:0,z:1},.65)
 }
 assert.equal(s.car.detached,null)
 const scrape=impact(44,.05);scrape.plan.walls=[{x:37.2,z:-10,w:.2,d:20,type:'wall'}]
 run(scrape,.6);assert.equal(scrape.car.detached,null)
})
test('a hard frontal crash removes the bumper and hood once, while keeping the rear and doors attached',()=>{
 const s=impact(40);run(s,.1)
 assert.deepEqual(Object.keys(s.car.detached).sort(),['frontBumper','hood'])
 assert.equal(s.wreckage.length,2);assert.equal(s.health,100);assert.equal(s.stars,0)
 run(s,.5);assert.equal(s.wreckage.length,2)
 for(const part of s.wreckage) {
   const a=fragmentPose(part,{x:0,y:.6,z:-1.6},0,0),b=fragmentPose(part,{x:0,y:.6,z:-1.6},.3,0)
   assert.ok(b.y>a.y&&Math.abs(b.z-a.z)>.5)
   const rest=fragmentPose(part,{x:0,y:.6,z:-1.6},5,0)
   assert.ok(rest.settled&&Number.isFinite(rest.x+rest.y+rest.z))
   assert.ok(Math.abs(Math.sin(rest.rz))<.001)
 }
})
test('rear and side impacts detach only the contacted end or door',()=>{
 const s=newGame(),c=vehicle(0,0,0,1,2);s.wreckage=[]
 breakParts(s,c,{point:{x:0,z:2.4},n:{x:0,z:-1},width:1.8},38,{x:0,z:12},4.8)
 assert.deepEqual(Object.keys(c.detached).sort(),['rearBumper','trunk'])
 breakParts(s,c,{point:{x:1,z:0},n:{x:-1,z:0},width:1},31,{x:7,z:0},4.8)
 assert.ok(c.detached.rightDoor&&!c.detached.leftDoor&&!c.detached.hood)
 assert.equal(panelAt(0,.5,-2.4,4.8,1.47),'frontBumper')
 assert.equal(panelAt(.2,.9,-1.4,4.8,1.47),'hood')
 assert.equal(panelAt(.94,.7,0,4.8,1.47),'rightDoor')
 assert.equal(panelAt(0,1.47,0,4.8,1.47),null)
})
test('service reattaches missing panels and clears dents without charging more than available cash',()=>{
 const s=impact(40);run(s,.1)
 Object.assign(s.car,{x:0,z:-43,speed:0});Object.assign(s.player,{x:0,z:-43});s.cash=12
 use(s)
 assert.equal(s.car.detached,null);assert.equal(s.car.dents,null);assert.equal(s.cash,0)
})
