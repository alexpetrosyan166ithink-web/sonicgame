import { X, Z, angle, clamp, distance, nearest, random, blocked, bayRoad, islands } from './plan.js'
import { heights } from './bay.js'
import { highway,expressRoute } from './region.js'
import {deliveryBays} from './garage.js'
import {enginePower,shootEngine} from './engine.js'
import {homeGarage} from './parking.js'

export const strideLength = speed => clamp(1.1 + .33 * speed, 1.32, 3.02)
export function updateInjuries(person, dt) {
  for (const key of ['flinch', 'bruise', 'bleed']) if (person[key] > 0) person[key] = Math.max(0, person[key] - dt)
}

export const models = [
  { name: 'Ford Mustang GT', brand:'FORD', height: 1.29, top: 53, accel: 12, length: 4.6 },
  { name: 'Mercedes C-Class', brand:'MERCEDES', height: 1.47, top: 39, accel: 8, length: 4.8 },
  { name: 'Range Rover Sport', brand:'RANGE ROVER', height: 1.83, top: 36, accel: 7, length: 4.95 },
  { name: 'Toyota Camry Taxi', brand:'TOYOTA', height: 1.55, top: 38, accel: 8, length: 4.8 },
  { name: 'Mercedes Sprinter', brand:'MERCEDES', height: 2.24, top: 32, accel: 6, length: 5.4 },
  { name: 'Volkswagen Golf GTI', brand:'VOLKSWAGEN', height: 1.42, top: 48, accel: 11, length: 4.3 },
  { name: 'Ford F-150', brand:'FORD', height: 1.85, top: 39, accel: 8, length: 5.35 },
  { name: 'Ford Police Interceptor', brand:'FORD', height: 1.5, top: 51, accel: 12, length: 4.9 },
  { name: 'Lamborghini Huracan', brand:'LAMBORGHINI', height: 1.16, top: 85, accel: 20, length: 4.66, grip: 1.18, exotic: true },
  { name: 'Ferrari 812', brand:'FERRARI', height: 1.22, top: 91, accel: 18, length: 4.92, grip: 1.12, exotic: true },
  { name: 'Ocean Jet',brand:'OCEAN JET',height:1.25,top:28,accel:9,length:3.1,watercraft:true }
]
export const colors = [0xf54c0a, 0xefe9d9, 0xb41218, 0x1753aa, 0x282a31, 0x146b69, 0x708497, 0xeaa30b, 0x472a52, 0x353f4b]
export function vehicle(x, z, yaw, type, paint) {
  return { x, z, yaw, type, paint: type === 3 ? 7 : paint, speed: 0, wheel: 0, steer: 0, impact: 0,
    dents: null, detached:null, engine:100, fuel: 100, slip: 0, kickX:0, kickZ:0, spin:0, pushTime:0 }
}

function dent(car, other, strength, contact) {
  let panel = car.speed >= 0 ? 'front' : 'rear', center = 0
  if (contact) {
    const local=relative(contact.point,car)
    const normal=relative({x:car.x+contact.n.x,z:car.z+contact.n.z},car)
    if(Math.abs(normal.ahead)>.68) {
      panel=local.ahead>0?'front':'rear'
      center=clamp(local.side,-1,1)
    } else {
      panel=local.side>0?'right':'left'
      center=clamp(-local.ahead,-models[car.type].length/2,models[car.type].length/2)
    }
  } else if (other) {
    // Project the closest point on the other vehicle into this car's frame.
    const q = relative(car, other), half = models[other.type].length / 2
    const point = offset(other, clamp(q.side,-1,1), clamp(q.ahead,-half,half))
    const {side, ahead} = relative(point, car)
    if (Math.abs(ahead) > Math.abs(side) * models[car.type].length / 2) {
      panel = ahead > 0 ? 'front' : 'rear'
      center = clamp(side, -.84, .84)
    } else {
      panel = side > 0 ? 'right' : 'left'
      center = clamp(-ahead, -1.6, 1.6)
    }
  }
  const old = car.dents?.[panel]
  const total = (old?.amount || 0) + strength
  const radius=contact?.bullet ? .19 : clamp((contact?.width||.8)*.52+.27,.43,1.28)
  const marks=(old?.marks||[]).map(m=>({...m}))
  const nearby=marks.find(m=>m.bullet===contact?.bullet&&Math.abs(m.center-center)<(contact?.bullet ? .09 : .29)&&(!m.bullet||Math.abs(m.y-contact.height)<.1))
  if(nearby) {
    nearby.amount=Math.min(1,nearby.amount+strength*.67)
    nearby.radius=Math.max(nearby.radius,radius)
  } else marks.push({center,amount:strength,radius,bullet:contact?.bullet,y:contact?.height})
  if(marks.length>8)marks.shift()
  car.dents = { ...car.dents, [panel]: { amount: Math.min(1, total), center, marks } }
}
export function bulletDent(car,point,normal,height) {
  dent(car,null,.2,{point,n:normal,height,bullet:true})
  shootEngine(car,point,height,models[car.type].length)
}

export function crash(car, other, contact, speed) {
  const closing=speed ?? Math.abs(car.speed-(other?other.speed*Math.cos(other.yaw-car.yaw):0))
  if(closing<1.8 || car.impact>.3 && closing<5)return false
  const amount=clamp((closing-1.5)/30,.045,1)
  dent(car,other,amount,contact)
  if(other)dent(other,car,amount,contact)
  car.impact=.26
  return true
}
export function relative(p, v) {
  const x = p.x - v.x, z = p.z - v.z, c = Math.cos(v.yaw), s = Math.sin(v.yaw)
  return { side: x * c + z * s, ahead: x * s - z * c }
}
export function touches(p, car, r) {
  if(car.flooded>6)return false
  const reach = models[car.type].length / 2 + .94 + r * 2
  if (Math.abs(p.x-car.x) > reach || Math.abs(p.z-car.z) > reach) return false
  const { side, ahead } = relative(p, car)
  return Math.abs(side) < .94 + r && Math.abs(ahead) < models[car.type].length / 2 + r
}
export function offset(v, side, ahead) {
  const c = Math.cos(v.yaw), s = Math.sin(v.yaw)
  return { x: v.x + c * side + s * ahead, z: v.z + s * side - c * ahead }
}

// Check the whole footstep, including lateral avoidance, before moving a person.
// All pedestrian routes use this check, not only the player-avoidance branch.
export function pedestrianStep(plan, from, to, cars, radius = .3) {
  const steps = Math.max(1, Math.ceil(distance(from, to) / .12))
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, q = {x:from.x+(to.x-from.x)*t,z:from.z+(to.z-from.z)*t}
    if (blocked(plan, q.x, q.z, radius, false) || cars.some(c => touches(q, c, radius))) return false
  }
  return true
}

// Traffic may move into someone who is standing still. Push the person to the
// nearest free edge so a stopped car cannot leave them standing inside its body.
function separatePedestrian(plan, p, car, cars) {
  const {side, ahead} = relative(p, car), half = models[car.type].length / 2
  const candidates = [
    offset(car, -1.25, clamp(ahead, -half, half)), offset(car, 1.25, clamp(ahead, -half, half)),
    offset(car, clamp(side, -.94, .94), -half-.31), offset(car, clamp(side, -.94, .94), half+.31)
  ].sort((a,b)=>distance(p,a)-distance(p,b))
  const free = candidates.find(q => !cars.some(c=>touches(q,c,.3)) && pedestrianStep(plan,p,q,[]))
  if (free) Object.assign(p, free)
}

// The full footprint includes the mirrors, bumpers and exhaust tips. A separating
// axis can belong to either car, particularly when their paths cross at an angle.
const halfWidth = 1.035
const halfLength = type => models[type].length / 2 + .045
export function overlaps(a, b) {
  if(a.flooded>6||b.flooded>6)return false
  const dx = b.x - a.x, dz = b.z - a.z
  if (dx * dx + dz * dz > 40) return false
  const ca = Math.cos(a.yaw), sa = Math.sin(a.yaw), cb = Math.cos(b.yaw), sb = Math.sin(b.yaw)
  const cross = Math.abs(ca * sb - sa * cb), dot = Math.abs(ca * cb + sa * sb)
  const la = halfLength(a.type), lb = halfLength(b.type), w = halfWidth * (1 + dot)
  return Math.abs(dx * ca + dz * sa) < w + lb * cross &&
    Math.abs(dx * cb + dz * sb) < w + la * cross &&
    Math.abs(dx * sa - dz * ca) < la + lb * dot + halfWidth * cross &&
    Math.abs(dx * sb - dz * cb) < lb + la * dot + halfWidth * cross
}

// Check each proposed move before committing it. Subdivide by corner travel,
// including rotation, so fast cars cannot jump over another car between frames.
export function vehicleHit(state, car, next = car) {
  const dx = next.x - car.x, dz = next.z - car.z, turn = angle(next.yaw - car.yaw)
  const travel = Math.hypot(dx, dz), range = 6.4 + travel
  const steps = Math.max(1, Math.ceil((travel + 3.2 * Math.abs(turn)) / .16))
  for (const fleet of [state.cars, state.patrols]) {
    for (const other of fleet) {
      if (other === car || Math.abs(other.x - car.x) > range || Math.abs(other.z - car.z) > range) continue
      for (let i = 1; i <= steps; i++) {
        const t = i / steps
        if (overlaps({ x: car.x + t * dx, z: car.z + t * dz, yaw: car.yaw + t * turn, type: car.type }, other)) return other
      }
    }
  }
  return null
}

export function occupied(plan, p) {
  const length = models[p.type].length * .5 - .89
  for (const d of [-length, 0, length]) {
    const q = offset(p, 0, d)
    if (blocked(plan, q.x, q.z, .93, true)) return true
  }
  return false
}
export function green(time, horizontal) {
  const t = time % 18
  return horizontal ? t < 8 : t > 9 && t < 17
}

// Rounded rectangular routes go around one or more blocks in either direction.
function circuit(x, z, width, depth, clockwise, inset, r) {
  const left = x + inset, right = x + width - inset, top = z + inset, bottom = z + depth - inset
  const w = right - left - 2 * r, d = bottom - top - 2 * r, arc = r * Math.PI * .5
  const sides = [[left + r, top, w], [right, top + r, d], [right - r, bottom, w], [left, bottom - r, d]]
  const length = 2 * (w + d) + 4 * arc
  function point(s) {
    s = (clockwise ? s : length - s) % length
    if (s < 0) s += length
    for (let i = 0; i < 4; i++) {
      const [sx, sz, len] = sides[i]
      if (s > len + arc) { s -= len + arc; continue }
      const a = i * Math.PI / 2
      const turn = Math.max(0, s - len) / r
      const u = Math.min(len, s) + r * Math.sin(turn), v = r * (1 - Math.cos(turn))
      return { x: sx + u * Math.cos(a) - v * Math.sin(a), z: sz + u * Math.sin(a) + v * Math.cos(a),
        yaw: a + Math.PI / 2 + turn + (clockwise ? 0 : Math.PI) }
    }
    return point(0)
  }
  return { length, point }
}
export function populate(plan) {
  const rand = random(391), cars = [], people = []
  const own = vehicle(homeGarage.x, homeGarage.z, homeGarage.yaw, 0, 0)
  own.owned = true
  cars.push(own)
  for (const { x, z, i, j } of plan.blocks) {
    for (const s of [-1, 1]) {
      const t = ((i + 3 * j + (s === 1 ? 3 : 0)) % 7+7)%7
      // Keep driveways and crossings clear.
      cars.push(vehicle(x + s * (11 + rand() * 8), z + s * 31.08, -s * Math.PI / 2, t, 1 + Math.floor(rand() * 9)))
      if ((i + j) % 2 === 0) cars.push(vehicle(x + s * 31.08, z - s * 15, s > 0 ? 0 : Math.PI, (t + 1) % 7, ((i + j + t) % 10+10)%10))
    }
    for (let k = 0; k < 4; k++) {
      const cross = k === 3 && i < 4
      const path = circuit(x - 36, z - 36, cross ? 144 : 72, 72, k % 2 === 0, 8.65 + rand() * 1.05, 1.4)
      const progress = x === 0 && z === 18 && k === 0 ? 41 : rand() * path.length
      people.push({ ...path.point(progress), path, progress, style: people.length % 12, speed: 1.1 + rand() * .65,
        phase: rand() * 6, fall: 0, alert: 0 })
    }
    for (let k = 0; k < 3; k++) {
      const cw = k === 0 || (k === 2 && i % 2 === 0)
      const w = k === 0 ? 72 : 72 * Math.min(5 - i, 2 + Math.floor(rand() * 3))
      const depth = k === 1 ? 72 : 72 * Math.min(18 - j, 2)
      const path = circuit(x - 36, z - 36, w, depth, cw, cw ? 2.32 : -2.32, cw ? 4.3 : 8.9)
      const progress = x === 0 && z === 18 && k === 0 ? 17 : path.length * rand()
      const { x: cx, z: cz, yaw } = path.point(progress)
      if (cars.some(c => distance(c, { x: cx, z: cz }) < (c.path ? 6 : 2))) continue
      cars.push(Object.assign(vehicle(cx, cz, yaw, Math.floor(rand() * 7), 1 + Math.floor(rand() * 9)),
        { path, progress, driver: 1 + cars.length % 11, cruise: 8 + 5 * rand(), speed: 6 }))
    }
  }
  // Reserve both curb spaces on Sunset Row as part of the player's collection.
  // Reuse existing spaces and routes so the intersections stay clear.
  for (const [index, c] of cars.entries()) {
    if (!c.driver && Math.abs(c.x) < 24 && Math.abs(c.z + 18) < 6) {
      Object.assign(c, { type: c.x < 0 ? 8 : 9, paint: c.x < 0 ? 7 : 3, owned: true })
    } else if (c.driver && index % 11 === 0) {
      c.type = 8 + index % 2
    }
  }
  // Cruisers are ordinary road users until dispatch calls one off its beat.
  const patrols = []
  for (const [i, j, direction] of [[2,3,-1], [0,3,1], [1,1,1], [3,2,1], [4,4,-1],
    [3,5,1], [1,4,-1], [0,0,1], [2,1,-1], [4,0,1], [0,5,1], [4,3,1]]) {
    const cw = direction > 0
    const path = circuit(X[i], -234+j*72, 72, 72, cw, cw ? 2.32 : -2.32, cw ? 4.3 : 8.9)
    const progress = cw ? 20 : path.length - 52
    const { x, z, yaw } = path.point(progress)
    patrols.push(Object.assign(vehicle(x, z, yaw, 7, 4), {
      path, progress, cruise: 11, speed: 8, unit: patrols.length + 1, responding: false
    }))
  }
  // Use the two causeways as a loop, with walkers inside the bridge rails.
  for (const cw of [true,false]) {
    const circuitAroundBay = (inset,r) => circuit(bayRoad,islands[0].bridge,X[0]-bayRoad,
      islands[1].bridge-islands[0].bridge,cw,inset,r)
    const path = circuitAroundBay(cw ? 2.32 : -2.32,cw ? 4.3 : 8.9)
    for (let k=0;k<5;k++) {
      const progress = path.length*(k+.45)/5
      const { x,z,yaw } = path.point(progress)
      cars.push(Object.assign(vehicle(x,z,yaw,[1,8,3,5,2][k],cw ? 2 : 5),
        {path,progress,driver:1+k,cruise:10+k*.45,speed:6}))
    }
    const sidewalk = circuitAroundBay(cw ? 6.6 : 7.33,1.4)
    for (let k=0;k<10;k++) {
      const progress = sidewalk.length*(k+rand())/10
      people.push({...sidewalk.point(progress),path:sidewalk,progress,style:people.length%12,
        speed:1.22+rand()*.49,phase:rand()*6,fall:0,alert:0})
    }
  }
  for (const cw of [true,false]) {
    const {x,z,w,d,r} = heights
    const around = inset => circuit(x-w,z-d,w*2,d*2,cw,inset,r-inset)
    const path = around(cw ? 2.32 : -2.32)
    for (let k=0;k<7;k++) {
      const progress = path.length*(k+.23)/7
      const p = path.point(progress), escort = k===0
      const c = vehicle(p.x,p.z,p.yaw,escort ? 7 : [0,5,8,3,2,9,4][k],escort ? 4 : k)
      Object.assign(c,{path,progress,cruise:10+k,speed:6})
      if (escort) patrols.push(Object.assign(c,{unit:patrols.length+1,responding:false}))
      else cars.push(Object.assign(c,{driver:k}))
    }
    const walk = around(cw ? 7.72 : -7.42)
    for (let i=0;i<8;i++) {
      const progress = walk.length*(i+rand())/8
      people.push({...walk.point(progress),path:walk,progress,style:people.length%12,
        speed:1.24+rand()*.46,phase:rand()*6,fall:0,alert:0})
    }
  }
  for(const side of [-1,1])for(const lane of [4,8,12])for(let k=0;k<8;k++) {
    const x=highway.x+side*lane,z=highway.north+85+k*192
    const c=vehicle(x,z,side>0?0:Math.PI,(k+lane)%7,1+k%8)
    const path=expressRoute(side,lane),progress=side>0?highway.south-60-z:z-highway.north-60
    Object.assign(c,{driver:k%10+1,cruise:21+lane*.4,speed:21,express:true,path,progress})
    cars.push(c)
  }
  for(const [i,b]of plan.businesses.entries())people.push({x:b.counter.x,z:b.counter.z-2.15,yaw:Math.PI,
    style:[4,6,3,7,5][i],phase:0,fall:0,alert:0,idle:true,speed:0,employee:true})
  for(const c of [patrols[10],patrols[11]])Object.assign(c,{type:4,paint:4,swat:true})
  for(let i=cars.length-1;i>=0;i--) {
    const c=cars[i]
    if(!c.driver&&!c.owned&&deliveryBays.some(b=>overlaps(c,{...b,type:9})))cars.splice(i,1)
  }
  // Keep junctions clear at startup so drivers can yield before entering.
  const placed = cars.filter(c => !c.path)
  for (const c of [...cars, ...patrols]) if (c.path) {
    for (let scanned = 0; insideJunction(c) || placed.some(v => overlaps(c, v)); scanned += 6) {
      if (scanned > c.path.length) throw new Error('No free space on traffic route')
      c.progress = (c.progress + 6) % c.path.length
      Object.assign(c, c.path.point(c.progress))
    }
    placed.push(c)
  }
  const fleet = [...cars, ...patrols]
  for (const p of people) if (p.path) {
    for (let moved = 0; fleet.some(c => touches(p, c, .3)) || blocked(plan, p.x, p.z, .3, false); moved += .6) {
      if (moved > p.path.length) throw new Error('No free space on pedestrian route')
      p.progress = (p.progress + .6) % p.path.length
      Object.assign(p, p.path.point(p.progress))
    }
  }
  return { cars, people, own, patrols }
}

function insideJunction(p, x = nearest(p.x, X), z = nearest(p.z, Z)) {
  return Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) < 10
}

// Admit one vehicle at a time across conflicting paths, including left turns.
// Once inside, clear the intersection even if the signal changes.
function stopLine(c, time, cars) {
  if (c.x < X[0]-16) return false
  const x = nearest(c.x, X), z = nearest(c.z, Z)
  const horizontal = Math.abs(Math.sin(c.yaw)) > .99
  const d = horizontal ? (x - c.x) * Math.sin(c.yaw) : (c.z - z) * Math.cos(c.yaw)
  if (d < 10 || d > 14.7 || insideJunction(c, x, z)) return false
  return !green(time, horizontal) || cars.some(v => v !== c && insideJunction(v, x, z))
}

export function ambient(state, dt) {
  const { people, player, car, time } = state
  const focus=[player,...(state.remotePlayers||[])]
  const cars = [...state.cars, ...state.patrols].filter(c=>focus.some(p=>Math.abs(c.x-p.x)<285&&Math.abs(c.z-p.z)<285)||c.responding||c.pushTime||c===car)
  const localFleet={cars,patrols:[]}
  for (const c of cars) {
    c.impact = Math.max(0, c.impact - dt)
    if(c.pushTime || c.rejoin)continue
    if (!c.path) continue
    const yieldAtLine = stopLine(c, time, cars)
    let stop = yieldAtLine || c.impact > 0
    if (!car && distance(player, c) < 10) {
      const { side, ahead } = relative(player, c)
      if (Math.abs(side) < 1.45 && ahead > -1) stop = true
    }
    // Look along the actual bend ahead. Braking and the hard contact check
    // are separate so even an abrupt stop by the lead car is safe.
    const look = c.path.point(c.progress + .55 + c.speed * c.speed / 40)
    look.type = c.type
    if (!stop) stop = cars.some(v => v !== c && overlaps(look, v))
    const cruise=(c.express&&c.x>-240?11:c.cruise)*enginePower(c)
    c.speed += clamp((stop ? 0 : cruise) - c.speed, -14 * dt, 4 * dt)
    if (!c.speed) continue
    const progress = (c.progress + c.speed * dt) % c.path.length
    const next = c.path.point(progress)
    if ((yieldAtLine && insideJunction(next)) || vehicleHit(localFleet, c, next)) { c.speed = 0; continue }
    c.progress = progress
    c.wheel += c.speed * dt
    Object.assign(c, next)
  }
  for (const p of people) {
    if(!p.dead&&!focus.some(f=>Math.hypot(p.x-f.x,p.z-f.z)<185)) {
      updateInjuries(p,dt)
      if(p.fall)p.fall=Math.max(0,p.fall-dt)
      continue
    }
    if (p.dead) {
      updateInjuries(p, dt)
      // Finish the fall and hold its resting pose, skipping the get-up phase.
      p.fall = Math.max(1.7, p.fall - dt)
      continue
    }
    if(p.employee) {
      updateInjuries(p,dt)
      p.idle=true
      p.fall=Math.max(0,p.fall-dt)
      continue
    }
    // A displaced driver has no sidewalk route. Turn away from the player
    // before resuming the escape, including after recovering from a fall.
    if (!p.path && (p.flinch > 0 || p.fall > 0) && Math.max(p.flinch || 0, p.fall) <= dt) {
      p.yaw = Math.atan2(p.x-player.x, player.z-p.z)
    }
    updateInjuries(p, dt)
    p.idle = true
    if (p.fall > 0) {
      p.fall = Math.max(0, p.fall - dt)
      continue
    }
    const close = car && distance(p, car) < 9
    // A car can still strike a pedestrian. Resolve the hit before a blocked
    // footstep returns, so avoiding cars does not suppress collision damage.
    const contact = cars.find(c => touches(p, c, .3))
    if (contact) separatePedestrian(state.plan, p, contact, cars)
    if (contact && Math.abs(contact.speed) > 2.5) {
      p.fall = 3.4
      p.fallBack = false
      p.alert = 4
      contact.speed *= .82
      if (contact === car) state.crime('Pedestrian hit', 2)
      else if(contact.netOwner)state.peerCrime?.(contact.netOwner,'Pedestrian hit',2)
      continue
    }
    if (p.handsUp > .02) {p.pace=0;continue}
    if (p.flinch > 0) continue
    if (close && (state.horn > 0 || Math.abs(car.speed) > 6)) p.alert = 2.5
    p.alert = Math.max(0, p.alert - dt)
    const speed = p.alert > 0 ? 3.8 : p.speed
    if (p.path) {
      const projected = p.path.point(p.progress + dt * speed)
      const dx = Math.abs(nearest(p.x, X) - p.x)
      const crossing = Math.abs(Math.sin(p.yaw)) > .99 && dx > 5.95 && dx < 6.6
      if (crossing && !green(time, true) && !p.alert) continue
      let lane = 0
      if (!car && distance(player, projected) < 2.4) {
        const { side, ahead } = relative(player, projected)
        if (!p.passSide) p.passSide = side > 0 ? -1 : 1
        lane = p.passSide * Math.max(0, .86 - Math.abs(side)) * clamp((2.2 - Math.abs(ahead)) / 1.45, 0, 1)
      } else p.passSide = 0
      const shift = (p.lane || 0) + clamp(lane - (p.lane || 0), -speed*dt, speed*dt)
      Object.assign(projected, offset(projected, shift, 0))
      const gap = distance(p, projected), joining = gap > speed*dt*1.5
      if (joining) {
        projected.x = p.x + (projected.x-p.x)*speed*dt/gap
        projected.z = p.z + (projected.z-p.z)*speed*dt/gap
      }
      if (!pedestrianStep(state.plan, p, projected, cars)) continue
      if (!car && distance(projected, player) < .53 && distance(projected, player) < distance(player, p)) continue
      if (!joining) {
        p.lane = shift
        p.progress = (p.progress + dt * speed) % p.path.length
      }
      Object.assign(p, projected)
    } else {
      const q = offset(p, 0, dt * speed)
      p.life -= dt
      if (!pedestrianStep(state.plan, p, q, cars) || (!car && distance(q, player) < .52)) {
        p.yaw += 1.8
        continue
      }
      Object.assign(p, q)
    }
    p.idle = false
    p.pace = speed
    p.phase += 2 * Math.PI * speed * dt / strideLength(speed)
    if (close && touches(p, car, .23) && Math.abs(car.speed) > 2.5) {
      p.fall = 3.4
      p.fallBack = false
      p.alert = 4
      car.speed *= .82
      state.crime('Pedestrian hit', 2)
    }
  }
  state.people = people.filter(p => p.dead || p.life === undefined || p.life > 0 || distance(p, player) < 50)
}
