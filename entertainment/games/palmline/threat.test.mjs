import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,tick} from './game.js'
import {updateThreat,attack,switchMode} from './action.js'
import {vehicle} from './traffic.js'

function scene() {
 const s=newGame()
 Object.assign(s.player,{x:36,z:0,yaw:0})
 s.cars=[];s.patrols=[];s.police=[];s.plan.walls=[];s.thirdPerson=false;s.pitch=0;s.pistol=true;s.draw=0
 const path={length:100,point:n=>({x:36,z:-5-n,yaw:0})}
 const npc={...path.point(0),path,progress:0,phase:0,speed:1.5,style:3,fall:0,alert:0}
 s.people=[npc]
 return {s,npc}
}
const run=(s,t)=>{for(let i=0;i<Math.ceil(t*60);i++)tick(s,{forward:0,side:0},1/60)}

test('aiming raises civilian hands smoothly, stops walking and spends no ammunition',()=>{
 const {s,npc}=scene(),ammo=s.ammo
 run(s,.1)
 assert.ok(npc.handsUp>0&&npc.handsUp<.5&&npc.idle)
 run(s,.5)
 assert.equal(npc.handsUp,1)
 assert.equal(npc.progress,0)
 assert.equal(npc.z,-5)
 assert.equal(s.ammo,ammo)
 assert.equal(s.stars,0)
 assert.ok(Math.abs(npc.yaw)>2.9)
})
test('looking away or holstering the pistol lets the person lower their arms and resume',()=>{
 const {s,npc}=scene()
 run(s,.5)
 s.player.yaw=Math.PI
 run(s,2.2)
 assert.equal(npc.handsUp,0)
 assert.ok(npc.progress>0)
 s.player.yaw=0
 run(s,.5)
 assert.equal(npc.handsUp,1)
 switchMode(s)
 run(s,.7)
 assert.equal(npc.handsUp,0)
 assert.ok(!npc.idle)
})
test('aim must be on a visible nearby civilian rather than behind walls, vehicles or another person',()=>{
 const {s,npc}=scene()
 s.plan.walls=[{x:36,z:-2,w:2,d:.2,type:'wall'}]
 updateThreat(s,1)
 assert.equal(npc.handsUp,0)
 s.plan.walls=[];s.cars=[vehicle(36,-2,Math.PI/2,4,1)]
 updateThreat(s,1)
 assert.equal(npc.handsUp,0)
 s.cars=[];s.pitch=.8
 updateThreat(s,1)
 assert.equal(npc.handsUp,0)
 s.pitch=0
 const back={...npc,z:-8},side={...npc,x:39},far={...npc,z:-25}
 s.people.push(back,side,far)
 updateThreat(s,1)
 assert.equal(npc.handsUp,1)
 assert.ok([back,side,far].every(p=>!p.handsUp))
})
test('employees react in third person, while officers and fallen or dead people do not surrender',()=>{
 const {s,npc}=scene()
 s.thirdPerson=true;s.pitch=-.095;npc.employee=true
 run(s,.5)
 assert.equal(npc.handsUp,1)
 for(const patch of [{fall:2},{fall:0,dead:true},{dead:false,style:12}]) {
   Object.assign(npc,patch)
   updateThreat(s,.1)
   assert.equal(npc.handsUp,0)
 }
})
test('a shot remains fatal to a surrendering person and does not revive the hands-up pose',()=>{
 const {s,npc}=scene()
 run(s,.5)
 attack(s)
 assert.ok(npc.dead&&npc.fall)
 run(s,4)
 assert.equal(npc.handsUp,0)
 assert.equal(npc.fall,1.7)
})
