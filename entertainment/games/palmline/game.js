import { angle, clamp, distance, home, makePlan, route, sites, blocked, fires, swimLine, diveLine, stations } from './plan.js'
import { ambient, models, occupied, offset, populate, relative, touches, vehicleHit, updateInjuries, strideLength, crash, pedestrianStep, overlaps } from './traffic.js'
import { officerAction, updatePunch, updateThreat, clearFraction } from './action.js'
import { moveVehicle, velocity, pushedTraffic,separateCars } from './collision.js'
import {shopAction,updateHeist,businessAt} from './business.js'
import {restoreGarage,garageAction,saveCar,atGarage,garageRecord} from './garage.js'
import {setTime,updateClock,sleepAction,startSleep,updateSleep} from './clockwork.js'
import {createAirSupport,updateAirSupport} from './response.js'
import {enginePower} from './engine.js'
import {updateJump} from './jump.js'
import {stashAction,atStash} from './stash.js'
import {rentalAction,rentJet,updateFlooding,rental} from './marina.js'

const approach = (a, b, k) => a + clamp(b - a, -k, k)
export function newGame(save = {}) {
  const plan = makePlan()
  const s = {
    plan, ...populate(plan), player: { ...home, z: 1.25, yaw: 0 }, pitch: -.095,
    time: 0, health: 100, cash: save.cash ?? 1250, jobs: save.jobs || 0, target: null,
    car: null, police: [], nextUnit: 0, stars: 0, escape: 0, hold: 0, horn: 0, crimeDelay: 0,
    collected: new Set(),
    bank:Math.max(0,Math.floor(Number(save.bank)||0)),
    stash:Math.max(0,Math.floor(Number(save.stash)||0)),stashOpen:false,jumpHeight:0,jumpSpeed:0,landing:0,
    garage:Array.isArray(save.garage)?save.garage.filter(c=>Number.isInteger(c.type)&&c.type>=0&&c.type<10&&Number.isInteger(c.id)&&c.paint>=0&&c.paint<10).slice(0,8).map(garageRecord):[],
    aircraft:createAirSupport(),bankAlert:false,bankResponse:0,clock:17.7,clockNight:false,sleeping:0,
    robbed:new Set(),heist:null,store:null,ammo:save.ammo??36,armor:save.armor??0,hair:save.hair||'cap',
    shake: 0, hurt: 0, stride: 0, ending: '', cause: '', fee: 0, countdown: 0, takeover: null,
    forwardSpeed: 0, sideSpeed: 0, pace: 0, gaitForward: 0, gaitSide: 0, guard: 0, runMode: false,
    swimming: false, diving: false, depth: 0, air: 100, hazardDelay: 0,
    thirdPerson: true, pistol: false, cooldown: 0, swing: 0, side: 1, draw: 0, hitMarker: 0,
    shots: [], skids: [], impacts: [], wreckage:[], walking: false, sprinting: false, stumble: 0, hitAngle: null,
    message: '', messageTime: 0, night: false, hood: false, started: false,
    notice(message, duration = 2.8) { this.message = message; this.messageTime = duration },
    crime(name, level = 1) {
      if (this.ending) return
      if (this.crimeDelay <= 0 || this.lastCrime !== name) {
        this.stars = Math.min(5, this.stars + level)
        this.lastCrime = name
        this.crimeDelay = 1.35
        this.notice(name + '  /  Police dispatched', 3)
      }
      this.escape = 0
    },
    damage(amount, cause) {
      if (this.ending || this.car) return
      if(cause==='Police fire'&&this.armor) {
        const absorbed=Math.min(this.armor,amount*.8)
        this.armor-=absorbed
        amount-=absorbed
      }
      this.hitAngle = null
      this.health = Math.max(0, this.health - amount)
      this.hurt = .6
      this.shake = .38
      if (!this.health) {
        this.cause = cause
        end(this, 'WASTED')
      }
    }
  }
  setTime(s,Number.isFinite(save.clock)?save.clock:17.7)
  restoreGarage(s)
  return s
}

function end(s, title) {
  if (s.ending) return
  s.ending = title
  s.countdown = 3.8
  s.fee = Math.min(s.cash, title === 'WASTED' ? 150 : 250)
  s.cash -= s.fee
}
export function reset(s) {
  if(s.multiplayer) {
    const fresh=newGame({cash:s.cash,jobs:s.jobs,hair:s.hair,ammo:s.ammo,bank:s.bank,stash:s.stash,garage:s.garage,clock:s.clock})
    if(s.car)delete s.car.netOwner
    for(const c of s.police){c.responding=false;c.officer=null;c.speed=0}
    const keep={plan:s.plan,cars:s.cars,people:s.people,patrols:s.patrols,own:s.own,time:s.time,collected:s.collected,robbed:s.robbed,
      playerId:s.playerId,multiplayer:true,remotePlayers:s.remotePlayers,thirdPerson:s.thirdPerson}
    Object.assign(s,fresh,keep)
    return
  }
  const { night, cash, jobs, plan, time, thirdPerson, collected,robbed,hair,ammo,bank,stash,garage,clock,clockNight } = s
  for (const h of plan.houses) h.door.open = false
  for (const b of plan.businesses)b.door.open=false
  Object.assign(s, newGame({ cash, jobs, hair,ammo,bank,stash,garage,clock }), { night, clockNight, plan, time, thirdPerson, collected,robbed })
}
export function nearby(s) {
  let choice = null, best = Infinity
  for (const c of s.cars) {
    if(c.netOwner&&c.netOwner!==s.playerId||c.flooded>2)continue
    const d = distance(s.player, c)
    if (d > 5.2 || d > best) continue
    if (d > 3.45 && !c.driver) continue
    const mid = { x: (s.player.x + c.x) / 2, z: (s.player.z + c.z) / 2 }
    if (blocked(s.plan, mid.x, mid.z, .05, false)) continue
    choice = c
    best = d
  }
  return choice
}
function doorPoint(s, v) {
  for (const side of [-1.9, 1.9, -2.6, 2.6, 0]) for (const forward of [0, -1, -3.3, 3.3]) {
    const p = offset(v, side, forward)
    if (!blocked(s.plan, p.x, p.z, .36, false) && ![...s.cars, ...s.patrols].some(c => touches(p, c, .32))) return p
  }
}
function enter(s, c) {
  s.car = c
  s.forwardSpeed = s.sideSpeed = s.pace = s.guard = 0
  s.gaitForward = s.gaitSide = 0
  s.runMode = s.walking = s.sprinting = false
  s.pistol = false
  s.swing = 0
  s.started = true
  s.pitch = -.09
  s.takeover = null
  c.driver = 0
  c.express=false;c.rejoin=null;c.pushTime=0
  c.owned = true
  if(s.playerId)c.netOwner=s.playerId
  Object.assign(s.player, { x: c.x, z: c.z, yaw: c.yaw })
  if (!s.stars) s.notice(models[c.type].name + '  /  M opens the city map')
}
export function interaction(s) {
  if (s.ending || s.takeover || s.swimming || s.stumble || s.sleeping || s.jumpHeight) return null
  const p = s.player
  const marina=rentalAction(s)
  if(marina)return marina
  const garage=garageAction(s)
  if(garage)return garage
  if (s.car) {
    if (Math.abs(s.car.speed) < 1 && stations.some(f => distance(p, f)<5.7) && (s.car.dents || s.car.fuel < 99.95 || s.car.engine<100)) {
      const fee = Math.min(s.cash, (s.car.dents ? 35 : 0) + Math.ceil((100-s.car.fuel)*.4+(100-(s.car.engine??100))*.7))
      return {kind:'service', label:(s.car.dents||s.car.engine<100 ? 'Repair + fuel' : 'Refuel') + '  ·  $' + fee, button:'Service', fee}
    }
    return null
  }
  for(const [id,f] of stations.entries()) {
    const till={x:f.x+6.35,z:f.z+5.1}
    if(distance(p,till)<2.1)return {kind:'gasRob',id,label:s.robbed.has('gas'+id)?'Gas-station till emptied':'Rob gas station  ·  $420',button:'Rob'}
  }
  const business=shopAction(s)
  if(business)return business
  const stash=stashAction(s)
  if(stash)return stash
  const sleep=sleepAction(s)
  if(sleep)return sleep
  for (const person of s.people) {
    if (!person.looted && person.fall > .25 && distance(p,person)<2.15 && clearFraction(s.plan,p,person)===1) {
      return {kind:'wallet', label:'Loot wallet', button:'Loot', person, cash:15+person.style*4}
    }
  }
  for (const house of s.plan.houses) {
    if (!house.door.open && distance(p,house.door)<2.15) {
      return {kind:'door', label:'Break into house', button:'Enter', house}
    }
    if (house.door.open && !s.collected.has(house.id) && distance(p,house.desk)<2.25) {
      return {kind:'cash', label:'Take $'+house.cash, button:'Loot', house, cash:house.cash}
    }
  }
  return null
}

function interact(s, action) {
  if(action.kind==='rentJet') {
    const jet=rentJet(s)
    if(jet){enter(s,jet);s.notice('Jet ski rented / WASD to ride / E to get off',4)}
  }else if(action.kind==='returnJet') {
    s.cars=s.cars.filter(c=>c!==s.car);s.car=null;s.swimming=false
    Object.assign(s.player,{x:rental.x,z:rental.z+1,yaw:0});s.notice('Jet ski returned. Thanks for riding!')
  }else if(action.kind==='saveCar') {
    saveCar(s)
  }else if(action.kind==='garage') {
    s.store='garage'
  }else if(action.kind==='stash') {
    if(s.stashOpen)s.store='stash'
    else {s.stashOpen=true;s.notice('Floorboards lifted. Press E to hide or take cash.')}
  }else if(action.kind==='sleep') {
    startSleep(s)
  }else if(action.kind==='businessDoor') {
    action.business.door.open=!action.business.door.open
    s.notice(action.business.door.open?'Welcome to '+action.business.name:'Door closed')
  }else if(action.kind==='shop') {
    s.store=action.business.id
  }else if(action.kind==='register') {
    if(s.robbed.has(action.business.id))return s.notice('This register is empty')
    if(s.heist)return
    s.heist={id:action.business.id,left:3}
    s.crime('Store robbery',2)
    s.notice('Hold up the register. Stay by the counter.',3)
  }else if(action.kind==='bank') {
    if(s.robbed.has(action.business.id))return s.notice('This vault is empty')
    if(s.heist)return
    s.heist={id:action.business.id,left:5}
    s.bankAlert=true
    s.bankResponse=45
    s.crime('Bank robbery',3)
    s.notice('Bank alarm  ·  SWAT and helicopter dispatched',5)
  }else if(action.kind==='gasRob') {
    const id='gas'+action.id
    if(s.robbed.has(id))return s.notice('This till is empty')
    s.robbed.add(id)
    s.cash+=420
    s.crime('Gas station robbery',2)
    s.notice('Till emptied  +$420  ·  Police dispatched',4)
  }else if (action.kind === 'service') {
    s.cash -= action.fee
    s.car.dents = null
    s.car.detached = null
    s.car.engine = 100
    s.car.fuel = 100
    s.car.speed = 0
    s.car.kickX=s.car.kickZ=s.car.spin=0
    s.notice('Service complete  ·  −$' + action.fee)
  } else if (action.kind === 'door') {
    action.house.door.open = true
    s.crime('Break-in')
    if (!s.collected.has(action.house.id)) s.notice('Police dispatched  ·  Check the desk')
  } else {
    if (action.person) action.person.looted = true
    else s.collected.add(action.house.id)
    s.cash += action.cash
    if(action.kind!=='wallet')s.crime('Theft')
    s.notice('Cash  +$' + action.cash + (action.kind==='wallet'?'':'  ·  Police alerted'))
  }
}

export function use(s) {
  if (s.ending || s.takeover || s.stumble || s.sleeping || s.jumpHeight) return
  const action = interaction(s)
  if (action) return interact(s, action)
  if (s.swimming) {
    const jet=nearby(s)
    if(jet?.type===10)return enter(s,jet)
    if (s.player.x < diveLine) return s.notice('Swim toward the buoys to dive')
    s.diving = !s.diving
    return
  }
  if (s.car) {
    const c = s.car
    if (Math.abs(c.speed) > 4) return s.notice('Slow down to get out')
    const p = doorPoint(s, c)
    if (!p) return s.notice('Door blocked')
    c.speed = 0
    Object.assign(s.player, p, { yaw: c.yaw })
    s.car = null
    delete c.netOwner
    s.hood = false
    return
  }
  const c = nearby(s)
  if (!c) return s.notice('Move closer to a car or a house door')
  c.speed = 0
  if (c.driver) {
    const door = doorPoint(s, c)
    if (!door) return s.notice('Door blocked')
    c.path = null
    if(s.playerId)c.netOwner=s.playerId
    s.takeover = { car: c, door, start: { ...s.player }, t: 0 }
    s.crime('Carjacking', 2)
  } else {
    if (!c.owned) s.crime('Vehicle theft')
    enter(s, c)
  }
}
export function startJob(s) {
  s.target = sites[s.jobs % sites.length]
  s.notice('Courier run  /  ' + s.target.name)
}

function takeover(s, dt) {
  const t = s.takeover, c = t.car
  t.t += dt
  const f = clamp(t.t / .32, 0, 1)
  const sign = relative(t.door, c).side > 0 ? 1 : -1
  let camera = offset(c, 4.85 * sign, -2.95)
  if (blocked(s.plan, camera.x, camera.z, .2, false)) camera = t.start
  for (const a of ['x', 'z']) s.player[a] = t.start[a] + (camera[a] - t.start[a]) * f
  s.player.yaw = Math.atan2(c.x - s.player.x, s.player.z - c.z)
  s.pitch = -.275
  if (t.t > .37 && c.driver) {
    t.person = { ...t.door, yaw: c.yaw + sign * 1.35, style: c.driver, speed: 1.4, phase: 0, fall: 0, alert: 5, life: 16 }
    s.people.push(t.person)
    c.driver = 0
    s.shake = .19
    s.notice('“Hey! That’s my car!”', 1.85)
  }
  if (t.person) {
    const pull = clamp((t.t - .37) * 2.55, 0, 1)
    const q = offset(c, sign * (.5 + 1.9 * pull), -.75 * pull)
    Object.assign(t.person, q)
    t.person.fall = 3.4 - pull * .32
  }
  if (t.t >= 1.12) { enter(s, c); s.shake = .14 }
}

function walk(s, keys, dt) {
  const p = s.player
  s.walking = false
  if (s.stumble) {
    s.forwardSpeed = s.sideSpeed = s.pace = 0
    s.gaitForward = s.gaitSide = 0
    s.sprinting = false
    return
  }
  p.yaw += (keys.turn || 0) * dt * 2.2
  const speed = s.swimming ? (keys.sprint ? 3 : 1.85) : s.swing && !s.pistol ? 1.15 : keys.sprint || s.runMode ? 5.8 : 1.86
  const scale = speed / Math.max(1, Math.hypot(keys.side, keys.forward))
  const blend = 1 - Math.exp(-dt * (keys.forward || keys.side ? 10 : 16))
  s.forwardSpeed += (keys.forward * scale - s.forwardSpeed) * blend
  s.sideSpeed += (keys.side * scale - s.sideSpeed) * blend
  const { x, z } = offset({ x: 0, z: 0, yaw: p.yaw }, s.sideSpeed, s.forwardSpeed)
  const start = { ...p }
  for (const [axis, delta] of [['x', x], ['z', z]]) {
    if (Math.abs(delta) < .01) continue
    const q = { ...p, [axis]: p[axis] + dt * delta }
    if (blocked(s.plan, q.x, q.z, .3, false, true) || [...s.cars, ...s.patrols].some(c => touches(q, c, .28))) continue
    if ([...s.people,...(s.remotePlayers||[])].some(other => !other.fall && !other.carId && distance(other, q) < .54 && distance(other, q) < distance(other, p))) continue
    p[axis] = q[axis]
  }
  const travel = distance(start, p)
  // Animate the part of the move that cleared obstacles. Blend the last few
  // centimetres so stopping at a wall doesn't cut straight to a standing pose.
  const { ahead, side } = relative(p, start)
  const response = 1 - Math.exp(-dt * 24)
  s.gaitForward += (ahead / dt - s.gaitForward) * response
  s.gaitSide += (side / dt - s.gaitSide) * response
  s.pace = travel / dt
  s.walking = s.pace > .12
  s.sprinting = s.pace > 2.6 && !s.swimming
  s.stride += 2 * Math.PI * travel / strideLength(s.pace)
}

function beachHazards(s, dt) {
  const p = s.player
  s.swimming = !s.car && !s.takeover && p.x >= swimLine
  if (s.swimming) {
    s.pistol = false
    s.runMode = false
    s.swing = s.guard = 0
  }
  if (!s.swimming || p.x < diveLine) s.diving = false
  s.depth = approach(s.depth, s.diving ? 1 : 0, 1.6 * dt)
  s.air = clamp(s.air + dt * (s.depth > .15 ? -8 : 26), 0, 100)
  if (s.car || s.takeover || s.hazardDelay) return
  if (!s.air) {
    s.damage(15, 'Drowned')
    s.hazardDelay = .7
  } else if (p.x > 200 && fires.some(f => distance(p, f) < 1.05)) {
    s.damage(18, 'Beach fire')
    s.hazardDelay = .7
    s.notice('Step away from the fire', 1.2)
  }
}

function roadImpact(s) {
  if (s.car || s.takeover || s.stumble || s.ending) return
  for (const c of [...s.cars, ...s.patrols]) {
    if (c.speed <= 1 || !touches(s.player, c, .3)) continue
    const side = relative(s.player, c).side < 0 ? -1 : 1
    const landing = offset(c, 1.91 * side, 2.7)
    const free = !blocked(s.plan, landing.x, landing.z, .32, false) &&
      ![...s.cars, ...s.patrols].some(v => touches(landing, v, .32))
    Object.assign(s.player, free ? landing : doorPoint(s, c) || s.player)
    s.damage(Math.max(6, Math.round(c.speed * 4)), 'Hit by traffic')
    s.stumble = 1.18
    s.walking = false
    c.speed = 0
    c.impact = 1.65
    break
  }
}

function drive(s, keys, dt) {
  const c = s.car, spec = models[c.type], v = Math.abs(c.speed)
  if(c.type===10) {
    c.steer=approach(c.steer,keys.side,dt*4)
    c.speed=approach(c.speed,keys.brake?0:keys.forward*28,dt*(keys.brake?12:keys.forward?9:4))
    const yaw=c.yaw+c.steer*dt*Math.min(1.5,Math.abs(c.speed)*.16)*Math.sign(c.speed)
    const next={...c,...offset({...c,yaw},0,c.speed*dt),yaw}
    if(next.x<210.8){c.speed=0;s.notice('Shallow water. Turn back toward the sea.',1)}
    else moveVehicle(s,c,next,dt)
    Object.assign(s.player,{x:c.x,z:c.z,yaw:c.yaw})
    return
  }
  c.steer = approach(c.steer, keys.side, dt * (keys.side ? 4 : 6))
  const slide = keys.brake && Math.abs(keys.side) > .15 && c.speed > 6
  const power=enginePower(c),top = (c.fuel ? keys.forward < 0 ? 13 : spec.top : 5)*power
  c.speed = approach(c.speed, keys.brake ? 0 : keys.forward * top,
    dt * (slide ? 5.2 : keys.brake ? 28 : !keys.forward||!power ? 3.5 + v * .085 : c.speed * keys.forward < 0 ? 21 : spec.accel * power * (1 - .47 * v / spec.top)))
  const turn = c.steer * Math.sign(c.speed) * Math.min(v * .32, 2.12) * dt * (spec.grip || 1) * (slide ? 1.5 : 1) / (1 + v * .023)
  const yaw = c.yaw + turn + (c.spin||0)*dt
  c.kickX=(c.kickX||0)*Math.exp(-4*dt)
  c.kickZ=(c.kickZ||0)*Math.exp(-4*dt)
  c.spin=(c.spin||0)*Math.exp(-6*dt)
  // Handbrake lets the body turn ahead of the direction of travel. Releasing
  // it gradually restores rear grip without snapping the car to its heading.
  c.slip = clamp((c.slip + (slide ? turn : 0)) * Math.exp(-dt * (slide ? 1.23 : 6)), -.96, .96)
  const q = { ...c, yaw }
  const motion=velocity(q)
  q.x+=motion.x*dt
  q.z+=motion.z*dt
  moveVehicle(s,c,q,dt)
  if(Math.abs(c.speed)>.8)c.homeSaved=false
  {
    if (Math.abs(c.slip) > .14 && v > 4) {
      const rear = spec.length / 2 - .9
      for (const side of [-.86, .86]) s.skids.push({a: offset(c, side, -rear), b: offset(q, side, -rear), time: s.time})
      if (s.skids.length > 440) s.skids.splice(0, s.skids.length - 440)
    }
    c.fuel = Math.max(0, c.fuel - v * dt * (slide ? .08 : .025))
    c.wheel += c.speed * dt
  }
  Object.assign(s.player, { x: c.x, z: c.z, yaw: c.yaw })
}

function dispatch(s) {
  const p = s.player
  const cost = v => Math.abs(v.x - p.x) + Math.abs(v.z - p.z) + (relative(p, v).ahead < 0 ? 12 : 0)
  const tactical=s.bankAlert&&s.police.filter(v=>v.swat).length<2
  const c = s.patrols.filter(v => !v.responding && !v.disabled&&(!v.swat||s.bankAlert)).sort((a, b) =>
    (tactical?Number(b.swat||false)-Number(a.swat||false):0)||cost(a)-cost(b))[0]
  if (!c) return
  c.path = null
  c.responding = true
  c.repath = 0
  s.police.push(c)
}
function pursue(s, dt) {
  if (!s.stars) return
  // Keep the officer in the world independently of pursuit and vehicle state.
  for (let i = s.police.length - 1; i >= 0; i--) {
    const unit = s.police[i]
    if (!unit.officer?.dead) continue
    s.people.push(unit.officer)
    Object.assign(unit, {officer:null, disabled:true, responding:false, speed:0, path:null})
    s.police.splice(i,1)
  }
  if (s.police.length < s.stars + (s.stars === 5 ? 2 : 0) && !(s.nextUnit > s.time)) {
    dispatch(s)
    s.nextUnit = s.time + 1.75
  }
  const p = s.player
  const bank=s.bankAlert?s.plan.businesses.find(b=>b.id==='bank'&&Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2):null
  const destination=bank?{x:bank.door.x,z:bank.door.z+11.2}:p
  let closest = Infinity, contact = false
  const stopped = !s.car || Math.abs(s.car.speed) < 3.2
  for (const c of s.police) {
    if(c.pushTime || c.rejoin)continue
    const d = distance(c, p)
    closest = Math.min(closest, d)
    if ((d < (s.car ? 10 : 16)||bank&&distance(c,destination)<12) && stopped && !s.takeover && !c.officer) {
      c.officer = { ...offset(c, -.4, 0), style: c.swat?14:12, phase: 0, fall: 0, alert: 1,
        exit: 0, cooldown: .9, swing: 0, yaw: c.yaw }
    }
    if (c.officer) {
      const officer = c.officer, gap = distance(officer, p)
      updateInjuries(officer, dt)
      officer.idle = true
      c.speed = 0
      officer.aim = false
      officer.swing = Math.max(0, officer.swing - dt)
      if (officer.exit < .68) {
        officer.exit += dt
        Object.assign(officer, offset(c, -.4 - 1.3 * clamp((officer.exit - .1) / .46, 0, 1), 0))
        continue
      }
      if (officer.fall > 0) { officer.fall = Math.max(0, officer.fall - dt); continue }
      if (officer.flinch > 0) continue
      const back = !stopped || d > (bank?48:23)
      let target = back ? offset(c, -1.7, 0) : p
      if(bank&&!back&&clearFraction(s.plan,officer,p)<1) {
        const inside=Math.abs(officer.x-bank.x)<bank.w/2-.4&&officer.z<bank.door.z-.4
        if(!inside) {
          target={x:bank.door.x,z:bank.door.z+(Math.abs(officer.x-bank.door.x)>1.1?2:-1.2)}
          if(distance(officer,bank.door)<2)bank.door.open=true
        }
      }
      officer.yaw = Math.atan2(target.x - officer.x, officer.z - target.z)
      const arrest = !back && !!s.car && gap < 2.85
      const firing = !back && !s.car && !s.takeover && officerAction(s, officer, dt)
      if (arrest || firing) {
        if (arrest) contact = true
        officer.phase = 0
        officer.alert = 0
      } else {
        officer.yaw=Math.atan2(target.x-officer.x,officer.z-target.z)
        const next = offset(officer, 0, dt * 5.4)
        const from = {...officer}, fleet = [...s.cars, ...s.patrols]
        for (const k of ['x', 'z']) {
          const q = { ...officer, [k]: next[k] }
          if (pedestrianStep(s.plan, officer, q, fleet, .23)) officer[k] = q[k]
        }
        officer.pace = distance(from, officer) / dt
        officer.idle = officer.pace < .05
        officer.phase += dt * 2 * Math.PI * officer.pace / strideLength(officer.pace)
        officer.alert = 1
      }
      if (back && (distance(officer, target) < .38 || d > 30)) c.officer = null
      continue
    }
    const choosingRoute=c.repath<=0
    if (choosingRoute) {
      c.route = route(c, destination)
      c.repath = .48
    }
    c.repath -= dt
    while (c.route.length && distance(c, c.route[0]) < 5) c.route.shift()
    while(c.detour?.length&&distance(c,c.detour[0])<2.4)c.detour.shift()
    if(c.detourUntil<s.time)c.detour=null
    let target = distance(c,destination) < 22 || !c.route.length ? destination : c.route[0]
    // Look ahead before entering a blocked lane, then pass on a clear side.
    // Tactical vans use the same collision checks as traffic throughout.
    if(!c.detour?.length&&choosingRoute) {
      const heading=Math.atan2(target.x-c.x,c.z-target.z),basis={...c,yaw:heading}
      const probe={...basis,...offset(basis,0,Math.max(10,c.speed*.8))},obstacle=vehicleHit(s,c,probe)
      if(obstacle&&obstacle!==s.car&&!obstacle.responding) {
        const local=relative(obstacle,basis),preferred=local.side>0?-1:1
        for(const side of [preferred,-preferred]) {
          const points=[offset(basis,side*3.6,Math.max(3,local.ahead-5)),offset(basis,side*3.6,local.ahead+7)]
          if(points.every(q=>!occupied(s.plan,{...q,yaw:heading,type:c.type})&&![...s.cars,...s.patrols].some(v=>v!==c&&overlaps({...c,...q,yaw:heading},v)))) {
            c.detour=points;c.detourUntil=s.time+5;break
          }
        }
      }
    }
    if(c.detour?.length)target=c.detour[0]
    const yaw = Math.atan2(target.x - c.x, c.z - target.z)
    const turn = angle(yaw - c.yaw)
    const reversing = c.backUntil > s.time
    const steering = reversing ? -c.avoid * dt : clamp(turn, -3.6 * dt, 3.6 * dt)
    const desired = Math.min(c.detour?.length?9:21 + s.stars * 3, distance(c,destination) * 1.55) * Math.max(.17, Math.cos(turn))*enginePower(c)
    c.speed = approach(c.speed, reversing ? -4 : desired, dt * 15)
    const next = { type: c.type, yaw: c.yaw + steering }
    Object.assign(next, offset({ ...c, yaw: next.yaw }, 0, dt * c.speed))
    const hit = vehicleHit(s, c, next)
    if (hit || occupied(s.plan, next)) {
      if (hit === s.car && s.car) crash(c, hit)
      c.speed = 0
      c.repath = 0
      if (hit === s.car && s.car) {
        s.car.speed *= .88
        if (Math.abs(s.car.speed) > 7) s.shake = .17
      } else if (!reversing) {
        c.avoid = hit && relative(hit, c).side > 0 ? -1.3 : 1.3
        c.backUntil = s.time + .56
      }
    } else {
      Object.assign(c, next)
      c.wheel += c.speed * dt
    }
  }
  s.hold = clamp(s.hold + dt * (contact ? 1 : -2), 0, 3)
  if (s.hold >= 2.6) end(s, 'BUSTED')
  const required = Math.min(s.stars, s.patrols.filter(c => !c.disabled).length)
  s.escape = closest > 85 && !s.aircraft.spotted && !s.bankResponse && s.police.length >= required && s.crimeDelay <= 0 ? s.escape + dt : 0
  if (s.escape >= 7 + s.stars) {
    for (const c of s.police) {
      c.responding = false
      c.officer = null
      c.speed = 0
    }
    s.police = []
    s.stars = 0
    s.escape = 0
    s.notice('Police evaded')
  }
}

// Equal substeps avoid a rounding remainder that is too small to move the
// player, which used to reset walking speed on 50 and 100 ms frames.
export function advanceFrame(s, keys, elapsed) {
  const steps = Math.ceil(elapsed * 60)
  for (let i = 0; i < steps; i++) tick(s, keys, elapsed / steps)
}

export function tick(s, keys, dt, world=true) {
  if (dt <= 0) return
  if (s.ending) {
    s.countdown -= dt
    if (s.countdown <= 0) reset(s)
    return
  }
  s.time += dt
  if(s.sleeping){updateSleep(s,dt);return}
  updateClock(s,dt)
  updateHeist(s,dt)
  if(s.store&&(s.store==='stash'?!atStash(s):s.store==='garage'?!atGarage(s):businessAt(s)?.id!==s.store))s.store=null
  s.impacts=s.impacts.filter(e=>s.time-e.time<1.8)
  s.wreckage=s.wreckage.filter(e=>s.time-e.time<24)
  while (s.skids.length && s.time - s.skids[0].time > 8) s.skids.shift()
  for (const k of ['horn', 'messageTime', 'crimeDelay', 'shake', 'hurt', 'cooldown', 'draw', 'hitMarker', 'stumble', 'guard', 'hazardDelay','bankResponse']) s[k] = Math.max(0, s[k] - dt)
  for (const fx of s.shots) fx.age += dt
  s.shots = s.shots.filter(fx => fx.age < .22)
  if (s.takeover) takeover(s, dt)
  else if (s.car) drive(s, keys, dt)
  else walk(s, keys, dt)
  beachHazards(s, dt)
  if(world)updateFlooding(s,dt)
  updateJump(s,dt)
  if (s.ending) return
  updatePunch(s, dt)
  if(world)pushedTraffic(s,dt)
  updateThreat(s,dt)
  if(world)ambient(s, dt)
  pursue(s, dt)
  if(world)separateCars(s)
  updateAirSupport(s,dt)
  roadImpact(s)
  if (s.ending) return
  if (s.target && distance(s.player, s.target) < 7) {
    if (sites.includes(s.target)) {
      s.cash += 350
      s.jobs++
      s.notice('Delivery complete   +$350')
    } else s.notice('Destination reached')
    s.target = null
  }
}

export function predict(s,keys,dt) {
  if(dt<=0||s.ending||s.sleeping||s.takeover||s.store)return
  if(s.car)drive(s,keys,dt)
  else walk(s,keys,dt)
  updateJump(s,dt)
}
