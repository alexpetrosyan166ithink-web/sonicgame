import { bayRoad, bridges, baySnap, bayRoute, ringDistance, westGround } from './bay.js'
import { highway,north,south,cityRows,onHighway,highwaySections,highwayBends,bendPoint } from './region.js'
import { businesses } from './business.js'

// World distances in metres. North is -Z, headings increase clockwise.
export const X = [-180, -108, -36, 36, 108, 180]
export const Z = Array.from({length:31},(_,i)=>north+i*72)
export const streets = ['Cove Rd', 'West Ave', 'Pine Ave', 'Marisol Blvd', 'Port Ave', 'Ocean Dr']
export const avenues = Z.map(z=>({[-234]:'Bayfront Dr',[-162]:'High St',[-90]:'Central Rd',[-18]:'Sunset Row',[54]:'Citrus St',[126]:'Market St',[198]:'South Quay'}[z]||(z<0?'North ':'South ')+Math.round(Math.abs(z+18)/72)+' Ave'))
export const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const angle = v => Math.atan2(Math.sin(v), Math.cos(v))
export const nearest = (v, list) => list.reduce((a, b) => Math.abs(a - v) < Math.abs(b - v) ? a : b)
export const home = { x: 0, z: 0, name: 'Your bungalow' }
export { bayRoad }
export const islands = [
  { x: bayRoad, z: -126, bridge: -162, name: 'Coral Key' },
  { x: bayRoad, z: 90, bridge: 126, name: 'Luna Key' }
]
export const stations = [{ x: 0, z: -43 }, { x: -297, z: 70 }]
export const atlas = { x: -182, z: -18, scale: .269 }
export const sites = [
  { x: 80, z: -18, name: 'Palm Court' }, { x: 180, z: -135, name: 'Ocean Pier' },
  { x: -59, z: -162, name: 'The Meridian' }, { x: -180, z: 16, name: 'West Gardens' },
  { x: -108, z: 126, name: 'Market Square' }, { x: 108, z: 164, name: 'South Marina' },
  { x: -428, z: -18, name: 'Mirage Plaza' }, { x: -380, z: 91, name: 'Port Azure' },
]
export function district(p) {
  if(p.x>211)return 'Atlantic Ocean'
  if(p.x<-510)return 'Coastal Expressway'
  if(p.z<-300)return p.z<-700?'North Point':'Skyline District'
  if(p.z>270)return p.z>700?'South Harbor':'Coconut Gardens'
  if (p.x < -340) return p.z < 10 ? 'Mirage Isle' : 'Port Azure'
  if (p.x < -192) return p.z < -18 ? islands[0].name : islands[1].name
  if (Math.abs(p.x) < 5 && Math.abs(p.z) < 4.5) return 'Home'
  if (p.x > 156) return 'Ocean Beach'
  if (p.z < -85) return 'Downtown'
  if (p.z > 120) return 'South Marina'
  return p.x < -95 ? 'West Gardens' : 'Palm Heights'
}
export function street(p) {
  if(p.x>211)return 'Open water'
  if(p.x<-510)return 'Coastal Expressway'
  if (p.x < -357) return Math.abs(p.z+18) < 6 ? 'Azure Blvd' : 'Mirage Loop'
  if (p.x < -321) return 'Harbor Bridge'
  if (p.x < -192) return p.x > -227 ? 'Sunset Causeway' : 'Lagoon Drive'
  const x = nearest(p.x, X), z = nearest(p.z, Z)
  return Math.abs(x - p.x) < Math.abs(z - p.z) ? streets[X.indexOf(x)] : avenues[Z.indexOf(z)]
}
export function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}
export const bounds = { left: -192, right: 207, top: north-12, bottom: south+12 }
export const fires = [{ x: 202, z: -27 }, { x: 202, z: 48 }, { x: 202, z: -104 }, { x: 202, z: 106 }]
export const shore = 206, seaLevel = -.43, swimLine = 210, diveLine = 213, buoys = 221
export const beachHeight = x => .136 - clamp(x - shore, 0, 10) * .47
export function ground(x, z) {
  if(onHighway(x,z))return 0
  if (x < -321) return .145 * clamp((westGround(x,z)-5.8)/.8, 0, 1)
  if (x < -192) return .145 * clamp((Math.min(Math.abs(x-bayRoad), Math.abs(z+162), Math.abs(z-126)) - 5.8)/.8, 0, 1)
  if (x >= 196) return Math.max(seaLevel - 1.31, beachHeight(x))
  const d = Math.min(Math.abs(nearest(x, X) - x), Math.abs(nearest(z, Z) - z))
  // Dropped kerb at the driveway, gentle ramp at pedestrian crossings.
  if (Math.abs(x) < 5 && z > -14 && z < 0) return .145 * clamp((z + 12.3) / 2.5, 0, 1)
  const cross = Math.max(Math.abs(nearest(x, X) - x), Math.abs(nearest(z, Z) - z))
  return .145 * clamp((d - 5.8) / (cross < 10 ? 2 : .8), 0, 1)
}

export function makePlan() {
  const blocks = [], buildings = [], walls = [], trees = [], houses = [], stores=[]
  const rand = random(1671)
  function solid(x, z, w, d, type = 'wall') {
    const wall = { x, z, w: w / 2, d: d / 2, type }
    walls.push(wall)
    return wall
  }
  function building(x, z, w, d, h, style, shop, tint) {
    const business=businesses.find(b=>b.x===x&&b.z===z)
    if(business) {
      w=business.w;d=business.d
      const door=solid(x,z+d/2,2.4,.24,'door')
      const counter={x:x+2.4,z:z-1.2}
      for(const sign of [-1,1]) {
        solid(x+sign*w/2,z,.22,d)
        solid(x+sign*(w/4+.6),z+d/2,w/2-1.2,.22)
      }
      solid(x,z-d/2,w,.22)
      solid(counter.x,counter.z-1.2,6,.6,'furniture')
      if(business.id==='dealer')solid(x-4.6,z-2,2.4,5,'furniture')
      solid(x,z,w,d,'houseCar')
      const atm=business.id==='bank'?{x:x-5.5,z:z+5}:null
      if(atm)solid(atm.x,atm.z-1.1,.84,.72,'furniture')
      stores.push({...business,door,counter,atm})
    }
    buildings.push({ x, z, w, d, h, style, shop, tint,business:business?.id })
    if(business)return
    if (style !== 'villa') return solid(x, z, w, d, 'building')
    solid(x, z, w, d, 'houseCar')
    for (const k of [-1, 1]) {
      solid(x + k*5.9, z, .2, 10)
      solid(x + k*3.55, z-4.9, 4.9, .2)
    }
    solid(x, z+4.9, 12, .2)
    const door = solid(x,z-4.9,2.2,.22,'door')
    const desk = {x:x+1.75,z:z+1.4}
    solid(desk.x,desk.z,1.5,.8,'furniture')
    solid(x-4.8,z+.2,1.4,3.8,'furniture')
    houses.push({ x, z, door, desk, id:houses.length, cash: 90+Math.round(tint*145) })
  }
  function palm(x, z, height) {
    trees.push({ x, z, height })
    solid(x, z, .42, .42, 'tree')
  }
  for (let i = 0; i < X.length - 1; i++) {
    for (const j of cityRows) {
      const x = X[i] + 36, z = -234+j*72 + 36
      const garden = (i === 0 && j === 3) || (i === 3 && j === 2) || (i === 1 && j === 4) || (j<0||j>5)&&((i+j)%7===0)
      const villas = (j === 3 && (i === 2 || i === 3)) || (i === 4 && j === 5)
      const plaza = i === 2 && j === 2
      const block = { x, z, i, j, garden, villas, plaza }
      blocks.push(block)
      for (let side = 0; side < 4; side++) {
        const yaw = side * Math.PI / 2, lx = side % 2 ? -12 : 12
        solid(x + lx * Math.cos(yaw) + 29 * Math.sin(yaw),
          z + 29 * Math.cos(yaw) - lx * Math.sin(yaw), .36, .36, 'streetlight')
      }
      for (const side of [-1, 1]) {
        for (const t of [-21, 0, 21]) {
          if (!(x === 0 && t === 0 && z === 18 && side === -1))
            palm(x + t + (plaza && t === 0 ? 6 : 0), z + side * 28.9, 7 + rand() * 6)
          palm(x + side * 28.9, z + t, 7 + rand() * 5)
        }
      }
      if (villas) {
        for (const dx of [-16, 0, 16]) for (const dz of [-18, 16]) {
          if (x + dx === 0 && z + dz === 0) continue
          building(x + dx, z + dz, 12, 10, 3.8 + (rand() < .3 ? 3 : 0), 'villa', j, rand())
        }
      } else if (garden) {
        solid(x, z, 6, 6, 'fountain')
        for (let k = 0; k < 12; k++) {
          const a = k * Math.PI / 6
          palm(x + Math.cos(a) * 18, z + Math.sin(a) * 18, 8 + 4 * rand())
        }
      } else if (plaza) {
        building(-16, -41, 16, 19, 7, 3, 0, .5)
        building(17, -42, 15, 18, 4, 1, 1, .7)
        building(1, -67, 40, 19, 8, 3, 3, .2)
      } else {
        for (const dx of [-12.5, 12.5]) for (const dz of [-12.5, 12.5]) {
          const style = j < 2 ? Math.floor(rand() * 2) : Math.floor(rand() * 4)
          const skyline=j<0&&j>-8
          const floors = skyline ? 18+Math.floor(rand()*32) : 1 + Math.floor(rand() ** 1.5 * (j < 2 ? 21 : style < 2 ? 11 : 4))
          building(x + dx, z + dz, 19 + rand() * 5, 20 + rand() * 4,
            4 + floors * 3.2, style, Math.floor(rand() * 4), rand())
        }
      }
    }
  }
  // Match the four visible signal poles at every intersection.
  for (const x of X) for (const z of Z) for (const dx of [-6.68, 6.68]) for (const dz of [-6.68, 6.68])
    solid(x + dx, z + dz, .19, .19, 'trafficLight')
  for (const sign of [-1, 1]) {
    solid(sign * 4.71, 0, .21, 8.3)
    solid(sign * 3.66, -4, 2.2, .2)
    solid(sign * 4.3, -7.3, .35, 5.8, 'fence')
  }
  solid(0, 4.05, 9.5, .2)
  solid(0, -.1, 9.5, 8.3, 'houseCar')
  solid(-3.43, -1, 1.2, 3.2, 'furniture')
  solid(-1.94, -1, .95, 1.68, 'furniture')
  solid(3.98, -1.25, .97, 3.3, 'furniture')
  solid(1.9, 3.1, 5, 1.4, 'furniture')
  palm(-5.6, -9.4, 8.8)
  palm(6.8, -6.5, 10)
  for (let z = north+7; z < south; z += 18) palm(188, z, 7 + rand() * 5)
  solid(200, -135, 7, 14, 'pier')
  for (const island of islands) {
    for (const side of [-1, 1]) {
      for (let dz=-72; dz<=72; dz+=12) {
        if (Math.abs(island.z+dz-island.bridge)>8) palm(bayRoad+side*8.9,island.z+dz,8+rand()*4)
      }
      for (const dz of [-63,-18,21,63]) {
        const x = bayRoad + side*26, z = island.z + dz
        if (Math.abs(z-island.bridge)<17 || stations.some(f=>distance(f,{x,z})<24)) continue
        const villa = dz === 21 || dz === -18
        building(x,z,villa ? 12 : 21,villa ? 10 : 22,villa ? 3.8 : 13+rand()*24,villa ? 'villa' : 1,1,rand())
      }
    }
  }
  for (const k of [-1,1]) {
    for (let j=0;j<4;j++) {
      const x=-428+k*17, z=-125+j*26
      building(x,z,24,22,16+rand()*52,j%2,(j+1)%4,rand())
    }
    for (let z=-117;z<=85;z+=14) {
      if (Math.abs(z+18)>11) palm(-428+k*57,z,9+rand()*5)
    }
    for (const n of [8,26]) {
      const x = -428+k*n
      solid(x,-26.84,3.86,1.77,'planter')
      palm(x,-26.84,n===8?10:13)
    }
    for (const side of [-1,1]) for (let i=0;i<5;i++)
      solid(-428+36*k,-18+side*(18+i*19),2.42,4.96,'planter')
    for (const z of [13,45,80]) building(-428+k*18,z,25,23,6+rand()*6,2,2,rand())
    solid(-428+k*14.87,105,22.76,10,'containers')
    solid(-428+k*12,141,9.3,6.3,'crane')
  }
  for (const station of stations) for (const side of [-1,1]) {
    solid(station.x+side*3.75, station.z, 1.32, 3.8, 'pump')
  }
  for(const [a,b,junction] of highwaySections) if(!junction) {
    solid(highway.x,(a+b)/2,1.25,b-a,'median')
    for(const side of [-1,1])solid(highway.x+side*16.5,(a+b)/2,.19,b-a,'guardrail')
  }
  for(const bend of highwayBends)for(const offset of [0,-16.5,16.5]) {
    const radius=bend.radius+offset,steps=Math.ceil(radius*Math.PI/2/(offset?.18:.8))
    for(let i=0;i<=steps;i++) {
      const p=bendPoint(bend,i/steps,radius),width=offset?.22:1.05
      solid(p.x,p.z,width,width,offset?'guardrail':'median')
    }
  }
  stores.sort((a,b)=>businesses.findIndex(v=>v.id===a.id)-businesses.findIndex(v=>v.id===b.id))
  const wallCells=new Map()
  for(const wall of walls) {
    for(let x=Math.floor((wall.x-wall.w)/24);x<=Math.floor((wall.x+wall.w)/24);x++)
      for(let z=Math.floor((wall.z-wall.d)/24);z<=Math.floor((wall.z+wall.d)/24);z++){
        const key=x+','+z
        if(!wallCells.has(key))wallCells.set(key,[])
        wallCells.get(key).push(wall)
      }
  }
  return { blocks, buildings, walls, trees, houses, businesses:stores,wallCells,wallSource:walls }
}
export function wallsNear(plan,x,z,r) {
  if(plan.wallSource!==plan.walls||!plan.wallCells)return plan.walls
  const found=new Set()
  for(let i=Math.floor((x-r)/24);i<=Math.floor((x+r)/24);i++)
    for(let j=Math.floor((z-r)/24);j<=Math.floor((z+r)/24);j++)
      for(const wall of plan.wallCells.get(i+','+j)||[])found.add(wall)
  return found
}

// The three island shorelines and five connecting bridges.
function bayLand(x,z,r) {
  if(onHighway(x,z,r))return true
  if (ringDistance(x,z) <= 20-r) return true
  if (x >= -416 && bridges.some(b=>Math.abs(z-b)<=8-r)) return true
  if (Math.abs(x-bayRoad) <= 8-r && z >= -126 && z <= 90) return true
  return islands.some(i =>
    Math.hypot(Math.max(0,Math.abs(x-i.x)-35), Math.max(0,Math.abs(z-i.z)-73)) <= 12-r)
}

// Sliding disc against axis-aligned city geometry. Cars use a chain of discs.
export function blocked(plan, x, z, r, driving, swimmer = false) {
  const ocean=x>=swimLine
  if (x < bounds.left + r && !bayLand(x,z,r)) return true
  if (!ocean&&(z < bounds.top + r || z > bounds.bottom - r)) return true
  for (const o of wallsNear(plan,x,z,r)) {
    if (Math.abs(o.x - x) >= o.w + r || Math.abs(o.z - z) >= o.d + r) continue
    if (o.type === 'houseCar' && !driving) continue
    if (o.open) continue
    if (Math.hypot(Math.max(0, Math.abs(o.x - x) - o.w), Math.max(0, Math.abs(o.z - z) - o.d)) < r) return true
  }
  return false
}

export function roadPoint(p) {
  if (p.x < -192) {
    const point=baySnap(p).point
    if(point.x===highway.x)point.x+=p.x<highway.x?-4:4
    return point
  }
  const x = nearest(p.x, X), z = nearest(p.z, Z)
  return Math.abs(x - p.x) < Math.abs(z - p.z)
    ? { x, z: clamp(p.z, Z[0], Z.at(-1)) } : { x: clamp(p.x, X[0], X.at(-1)), z }
}

// Evaluate both Manhattan routes between road edges, including the shared-street shortcut.
export function route(from, to) {
  if (from.x < -192 || to.x < -192) {
    const path=bayRoute(from,to,route)
    return path.map((p,i)=>{
      const bend=highwayBends.find(b=>p.x<=b.x+.01&&b.sign*(p.z-b.z)>=-.01&&Math.abs(Math.hypot(p.x-b.x,p.z-b.z)-b.radius)<.01)
      if(bend) {
        const a=path[i-1]||from,b=path[i+1]||to,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1
        return {...p,x:p.x-dz/len*4,z:p.z+dx/len*4}
      }
      if(p.x!==highway.x)return p
      const next=path.slice(i+1).find(q=>q.z!==p.z)
      const previous=path.slice(0,i).reverse().find(q=>q.z!==p.z)
      const northbound=next?next.z<p.z:previous?previous.z>p.z:to.z<from.z
      return {...p,x:p.x+(northbound?4:-4)}
    })
  }
  const a = roadPoint(from), b = roadPoint(to)
  const corners = p => {
    const points = []
    for (const x of X) for (const z of Z)
      if ((p.x === x || p.z === z) && Math.abs(p.x - x) + Math.abs(p.z - z) < 72) points.push({ x, z })
    return points
  }
  const flat = a.x === b.x || a.z === b.z
  let best = [a, b], length = flat ? distance(a, b) : Infinity
  if (!flat) for (const c of corners(a)) for (const d of corners(b)) {
    const len = distance(a, c) + Math.abs(c.x - d.x) + Math.abs(c.z - d.z) + distance(d, b)
    if (len < length) {
      best = [a, c, { x: c.x, z: d.z }, d, b]
      length = len
    }
  }
  return [...best, to]
}
