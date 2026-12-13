import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,tick} from './game.js'
import {vehicle,touches,offset,ambient,pedestrianStep,occupied} from './traffic.js'
import {blocked,X,Z} from './plan.js'
import {highway,highwayBends,bendPoint,expressRoute} from './region.js'
import {moveVehicle} from './collision.js'

const run=(s,t,keys={})=>{for(let i=0;i<Math.ceil(t*60);i++)tick(s,{forward:0,side:0,...keys},1/60)}

test('all six Mirage entrance lanes stay drivable across the full visible road width',()=>{
 const s=newGame()
 for(const lane of [-12,-8,-4,4,8,12])for(let x=-552;x<=-476;x+=2)
   assert.ok(!blocked(s.plan,x,-18+lane,1,true),JSON.stringify({x,lane}))
})
test('both highway ends have continuous paved bends for every lane',()=>{
 const s=newGame()
 s.cars=[s.own];s.patrols=[];s.people=[]
 for(const bend of highwayBends)for(const lane of [-12,-8,-4,4,8,12]) {
   const c=s.own,radius=bend.radius+lane,start=bendPoint(bend,0,radius)
   Object.assign(c,start,{yaw:bend.sign<0?0:Math.PI,speed:20,kickX:0,kickZ:0,spin:0,impact:0,dents:null})
   for(let i=1;i<=100;i++) {
     const t=i/100,p=bendPoint(bend,t,radius),yaw=Math.atan2(Math.sin(t*Math.PI/2),-bend.sign*Math.cos(t*Math.PI/2))
     assert.ok(!blocked(s.plan,p.x,p.z,1,true))
     moveVehicle(s,c,{...c,...p,yaw},radius*Math.PI/200/20)
     assert.ok(Math.hypot(c.x-p.x,c.z-p.z)<.01,JSON.stringify({bend:bend.sign,lane,t,car:c}))
   }
   assert.equal(c.dents,null)
   for(let x=bend.x;x<-192;x+=3)assert.ok(!blocked(s.plan,x,bend.z+bend.sign*radius,1,true))
 }
})

test('highway traffic follows both exits and returns through city streets without leaving the road',()=>{
 const s=newGame()
 for(const side of [-1,1])for(const lane of [4,8,12]) {
   const path=expressRoute(side,lane)
   for(let at=0;at<path.length;at+=.8)assert.ok(!occupied(s.plan,{...path.point(at),type:4}))
   assert.ok(Math.hypot(path.point(0).x-path.point(path.length-.01).x,path.point(0).z-path.point(path.length-.01).z)<.02)
 }
})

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
