import { angle, clamp, distance, ground, seaLevel,wallsNear } from './plan.js'
import { models, offset, relative, bulletDent } from './traffic.js'

// Return the first point at which a segment enters a rectangle, in [0, 1].
// This also keeps the shoulder camera on the player's side of a wall.
function entry(x, z, dx, dz, w, d) {
  let low = 0, high = 1
  if (Math.abs(dx) < 1e-8) {
    if (Math.abs(x) > w) return 1
  } else {
    const a = (-w - x) / dx, b = (w - x) / dx
    low = Math.max(low, Math.min(a, b))
    high = Math.min(high, Math.max(a, b))
  }
  if (Math.abs(dz) < 1e-8) {
    if (Math.abs(z) > d) return 1
  } else {
    const a = (-d - z) / dz, b = (d - z) / dz
    low = Math.max(low, Math.min(a, b))
    high = Math.min(high, Math.max(a, b))
  }
  return low <= high ? low : 1
}
export function clearFraction(plan, a, b, padding = 0) {
  let t = 1
  for (const wall of wallsNear(plan,(a.x+b.x)/2,(a.z+b.z)/2,Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))*.5+padding)) {
    if (wall.open || wall.type === 'houseCar' || wall.type === 'furniture' || wall.type === 'fence') continue
    t = Math.min(t, entry(a.x - wall.x, a.z - wall.z, b.x - a.x, b.z - a.z, wall.w + padding, wall.d + padding))
  }
  return t
}

export function footCamera(s) {
  const p = s.player, eye = ground(p.x, p.z) + 1.61 - s.depth * 2.18+(s.jumpHeight||0)
  if (!s.thirdPerson || s.takeover) return { ...p, y: eye, third: false }
  const back = s.swimming ? 2.6 : s.pistol ? 2.45 : 3.65
  const dest = offset(p, .59, -back * Math.cos(s.pitch))
  let t = clearFraction(s.plan, p, dest, .23)
  for (const v of [...s.cars, ...s.patrols]) {
    if (Math.abs(v.x - p.x) > 7 || Math.abs(v.z - p.z) > 7 || models[v.type].height < 1.45) continue
    const from = relative(p, v), to = relative(dest, v)
    t = Math.min(t, entry(from.side, from.ahead, to.side - from.side, to.ahead - from.ahead, 1.1, models[v.type].length / 2 + .17))
  }
  if (t * back < .87) return { ...p, y: eye, third: false }
  let y = eye + clamp((.28 - back * Math.sin(s.pitch)) * t, -.93, 2.7)
  if (s.swimming) y = Math.max(ground(dest.x, dest.z) + .25 - 2.18 * s.depth, seaLevel + 1.25 - 2.45 * s.depth)
  const inside = Math.abs(p.x) < 4.9 && Math.abs(p.z) < 4.4 ||
    s.plan.houses.some(h => Math.abs(h.x-p.x)<6.1 && Math.abs(h.z-p.z)<5.15) ||
    s.plan.businesses.some(h=>Math.abs(h.x-p.x)<h.w/2&&Math.abs(h.z-p.z)<h.d/2)
  return { x: p.x + (dest.x - p.x) * t, z: p.z + (dest.z - p.z) * t,
    y: inside ? Math.min(2.81, y) : y, yaw: p.yaw, third: true }
}

function flash(s, a, b, police) {
  const start = offset(a, .22, .47)
  s.shots.push({ start: { ...start, y: ground(a.x, a.z) + 1.37 },
    end: { x: b.x, y: b.y ?? ground(b.x, b.z) + 1.2, z: b.z }, police, age: 0 })
}

export function switchMode(s) {
  if (s.car || s.takeover || s.ending || s.swimming || s.sleeping) return
  s.pistol = !s.pistol
  s.draw = .34
  s.swing = 0
  s.guard = 0
}

export const punchDuration = .52, contactTime = .21
// Share the same timing between simulation and both camera views.
export function punchPose(remaining) {
  const t = punchDuration - remaining
  const smooth = v => (v = clamp(v, 0, 1), v * v * (3 - 2 * v))
  const load = smooth(t / .09) * (1 - smooth((t - .09) / .1))
  const extend = smooth((t - .095) / (contactTime - .095)) * (1 - smooth((t - .245) / .265))
  return { load, extend }
}
export function attack(s) {
  if (s.car || s.takeover || s.ending || s.swimming || s.stumble || s.sleeping || s.cooldown > 0) return
  if(s.pistol&&!s.ammo)return s.notice('Out of ammo  ·  Visit Coastline Arms')
  if(s.pistol)s.ammo--
  s.cooldown = s.pistol ? .34 : punchDuration
  s.swing = s.cooldown
  if (s.pistol) resolveHit(s)
  else {
    s.side *= -1
    s.guard = 1.32
  }
}

export function updatePunch(s, dt) {
  const previous = s.swing
  s.swing = Math.max(0, previous - dt)
  if (s.pistol || s.car || s.takeover || s.stumble || s.swimming) return
  const at = punchDuration - contactTime
  if (previous > at && s.swing <= at) resolveHit(s)
}

// A drawn pistol uses the same shoulder-camera direction as shooting. Only
// the nearest visible civilian under the aim reacts, never someone behind cover.
export function updateThreat(s, dt) {
  const aiming = s.pistol && !s.car && !s.takeover && !s.ending && !s.swimming && !s.stumble && !s.store && s.draw < .12
  let target, closest = 18.01
  if (aiming) {
    const cam = footCamera(s)
    for (const p of s.people) {
      if (p.dead || p.fall || p.style === 12 || p.style === 14) continue
      const d = distance(s.player, p)
      if (d > 18 || d >= closest) continue
      const {side, ahead} = relative(p, cam)
      if (ahead < .3 || Math.abs(side) > .48 + ahead * .025) continue
      const height = cam.y + ahead * Math.tan(s.pitch) - ground(p.x, p.z)
      if (height < .55 || height > 2.05 || clearFraction(s.plan, cam, p) < 1 || clearFraction(s.plan, s.player, p) < 1) continue
      const hidden = [...s.cars, ...s.patrols].some(car => {
        if (distance(car,p) > d+4) return false
        const a = relative(cam,car), b = relative(p,car)
        const t = entry(a.side,a.ahead,b.side-a.side,b.ahead-a.ahead,1.02,models[car.type].length/2)
        const y = cam.y + distance(cam,p)*t*Math.tan(s.pitch)-ground(car.x,car.z)
        return t < 1 && y > .1 && y < models[car.type].height
      })
      if (!hidden) {target=p;closest=d}
    }
  }
  for (const p of s.people) {
    if (p.dead || p.fall || p.style === 12 || p.style === 14) {p.handsUp=0;p.surrenderHold=0;continue}
    p.surrenderHold = p === target ? 1.35 : aiming ? Math.max(0,(p.surrenderHold||0)-dt) : 0
    const goal = p.surrenderHold > 0 ? 1 : 0
    p.handsUp = clamp((p.handsUp||0) + (goal ? dt*2.8 : -dt*2),0,1)
    if (goal) p.yaw += angle(Math.atan2(s.player.x-p.x,p.z-s.player.z)-p.yaw)*Math.min(1,dt*7)
  }
}

function resolveHit(s) {
  const p = s.player, cam = footCamera(s)
  const range = s.pistol ? 32 : 1.37
  const direction = offset(cam, 0, range + distance(cam, p))
  const t = clearFraction(s.plan, cam, direction)
  let end = { x: cam.x + t * (direction.x - cam.x), z: cam.z + t * (direction.z - cam.z),
    y: Math.max(.1, cam.y + distance(cam, direction) * t * Math.tan(s.pitch)) }
  let target, closest = Infinity
  for (const person of [...s.people, ...s.police.map(c => c.officer).filter(Boolean)]) {
    if (person.dead || (person.fall && !s.pistol) || person.exit < .5) continue
    const d = distance(p, person)
    if (d > range || d >= closest || clearFraction(s.plan, p, person) < 1) continue
    const { side, ahead } = relative(person, s.pistol ? cam : p)
    if (ahead < 0 || Math.abs(side) > (s.pistol ? .62 + ahead * .042 : .54)) continue
    const y = cam.y + ahead * Math.tan(s.pitch) - ground(person.x, person.z)
    if (s.pistol && (y < -.24 || y > (person.fall ? .8 : 2.1) + ahead * .035)) continue
    closest = d
    target = person
  }
  let carHit,hitDistance=target?distance(cam,target)-.25:Infinity
  if(s.pistol)for(const car of [...s.cars,...s.patrols]) {
    if(distance(p,car)>range+3)continue
    const a=relative(cam,car),b=relative(direction,car),half=models[car.type].length/2
    const fraction=entry(a.side,a.ahead,b.side-a.side,b.ahead-a.ahead,1.02,half)
    if(fraction>=t||fraction>=1)continue
    const reach=distance(cam,direction)*fraction
    const height=cam.y+reach*Math.tan(s.pitch)-ground(car.x,car.z)
    if(height<.12||height>models[car.type].height||reach>=hitDistance)continue
    const at={x:cam.x+(direction.x-cam.x)*fraction,z:cam.z+(direction.z-cam.z)*fraction}
    const local=relative(at,car),side=Math.abs(local.side)>.99&&Math.abs(local.ahead)<half-.02
    const normal=offset({x:0,z:0,yaw:car.yaw},side?Math.sign(local.side):0,side?0:Math.sign(local.ahead))
    carHit={car,point:at,normal,height};hitDistance=reach
  }
  if(carHit) {
    const {car,point,normal,height}=carHit
    bulletDent(car,point,normal,height)
    end={...point,y:ground(point.x,point.z)+height}
    s.hitMarker=.22
    s.impacts.push({point,n:normal,force:.13,time:s.time,paint:car.paint})
    s.crime(car.unit?'Police vehicle hit':'Vehicle shot',car.unit?2:1)
  } else if (target) {
    if (!target.fall) target.fallBack = !s.pistol || relative(p, target).ahead > 0
    if (s.pistol) {
      target.dead = true
      target.idle = true
      target.aim = false
      target.bleed = 8
      target.fall = target.fall ? Math.max(1.7,target.fall) : 3.4
    } else {
      if (target.bruise > 9) target.fall = 3.4
      target.bruise = 12
      target.cheek = s.side
      target.flinch = .68
      target.yaw = Math.atan2(p.x - target.x, target.z - p.z)
      s.shake = .13
    }
    target.alert = target.dead ? 0 : 5
    end = target
    s.hitMarker = .22
    const officer=target.style===12||target.style===14
    s.crime(officer ? 'Officer hit' : 'Assault', officer ? 2 : 1)
  } else if (s.pistol) s.crime('Pistol fired')
  if (s.pistol) flash(s, p, end, false)
}

// On foot, officers have to arrive, step out and face the player before firing.
// Buildings between the two block the shot and its damage.
export function officerAction(s, officer, dt) {
  const p = s.player
  const gap = distance(officer, p)
  const visible = s.depth < .2 && gap <= 17 && clearFraction(s.plan, officer, p) === 1
  officer.aim = visible
  officer.yaw = Math.atan2(p.x - officer.x, officer.z - p.z)
  if (!visible) return false
  officer.cooldown -= dt
  if (officer.cooldown <= 0 && !s.hurt && !s.ending) {
    officer.cooldown = 1.55
    officer.swing = .26
    flash(s, officer, p, true)
    s.damage(12, 'Police fire')
    s.hitAngle = angle(officer.yaw + Math.PI - p.yaw)
  }
  return gap < 8.5
}
