import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,reset,nearby} from './game.js'
import {SharedWorld,applySnapshot} from './shared-world.js'
import {vehicle} from './traffic.js'
const idle={forward:0,side:0,brake:0,sprint:0,turn:0}
function room(){const s=newGame();s.cars=[];s.patrols=[];s.people=[];s.plan.walls=[];const w=new SharedWorld(s,'host','Timmy');w.add('guest','Kevin');return {s,w,g:w.players.get('guest').s}}
test('two players move in one world and only one player can occupy a shared car',()=>{
 const {s,w,g}=room(),c=vehicle(36,0,0,1,2)
 s.cars.push(c);Object.assign(s.player,{x:34,z:0});Object.assign(g.player,{x:38,z:0})
 w.action('guest','key','KeyE');assert.equal(g.car,c);assert.equal(c.netOwner,'guest');assert.equal(nearby(s),null)
 w.input('guest',{...idle,forward:1})
 for(let i=0;i<30;i++)w.step(idle,1/60)
 assert.ok(c.z<-.5);assert.ok(Math.abs(s.time-.5)<.0001);assert.ok(Math.abs(g.time-s.time)<.0001)
 w.remove('guest');assert.equal(c.netOwner,undefined);assert.equal(c.speed,0)
})
test('a shared register pays only one robber and guest respawn keeps the host world',()=>{
 const {s,w,g}=room(),b=s.plan.businesses.find(b=>b.id==='dealer');Object.assign(s.player,b.counter);Object.assign(g.player,b.counter)
 s.pistol=g.pistol=true
 w.action('host','key','KeyE');w.action('guest','key','KeyE')
 for(let i=0;i<190;i++)w.step(idle,1/60)
 assert.equal(s.cash+g.cash,1250*2+1650);assert.ok(s.robbed.has('dealer'))
 const cars=s.cars;g.damage(100,'Police fire');reset(g)
 assert.equal(s.cars,cars);assert.equal(g.cars,cars);assert.ok(g.robbed.has('dealer'));assert.equal(g.health,100)
})
test('snapshots synchronize doors, damage, police and players without replaying purchases or preserving a removed car',()=>{
 const {s,w,g}=room(),car=vehicle(5,1,0,8,4);car.engine=32;s.cars.push(car);s.plan.businesses[0].door.open=true
 w.refreshPlayers();const client=newGame()
 assert.ok(applySnapshot(client,structuredClone(w.snapshot('guest',true))))
 assert.equal(client.cars[0].engine,32);assert.equal(client.remotePlayers[0].name,'Timmy');assert.equal(client.plan.businesses[0].door.open,true)
 s.cars=[];g.cash=800;w.refreshPlayers();applySnapshot(client,structuredClone(w.snapshot('guest')))
 assert.equal(client.cars.length,0);assert.equal(client.cash,800)
 w.input('guest',{forward:Infinity,side:5,pitch:8,yaw:NaN});assert.equal(w.players.get('guest').input.forward,0);assert.equal(w.players.get('guest').input.side,1)
})
