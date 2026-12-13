import {newGame,tick} from './game.js'
import {angle,distance} from './plan.js'
import {vehicle} from './traffic.js'
import {playerCommand,playerPurchase} from './commands.js'

const take=(o,keys)=>Object.fromEntries(keys.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]))
const carKeys='x z yaw type paint speed wheel steer fuel engine slip driver owned garageId garageKey garageBay homeSaved rental dents netOwner flooded responding unit swat disabled'.split(' ')
const humanKeys='x z yaw style phase speed pace fall fallBack idle dead bleed bruise flinch cheek handsUp threat looted employee aim swing guard exit cooldown'.split(' ')
const selfKeys='health cash jobs bank stash stashOpen garage ammo armor hair time clock night clockNight started stars escape hold horn crimeDelay bankAlert bankResponse pitch shake hurt stride ending cause fee countdown forwardSpeed sideSpeed pace gaitForward gaitSide guard runMode swimming diving depth air hazardDelay pistol cooldown swing side draw hitMarker walking sprinting stumble hitAngle jumpHeight jumpSpeed landing message messageTime store saveVersion heist'.split(' ')
const sharedKeys=['plan','cars','patrols','people','collected','robbed','impacts','wreckage','skids']
const idle={forward:0,side:0,turn:0,brake:0,sprint:0}
export const avatarState=(s,id,name)=>({...s.player,id,name,isPlayer:true,style:13,hair:s.hair,phase:s.stride,pace:Math.hypot(s.gaitForward,s.gaitSide),idle:!s.walking,
  forward:s.gaitForward/(s.pace||1),sideways:s.gaitSide/(s.pace||1),fall:s.ending==='WASTED'?1.7:s.stumble*2.87,
  aim:s.pistol,pitch:s.pitch,swing:s.swing,side:s.side,guard:s.guard,draw:s.draw,jumpHeight:s.jumpHeight,jumpSpeed:s.jumpSpeed,landing:s.landing,
  swimming:s.swimming,depth:s.depth,carId:s.car?.netId||null})
export class SharedWorld {
 constructor(s,id,name) {
  this.s=s;this.players=new Map([[id,{s,name,input:{...idle},lastInput:s.time}]])
  s.playerId=id;s.multiplayer=true;this.nextId=1
  s.peerCrime=(id,name,level)=>this.players.get(id)?.s.crime(name,level)
  this.identify()
 }
 identify() {
  for(const o of [...this.s.cars,...this.s.patrols,...this.s.people])if(!o.netId)o.netId='e'+this.nextId++
 }
 add(id,name,save={}) {
  if(this.players.size>=4||this.players.has(id))return false
  const clean={...save}
  for(const key of ['cash','bank','stash','jobs','ammo','armor'])if(clean[key]!==undefined)clean[key]=Math.min(1e9,Math.max(0,Math.floor(Number(clean[key])||0)))
  const s=newGame(clean)
  Object.assign(s,take(this.s,sharedKeys),{own:this.s.own,playerId:id,multiplayer:true,time:this.s.time,clock:this.s.clock})
  s.player.x=-1+(this.players.size-1)*1.1;s.player.z=.8;s.started=true
  this.players.set(id,{s,name:String(name||'Player').slice(0,18),input:{...idle},lastInput:this.s.time})
  return true
 }
 remove(id) {
  const p=this.players.get(id)
  if(!p||p.s===this.s)return
  for(const c of [...this.s.cars,...this.s.patrols])if(c.netOwner===id){delete c.netOwner;c.speed=0}
  for(const c of p.s.police){c.responding=false;c.officer=null;c.speed=0}
  this.players.delete(id);this.refreshPlayers()
 }
 input(id,data) {
  const p=this.players.get(id)
  if(!p||!data)return
  for(const key of Object.keys(idle))p.input[key]=Number.isFinite(data[key])?Math.max(-1,Math.min(1,data[key])):0
  if(!p.s.car&&Number.isFinite(data.yaw))p.s.player.yaw=angle(data.yaw)
  if(Number.isFinite(data.pitch))p.s.pitch=Math.max(-1.14,Math.min(1.15,data.pitch))
  if(typeof data.thirdPerson==='boolean')p.s.thirdPerson=data.thirdPerson
  p.lastInput=this.s.time
 }
 action(id,action,value) {
  const p=this.players.get(id)
  if(!p)return
  Object.assign(p.s,take(this.s,sharedKeys))
  if(action==='key')playerCommand(p.s,value)
  if(action==='buy')playerPurchase(p.s,value)
  Object.assign(this.s,take(p.s,sharedKeys));this.identify();this.refreshPlayers()
 }
 refreshPlayers() {
  this.identify()
  const avatars=[...this.players].map(([id,p])=>avatarState(p.s,id,p.name))
  for(const [id,p]of this.players)p.s.remotePlayers=avatars.filter(a=>a.id!==id)
  this.s.peerShots=[...this.players.values()].filter(p=>p.s!==this.s).flatMap(p=>p.s.shots)
  this.s.displayAircraft=[...this.players.values()].map(p=>p.s.aircraft).find(a=>a.active)||this.s.aircraft
 }
 step(input,elapsed) {
  const count=Math.ceil(elapsed*60),dt=elapsed/count
  for(let i=0;i<count;i++) {
   this.refreshPlayers()
   for(const p of this.players.values())if(p.s!==this.s) {
    Object.assign(p.s,take(this.s,sharedKeys),{time:this.s.time,clock:this.s.clock})
    tick(p.s,this.s.time-p.lastInput>1?idle:p.input,dt,false)
    Object.assign(this.s,take(p.s,sharedKeys))
   }
   tick(this.s,input,dt)
  }
  this.refreshPlayers()
 }
 snapshot(id,full=false) {
  this.identify()
  const entry=this.players.get(id),s=entry.s,focus=s.player
  const cars=[...this.s.cars,...this.s.patrols]
  return {kind:'world',full,id,self:take(s,selfKeys),player:{...s.player},car:s.car?.netId||null,own:s.own?.netId,
    target:s.target?take(s.target,['x','z','name']):null,police:s.police.map(c=>c.netId),
    cars:cars.filter(c=>full||distance(c,focus)<240||c.responding||c.netOwner).map(c=>({...take(c,carKeys),id:c.netId,
      detached:c.detached?Object.fromEntries(Object.keys(c.detached).map(k=>[k,true])):null,officer:c.officer?take(c.officer,humanKeys):null})),
    people:this.s.people.filter(p=>full||distance(p,focus)<90).map(p=>({...take(p,humanKeys),id:p.netId})),
    carIds:cars.map(c=>c.netId),peopleIds:this.s.people.map(p=>p.netId),
    players:[...this.players].filter(([other])=>other!==id).map(([other,p])=>avatarState(p.s,other,p.name)),
    shots:[...this.players.values()].flatMap(p=>p.s.shots),aircraft:s.aircraft,displayAircraft:this.s.displayAircraft,
    doors:this.s.plan.houses.map(h=>!!h.door.open),stores:this.s.plan.businesses.map(b=>!!b.door.open),
    robbed:[...this.s.robbed],collected:[...this.s.collected]}
 }
}

export function applySnapshot(s,data) {
 if(data.kind!=='world'||!Array.isArray(data.cars)||!data.self)return false
 const currentCar=s.car,oldPlayer={...s.player},oldCars=new Map((data.full?[]:[...s.cars,...s.patrols]).filter(c=>c.netId).map(c=>[c.netId,c]))
 if(data.full){s.cars=[];s.patrols=[];s.people=[]}
 for(const item of data.cars) {
  let c=oldCars.get(item.id)
  if(!c){c=vehicle(item.x,item.z,item.yaw,item.type,item.paint);(item.unit?s.patrols:s.cars).push(c)}
  const previous={x:c.x,z:c.z,yaw:c.yaw},dentKey=JSON.stringify([item.dents,item.detached]),dents=c.dents,detached=c.detached,officer=c.officer
  Object.assign(c,item,{netId:item.id,path:null,rejoin:null,pushTime:0,kickX:0,kickZ:0})
  if(officer&&item.officer){Object.assign(officer,item.officer);c.officer=officer}
  if(c.dentKey===dentKey){c.dents=dents;c.detached=detached}else c.dentKey=dentKey
  if(!data.full&&c===currentCar&&distance(previous,c)<1.5){c.x=previous.x+(c.x-previous.x)*.5;c.z=previous.z+(c.z-previous.z)*.5;c.yaw=previous.yaw+angle(c.yaw-previous.yaw)*.5}
 }
 const carIds=new Set(data.carIds),humanIds=new Set(data.peopleIds)
 s.cars=s.cars.filter(c=>carIds.has(c.netId));s.patrols=s.patrols.filter(c=>carIds.has(c.netId))
 const people=new Map(s.people.map(p=>[p.netId,p]))
 for(const item of data.people){let p=people.get(item.id);if(!p){p={};s.people.push(p)}Object.assign(p,item,{netId:item.id})}
 s.people=s.people.filter(p=>humanIds.has(p.netId))
 Object.assign(s,data.self,{playerId:data.id,multiplayer:true})
 const all=[...s.cars,...s.patrols],map=new Map(all.map(c=>[c.netId,c]))
 s.car=map.get(data.car)||null;s.own=map.get(data.own)||s.own;s.police=data.police.map(id=>map.get(id)).filter(Boolean)
 Object.assign(s.player,data.player)
 if(!data.full&&!s.car&&!s.takeover&&distance(oldPlayer,s.player)<1.5){s.player.x=oldPlayer.x+(s.player.x-oldPlayer.x)*.5;s.player.z=oldPlayer.z+(s.player.z-oldPlayer.z)*.5;s.player.yaw=oldPlayer.yaw}
 if(s.car)Object.assign(s.player,{x:s.car.x,z:s.car.z,yaw:s.car.yaw})
 const remote=new Map((s.remotePlayers||[]).map(p=>[p.id,p]))
 s.remotePlayers=data.players.map(p=>Object.assign(remote.get(p.id)||{},p))
 Object.assign(s,{target:data.target,shots:data.shots,aircraft:data.aircraft,displayAircraft:data.displayAircraft,robbed:new Set(data.robbed),collected:new Set(data.collected)})
 s.plan.houses.forEach((h,i)=>h.door.open=data.doors[i]);s.plan.businesses.forEach((b,i)=>b.door.open=data.stores[i])
 return true
}
