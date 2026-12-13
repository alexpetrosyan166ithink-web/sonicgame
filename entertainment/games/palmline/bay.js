// One shoreline and road centerline for the world, radar and GPS.
// Rounded corners keep the outside road continuous around both headlands.
import {highway,highwayBends,bendPoint} from './region.js'
export const bayRoad = -274
export const heights = {x:-428,z:-18,w:48,d:144,r:36}
export const bridges = [-162,126]

export function ring(inset=0) {
  const {x,z,w,d,r} = heights, points = []
  for (let i=0;i<4;i++) {
    const cx = x+(i<2 ? 1 : -1)*(w-r), cz = z+(i===0 || i===3 ? -1 : 1)*(d-r)
    for (let j=0;j<=12;j++) {
      const a = (i-1+j/12)*Math.PI/2
      points.push({x:cx+(r-inset)*Math.cos(a),z:cz+(r-inset)*Math.sin(a)})
    }
    if (i===0 || i===2) points.push({x:x+(i===0?w-inset:inset-w),z})
  }
  return points
}
export const coast = ring(-20), loop = ring()
export function ringDistance(x,z) {
  const h = heights
  const dx = Math.abs(x-h.x)-h.w+h.r, dz = Math.abs(z-h.z)-h.d+h.r
  return Math.hypot(Math.max(0,dx),Math.max(0,dz)) + Math.min(0,Math.max(dx,dz))-h.r
}
export function westGround(x,z) {
  const ramp = x>=-416 ? Math.min(...bridges.map(b=>Math.abs(z-b))) : Infinity
  if (x>=-391.5 && ramp<=8) return ramp
  const cross = x>=-476 && x<=-380 ? Math.abs(z+18) : Infinity
  return Math.min(cross,-ringDistance(x,z))
}

const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
const lines = loop.map((p,i)=>[p,loop[(i+1)%loop.length]])
const ports = bridges.map(z=>({x:-180,z}))
const junctions = bridges.map(z=>({x:bayRoad,z}))
lines.push([loop.find(p=>p.x===-476 && p.z===-18),loop.find(p=>p.x===-380 && p.z===-18)])
for (const [i,z] of bridges.entries()) {
  lines.push([loop.find(p=>p.x===-416 && p.z===z),junctions[i]],[junctions[i],ports[i]])
}
lines.push(junctions,[{x:bayRoad,z:-206},junctions[0]],[junctions[1],{x:bayRoad,z:170}])
const turns=highwayBends.map(b=>Array.from({length:9},(_,i)=>bendPoint(b,i/8)))
const [northGate,southGate]=turns.map(points=>points[0]),midGate={x:highway.x,z:-18}
lines.push([northGate,midGate],[midGate,southGate],[midGate,loop.find(p=>p.x===-476&&p.z===-18)])
for(const points of turns) {
  for(let i=1;i<points.length;i++)lines.push([points[i-1],points[i]])
  const node=points.at(-1)
  const port={x:-180,z:node.z}
  ports.push(port)
  lines.push([node,port])
}

// Precompute shortest routes between the fixed junctions. Each moving
// endpoint only has to compare the two ends of its nearest road segment.
const nodes = [...new Set(lines.flat())]
const paths = new Map(nodes.map(a=>[a,new Map([[a,{cost:0,points:[a]}]])]))
for (const [a,b] of lines) {
  paths.get(a).set(b,{cost:dist(a,b),points:[a,b]})
  paths.get(b).set(a,{cost:dist(a,b),points:[b,a]})
}
for (const via of nodes) for (const start of nodes) {
  const first = paths.get(start).get(via)
  if (!first) continue
  for (const [end,second] of paths.get(via)) {
    const cost = first.cost+second.cost
    if (cost<(paths.get(start).get(end)?.cost ?? Infinity))
      paths.get(start).set(end,{cost,points:[...first.points,...second.points.slice(1)]})
  }
}
export function baySnap(p) {
  let best = Infinity, point, edge
  for (const line of lines) {
    const [a,b] = line, dx = b.x-a.x, dz = b.z-a.z
    const u = Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)))
    const q = {x:a.x+dx*u,z:a.z+dz*u}
    const d = dist(p,q)
    if (d<best) { best=d; point=q; edge=line }
  }
  return {point,edge}
}

function between(a,b) {
  if (a.edge===b.edge) return [a.point,b.point]
  let best = Infinity, route
  for (const start of a.edge) for (const end of b.edge) {
    const path = paths.get(start).get(end)
    const d = dist(start,a.point)+path.cost+dist(end,b.point)
    if (d<best) { best=d; route=path.points }
  }
  return [a.point,...route,b.point]
}

export function bayRoute(from,to,mainland) {
  if (from.x>=-192) return [...bayRoute(to,from,mainland).reverse(),to]
  const a = baySnap(from)
  if (to.x<-192) return [...between(a,baySnap(to)),to]
  let best = Infinity, route
  for (const port of ports) {
    const path = [...between(a,baySnap(port)),...mainland(port,to)]
    let cost = 0
    for (let i=1;i<path.length;i++) cost+=dist(path[i-1],path[i])
    if (cost<best) { best=cost; route=path }
  }
  return route
}
