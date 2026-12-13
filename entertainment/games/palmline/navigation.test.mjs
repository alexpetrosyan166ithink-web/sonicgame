import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,tick} from './game.js'
import {vehicle,touches,offset,ambient,pedestrianStep} from './traffic.js'
import {blocked,X,Z} from './plan.js'

const run=(s,t,keys={})=>{for(let i=0;i<Math.ceil(t*60);i++)tick(s,{forward:0,side:0,...keys},1/60)}

test('signal poles stop a sprinting player and a fast car at the visible pole',()=>{
 const s=newGame()
 s.cars=[];s.patrols=[];s.people=[]
 for(const x of X)for(const z of Z)for(const dx of [-6.68,6.68])for(const dz of [-6.68,6.68])
   assert.ok(blocked(s.plan,x+dx,z+dz,.03,false))
 const pole=s.plan.walls.find(w=>w.type==='trafficLight'&&Math.abs(w.x-42.68)<.01&&Math.abs(w.z+11.32)<.01)
 Object.assign(s.player,{x:pole.x,z:pole.z+2,yaw:0})
 run(s,1,{forward:1,sprint:1})
 assert.ok(s.player.z>=pole.z+.39&&s.player.z<pole.z+.5)
 assert.equal(s.walking,false)
 s.car=s.own;s.cars=[s.car]
 Object.assign(s.car,{x:pole.x-9,z:pole.z,yaw:Math.PI/2,speed:32})
 run(s,.7,{forward:1})
 assert.ok(s.car.x<pole.x-2.35&&s.car.x>pole.x-2.7)
 assert.ok(Math.abs(s.car.speed)<.1&&s.car.dents.front)
 assert.equal(s.health,100)
 assert.equal(s.stars,0)
 for(const light of s.plan.walls.filter(w=>w.type==='streetlight'))
   assert.ok(blocked(s.plan,light.x,light.z,.03,false))
})

test('pedestrians spawn clear of cars, signal poles and sidewalk fixtures',()=>{
 const s=newGame(),cars=[...s.cars,...s.patrols]
 for(const p of s.people) {
   assert.ok(!cars.some(c=>touches(p,c,.3)))
   assert.ok(!blocked(s.plan,p.x,p.z,.3,false))
 }
})

test('walkers wait for parked vehicles, resume when clear, and fleeing drivers cannot cross cars',()=>{
 for(const [type,yaw]of [[4,0],[8,Math.PI/2],[1,.63]]) {
   const s=newGame(),v=vehicle(36,-40,yaw,type,1),start={...offset(v,0,-7),yaw}
   s.plan.walls=[];s.cars=[v];s.patrols=[];s.car=null
   Object.assign(s.player,offset(start,8,0))
   const path={length:100,point:t=>({...offset(start,0,t),yaw})}
   const p={...start,path,progress:0,speed:2,phase:0,fall:0,alert:0,life:60}
   s.people=[p]
   for(let i=0;i<300;i++) {
     s.time+=1/60;ambient(s,1/60)
     assert.ok(!touches(p,v,.3),'walker entered the vehicle')
   }
   assert.ok(p.idle&&p.progress>3&&p.progress<5)
   const waited=p.progress
   s.cars=[]
   for(let i=0;i<90;i++){s.time+=1/60;ambient(s,1/60)}
   assert.ok(p.progress>waited+2.9&&!p.idle)
   Object.assign(p,start,{path:null})
   s.cars=[v]
   for(let i=0;i<300;i++) {
     s.time+=1/60;ambient(s,1/60)
     assert.ok(!touches(p,v,.3),'fleeing driver entered the vehicle')
   }
   assert.equal(pedestrianStep(s.plan,start,offset(start,0,14),[v]),false)
 }
})

test('a creeping car pushes a standing pedestrian outside its body without a jump on resuming',()=>{
 const s=newGame(),v=vehicle(36,-32,0,1,2)
 s.plan.walls=[];s.cars=[v];s.patrols=[];s.car=null
 Object.assign(s.player,{x:44,z:-40})
 const path={length:100,point:t=>({x:36,z:-40-t,yaw:0})}
 const p={...path.point(0),path,progress:0,speed:0,phase:0,fall:0,alert:0}
 s.people=[p];v.speed=1
 for(let i=0;i<200;i++) {
   v.z-=.04
   ambient(s,1/60)
   assert.ok(!touches(p,v,.3),'traffic left a standing person inside its body')
 }
 s.cars=[];p.speed=1.5
 for(let i=0;i<240;i++) {
   const from={...p}
   ambient(s,1/60)
   assert.ok(Math.hypot(p.x-from.x,p.z-from.z)<.04,'returning to the route jumped')
 }
 assert.ok(p.progress>0)
})
