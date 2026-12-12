import test from 'node:test'
import assert from 'node:assert/strict'
import { X, Z, distance, blocked, home, sites, route } from './plan.js'
import { tick, use, nearby, newGame, startJob } from './game.js'
import { green, offset, occupied, overlaps, vehicle, vehicleHit } from './traffic.js'
import { attack, footCamera, switchMode } from './action.js'

const run = (s, seconds, input) => {
  for (let i = 0; i < Math.round(seconds * 60); i++)
    tick(s, { forward: 0, side: 0, turn: 0, ...input }, 1 / 60)
}
test('front door is walkable and driveway clears the walls', () => {
  const s = newGame()
  assert.equal(blocked(s.plan, 0, -4, .3, false), false)
  assert.equal(blocked(s.plan, 4.6, 1, .3, false), true)
  assert.equal(blocked(s.plan, 0, -4, .3, true), true)
  run(s, 1.9, { forward: 1 })
  assert.equal(nearby(s), s.own)
  use(s)
  assert.equal(s.car, s.own)
  assert.equal(s.stars, 0)
  for (let d = 0; d < 11; d += .2) assert.ok(!occupied(s.plan, { ...s.own, ...offset(s.own, 0, d) }))
  run(s, .6, { forward: 1, side: 1 })
  assert.ok(s.car.yaw > .84 && s.car.speed > 4)
  use(s)
  assert.ok(s.car, 'cannot bail at speed')
  run(s, .5, { brake: 1 })
  use(s)
  assert.equal(s.car, null)
})
test('ambient traffic, junctions, walkers and buildings', () => {
  const s = newGame()
  assert.equal(s.people.length, 120)
  assert.equal(s.cars.length, 175)
  assert.equal(s.cars.filter(c => c.driver).length, 84)
  assert.equal(new Set(s.cars.map(c => c.type)).size, 7)
  assert.ok(s.plan.buildings.length > 80 && s.plan.trees.length > 300)
  assert.equal(green(1, true), true)
  assert.equal(green(1, false), false)
  assert.equal(green(10, false), true)
  const [person] = s.people, p = { ...person }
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
test('a hard impact at low health triggers WASTED and restores health after respawn', () => {
  const s = newGame()
  s.health = 10
  s.car = s.own
  Object.assign(s.car, { x: 36, z: -243, speed: 44, yaw: 0 })
  run(s, .25, { forward: 1 })
  assert.equal(s.ending, 'WASTED')
  assert.equal(s.health, 0)
  run(s, 4)
  assert.equal(s.health, 100)
  assert.equal(s.cash, 1100)
  assert.equal(s.ending, '')
})
test('deliveries pay once, and street routes stay on the road network', () => {
  const s = newGame()
  startJob(s)
  assert.equal(s.target, sites[0])
  for (const from of sites) for (const to of sites) {
    let p = from
    for (const q of route(from, to)) {
      assert.ok((p.x === q.x && X.includes(q.x)) || (p.z === q.z && Z.includes(q.z)))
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
  const van = vehicle(0, 0, 0, 4, 1), side = vehicle(3.9, 2.6, Math.PI / 2, 4, 3)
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
test('car crashes damage the player without starting a pursuit, including hitting a cruiser', () => {
  for (const patrol of [false, true]) {
    const s = newGame()
    s.car = s.own
    Object.assign(s.car, { x: 36, z: 0, speed: 24, yaw: 0 })
    const obstacle = vehicle(36, -6.2, 0, patrol ? 7 : 4, 4)
    s.cars = patrol ? [s.car] : [s.car, obstacle]
    s.patrols = patrol ? [obstacle] : []
    s.people = []
    run(s, .25, { forward: 1 })
    assert.ok(s.health < 100 && !overlaps(s.car, obstacle))
    assert.equal(s.stars, 0)
    assert.equal(s.police.length, 0)
    const oldZ = s.car.z
    run(s, .4, { forward: -1 })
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
  assert.ok(distance(patrol, original.get(patrol)) > 10)
  assert.equal(s.health, 100)
  use(s)
  assert.equal(s.car, null)
  run(s, 1.1)
  assert.ok(s.health < 100 && patrol.officer.aim)
  assert.equal(s.hold, 0)
  for (const v of [...s.cars, ...s.patrols]) assert.equal(vehicleHit(s, v), null)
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
test('third person, first person, punches and arcade pulses', () => {
  const s = newGame()
  assert.ok(footCamera(s).third)
  s.thirdPerson = false
  assert.ok(!footCamera(s).third)
  const person = s.people[0]
  Object.assign(person, offset(s.player, 0, 1.25))
  attack(s)
  assert.ok(person.fall > 0 && s.stars === 1)
  assert.equal(s.bolts.length, 0)
  run(s, .55)
  switchMode(s)
  attack(s)
  assert.ok(s.blaster && s.bolts.length === 1)
  attack(s)
  assert.equal(s.bolts.length, 1)
  switchMode(s)
  assert.ok(!s.blaster)
})
