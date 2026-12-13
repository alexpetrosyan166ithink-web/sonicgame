import { T, PI, cos, sin, lamp, group, box, mesh, orb, plane, floor, rod, shade, bake, tile, label, canvas, put } from './mesh.js'
import { X, Z, random, fires, shore, buoys, seaLevel, beachHeight, streets, avenues } from './plan.js'
import { green } from './traffic.js'
import { bungalow, palm, shrub } from './home.js'
import { sailboat, sunshade, surf } from './seaside.js'
import { halos } from './atmosphere.js'
import { north,south,highway } from './region.js'
import { storefronts } from './storefronts.js'
import { expressway } from './expressway.js'
import { waterfront } from './waterfront.js'

function highrise(g, m, b, signs) {
  if (b.style === 'villa') return
  const { x, z, w, d, h, style, shop, tint } = b
  const base = group(g, x, .15, z)
  const color = [0xe4d2b3, 0xf5ddc6, 0xc4e3d6, 0xec9d81, 0xf6f0d6][Math.floor(tint * 5)]
  const dark = 0x373539
  box(base, dark, 0, b.business?(h+3.8)*.5:h*.5, 0, w - .04, b.business?h-3.8:h, d - .04)
  box(base, 0xf0e1c7, 0, h, 0, w + .75, .39, d + .75)
  box(base, 0x807e7c, 0, h + .35, 0, w * .72, .5, d * .74)
  if (h > 23) {
    box(base, 0x778184, .8, h + 1.7, 0, 7, 3, 8)
    rod(base, 0x465362, [2, h, 1], [2, h + 7, 1], .12)
  }
  for (let i = 0; i < 4; i++) {
    const side = group(base)
    side.rotation.y = i * PI / 2
    const width = i % 2 ? d : w, edge = (i % 2 ? w : d) / 2
    if(!b.business)tile(plane(side, m['shop' + shop], 0, 1.77, edge, width, 3.48), Math.round(width / 12), 1)
    if (h > 4) {
      tile(plane(side, m['tower' + style], 0, (h + 4) / 2, edge, width, h - 4), Math.round(width / 14), (h - 4) / 12.8, color)
    }
    box(side, color, 0, 3.75, edge + .17, width + .9, .72, .9)
    box(side, dark, 0, 3.32, edge + .4, width + 1, .085, 1)
    const trim = [0xff8257,0x58ffe0,0xffc359,0xff62b1][shop]
    if (x>115 || tint<.58) {
      tile(box(side,m.neon,0,3.54,edge+.633,width+.89,.072,.072),1,1,trim)
      tile(box(side,m.neon,0,h+.08,edge+.394,width+.79,.125,.076),1,1,trim)
      if (style===3 || x>135) {
        for (const dx of [-.1,.1])
          tile(box(side,m.neon,width/2-.22+dx,h/2+2,edge+.279,.054,h-4,.074),1,1,trim)
      }
    }
    for (const sign of [-1, 1]) box(side, color, sign * (width / 2 - .22), (style === 0 ? 2 : h / 2), edge, .49, style === 0 ? 4 : h, .51)
    if (style === 1) for (let y = 7.2; y < h - .8; y += 3.2) {
      box(side, 0xfff5e2, 0, y, edge + .29, width + .6, .19, .82)
    }
    if (i % 2 === 0 && !b.business) {
      const awning = box(side, [0xbf502c, 0x267672, 0x384648, 0x263040][shop], 0, 3.12, edge + .78, width * .78, .21, 1.76)
      awning.rotation.x = .22
      plane(side, signs[shop], 0, 3.83, edge + .65, 5.1, .83)
    }
  }
}

function streetscape(g, block, m, lights, halos) {
  const { x, z, garden, villas, plaza } = block
  const curb = 0xc3bbaf, metal = 0x29363e
  const hub = group(g, x, 0, z)
  const greenSpace = garden || villas
  tile(floor(hub, greenSpace ? m.grass : m.road, 0, .145, 0, 50.4, 50.4), 15, 15)
  if (garden) {
    for (const k of [-1,1]) for (const l of [-1,1]) {
      for (let j=0;j<9;j++) {
        const angle = j*PI/16, radius = 17.1+1.84*sin(j*7)
        shrub(hub,m,k*(4+radius*sin(angle)),l*(4+radius*cos(angle)),j%4,2.5+cos(j),1.77+.6*sin(j))
      }
    }
    for (let i = 0; i < 2; i++) tile(floor(hub, m.road, 0, .15, 0, i ? 5 : 50.4, i ? 50.4 : 5), i ? 2 : 16, i ? 16 : 2)
    rod(hub, curb, [0, .15, 0], [0, .71, 0], 3.6, 3.6, 32)
    rod(hub, 0x327e89, [0, .71, 0], [0, .76, 0], 3.25, 3.25, 32)
    rod(hub, 0xbf8c62, [0, .76, 0], [0, 3.2, 0], .69, .27)
    rod(hub, curb, [0, 2.8, 0], [0, 3.36, 0], .4, 1.6, 24)
  }
  if (plaza) for (let i = -1; i <= 1; i++) {
    const dx = 12 + 5 * i, dz = 23
    rod(hub, metal, [dx, .15, dz], [dx, 2.8, dz], .05)
    rod(hub, 0xe26a3b, [dx, 2.55, dz], [dx, 3.14, dz], 1.8, .05, 14)
    rod(hub, 0xfff1d8, [dx, .92, dz], [dx, 1, dz], .91, .91, 14)
    for (const k of [-1, 1]) box(hub, 0x703925, dx + k * 1.2, .46, dz, .56, .68, .56)
  }
  for (let i = 0; i < 4; i++) {
    const side = group(hub)
    side.rotation.y = i * PI / 2
    // A 4.8 m sidewalk, with individual slab joints, gutter, kerbstones, tree grates and ramps.
    const drive = x === 0 && z === 18 && i === 2
    tile(floor(side, m.road, 0, .145, 27.6, 60, 4.8), 18, 1.5)
    box(side, 0x827b76, 0, .016, 30.29, 59.9, .02, .5)
    for (let k = -12; k < 12; k++) {
      if (drive && Math.abs(k + .5) < 2) continue
      box(side, k % 3 ? curb : 0xb4b0a7, k * 2.5 + 1.25, .076, 29.92, 2.469, .153, .24)
    }
    if (drive) {
      box(side, 0xbba894, 0, .06, 29.95, 10, .16, .65).rotation.x = .18
    }
    for (const s of [-1, 1]) {
      tile(floor(side, m.tactile, s * 27.3, .151, 29.38, 2.3, .78), 3, 1)
      for (let j = 0; j < 8; j++) floor(side, 0x383937, s * 8 + j * .095, .029, 30.26, .052, .37)
      for (let j = 0; j < 5; j++) floor(side, 0xf2e9d9, s * 27.34, .024, 30.96 + j * 1.09, 2.98, .52)
      floor(side, 0xf4ecda, s * 25.18, .025, 33, .24, 5.84)
    }
    for (const t of [-21, 0, 21]) if (!drive || t !== 0) {
      const tx = plaza && !(i % 2) && !t ? (i ? -6 : 6) : t
      floor(side, 0x47382a, tx, .154, 28.9, 1.39, 1.36)
      shade(side, tx, .163, 28.9, 3.9, 2.84)
    }
    const lx = i % 2 ? -12 : 12
    rod(side, metal, [lx, .14, 29], [lx, 6.2, 29], .1, .062)
    rod(side, metal, [lx, .14, 29], [lx, .79, 29], .18, .13)
    rod(side, metal, [lx, 6.2, 29], [lx, 6.85, 31.38], .07, .046)
    box(side, metal, lx, 6.86, 31.5, .45, .19, 1.16)
    box(side, lights, lx, 6.74, 31.5, .39, .09, .99)
    halos.push(x+lx*cos(i*PI/2)+31.5*sin(i*PI/2),6.65,z+31.5*cos(i*PI/2)-lx*sin(i*PI/2))
    floor(side, m.pool, lx, .037, 32, 14, 13)
    if (!greenSpace && !plaza) {
      box(side,0xaaa89e,9.5,.348,24.83,2.94,.41,.84)
      shrub(side,m,9.49,24.86,((i+block.j)%3+3)%3,2.85,1.7)
    }
    if (!(i % 2)) {
      for (const a of [-1, 1]) box(side, metal, -10 + a, .46, 28.97, .11, .62, .56)
      for (let k = 0; k < 5; k++) box(side, 0x8a492e, -10, k < 3 ? .65 : .8 + .17 * (k - 3), k < 3 ? 28.69 + .19 * k : 29.21, 2.56, .134, .159)
      rod(side, 0xb52919, [17, .15, 29.29], [17, .89, 29.29], .135)
      rod(side, 0xd53918, [16.77, .64, 29.29], [17.23, .64, 29.29], .092)
    }
  }
}
function beach(scene, m) {
  const g = new T.Group()
  tile(floor(g, m.sand, 196, .136, -18, 20, south-north+40), 5, 450)
  const slope = tile(floor(g, m.sand, shore + 5, beachHeight(shore + 5), -18, Math.hypot(10, 4.7), south-north+40), 3, 450, 0xd9baa2)
  slope.rotation.set(-PI / 2, 0, -Math.atan(.47), 'ZXY')
  tile(floor(g, m.sand, 236, beachHeight(216), -18, 40, south-north+40), 12, 450, 0xb8a67b)
  const waves = canvas(256,256,(ctx,w,h) => {
    const pixels = ctx.createImageData(w,h)
    for (let i=0; i<w*h; i++) {
      const x = 2*PI*(i%w)/w, z = 2*PI*Math.floor(i/w)/h
      const v = 127 + 45*sin(x*7 + 1.7*sin(z*3)) + 27*sin(x*13-z*4) + 21*sin(x*23+z*7+cos(z*5))
      pixels.data.set([v,v,v,255], i*4)
    }
    ctx.putImageData(pixels,0,0)
  })
  waves.colorSpace = T.NoColorSpace
  waves.repeat.set(205, 167)
  const sea = new T.MeshStandardMaterial({ color: 0x168b98, roughness: .225, metalness: .29,
    bumpMap: waves, bumpScale: .061, side: T.DoubleSide })
  const wavesAt = surf(sea,m)
  const ocean=floor(scene,sea,0,seaLevel,0,3200,4200)
  const bottom=floor(scene,new T.MeshStandardMaterial({color:0x5d8b85,roughness:1}),0,-4.65,0,3200,4200)
  // Beach rental hut, counter and launch markers.
  const kiosk=group(g,202,.14,-66)
  box(kiosk,0x167a82,0,.65,0,3.7,1.3,2.2)
  box(kiosk,0xf2d4a0,0,1.36,0,3.9,.14,2.4)
  for(const x of [-1.8,1.8])for(const z of [-1,1])rod(kiosk,0xe5c48a,[x,0,z],[x,3,z],.075)
  box(kiosk,0xf19b42,0,3,0,4.6,.18,3.4)
  plane(kiosk,label('JET SKI RENTALS','#146675','#fff0bf',768,128,'900'),0,2.45,1.04,3.6,.6)
  plane(kiosk,label('$150  /  UNLIMITED RIDE','#146675','#fff0bf',768,96),0,.73,1.12,3.4,.4)
  for(const z of [-68,-60])orb(g,0xffb948,213,seaLevel+.12,z,.26)
  const reef = new T.Group()
  const rock = new T.IcosahedronGeometry(1,0)
  for (let z = -245; z <= 210; z+=6) {
    orb(g, 0xeb592f, buoys, seaLevel+.065, z, .188)
    rod(g, 0xf2eedf, [buoys,seaLevel+.036,z],[buoys,seaLevel+.036,z+6],.013)
    for (let i=0; i<3; i++) {
      const x = buoys - 4 + i*4 + cos(z)
      mesh(reef,rock,0x697363,x,-4.46,z+i).scale.set(.77,.37+.28*sin(z),1.05)
      rod(reef, 0x367e55, [x,-4.51,z+i],[x+.4,-3.42+.53*sin(z),z+i],.15,.019)
    }
  }
  for (let i = -10; i <= 10; i++) {
    const z = -18 + i * 19
    shrub(g,m,188,z,2,2.7,2.38)
    for (let j=0;j<4;j++) shrub(g,m,190+sin(i+j),z+1.26*j,3,2.25,1+.48*cos(j))
    if (Math.abs(z + 135) < 16) continue
    sunshade(g,m,199,z,i)
    if (i%3!==1) sailboat(g,244+19*cos(i*8),z+sin(i)*4,i)
  }
  const wheel = group(scene, 200, 16.6, -135)
  const rim = new T.Group(), bulb = lamp(0xffde9a)
  for (const s of [-1, 1]) {
    rod(g, 0xe5e6da, [200, .2, -135 + 7 * s], [200, 16.6, -135], .42)
    mesh(rim, new T.TorusGeometry(13.5, .15, 6, 64), 0xe8d6ba, 0, 0, s * .85)
  }
  for (let i = 0; i < 24; i++) {
    const a = 2 * PI * i / 24
    rod(rim, 0xdadad2, [0, 0, 0], [13.5 * cos(a), 13.5 * sin(a), 0], .06)
    orb(rim, bulb, 13.5 * cos(a), 13.5 * sin(a), .9, .21)
    box(rim, i % 2 ? 0xe2472e : 0x0a9dba, 13.5 * cos(a), 13.5 * sin(a), 0, 1.8, 1.7, 1.6).rotation.z = a
  }
  wheel.add(bake(rim))
  wheel.rotation.y = -PI / 2
  scene.add(bake(g))
  const seaFloor = bake(reef)
  scene.add(seaFloor)
  return s => {
    const time = s.time
    seaFloor.visible = s.swimming
    ocean.position.x=s.player.x;ocean.position.z=s.player.z
    bottom.position.x=s.player.x;bottom.position.z=s.player.z;bottom.visible=s.swimming||!!s.car?.flooded
    wavesAt(time)
    wheel.rotation.z = time * .08
    waves.offset.set(time*.056+s.player.x/3200*205, time*.017-s.player.z/4200*167)
  }
}

function bonfires(scene) {
  const stones = new T.Group(), flame = new T.Group()
  const ember = lamp(0xff6817), core = lamp(0xffd34d)
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6
    orb(stones, i % 2 ? 0x75645a : 0x675951, .78*cos(a), .088, .78*sin(a), .237, .17, .227)
    if (i%2) rod(stones, 0x492928, [.64*cos(a), .17, .64*sin(a)], [0,.7,0], .095)
    const x = cos(a)*.31, z = sin(a)*.31
    rod(flame, ember, [x,.15,z],[x*.58,.92+sin(5*a)*.26,z*.7],.217,.006)
    rod(flame, core, [x*1.3,.18,z*1.3],[x*1.4,.63+.16*cos(a*3),z*1.28],.118,.005)
    orb(flame, core, x, 1.13+.17*sin(2*a), z, .016)
  }
  const base = bake(stones), plume = bake(flame)
  const light = put(scene, new T.PointLight(0xff7722, 0, 7))
  const flames = fires.map(({x,z}) => {
    put(scene, base.clone(), x,.14,z)
    return put(scene, plume.clone(), x,.14,z)
  })
  return s => {
    light.intensity = 0
    flames.forEach((f, i) => {
      f.visible = Math.hypot(f.position.x-s.player.x, f.position.z-s.player.z)<80
      if (!f.visible) return
      f.scale.y = 1 + .164*sin(11*s.time+i) + .102*cos(s.time*17)
      f.rotation.y = s.time*.64
      if (Math.hypot(f.position.x-s.player.x, f.position.z-s.player.z)<12) {
        light.position.copy(f.position).y += 1.32
        light.intensity = 9 * f.scale.y
      }
    })
  }
}

export function city(scene, m, plan) {
  const rand = random(15)
  m.neon = lamp(0xffffff)
  const glows = []
  m.tactile = new T.MeshLambertMaterial({ map: canvas(128, 128, c => {
    c.fillStyle = '#dfa339'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 64; i++) {
      const x = i % 8 * 16 + 8, y = Math.floor(i / 8) * 16 + 8
      c.fillStyle = '#976025'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill()
      c.fillStyle = '#efba56'; c.beginPath(); c.arc(x, y - 2, 4, 0, 7); c.fill()
    }
  }) })
  m.pool = new T.MeshBasicMaterial({ map: canvas(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 1, 64, 64, 64)
    g.addColorStop(0, '#ffd688a0'); g.addColorStop(1, '#ffb44800')
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  }), transparent: true, blending: T.AdditiveBlending, depthWrite: false })
  const signs = ['CAFE   SOL', 'S U R F   C L U B', 'FRESH   MARKET', 'M E R I D I A N'].map((s, i) =>
    label(s, ['#9e3822', '#104d51', '#1c423b', '#201f29'][i], '#fff1ce'))
  const lamps = lamp(0xffe8bb), red = [lamp(0xf3381e), lamp(0xf3381e)], go = [lamp(0x28ffa3), lamp(0x28ffa3)]
  const roads = new T.Group()
  const names = [...streets,...avenues].map(name=>label(name.toUpperCase(),'#08504b','#f5ffee',512,96))
  m.asphalt.map.repeat.set(70,340)
  floor(roads, m.asphalt, 0, 0, -18, 392, south-north+40)
  for (const x of X) for (const z of Z) {
    const node = group(roads, x, 0, z)
    for (let i = 0; i < 4; i++) {
      const a = group(node)
      a.rotation.y = i * PI / 2
      const traffic = i % 2
      if (i === 0 && z < Z.at(-1) || i === 1 && x < X.at(-1)) {
        for (const s of [-1, 1]) {
          floor(a, 0xe9ad32, .115 * s, .018, 36, .09, 51)
          for (let k = 0; k < 7; k++) floor(a, 0xede2ce, 3.66 * s, .018, 14 + k * 7, .1, 3.8)
        }
      }
      rod(a, 0x384044, [-6.68, .13, -6.68], [-6.68, 5.55, -6.68], .095)
      rod(a, 0x384044, [-6.68, 5.53, -6.68], [-2.13, 5.53, -6.68], .073)
      box(a, 0x28232a, -2.32, 4.99, -6.68, .55, 1.36, .46)
      const index = traffic ? X.indexOf(x) : X.length+Z.indexOf(z)
      plane(a,names[index],-4.59,5.17,-6.49,3.13,.59)
      for (let j = 0; j < 3; j++) box(a, [red[traffic], 0x47372b, go[traffic]][j], -2.32, 5.41 - .42 * j, -6.43, .31, .31, .07)
    }
  }
  // Low concrete sea walls mark the ends of the drivable streets.
  for (const k of [-1, 1]) {
    box(roads, 0xadaca1, 0, .38, k<0?north-12:south+12, 408, .94, .61)
  }
  for (const [a,b] of [[north-12,highway.north-17],[highway.north+17,-170],[-154,118],[134,highway.south-17],[highway.south+17,south+12]])
    box(roads,0xadaca1,-192.5,.34,(a+b)/2,.64,.79,b-a)
  for (const b of plan.buildings) if (b.x < -192) highrise(roads,m,b,signs)
  scene.add(bake(roads))
  const neighborhoods = []
  for (const block of plan.blocks) {
    const g = new T.Group()
    streetscape(g, block, m, lamps, glows)
    for (const b of plan.buildings) if (Math.abs(b.x - block.x) < 36 && Math.abs(b.z - block.z) < 36) highrise(g, m, b, signs)
    const chunk = bake(g)
    scene.add(chunk)
    neighborhoods.push({ ...block, chunk })
  }
  // Use shared geometry for the palms, including depth-tested cutout leaves.
  const groves = new Map()
  for (const t of plan.trees) {
    const key = Math.round(t.x/96)+','+Math.round(t.z/96)
    if (!groves.has(key)) groves.set(key,new T.Group())
    palm(groves.get(key), m, t.x, t.z, t.height, 12 + Math.floor(rand() * 4))
  }
  for (const trees of groves.values()) {
    const chunk = bake(trees)
    const center = new T.Box3().setFromObject(chunk).getCenter(new T.Vector3())
    neighborhoods.push({ x:center.x, z:center.z, chunk })
    scene.add(chunk)
  }
  const blooms = halos(scene,glows,m)
  const lampNight=new T.Color(0xffdc77),neonNight=new T.Color(0xffffff)
  const animateHome=bungalow(scene, m)
  const animateBay = waterfront(scene,m,plan)
  const animateStores=storefronts(scene,m,plan)
  const animateHighway=expressway(scene,m)
  const animateBeach = beach(scene, m)
  const animateFires = bonfires(scene)
  return s => {
    animateHome(s)
    animateStores(s)
    animateHighway(s)
    animateFires(s)
    animateBay(s)
    for (const c of neighborhoods) c.chunk.visible = Math.hypot(c.x - s.player.x, c.z - s.player.z) < 244
    animateBeach(s)
    for (let i = 0; i < 2; i++) {
      const pass = green(s.time, Boolean(i))
      red[i].color.set(pass ? 0x53211a : 0xff2916)
      go[i].color.set(pass ? 0x22ff92 : 0x164039)
    }
    lamps.color.set(0xfff8e3).lerp(lampNight,m.night.value)
    blooms.visible = m.night.value>.001
    m.neon.color.set(0xc9b5a9).lerp(neonNight,m.night.value)
    m.pool.opacity = .022+.538*m.night.value
  }
}
