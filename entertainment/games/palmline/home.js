import { T, PI, cos, sin, tile, lamp, group, box, mesh, orb, plane, floor, rod, shade, bake, put,label } from './mesh.js'
import {homeBays,parkingSurfaces} from './parking.js'

const leaf = new T.PlaneGeometry(1, 1, 6, 2)
const pos = leaf.attributes.position
for (let i = 0; i < pos.count; i++) {
  const a = pos.getX(i) + .5, b = pos.getY(i)
  pos.setXYZ(i, a, .28 * sin(PI * a) - .11 * a - Math.abs(b) * .17, -b)
}
leaf.computeVertexNormals()
export function palm(g, m, x, z, h, count = 13) {
  const dx = .06 * h * sin(x * 8 + z)
  const r = .13 + h * .009
  const trunk = [x + dx, h, z]
  const wood = tile(rod(g, m.bark, [x, -.02, z], trunk, r, r * .58, 10), 1, h / 1.45, 0xe3d7c9)
  wood.receiveShadow = true
  rod(g, 0x615128, [x + dx * .96, h - .6, z], [x + dx, h + .19, z], r, r * 1.34)
  for (let i = 0; i < count; i++) {
    const theta = i * 2.4 + x, size = (.8 + .16 * sin(z + i * 4)) * Math.min(5.5, h * .61)
    const o = mesh(g, leaf, m.frond, ...trunk)
    o.scale.set(size, size, size * .4)
    o.rotation.order = 'YXZ'
    o.rotation.set(.18 * sin(i), theta, -.69 + 1.87 * i / count)
    o.tint = new T.Color().setScalar(.78 + .60 * i / count)
  }
}
// Two curved, crossing foliage cards per plant. Keep the four varieties on one atlas.
const leaves = Array.from({length:4},(_,i)=>{
  const geo = new T.PlaneGeometry(1,1,4,1)
  const {uv,position} = geo.attributes
  for (let j=0;j<uv.count;j++) {
    const x = uv.getX(j), y = uv.getY(j)
    position.setZ(j, .15*sin(PI*x) + y*.11)
    uv.setXY(j, (i%2+.008+.984*x)*.5, (i<2 ? .5 : 0)+.004+.492*y)
  }
  geo.computeVertexNormals()
  return geo
})
export function shrub(g,m,x,z,i,w=1.8,h=1.5) {
  for (const a of [0,PI/2]) {
    const o = mesh(g,leaves[i],m.shrub,x,.14+h*.418,z)
    o.scale.set(w,h,w)
    o.rotation.y = a + .31*sin(x*7+z)
  }
  shade(g,x,.163,z,1.33*w,.81*w)
}
function plant(g, m, x, y, z, s) {
  const p = group(g, x, y, z)
  p.scale.setScalar(s)
  rod(p, 0xb05736, [0, 0, 0], [0, .5, 0], .18, .28, 22)
  rod(p, 0x723f2a, [0, .42, 0], [0, .5, 0], .29, .29, 24)
  for (let i = 0; i < 15; i++) {
    const o = mesh(p, leaf, m.frond, 0, .45, 0)
    const a = .83 + .4 * sin(i * 8)
    o.rotation.order = 'YXZ'
    o.rotation.set(.27, i * 2.4, .3 + i * .1)
    o.scale.set(1.3 * a, .95 * a, .48 * a)
  }
  shade(p, 0, .009, 0, 1, 1)
}
function cushion(g, m, x, y, z, w, h, d, tint) {
  const shape = new T.BoxGeometry(w, h, d, 10, 8, 10)
  const p = shape.attributes.position
  const r = Math.min(w, h, d) * .37
  const limit = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r)
  for (let i = 0; i < p.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(p, i)
    const base = v.clone().clamp(limit.clone().negate(), limit)
    v.sub(base).normalize().multiplyScalar(r).add(base)
    p.setXYZ(i, ...v.toArray())
  }
  shape.computeVertexNormals()
  return tile(mesh(g, shape, m.linen, x, y, z), .73, .69, tint)
}
export function bungalow(scene, m) {
  const g = new T.Group()
  // A real opening in the timber floor; the removable planks are separate.
  floor(g,m.wood,0,.164,-.99,9.6,6.28)
  floor(g,m.wood,0,.164,3.59,9.6,1.08)
  floor(g,m.wood,-3.95,.164,2.6,1.7,.9)
  floor(g,m.wood,1.45,.164,2.6,6.7,.9)
  box(g,0x131513,-2.5,.153,2.6,1.2,.014,.9)
  for(const x of [-3.1,-1.9])box(g,0x3d291c,x,.173,2.6,.035,.055,.94)
  const board=new T.Group(),bills=new T.Group()
  for(let i=0;i<3;i++) {
    tile(box(board,m.wood,-.4+i*.4,0,0,.393,.06,.88),.08,.18)
    for(const z of [-.37,.37])orb(board,0x282820,-.4+i*.4,.032,z,.013,.004,.013)
  }
  const planks=bake(board)
  planks.position.set(-2.5,.196,2.6)
  scene.add(planks)
  for(let i=0;i<6;i++) {
    const x=-2.83+i%3*.33,z=2.4+Math.floor(i/3)*.35
    box(bills,0x65946c,x,.192,z,.27,.045,.15)
    box(bills,0xe0d6ae,x,.216,z,.05,.004,.153)
  }
  const hiddenCash=bake(bills)
  scene.add(hiddenCash)
  for(const surface of parkingSurfaces)tile(floor(g,m.road,surface.x,.158,surface.z,surface.w,surface.d),surface.w/4,surface.d/4,0xc4c7bf)
  for(const bay of homeBays) {
    for(const side of [-1,1])floor(g,0xffe2a2,bay.x+side*(bay.width/2-.035),.171,bay.z,.065,bay.depth)
    floor(g,0xffe2a2,bay.x,.172,bay.z+(bay.id<3?1:-1)*bay.depth/2,bay.width,.065)
    const number=label(String(bay.id+1),'#414b4c','#ffe7ad',128,128,'900')
    const mark=floor(g,number,bay.x,.174,bay.z+(bay.id<3?1:-1)*(bay.depth/2-.45),.55,.55)
    mark.rotation.z=bay.id<3?0:PI
  }
  box(g,0xe1cfac,0,3.15,-8.1,8.7,.17,6.9)
  for(const x of [-4.1,4.1])for(const z of [-11.4,-4.8])box(g,0x6e4934,x,1.65,z,.12,3,.12)
  plane(g,label('HOME PARKING  /  8 BAYS  /  [E]','#233e3b','#f7dfa3',1024,96,'900'),0,2.8,-11.58,6.4,.6,PI)
  plane(g,label('GARAGE  /  COLLECT  [E]','#233e3b','#f7dfa3',768,128),0,1.6,4.19,2.6,.45)
  for(const side of [-1,1])plane(g,label('REAR PARKING','#233e3b','#f7dfa3',512,96),side*4.815,1.9,1.3,2,.4,side*PI/2)
  // Contact shadows at the floor and wall seams.
  for (const k of [-1,1]) {
    shade(g,4.52*k,.176,0,1.42,13)
    shade(g,3.24*k,.177,-3.91,4.65,1.6)
  }
  shade(g,0,.178,3.98,14,2.75)
  shade(g,3.78,.179,-1.35,3.1,5.48)
  box(g, m.stucco, 0, 3.38, 0, 10, .24, 8.95)
  box(g, m.stucco, 0, 1.72, 4.05, 9.62, 3.18, .22)
  box(g, 0x503020, 0, 3.18, -3.91, 9.46, .22, .32)
  for (let i = -3; i <= 3; i++) box(g, 0x70432e, 0, 3.18, 1.22 * i, 9.5, .16, .14)
  for (const s of [-1, 1]) {
    const x = s * 4.69
    box(g, m.stucco, x, 1.72, 0, .2, 3.24, 8.25)
    box(g, 0x633f25, x * .97, .245, 0, .11, .19, 8.1)
    tile(box(g, m.stucco, 3.66 * s, 1.72, -4, 2.2, 3.2, .21), 1, 1.5, s < 0 ? 0x658e83 : 0xfff4db)
    box(g, 0x482c1d, s * 2.53, 1.7, -4, .16, 3.2, .32)
    box(g, 0x281f1a, s * 2.31, 1.61, -4, .075, 2.9, .12)
    for (let j = 0; j < 6; j++) box(g, 0xe7ddd0, s * (2.65 + .077 * j), 1.67, -3.71 + .045 * cos(j * 3), .11, 2.97, .105)
    // Framed prints with a linen mat.
    box(g, 0x462a1d, 3.75 * s, 2.02, -3.856, 1.39, 1.52, .085)
    box(g, 0xfff9e9, 3.75 * s, 2.02, -3.806, 1.324, 1.445, .02)
    plane(g, s < 0 ? m.poster : m.print, 3.75 * s, 2.02, -3.78, 1.16, 1.265)
    box(g, 0xf2d6ad, 4.3 * s, .59, -7.3, .35, .86, 5.8)
    box(g, 0xfff2cd, 4.3 * s, 1.03, -7.3, .42, .08, 5.87)
    for (let i = 0; i < 4; i++) plant(g, m, s * 3.9, .15, -5.2 - i * 1.18, .85)
  }
  box(g, 0x643e2c, 0, 3.08, -4, 9.62, .32, .28)
  box(g, 0x433126, 0, .17, -4, 5.15, .05, .28)
  tile(floor(g, m.cement, 0, .156, -7.13, 8.4, 6.12), 3, 2)
  for (let i = -8; i <= 8; i++) box(g, 0x73503b, i * .53, 3.12, -4.78, .095, .17, 1.86)
  floor(g, m.rug, -1.44, .171, -.77, 3.7, 4.12)
  shade(g, -3.5, .18, -1, 2.2, 4.58)
  shade(g, -1.94, .18, -1, 1.92, 2.9)
  box(g, 0x4a2d1f, -3.43, .32, -1, 1.17, .25, 3.23)
  for (let i = -1; i <= 1; i++) {
    cushion(g, m, -3.4, .554, -1 + i * .94, 1.16, .27, .94, 0xfff5e9)
    cushion(g, m, -3.94, .896, -1 + i * .94, .33, .99, .95, 0xfceede).rotation.z = .13
  }
  for (const s of [-1, 1]) {
    cushion(g, m, -3.47, .63, -1 + s * 1.54, 1.25, .68, .32, 0xf7e7d5)
    cushion(g, m, -3.45, .967, -1 + s * 1.05, .32, .67, .63, s < 0 ? 0xe36127 : 0x226775).rotation.set(.14, .42, .26)
    for (const q of [-1, 1]) rod(g, 0x462b1d, [-1.94 + q * .42, .17, -1 + s * .73], [-1.94 + q * .32, .5, -1 + s * .65], .035)
  }
  box(g, 0x482b1d, -1.94, .49, -1, 1.02, .114, 1.71)
  tile(floor(g, m.wood, -1.94, .549, -1, 1.02, 1.71), .22, .21, 0xbe8a6b)
  shade(g,-2,.557,-1.32,.69,.78)
  shade(g,-1.8,.557,-.83,.32,.29)
  shade(g,-2.05,.557,-.41,.52,.42)
  for (let i = 0; i < 3; i++) box(g, [0x14444a, 0xfff8de, 0xb34522][i], -2.05, .58 + i * .05, -1.36, .38, .049, .45).rotation.y = i * .11
  rod(g, 0xffffe5, [-1.8, .56, -.83], [-1.8, .712, -.83], .064, .08, 24)
  rod(g, 0x38251a, [-1.8, .71, -.83], [-1.8, .715, -.83], .069, .069, 24)
  plant(g, m, -2.05, .56, -.41, .25)
  plant(g, m, -3.26, .17, -3.16, 1.2)
  // Sideboard, receiver, vinyl turntable and lamp.
  box(g, m.wood, 4.01, .59, -1.35, 1, .82, 3.44)
  box(g, 0x321d18, 3.5, .63, -1.35, .04, .61, 3.28)
  shade(g, 4.04, .175, -1.36, 2.38, 5)
  for (let i = 0; i < 45; i++) box(g, [0xc47347, 0xdbc997, 0x1d4546, 0x393435, 0x802b1c][i % 5], 3.483, .557, -2.89 + i * .034, .08, .47 + .065 * sin(i), .03)
  for (let i = 0; i < 2; i++) box(g, m.wood, 3.46, .63, -.54 + .81 * i, .07, .62, .8)
  box(g, 0x2b2322, 3.84, 1.08, -1.24, .56, .16, .91)
  rod(g, 0x14141d, [3.83, 1.16, -1.22], [3.83, 1.18, -1.22], .26, .26, 38)
  rod(g, 0xef7626, [3.83, 1.18, -1.22], [3.83, 1.19, -1.22], .075)
  rod(g, 0x9e6b3c, [3.87, 1, -2.6], [3.87, 1.77, -2.6], .035)
  orb(g, 0x274749, 3.87, 1.24, -2.6, .21, .28, .21)
  rod(g, lamp(0xffd69a), [3.87, 1.64, -2.6], [3.87, 2.1, -2.6], .39, .27, 28)
  put(scene, new T.PointLight(0xffb867, 8.8, 6.8), 3.77, 1.72, -2.56)
  plant(g, m, 3.14, .17, -3.39, .79)
  // Sleeping nook at the rear.
  box(g, 0x6b4332, 1.8, .39, 3, 3.5, .4, 1.75)
  cushion(g, m, 1.8, .66, 3, 3.46, .35, 1.76, 0xffefde)
  cushion(g, m, 1.56, .78, 3, 2.85, .21, 1.76, 0x537479)
  for (const z of [2.6, 3.41]) cushion(g, m, 3.14, .93, z, .5, .27, .73, 0xffffff)
  scene.add(bake(g))
  let lift=0,last=0
  return s=>{
    const dt=Math.max(0,Math.min(.1,s.time-last));last=s.time
    lift+=(Number(s.stashOpen)-lift)*(1-Math.exp(-dt*8))
    planks.position.set(-2.5-lift*.35,.196+lift*.55,2.6+lift*.8)
    planks.rotation.x=lift*.35
    hiddenCash.visible=!!s.stash&&lift>.05
  }
}
