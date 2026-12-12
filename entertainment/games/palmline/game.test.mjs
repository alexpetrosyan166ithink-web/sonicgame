import test from 'node:test'
import assert from 'node:assert/strict'
import { X, Z, distance, blocked, home, sites, route } from './plan.js'
import { tick, use, nearby, newGame, startJob } from './game.js'
import { green, offset, occupied } from './traffic.js'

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
  s.crime('Reckless driving', 1)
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
