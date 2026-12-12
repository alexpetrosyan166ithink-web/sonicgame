import { X, Z, angle, clamp, distance, home, makePlan, nearest, route, sites, blocked } from './plan.js'
import { ambient, models, occupied, offset, populate, relative, touches, vehicle } from './traffic.js'

const approach = (a, b, k) => a + clamp(b - a, -k, k)
export function newGame(save = {}) {
  const plan = makePlan()
  const s = {
    plan, ...populate(plan), player: { ...home, z: 1.25, yaw: 0 }, pitch: -.095,
    time: 0, health: 100, cash: save.cash ?? 1250, jobs: save.jobs || 0, target: null,
    car: null, police: [], stars: 0, escape: 0, hold: 0, horn: 0, crimeDelay: 0,
    shake: 0, hurt: 0, stride: 0, ending: '', countdown: 0, takeover: null,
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
    damage(amount) {
      this.health = Math.max(0, this.health - amount)
      this.hurt = .6
      this.shake = .38
      if (!this.health) end(this, 'WASTED')
    }
  }
  return s
}

function end(s, title) {
  if (s.ending) return
  s.ending = title
  s.countdown = 3.8
  s.cash = Math.max(0, s.cash - (title === 'WASTED' ? 150 : 250))
}
export function reset(s) {
  const { night, cash, jobs, plan, time } = s
  Object.assign(s, newGame({ cash, jobs }), { night, plan, time })
}
export function nearby(s) {
  let choice = null, best = Infinity
  for (const c of s.cars) {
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
    if (!blocked(s.plan, p.x, p.z, .36, false) && !s.cars.some(c => touches(p, c, .32))) return p
  }
}
function enter(s, c) {
  s.car = c
  s.started = true
  s.pitch = -.09
  s.takeover = null
  c.driver = 0
  c.owned = true
  Object.assign(s.player, { x: c.x, z: c.z, yaw: c.yaw })
  if (!s.stars) s.notice(models[c.type].name + '  /  M opens the city map')
}
export function use(s) {
  if (s.ending || s.takeover) return
  if (s.car) {
    const c = s.car
    if (Math.abs(c.speed) > 4) return s.notice('Slow down to get out')
    const p = doorPoint(s, c)
    if (!p) return s.notice('Door blocked')
    c.speed = 0
    Object.assign(s.player, p, { yaw: c.yaw })
    s.car = null
    s.hood = false
    return
  }
  const c = nearby(s)
  if (!c) return s.notice('Move closer to a car')
  c.speed = 0
  if (c.driver) {
    const door = doorPoint(s, c)
    if (!door) return s.notice('Door blocked')
    c.path = null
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
  p.yaw += (keys.turn || 0) * dt * 2.2
  const { x, z } = offset({ x: 0, z: 0, yaw: p.yaw }, keys.side, keys.forward)
  const step = (keys.sprint ? 7.1 : 3.7) * dt / Math.max(1, Math.hypot(x, z))
  for (const [axis, delta] of [['x', x], ['z', z]]) {
    const q = { ...p, [axis]: p[axis] + step * delta }
    if (blocked(s.plan, q.x, q.z, .3, false) || s.cars.some(c => touches(q, c, .28))) continue
    p[axis] = q[axis]
    s.stride += step * Math.abs(delta) * 2
  }
  for (const c of s.cars) if (c.speed > 4 && touches(p, c, .27) && !s.hurt) {
    s.damage(Math.round(c.speed * 4))
    c.speed = 0
    c.impact = 2
    Object.assign(p, doorPoint(s, c) || p)
  }
}

function drive(s, keys, dt) {
  const c = s.car, spec = models[c.type], v = Math.abs(c.speed)
  c.steer = approach(c.steer, keys.side, dt * (keys.side ? 4 : 6))
  c.speed = approach(c.speed, keys.brake ? 0 : keys.forward * (keys.forward < 0 ? 13 : spec.top),
    dt * (keys.brake ? 28 : !keys.forward ? 3.5 + v * .085 : c.speed * keys.forward < 0 ? 21 : spec.accel * (1 - .47 * v / spec.top)))
  const yaw = c.yaw + c.steer * Math.sign(c.speed) * Math.min(v * .32, 2.12) * dt * (keys.brake ? 1.35 : 1) / (1 + v * .023)
  const q = { ...c, yaw }
  Object.assign(q, offset(q, 0, c.speed * dt))
  let hit
  const side = occupied(s.plan, q)
  for (const other of s.cars) {
    if (other === c || Math.abs(other.x - q.x) > 6 || Math.abs(other.z - q.z) > 6) continue
    if ([-1.5, 0, 1.5].some(d => touches(offset(q, 0, d), other, .81))) {
      if (distance(c, other) < distance(q, other)) continue
      hit = other
      break
    }
  }
  if (side || hit) {
    if (v > 5 && !c.impact) {
      s.shake = .24
      if (hit) { s.crime('Reckless driving'); hit.impact = 1.45; hit.speed = 0 }
      if (v > 10) s.damage(Math.round((v - 9) * 2.05))
      c.impact = .55
    }
    c.speed *= -.19
  } else {
    c.x = q.x; c.z = q.z; c.yaw = yaw
    c.wheel += c.speed * dt
  }
  Object.assign(s.player, { x: c.x, z: c.z, yaw: c.yaw })
}

function dispatch(s) {
  const index = s.police.length, p = s.player
  const x = nearest(p.x, X), z = nearest(p.z, Z)
  const points = []
  for (const vx of X) for (const vz of Z) {
    if (vx !== x && vz !== z) continue
    const q = { x: vx + 2.4, z: vz }
    if (distance(p, q) < 28 || s.police.some(c => distance(c, q) < 14)) continue
    points.push(q)
  }
  points.sort((a, b) => distance(a, p) - distance(b, p))
  const q = points[index % 2] || points[0]
  const c = vehicle(q.x, q.z, Math.atan2(p.x - q.x, q.z - p.z), 7, 4)
  c.speed = 12
  c.unit = index + 1
  c.repath = 0
  s.police.push(c)
}
function pursue(s, dt) {
  if (!s.stars) return
  if (s.police.length < s.stars + (s.stars === 5 ? 2 : 0) && !(s.nextUnit > s.time)) {
    dispatch(s)
    s.nextUnit = s.time + 1.75
  }
  const p = s.player
  let closest = Infinity, contact = false
  const stopped = !s.car || Math.abs(s.car.speed) < 3.2
  for (const c of s.police) {
    const d = distance(c, p)
    closest = Math.min(closest, d)
    if (d < 10 && stopped && !c.officer) {
      const start = offset(c, -1.48, .5)
      c.officer = { ...start, style: 12, phase: 0, fall: 0, alert: 1, yaw: c.yaw }
    }
    if (c.officer) {
      const officer = c.officer, gap = distance(officer, p)
      const back = !stopped || d > 18
      const target = back ? c : p
      officer.yaw = Math.atan2(target.x - officer.x, officer.z - target.z)
      const arrest = !back && gap < (s.car ? 2.85 : 1.6)
      c.speed = 0
      if (arrest) {
        contact = true
        officer.phase = 0
        officer.alert = 0
      } else {
        const next = offset(officer, 0, dt * 5.4)
        for (const k of ['x', 'z']) {
          const q = { ...officer, [k]: next[k] }
          if (!blocked(s.plan, q.x, q.z, .23, false)) officer[k] = q[k]
        }
        officer.phase += dt * 14
        officer.alert = 1
      }
      if (back && (distance(officer, c) < 1 || d > 30)) c.officer = null
      continue
    }
    if (c.repath <= 0) {
      c.route = route(c, p)
      c.repath = .48
    }
    c.repath -= dt
    while (c.route.length && distance(c, c.route[0]) < 5) c.route.shift()
    const target = d < 22 || !c.route.length ? p : c.route[0]
    const yaw = Math.atan2(target.x - c.x, c.z - target.z)
    const turn = angle(yaw - c.yaw)
    c.yaw += clamp(turn, -3.6 * dt, 3.6 * dt)
    c.speed = approach(c.speed, Math.min(21 + s.stars * 3, d * 1.55) * Math.max(.17, Math.cos(turn)), dt * 15)
    const move = offset(c, 0, dt * c.speed)
    if (!occupied(s.plan, { ...c, ...move })) Object.assign(c, move)
    else {
      c.speed = 3
      c.repath = 0
      c.yaw += .35
    }
    c.wheel += c.speed * dt
    if (d < 4.3 && s.car && Math.abs(s.car.speed) > 3) {
      s.car.speed *= 1 - dt * 1.5
      if (!s.hurt && Math.abs(s.car.speed) > 7) s.damage(11)
    }
  }
  s.hold = clamp(s.hold + dt * (contact ? 1 : -2), 0, 3)
  if (s.hold >= 2.6) end(s, 'BUSTED')
  s.escape = closest > 85 && s.police.length >= s.stars && s.crimeDelay <= 0 ? s.escape + dt : 0
  if (s.escape >= 7 + s.stars) {
    s.police = []
    s.stars = 0
    s.escape = 0
    s.notice('Police evaded')
  }
}

export function tick(s, keys, dt) {
  if (s.ending) {
    s.countdown -= dt
    if (s.countdown <= 0) reset(s)
    return
  }
  s.time += dt
  for (const k of ['horn', 'messageTime', 'crimeDelay', 'shake', 'hurt']) s[k] = Math.max(0, s[k] - dt)
  if (s.takeover) takeover(s, dt)
  else if (s.car) drive(s, keys, dt)
  else walk(s, keys, dt)
  ambient(s, dt)
  pursue(s, dt)
  if (s.target && distance(s.player, s.target) < 7) {
    if (sites.includes(s.target)) {
      s.cash += 350
      s.jobs++
      s.notice('Delivery complete   +$350')
    } else s.notice('Destination reached')
    s.target = null
  }
}
