import { T, PI, sin, cos, group, mesh, box, orb, plane, rod, shade, label, lamp, bake, put, canvas } from './mesh.js'
import { clamp, ground, distance } from './plan.js'
import { models, colors, relative } from './traffic.js'
import { coupe } from '../reef-rover/coupe.js'

const dark = 0x151820, chrome = 0xb1b7b6, tire = 0x111014
const white = lamp(0xfff9db), led = lamp(0xff1306)
const plate = label('PLM • 610', '#fff4ca', '#161e29', 192, 64)
const badge = label('POLICE', '#f3f5ef', '#161a27', 256, 72, 'italic 900')
const red = lamp(0xff173f), blue = lamp(0x157aff)

function wheelModel() {
  const g = new T.Group()
  rod(g, tire, [-.13, 0, 0], [.13, 0, 0], .359, .359, 28)
  rod(g, chrome, [.13, 0, 0], [.14, 0, 0], .283, .283, 24)
  rod(g, 0x2b2c32, [.14, 0, 0], [.15, 0, 0], .256, .256, 24)
  for (let i = 0; i < 10; i++) {
    const part = group(g)
    part.rotation.x = i * PI / 5
    box(part, i % 2 ? chrome : 0x636770, .16, .134, 0, .023, .268, .035).rotation.x = .13
  }
  rod(g, 0x575a5a, [.155, 0, 0], [.179, 0, 0], .068)
  return bake(g)
}
const wheel = wheelModel()

// A series of connected transverse sections forms the compound curves of the body.
function bodyShell(g, mat, profile, base) {
  const p = [], ix = []
  for (const [z, w, h, top] of profile) {
    const ring = [[0, base], [-w * .92, base], [-w, base + .12], [-w, h - .09],
      [-w * .947, h], [-w * .69, top], [0, top + .023], [w * .69, top],
      [w * .947, h], [w, h - .09], [w, base + .12], [w * .92, base]]
    const b = p.length / 3
    for (let i = 0; i < 12; i++) {
      p.push(...ring[i], z)
      const a = b + i, c = b + (i + 1) % 12
      if (b) ix.push(a - 12, a, c, a - 12, c, c - 12)
      if (i > 0 && i < 11 && !b) ix.push(b, a, c)
      if (i > 0 && i < 11 && z === profile.at(-1)[0]) ix.push(b, c, a)
    }
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geom.setIndex(ix)
  geom.computeVertexNormals()
  mesh(g, geom, mat)
}
function buildCar(type) {
  const spec = models[type], l = spec.length / 2, h = spec.height, van = type === 4, truck = type === 6
  const sport = type === 0 || type === 5, police = type === 7
  const b = sport ? .82 : van || truck ? 1.15 : .98
  const g = new T.Group(), paint = new T.MeshStandardMaterial({ roughness: .215, metalness: .47, side: T.DoubleSide })
  const glass = new T.MeshStandardMaterial({ color: 0x26383e, metalness: .54, roughness: .15, transparent: true, opacity: .72, side: T.FrontSide })
  const nose = sport ? .61 : b - .075
  bodyShell(g, paint, [
    [-l, .722, nose - .055, nose], [-l + .155, .894, nose, nose + .036],
    [-l + .52, .98, b - .035, b - .09], [-l + .92, 1, b + .014, b - .062],
    [-l + 1.28, .968, b + .05, b], [-.33, .936, b, b], [.5, .948, b, b],
    [l - 1.22, .99, b + .072, b + .04], [l - .8, 1.01, b + .11, b + .05],
    [l - .25, .959, b + .086, b + .067], [l, .843, b + .021, b + .035]
  ], .195)
  const rear = van || type === 2 ? l - .24 : truck ? .61 : .76
  const tip = truck ? .83 : type === 2 || van ? l - .09 : 1.64
  const front = van ? -1.38 : sport ? -.31 : -.53
  const sill = van ? -1.94 : -1.14
  bodyShell(g, glass, [
    [sill, .81, b + .045, b + .065], [front, .76, h - .1, h - .04],
    [front + .28, .74, h - .046, h], [rear, .755, h - .055, h - .02],
    [tip, .825, b + .086, b + .102]
  ], b - .069)
  if (van) {
    box(g, paint, 0, 1.48, .98, 1.94, 1.44, 3.29)
  }
  box(g, paint, 0, h - .027, (front + rear) / 2, 1.45, .067, rear - front + .07)
  box(g, dark, 0, b, 0, 1.52, .075, 1.85)
  for (const s of [-1, 1]) {
    box(g, dark, .395 * s, b + .077, .41, .57, .28, .12)
    orb(g, dark, .395 * s, b + .201, .42, .15, .098, .078)
  }
  box(g, dark, 0, .323, -l - .01, 1.37, .209, .082)
  box(g, dark, 0, .197, -l + .017, 1.71, .066, .21)
  box(g, dark, 0, .322, l, 1.77, .21, .134)
  box(g, dark, 0, b - .086, l, 1.75, .197, .098)
  plane(g, plate, 0, .518, l + .056, .48, .142)
  if (sport) {
    box(g, dark, 0, b + .098, l - .116, 1.8, .053, .205)
    box(g, led, 0, b - .029, l + .056, 1.61, .025, .018)
    for (let j = -3; j <= 3; j++) box(g, 0x353538, j * .133, .25, l + .08, .035, .16, .079)
  }
  if (truck) box(g, dark, 0, 1.24, 1.68, 1.65, .09, 1.58)
  if (type === 3) box(g, 0xffcd00, 0, h + .14, .12, .65, .23, .36)
  if (police) {
    box(g, dark, 0, h + .105, .08, 1.39, .135, .32)
    for (const s of [-1, 1]) box(g, s < 0 ? red : blue, .36 * s, h + .22, .08, .67, .145, .275)
    plane(g, badge, 0, .867, l + .07, .83, .216)
  }
  for (const s of [-1, 1]) {
    const x = .95 * s
    rod(g, paint, [s * .86, b, sill], [s * .734, h - .038, front], .043)
    rod(g, paint, [s * .86, b, tip], [s * .734, h - .038, rear], .076)
    rod(g, dark, [s * .83, b, .25], [s * .75, h - .04, .25], .049)
    box(g, dark, x, .235, 0, .082, .094, l * .97)
    box(g, dark, x, b - .11, .362, .028, .046, .218)
    box(g, chrome, x + .013 * s, b - .109, .362, .024, .018, .17)
    rod(g, dark, [.82 * s, b, -.68], [s * 1.066, b + .156, -.71], .036)
    orb(g, paint, 1.068 * s, b + .166, -.728, .143, .069, .105)
    orb(g, chrome, 1.075 * s, b + .166, -.651, .114, .043, .032)
    box(g, dark, s * .674, nose - .081, -l + .01, .476, .179, .085).rotation.y = -s * .29
    box(g, white, s * .66, nose - .049, -l - .041, .444, .046, .066).rotation.y = -s * .29
    for (let k = 0; k < 3; k++) {
      box(g, led, s * (.488 + .124 * k), b - .108, l + .058, .091, .086, .042).rotation.z = -.26 * s
      box(g, chrome, s * .642, .296 + .039 * k, -l - .058, .31, .01, .024)
    }
    rod(g, chrome, [s * .632, .315, l], [s * .632, .315, l + .147], .09, .095, 12)
    rod(g, dark, [s * .632, .315, l + .14], [s * .632, .315, l + .15], .075, .075, 12)
    if (police) plane(g, badge, s * .97, .68, 0, 1.59, .53, s * PI / 2)
    for (const j of [-1, 1]) {
      const z = j * (l - .9)
      rod(g, tire, [s * .89, .36, z], [s * 1.008, .36, z], .392, .392, 24)
    }
  }
  shade(g, 0, .034, 0, 3.4, 6.5)
  const body = bake(g)
  const paintIndex = body.children.findIndex(o => o.material.isMeshStandardMaterial && o.material.roughness === .215)
  return { body, paintIndex }
}

const styles = [0xd9572d, 0x3d918b, 0xffbf57, 0xeaefe6, 0x425e8a, 0xd58a82, 0x30303a, 0xffe5c1, 0xa92f34, 0x739082, 0xe3af44, 0x7f5072, 0x1b3050]
const skin = [0xc9814f, 0xe2a576, 0x7e482e, 0xad694a]
function pedestrian(style) {
  const tee = styles[style], tone = skin[style % 4], pants = [0x242e3f, 0x40444b, 0x958062][style % 3]
  const hair = [0x2c1916, 0x683f24, 0x1b1816, 0x332223, 0xc18a46][style % 5]
  const torso = new T.Group(), legs = new T.Group(), lower = new T.Group(), arm = new T.Group()
  rod(torso, pants, [0, -.055, 0], [0, .1, 0], .16, .145, 12).scale.z *= .78
  rod(torso, tee, [0, .065, 0], [0, .48, -.02], .164, .212, 16).scale.z *= .68
  orb(torso, tee, 0, .455, -.018, .222, .087, .147)
  rod(torso, tone, [0, .505, 0], [0, .616, -.01], .067)
  orb(torso, tone, 0, .68, -.028, .106, .145, .116)
  orb(torso, tone, 0, .659, -.136, .022, .026, .024)
  orb(torso, hair, 0, .751, -.005, .115, .102, .132)
  if (style % 3 === 1) orb(torso, hair, 0, .63, .066, .117, .181, .081)
  if (style % 3 === 0) orb(torso, tee, 0, .773, -.086, .134, .026, .156)
  if (style === 12) {
    box(torso, 0xd6b658, -.073, .405, -.16, .05, .065, .018)
    box(torso, dark, 0, .076, 0, .346, .069, .258)
    box(torso, 0xd6b658, 0, .796, -.112, .035, .041, .024)
    plane(torso, badge, 0, .4, .129, .25, .072)
  }
  for (const s of [-1, 1]) {
    orb(torso, dark, s * .047, .697, -.136, .043, .03, .018)
    orb(torso, tone, s * .11, .674, -.004, .012, .029, .02)
  }
  rod(legs, pants, [0, 0, 0], [0, -.427, 0], .096, .065)
  orb(legs, pants, 0, -.41, 0, .069)
  rod(lower, pants, [0, 0, 0], [0, -.398, 0], .071, .05)
  orb(lower, 0x29262a, 0, -.394, -.041, .064, .07, .137)
  orb(lower, 0xe7ded2, 0, -.438, -.041, .066, .031, .142)
  rod(arm, tee, [0, 0, 0], [0, -.178, .023], .082, .069)
  rod(arm, tone, [0, -.16, .02], [0, -.3, .034], .061, .045)
  rod(arm, tone, [0, -.298, .034], [0, -.568, -.044], .05, .036)
  orb(arm, tone, 0, -.607, -.055, .04, .071, .049)
  return [torso, legs, lower, arm].map(bake)
}
function walker(models) {
  const root = new T.Group(), body = put(root, models[0].clone(), 0, .9, 0)
  const limbs = [-1, 1].map(s => {
    const leg = put(body, models[1].clone(), .093 * s)
    const shin = put(leg, models[2].clone(), 0, -.411, 0)
    const arm = put(body, models[3].clone(), s * .217, .457)
    arm.rotation.z = .096 * s
    return { s, leg, shin, arm }
  })
  root.add(footShadow.clone())
  root.animate = p => {
    const wave = sin(p.phase), run = p.alert > 0 ? 1.64 : 1
    const fall = clamp(Math.min(p.fall, 3.4 - p.fall) * 2.4, 0, 1)
    body.rotation.x = -fall * 1.46 - (run - 1) * .12
    body.rotation.z = fall * .19
    body.position.y = .9 - .72 * fall + .029 * cos(2 * p.phase)
    for (const { s, leg, shin, arm } of limbs) {
      leg.rotation.x = .14 + s * wave * .5 * run
      shin.rotation.x = -.08 - .69 * run * Math.max(0, -cos(p.phase) * s)
      arm.rotation.x = -.52 * s * wave * run - .55 * fall
      arm.rotation.z = s * (.096 + 1.06 * fall)
    }
  }
  return root
}
function shadeHolder() {
  const g = new T.Group()
  shade(g, 0, .024, 0, 1, 1)
  return g
}

const footShadow = bake(shadeHolder())
export function actors(scene) {
  const fleet = models.map((_, i) => buildCar(i)), walkers = styles.map((_, i) => pedestrian(i))
  // The personal coupe uses the detailed curved body and running gear shared with Reef Rover.
  const personal = coupe()
  const tag = plate.clone()
  tag.vertexColors = false
  personal.getObjectByName('plate').material = tag
  personal.traverse(o => {
    if (o.material?.isMeshPhysicalMaterial && !o.material.transparent) o.material.color.set(0xff4c06)
  })
  personal.animate = s => personal.drive(s.time - (personal.last ?? s.time), s.own.speed, s.own.steer, s.car === s.own, s.night, [])
  const paints = new Map(), items = new Map()
  const glow = canvas(96, 96, c => {
    const f = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    for (const [t, color] of [[0, '#fff'], [.1, '#ffffffac'], [.34, '#ffffff46'], [1, '#ffffff00']]) f.addColorStop(t, color)
    c.fillStyle = f
    c.fillRect(0, 0, 96, 96)
  })
  const flares = [0xff1225, 0x167bff].map(color => new T.SpriteMaterial({
    color, map: glow, depthWrite: false, blending: T.AdditiveBlending
  }))
  const siren = put(scene, new T.PointLight(0x155dff, 0, 11))
  const headlamp = put(scene, new T.SpotLight(0xffecc7, 0, 38, .57, .62, 1.3))
  scene.add(headlamp.target)
  function automobile(c) {
    const node = new T.Group(), { body, paintIndex } = fleet[c.type]
    const shell = put(node, body.clone())
    const key = c.type * 100 + c.paint
    if (!paints.has(key)) {
      const mat = shell.children[paintIndex].material.clone()
      mat.color.set(colors[c.paint])
      paints.set(key, mat)
    }
    shell.children[paintIndex].material = paints.get(key)
    const driver = put(node, walkers[c.driver || 0][0].clone(), -.39, models[c.type].height - .89, 0)
    if (c.unit) for (const side of [-1, 1]) {
      const light = put(node, new T.Sprite(flares[side < 0 ? 0 : 1]), side * .39, 1.79, .08)
      light.scale.set(2.45, 1.7, 1)
    }
    const wheels = []
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const w = put(node, wheel.clone(), .89 * a, .36, (models[c.type].length / 2 - .9) * b)
      w.scale.x = a
      wheels.push(w)
    }
    const door = group(node, -.99, .64, -.84)
    const panel = new T.Group()
    box(panel, paints.get(key), 0, 0, .618, .1, .61, 1.236)
    box(panel, 0x21343f, 0, .48, .618, .06, .35, 1.236)
    door.add(bake(panel))
    node.animate = (s, d) => {
      driver.visible = !!(c.driver || (c.unit && !c.officer) || s.car === c) && d < 34
      const t = s.takeover
      door.visible = t?.car === c
      if (door.visible) {
        const sign = relative(t.door, c).side > 0 ? 1 : -1
        door.position.x = sign * .99
        door.rotation.y = sign * 1.12 * clamp(Math.min(t.t * 3.3, (1.12 - t.t) * 4), 0, 1)
      }
      shell.rotation.z = c.steer * c.speed * .0016
      for (const w of wheels) {
        w.rotation.order = 'YXZ'
        w.rotation.x = -c.wheel / .36
        w.rotation.y = w.position.z < 0 ? -c.steer * .32 : 0
        w.visible = d < 53
      }
    }
    return node
  }
  return s => {
    const pulse = (s.time * 6) % 2 < 1
    red.color.set(pulse ? 0xff153d : 0x920014)
    blue.color.set(pulse ? 0x082186 : 0x168dff)
    flares[0].opacity = pulse ? 1 : .07
    flares[1].opacity = pulse ? .07 : 1
    siren.intensity = 0
    let closest = Infinity
    const visible = new Set()
    for (const c of [...s.cars, ...s.police, ...s.people, ...s.police.flatMap(c => c.officer || [])]) {
      const d = distance(c, s.player), human = c.style !== undefined
      if (d > (human ? 49 : 102) || (s.car === c && s.hood)) continue
      const id = c === s.own ? personal : c
      visible.add(id)
      if (!items.has(id)) {
        const model = human ? walker(walkers[c.style]) : c === s.own ? personal : automobile(c)
        scene.add(model)
        items.set(id, model)
      }
      const model = items.get(id)
      model.position.set(c.x, ground(c.x, c.z) + .013, c.z)
      model.rotation.y = -c.yaw
      if (human) model.animate(c)
      else model.animate(s, d)
      if (c.unit && d < closest) {
        closest = d
        siren.position.set(c.x, 2.16, c.z)
        siren.color.set(pulse ? 0xff1029 : 0x105fff)
        siren.intensity = 45
      }
    }
    personal.last = s.time
    headlamp.intensity = s.night && s.car ? 180 : 0
    if (s.car) {
      const c = s.car
      headlamp.position.set(c.x + sin(c.yaw) * 2.65, 1.1, c.z - cos(c.yaw) * 2.65)
      headlamp.target.position.set(c.x + sin(c.yaw) * 13, .1, c.z - cos(c.yaw) * 13)
    }
    for (const [item, model] of items) if (!visible.has(item)) {
      scene.remove(model)
      items.delete(item)
    }
  }
}
