// World distances in metres. North is -Z, headings increase clockwise.
export const X = [-180, -108, -36, 36, 108, 180]
export const Z = [-234, -162, -90, -18, 54, 126, 198]
export const streets = ['Cove Rd', 'West Ave', 'Pine Ave', 'Marisol Blvd', 'Port Ave', 'Ocean Dr']
export const avenues = ['Bayfront Dr', 'High St', 'Central Rd', 'Sunset Row', 'Citrus St', 'Market St', 'South Quay']
export const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const angle = v => Math.atan2(Math.sin(v), Math.cos(v))
export const nearest = (v, list) => list.reduce((a, b) => Math.abs(a - v) < Math.abs(b - v) ? a : b)
export const home = { x: 0, z: 0, name: 'Your bungalow' }
export const sites = [
  { x: 80, z: -18, name: 'Palm Court' }, { x: 180, z: -135, name: 'Ocean Pier' },
  { x: -59, z: -162, name: 'The Meridian' }, { x: -180, z: 16, name: 'West Gardens' },
  { x: -108, z: 126, name: 'Market Square' }, { x: 108, z: 164, name: 'South Marina' },
]
export function district(p) {
  if (Math.abs(p.x) < 5 && Math.abs(p.z) < 4.5) return 'Home'
  if (p.x > 156) return 'Ocean Beach'
  if (p.z < -85) return 'Downtown'
  if (p.z > 120) return 'South Marina'
  return p.x < -95 ? 'West Gardens' : 'Palm Heights'
}
export function street(p) {
  const x = nearest(p.x, X), z = nearest(p.z, Z)
  return Math.abs(x - p.x) < Math.abs(z - p.z) ? streets[X.indexOf(x)] : avenues[Z.indexOf(z)]
}
export function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}
export const bounds = { left: -192, right: 207, top: -246, bottom: 210 }
export const fires = [{ x: 202, z: -27 }, { x: 202, z: 48 }, { x: 202, z: -104 }, { x: 202, z: 106 }]
export const shore = 206, seaLevel = -.43, swimLine = 210, diveLine = 213, buoys = 221
export const beachHeight = x => .136 - clamp(x - shore, 0, 10) * .47
export function ground(x, z) {
  if (x >= 196) return Math.max(seaLevel - 1.31, beachHeight(x))
  const d = Math.min(Math.abs(nearest(x, X) - x), Math.abs(nearest(z, Z) - z))
  // Dropped kerb at the driveway, gentle ramp at pedestrian crossings.
  if (Math.abs(x) < 5 && z > -14 && z < 0) return .145 * clamp((z + 12.3) / 2.5, 0, 1)
  const cross = Math.max(Math.abs(nearest(x, X) - x), Math.abs(nearest(z, Z) - z))
  return .145 * clamp((d - 5.8) / (cross < 10 ? 2 : .8), 0, 1)
}

export function makePlan() {
  const blocks = [], buildings = [], walls = [], trees = []
  const rand = random(1671)
  function solid(x, z, w, d, type = 'wall') {
    walls.push({ x, z, w: w / 2, d: d / 2, type })
  }
  function building(x, z, w, d, h, style, shop, tint) {
    buildings.push({ x, z, w, d, h, style, shop, tint })
    solid(x, z, w, d, 'building')
  }
  function palm(x, z, height) {
    trees.push({ x, z, height })
    solid(x, z, .42, .42, 'tree')
  }
  for (let i = 0; i < X.length - 1; i++) {
    for (let j = 0; j < Z.length - 1; j++) {
      const x = X[i] + 36, z = Z[j] + 36
      const garden = (i === 0 && j === 3) || (i === 3 && j === 2) || (i === 1 && j === 4)
      const villas = (j === 3 && (i === 2 || i === 3)) || (i === 4 && j === 5)
      const plaza = i === 2 && j === 2
      const block = { x, z, i, j, garden, villas, plaza }
      blocks.push(block)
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
          const floors = 1 + Math.floor(rand() ** 1.5 * (j < 2 ? 21 : style < 2 ? 11 : 4))
          building(x + dx, z + dz, 19 + rand() * 5, 20 + rand() * 4,
            4 + floors * 3.2, style, Math.floor(rand() * 4), rand())
        }
      }
    }
  }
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
  for (let z = -227; z < 195; z += 18) palm(188, z, 7 + rand() * 5)
  solid(200, -135, 7, 14, 'pier')
  return { blocks, buildings, walls, trees }
}

// Sliding disc against axis-aligned city geometry. Cars use a chain of discs.
export function blocked(plan, x, z, r, driving, swimmer = false) {
  const east = swimmer && !driving ? buoys : bounds.right
  if (x < bounds.left + r || x > east - r || z < bounds.top + r || z > bounds.bottom - r) return true
  for (const o of plan.walls) {
    if (Math.abs(o.x - x) >= o.w + r || Math.abs(o.z - z) >= o.d + r) continue
    if (o.type === 'houseCar' && !driving) continue
    if (Math.hypot(Math.max(0, Math.abs(o.x - x) - o.w), Math.max(0, Math.abs(o.z - z) - o.d)) < r) return true
  }
  return false
}

export function roadPoint(p) {
  const x = nearest(p.x, X), z = nearest(p.z, Z)
  return Math.abs(x - p.x) < Math.abs(z - p.z)
    ? { x, z: clamp(p.z, Z[0], Z.at(-1)) } : { x: clamp(p.x, X[0], X.at(-1)), z }
}

// Evaluate both Manhattan routes between road edges, including the shared-street shortcut.
export function route(from, to) {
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
