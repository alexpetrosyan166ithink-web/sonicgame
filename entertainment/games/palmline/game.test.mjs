import test from 'node:test'
import assert from 'node:assert/strict'
import { X, Z, distance, blocked, home, sites, route, fires, shore, buoys, islands, stations, bayRoad } from './plan.js'
import { advanceFrame, tick, use, nearby, newGame, startJob, interaction, reset } from './game.js'
import { green, offset, occupied, overlaps, vehicle, vehicleHit, models } from './traffic.js'
import { attack, footCamera, switchMode } from './action.js'
import { loop, bridges } from './bay.js'

const run = (s, seconds, input) => {
  for (let i = 0; i < Math.round(seconds * 60); i++)
    tick(s, { forward: 0, side: 0, turn: 0, ...input }, 1 / 60)
}
test('front door is walkable and driveway clears the walls', () => {
  const s = newGame()
  assert.equal(blocked(s.plan, 0, -4, .3, false), false)
  assert.equal(blocked(s.plan, 4.6, 1, .3, false), true)
  assert.equal(blocked(s.plan, 0, -4, .3, true), true)
  run(s, 3.95, { forward: 1 })
  assert.equal(nearby(s), s.own)
  use(s)
  assert.equal(s.car, s.own)
  assert.equal(s.stars, 0)
  for (let d = 0; d < 11; d += .2) assert.ok(!occupied(s.plan, { ...s.own, ...offset(s.own, 0, d) }))
  const heading = s.car.yaw
  run(s, .6, { forward: 1, side: 1 })
  assert.ok(s.car.yaw > heading + .26 && s.car.speed > 4)
  use(s)
  assert.ok(s.car, 'cannot bail at speed')
  run(s, .5, { brake: 1 })
  use(s)
  assert.equal(s.car, null)
})
test('ambient traffic, junctions, walkers and buildings', () => {
  const s = newGame()
  assert.equal(s.people.length, 641)
  assert.ok(s.cars.length>900 && s.cars.filter(c=>c.express).length===48)
  assert.ok(s.cars.filter(c => c.driver).length>450)
  assert.ok(s.people.some(p => p.x < -192) && s.cars.some(c => c.driver && c.x < -192))
  assert.equal(new Set(s.cars.map(c => c.type)).size, 9)
  assert.ok(s.plan.buildings.length > 80 && s.plan.trees.length > 300)
  assert.equal(green(1, true), true)
  assert.equal(green(1, false), false)
  assert.equal(green(10, false), true)
  const [person] = s.people, p = { ...person }
  Object.assign(s.player,offset(person,4,0))
  run(s, 2)
  assert.ok(distance(p, person) > 1)
  assert.ok(s.cars.filter(c => c.driver && c.speed > 0).length > 35)
})
test('taking a car ejects its driver, sends police, leads to an arrest and release', () => {
  const s = newGame()
  const car = s.cars.find(c => c.driver && distance(c, home) < 22)
  Object.assign(s.player, offset(car, -1.6, 0))
  use(s)
  run(s, .8)
  assert.equal(s.stars, 2)
  assert.equal(s.takeover.person, s.people.at(-1))
  assert.ok(s.takeover.person.fall > 0)
  run(s, 2.2)
  assert.equal(s.car, car)
  assert.equal(s.police.length, 2)
  assert.ok(s.police.some(c => c.officer))
  run(s, 3.3)
  assert.equal(s.ending, 'BUSTED')
  run(s, 4)
  assert.equal(s.cash, 1000)
  assert.equal(s.police.length, 0)
  assert.equal(s.car, null)
  assert.ok(distance(s.player, home) < 2)
})
test('pedestrian collisions, recovery, wanted level cap and reinforcements', () => {
  const s = newGame()
  const pedestrian = s.people[0]
  Object.assign(s.own, { x: pedestrian.x, z: pedestrian.z, yaw: pedestrian.yaw, speed: 6 })
  s.car = s.own
  run(s, .05)
  assert.ok(pedestrian.fall)
  assert.equal(s.stars, 2)
  s.crime('Vehicle theft', 1)
  s.crime('Carjacking', 2)
  s.crime('Assault', 1)
  assert.equal(s.stars, 5)
  run(s, 3.7)
  assert.equal(pedestrian.fall, 0)
  assert.ok(s.police.length >= 3)
})
test('repeated high speed wall crashes at one health are survivable', () => {
  const s = newGame()
  s.health = 1
  s.car = s.own
  for (const speed of [44, 85, 91]) {
    Object.assign(s.car, { x: 36, z: -1107, speed, yaw: 0,kickX:0,kickZ:0,spin:0 })
    run(s, .2, { forward: 1 })
    assert.ok(Math.abs(s.car.speed)<1)
    assert.equal(s.health, 1)
    assert.equal(s.ending, '')
    assert.equal(s.cash, 1250)
  }
})
test('deliveries pay once, and street routes stay on the road network', () => {
  const s = newGame()
  startJob(s)
  assert.equal(s.target, sites[0])
  for (const from of sites) for (const to of sites) {
    let p = from
    for (const q of route(from, to)) {
      if (p.x>=-180 && q.x>=-180)
        assert.ok((p.x === q.x && X.includes(q.x)) || (p.z === q.z && Z.includes(q.z)))
      else for (let j=0;j<=10;j++)
        assert.ok(!blocked(s.plan,p.x+(q.x-p.x)*j/10,p.z+(q.z-p.z)*j/10,1,true))
      p = q
    }
  }
  Object.assign(s.player, s.target)
  run(s, .1)
  assert.equal(s.cash, 1600)
  assert.equal(s.jobs, 1)
  assert.equal(s.target, null)
  startJob(s)
  assert.equal(s.target, sites[1])
})
test('outdistancing all patrols for the entire search interval clears heat', () => {
  const s = newGame()
  s.crime('Vehicle theft')
  run(s, .1)
  const unit = s.police[0]
  Object.assign(unit, { x: -180, z: -234, speed: 0 })
  Object.assign(s.player, { x: 180, z: 198 })
  run(s, 2.4)
  assert.ok(s.escape > 0)
  run(s, 7)
  assert.equal(s.stars, 0)
  assert.equal(s.police.length, 0)
})

test('full vehicle footprints catch turns, long vans, reverse and fast crossings', () => {
  const van = vehicle(0, 0, 0, 4, 1), side = vehicle(3.35, 2.6, Math.PI / 2, 4, 3)
  assert.ok(overlaps(van, side) && overlaps(side, van))
  const other = vehicle(2.6, 0, 0, 1, 1)
  assert.ok(!overlaps(van, other))
  const state = { cars: [van, other], patrols: [] }
  assert.equal(vehicleHit(state, van, { ...van, yaw: .6 }), other)
  van.z = -12
  other.x = 0
  assert.equal(vehicleHit(state, van, { ...van, z: 12 }), other)
  van.z = 12
  assert.equal(vehicleHit(state, van, { ...van, z: -12 }), other)
})
test('traffic keeps its place behind a stopped car even after the old timeout', () => {
  const s = newGame()
  const follower = s.cars.find(c => c.driver && distance(c, home) < 22)
  const lead = vehicle(follower.x + 6.6, follower.z, follower.yaw, 4, 1)
  s.cars = [follower, lead]
  s.patrols = []
  s.people = []
  s.player.x = 125
  run(s, 10)
  assert.ok(!overlaps(lead, follower))
  assert.ok(follower.x < lead.x && follower.speed === 0)
  lead.z -= 6
  run(s, .5)
  assert.ok(follower.speed > 0)
})
test('hitting traffic or a cruiser costs no health and starts no pursuit', () => {
  for (const patrol of [false, true]) {
    const s = newGame()
    s.car = s.own
    Object.assign(s.car, { x: 36, z: 0, speed: 24, yaw: 0 })
    const obstacle = vehicle(36, -6.2, 0, patrol ? 7 : 4, 4)
    s.cars = patrol ? [s.car] : [s.car, obstacle]
    s.patrols = patrol ? [obstacle] : []
    s.people = []
    run(s, .25, { forward: 1 })
    assert.ok(s.health === 100 && !overlaps(s.car, obstacle))
    assert.equal(s.stars, 0)
    assert.equal(s.police.length, 0)
    const oldZ = s.car.z
    run(s, 1.4, { forward: -1 })
    assert.ok(s.car.z > oldZ)
  }
})
test('patrol cars drive in from their existing beat and fire on a wanted player after exit', () => {
  const s = newGame()
  const car = s.cars.find(c => c.driver && distance(c, home) < 22)
  const original = new Map(s.patrols.map(v => [v, { ...v }]))
  Object.assign(s.player, offset(car, -1.6, 0))
  use(s)
  run(s, 1 / 60)
  const patrol = s.police[0]
  assert.ok(original.has(patrol) && distance(patrol, original.get(patrol)) < .5)
  assert.ok(!patrol.officer)
  run(s, 2.48)
  assert.ok(distance(patrol, original.get(patrol)) > 3 && distance(patrol,s.player)<16)
  assert.equal(s.health, 100)
  use(s)
  assert.equal(s.car, null)
  run(s, 1.1)
  assert.ok(s.health < 100 && patrol.officer.aim)
  assert.equal(s.hold, 0)
  for (const v of [...s.cars, ...s.patrols]) assert.equal(vehicleHit(s, v), null)
  for (let i = 0; i < 200 && !s.ending; i++) run(s, .1)
  assert.equal(s.ending, 'WASTED')
  assert.equal(s.cause, 'Police fire')
  assert.equal(s.health, 0)
  run(s, 4)
  assert.equal(s.health, 100)
  assert.equal(s.cash, 1100)
  assert.equal(s.ending, '')
  assert.equal(s.cause, '')
})
test('stepping into moving traffic can knock the player down without adding stars', () => {
  const s = newGame()
  const car = s.cars.find(c => c.driver && distance(c, home) < 22)
  car.speed = 11
  Object.assign(s.player, offset(car, 0, 3.55))
  run(s, .14)
  assert.ok(s.health < 100 && s.stumble > 0)
  assert.equal(s.stars, 0)
  run(s, 1.4)
  assert.equal(s.stumble, 0)
})
test('third person, first person, punches and pistol shots', () => {
  const s = newGame()
  assert.ok(footCamera(s).third)
  s.thirdPerson = false
  assert.ok(!footCamera(s).third)
  const person = s.people[0]
  Object.assign(person, offset(s.player, 0, 1.06), {path: null, speed: 0, life: 60})
  attack(s)
  run(s, .18)
  assert.equal(s.stars, 0)
  assert.ok(!person.bruise)
  run(s, .06)
  assert.ok(person.bruise > 11 && person.flinch && s.stars === 1)
  assert.equal(person.fall, 0)
  assert.equal(s.shots.length, 0)
  run(s, .55)
  switchMode(s)
  attack(s)
  assert.ok(s.pistol && s.shots.length === 1)
  assert.ok(person.dead && person.bleed > 0 && person.fall > 0)
  const where = {x:person.x,z:person.z}
  person.life = .1
  attack(s)
  assert.equal(s.shots.length, 1)
  switchMode(s)
  assert.ok(!s.pistol)
  s.patrols = []
  s.police = []
  s.player.x = 100
  run(s, 13)
  assert.ok(s.people.includes(person) && person.dead && person.idle)
  assert.equal(distance(where,person),0)
  assert.equal(person.fall,1.7)
  assert.equal(person.bleed, 0)
  assert.equal(person.bruise, 0)
})

test('a fallen officer stays down when the pursuit ends and leaves the cruiser empty', () => {
  const s = newGame(), unit = s.patrols[0]
  const officer = { ...offset(s.player,0,1.7), yaw:Math.PI, style:12, exit:1, fall:0, phase:0, aim:true }
  s.patrols = [unit]
  s.police = [unit]
  s.people = []
  s.thirdPerson = false
  Object.assign(unit,{responding:true,path:null,officer})
  switchMode(s)
  attack(s)
  run(s,.4)
  assert.ok(officer.dead && !officer.aim && s.people.includes(officer))
  assert.ok(unit.disabled && !unit.officer && !unit.responding)
  assert.equal(s.police.length,0)
  run(s,13)
  assert.equal(s.stars,0)
  assert.equal(officer.fall,1.7)
  assert.equal(s.health,100)
})

test('a missed punch causes no injury, quick hits alternate hands and stagger then knock down', () => {
  const s = newGame(), p = s.people[0]
  Object.assign(p, offset(s.player, 0, 1), {path:null, speed:0, life:30})
  attack(s)
  p.x += 2
  run(s, .55)
  assert.ok(!p.bruise && !s.stars)
  p.x -= 2
  attack(s)
  run(s, .54)
  const side = p.cheek
  assert.equal(p.fall, 0)
  attack(s)
  run(s, .25)
  assert.equal(p.cheek, -side)
  assert.ok(p.fall > 3)
})

test('a pistol hit during a temporary knockdown cancels recovery without replaying the fall', () => {
  const s = newGame(), person = s.people[0]
  s.thirdPerson = false
  s.pitch = -.51
  Object.assign(person,offset(s.player,0,2.3),{fall:1.2,fallBack:false})
  switchMode(s)
  attack(s)
  assert.ok(person.dead && person.fall===1.7 && !person.fallBack)
  run(s,4)
  assert.ok(person.dead && person.fall===1.7)
})

test('traffic on foot can be fatal, and charges only available cash once', () => {
  const s = newGame({cash: 42})
  const car = s.cars.find(c => c.driver && distance(c, home) < 22)
  car.speed = 11
  s.health = 8
  Object.assign(s.player, offset(car, 0, 3.55))
  run(s, .14)
  assert.equal(s.ending, 'WASTED')
  assert.equal(s.cause, 'Hit by traffic')
  assert.equal(s.fee, 42)
  assert.equal(s.cash, 0)
})

test('fire damage stops out of range, staying in the flames is lethal', () => {
  const s = newGame()
  Object.assign(s.player, fires[0])
  run(s, .12)
  assert.equal(s.health, 82)
  run(s, 1.3, {forward:1, sprint:true})
  assert.equal(s.health, 82)
  Object.assign(s.player, fires[1])
  run(s, 3.4)
  assert.equal(s.cause, 'Beach fire')
  assert.equal(s.ending, 'WASTED')
})

test('walk into the sea, dive, recover air, drown only after air runs out', () => {
  const s = newGame()
  Object.assign(s.player, {x:shore-1, z:-31, yaw:Math.PI/2})
  run(s, 6, {forward:1})
  assert.ok(s.swimming && s.player.x > 213 && s.player.x < buoys)
  assert.equal(s.air, 100)
  use(s)
  run(s, 6)
  assert.ok(s.air < 58 && s.health === 100)
  attack(s)
  assert.equal(s.swing, 0)
  use(s)
  run(s, 4)
  assert.ok(!s.diving && s.air === 100)
  use(s)
  run(s, 17.4)
  assert.equal(s.cause, 'Drowned')
  assert.equal(s.ending, 'WASTED')
  run(s,4)
  assert.ok(!s.swimming && s.air === 100 && s.health === 100)
})

test('both supercars are available on Sunset Row, accelerate quickly and appear in traffic', () => {
  for (const type of [8,9]) {
    const s = newGame(), v = s.cars.find(c => c.type === type && c.owned)
    assert.ok(v && distance(v,home) < 28)
    assert.ok(s.cars.some(c => c.type === type && c.driver))
    assert.ok(models[type].top > models[0].top && !vehicleHit(s,v))
    Object.assign(s.player, offset(v, 1.66, 0))
    use(s)
    run(s, .5, {forward:1})
    assert.equal(s.car, v)
    assert.ok(s.car.speed > 8 && s.stars === 0)
  }
})

test('the walk eases in and out, sprint moves faster, steps stop at walls', () => {
  const s = newGame()
  run(s,.05,{forward:1})
  assert.ok(s.pace > 0 && s.pace < 1.3)
  run(s,.6,{forward:1})
  assert.ok(s.pace > 1.8 && s.pace < 2)
  run(s,.52,{forward:1,sprint:true})
  assert.ok(s.pace > 5 && s.sprinting)
  run(s,.5)
  assert.ok(!s.walking && s.pace < .02)
  Object.assign(s.player, {x:4.295,z:2,yaw:Math.PI/2})
  run(s,.3,{forward:1})
  assert.ok(!s.walking)
})

test('a displaced driver retreats after flinching and cannot walk through the player', () => {
  const s = newGame()
  s.patrols = []
  Object.assign(s.player, {x:16, z:-10, yaw:Math.PI/2})
  const person = {x:17, z:-10, yaw:-Math.PI/2, style:6, speed:1.4, phase:0, alert:0, life:15, fall:0}
  s.people = [person]
  attack(s)
  run(s, .3)
  assert.ok(person.flinch > 0)
  const before = distance(s.player,person)
  run(s, .92)
  assert.ok(distance(s.player,person) > before + 1 && person.x > s.player.x)
})

test('walking never drops to idle on uneven, 50 ms and 100 ms frames', () => {
  const s = newGame()
  s.cars = []; s.people = []; s.patrols = []
  const input = {forward:1, side:0}
  advanceFrame(s,input,.6)
  for (let i=0;i<22;i++) {
    const before = s.stride
    advanceFrame(s,input,[.05,.1,.0167,.0333,.0667,.050001][i%6])
    assert.ok(s.walking && s.pace > 1.84 && s.pace < 1.87 && s.stride > before)
    assert.ok(s.gaitForward > 1.82)
  }
  s.runMode = true
  advanceFrame(s,input,.5)
  assert.ok(s.sprinting && s.pace > 5.6)
  s.runMode = false
  advanceFrame(s,input,.55)
  assert.ok(s.walking && !s.sprinting && s.pace < 2)
})

test('drifting carries momentum sideways, leaves tracks and regains grip', () => {
  const s = newGame()
  s.car = s.own
  s.cars = [s.car]; s.people = []; s.patrols = []
  Object.assign(s.car,{x:36,z:0,yaw:0,speed:22})
  run(s,.43,{side:1,brake:true})
  assert.ok(s.car.yaw > .55 && s.car.slip > .3 && s.skids.length>2)
  assert.ok(s.car.speed>18 && s.car.x<38 && s.car.fuel < 100)
  run(s,.55)
  assert.ok(Math.abs(s.car.slip)<.045)
})

test('front, rear and side dents persist, stations repair and refuel', () => {
  const s = newGame(), v = s.own
  const obstacle = vehicle(36,-5,Math.PI/2,1,2)
  s.car = v
  s.people = []; s.patrols = []; s.cars = [v,obstacle]
  Object.assign(v,{x:36,z:0,yaw:0,speed:28})
  run(s,.14)
  assert.ok(v.dents.front.amount>.5 && obstacle.dents.right)
  assert.equal(s.stars,0)
  assert.equal(s.health,100)
  run(s,.7,{brake:true})
  Object.assign(v,{x:36,z:-1107,yaw:Math.PI,speed:-12,kickX:0,kickZ:0,spin:0})
  run(s,.2)
  assert.ok(v.dents.rear && v.dents.front)
  Object.assign(v,stations[0],{speed:0,fuel:49})
  run(s,.03)
  assert.equal(interaction(s).kind,'service')
  use(s)
  assert.ok(!v.dents && v.fuel===100 && s.cash<1250 && s.car===v)
  assert.ok(obstacle.dents)
  use(s)
  assert.equal(s.car,null)
})

test('houses have working doors and cash that pays once, even after returning home', () => {
  const s = newGame(), h = s.plan.houses.find(v=>v.x===16 && v.z===0)
  s.patrols = []; s.people = []
  Object.assign(s.player,{x:h.x,z:h.z-6.6,yaw:Math.PI})
  assert.ok(blocked(s.plan,h.door.x,h.door.z,.3,false))
  assert.equal(interaction(s).kind,'door')
  use(s)
  assert.ok(s.stars && !blocked(s.plan,h.door.x,h.door.z,.3,false))
  assert.ok(blocked(s.plan,h.door.x,h.door.z,.3,true))
  run(s,4,{forward:1})
  assert.equal(interaction(s).kind,'cash')
  use(s)
  assert.equal(s.cash,1250+h.cash)
  assert.equal(interaction(s),null)
  reset(s)
  assert.ok(!h.door.open && s.collected.has(h.id))
})

test('a downed civilian has one wallet and looting it leaves wanted level unchanged', () => {
  const s = newGame(), p = s.people[0]
  Object.assign(p,offset(s.player,0,1),{fall:2})
  assert.equal(interaction(s).kind,'wallet')
  use(s)
  const cash = s.cash
  assert.ok(cash>1250 && s.stars===0 && p.looted)
  use(s)
  assert.equal(s.cash,cash)
})

test('both causeways and the road between islands are drivable and routed', () => {
  const s = newGame()
  for (const island of islands) {
    for (let x=-180;x>=bayRoad;x--) assert.equal(occupied(s.plan,{x,z:island.bridge,yaw:-Math.PI/2,type:4}),false)
    assert.ok(route(home,island).some(p=>p.x===-180 && p.z===island.bridge))
    assert.ok(route(island,home).some(p=>p.x===-180 && p.z===island.bridge))
  }
  for (let z=-162;z<126;z++) assert.equal(occupied(s.plan,{x:bayRoad,z,yaw:0,type:1}),false)
  assert.ok(blocked(s.plan,-210,0,.3,false))
})

test('Mirage Loop, port and both harbor bridges have continuous roads, traffic and routes',()=>{
  const s = newGame()
  assert.equal(s.patrols.filter(c=>c.x<-357).length,2)
  assert.equal(s.cars.filter(c=>c.x<-357 && c.driver && !c.express).length,12)
  assert.equal(s.people.filter(p=>p.x<-357).length,16)
  for (const z of bridges) for (let x=-274;x>=-416;x--)
    assert.ok(!occupied(s.plan,{type:4,x,z,yaw:Math.PI/2}))
  for (const p of loop) {
    assert.ok(!blocked(s.plan,p.x,p.z,3,true))
    for (const q of route(home,p)) assert.ok(!blocked(s.plan,q.x,q.z,.3,false))
  }
  assert.ok(blocked(s.plan,-347,-20,.3,false))
  for (const c of s.cars.filter(c=>c.x<-357 && c.path)) {
    for (let i=0;i<c.path.length;i+=2)
      assert.ok(!occupied(s.plan,{...c.path.point(i),type:c.type}))
  }
})
