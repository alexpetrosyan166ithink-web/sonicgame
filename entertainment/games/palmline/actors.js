import { T, PI, sin, cos, group, mesh, box, orb, plane, rod, shade, lamp, bake, put, canvas } from './mesh.js'
import { clamp, ground, distance } from './plan.js'
import { models, colors, relative } from './traffic.js'
import { coupe } from '../reef-rover/coupe.js'
import { buildCar, wheel, red, blue, badge, plate } from './bodywork.js'

const dark = 0x151820

const styles = [0xd9572d, 0x3d918b, 0xffbf57, 0xeaefe6, 0x425e8a, 0xd58a82, 0x30303a, 0xffe5c1, 0xa92f34, 0x739082, 0xe3af44, 0x7f5072, 0x1b3050, 0x154349]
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
  if (style % 3 === 1 && style !== 13) orb(torso, hair, 0, .63, .066, .117, .181, .081)
  if (style === 13) {
    // Satin club jacket with a sunset embroidered across the back.
    orb(torso, 0x171823, 0, .738, .028, .12, .117, .125)
    orb(torso, 0x171823, 0, .76, -.111, .122, .027, .137)
    orb(torso, 0xffad3c, 0, .526, 0, .106, .04, .096)
    rod(torso, 0xffb246, [0, .066, 0], [0, .087, 0], .168, .168, 16).scale.z *= .705
    const patch = canvas(256, 256, c => {
      c.fillStyle = '#ffb941'; c.beginPath(); c.arc(128, 102, 83, 0, 7); c.fill()
      for (let k = 0; k < 6; k++) c.clearRect(0, 100 + k * 14, 256, k + 3)
      c.fillStyle = '#fff1c6'; c.font = 'italic 1000 40px Arial'; c.textAlign = 'center'
      c.fillText('PALMLINE', 128, 234)
    })
    plane(torso, new T.MeshLambertMaterial({ map: patch, alphaTest: .4 }), 0, .342, .137, .236, .236)
  }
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
  if (style === 13) {
    orb(arm, 0xe9b96a, 0, .01, 0, .086, .068, .086)
    rod(arm, 0xe9b96a, [0, .03, 0], [0, -.32, .034], .084, .067, 12)
    rod(arm, 0xe9b96a, [0, -.299, .034], [0, -.53, -.032], .069, .049, 12)
    rod(arm, tee, [0, -.525, -.03], [0, -.57, -.044], .051)
  }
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
    const wave = p.idle ? 0 : sin(p.phase), run = p.alert > 0 ? 1.64 : 1
    const fall = clamp(Math.min(p.fall, 3.4 - p.fall) * 2.4, 0, 1)
    body.rotation.x = -fall * 1.46 - (run - 1) * .12
    body.rotation.z = fall * .19
    body.position.y = .9 - .72 * fall + (p.idle ? 0 : .029 * cos(2 * p.phase))
    if (p.exit < .5) body.position.y -= .35 * (1 - p.exit * 2)
    for (const { s, leg, shin, arm } of limbs) {
      leg.rotation.x = p.idle ? s * .09 : .14 + s * wave * .5 * run
      shin.rotation.x = p.idle ? 0 : -.08 - .69 * run * Math.max(0, -cos(p.phase) * s)
      arm.rotation.x = -.52 * s * wave * run - .55 * fall
      arm.rotation.z = s * (.096 + 1.06 * fall)
      if (!fall && p.aim && s === 1) {
        arm.rotation.x = 1.6 + (p.pitch || 0) - (p.draw || 0) * 4.5 + p.swing * .6
        arm.rotation.z = .025
      } else if (!p.aim && p.swing && p.side === s) {
        arm.rotation.x = 1.62 * sin(PI * p.swing / .46)
      }
    }
  }
  root.rightArm = limbs[1].arm
  return root
}
function shadeHolder() {
  const g = new T.Group()
  shade(g, 0, .024, 0, 1, 1)
  return g
}

const footShadow = bake(shadeHolder())
function pulseGlove() {
  const g = new T.Group(), light = lamp(0x25ffed)
  orb(g, 0x171e34, 0, 0, 0, .091, .128, .095)
  for (const y of [-.09, 0, .09]) {
    mesh(g, new T.TorusGeometry(.087, .012, 6, 24), light, 0, y, 0).rotation.x = PI / 2
  }
  orb(g, light, 0, -.157, 0, .046)
  return bake(g)
}
export function actors(scene, camera) {
  const fleet = models.map((_, i) => buildCar(i)), walkers = styles.map((_, i) => pedestrian(i))
  const avatar = put(scene, walker(walkers[13]))
  const glove = put(avatar.rightArm, pulseGlove(), 0, -.61, -.055)
  const hands = [-1, 1].map(side => {
    const hand = new T.Group()
    orb(hand, 0x202638, 0, 0, 0, .085, .079, .105)
    orb(hand, 0x202638, -side * .06, -.015, 0, .041, .044, .055)
    rod(hand, 0xdda757, [0, -.14, .23], [0, -.04, .06], .092, .071)
    return put(camera, bake(hand))
  })
  const pulse = put(hands[1], pulseGlove(), 0, 0, -.065)
  pulse.rotation.x = PI / 2
  const beams = Array.from({ length: 8 }, () => {
    const beam = put(scene, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 7), new T.MeshBasicMaterial({
      transparent: true, blending: T.AdditiveBlending, depthWrite: false
    })))
    return beam
  })
  const up = new T.Vector3(0, 1, 0)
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
    const driver = put(node, walkers[c.unit ? 12 : c.driver || 0][0].clone(), -.39, models[c.type].height - .89, 0)
    const beacons = group(node)
    const covers = group(node)
    if (c.unit) for (const side of [-1, 1]) {
      const light = put(beacons, new T.Sprite(flares[side < 0 ? 0 : 1]), side * .39, 1.79, .08)
      light.scale.set(2.45, 1.7, 1)
      const lens = new T.Group()
      box(lens, side < 0 ? 0x6a1523 : 0x183765, .36 * side, 1.72, .08, .678, .152, .28)
      covers.add(bake(lens))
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
      beacons.visible = !!c.responding
      covers.visible = !!c.unit && !c.responding
      driver.visible = !!(c.driver || (c.unit && !c.officer) || s.car === c) && d < 34
      const t = s.takeover
      const emerging = !!c.officer && c.officer.exit < .68
      door.visible = t?.car === c || emerging
      if (door.visible) {
        const sign = emerging ? -1 : relative(t.door, c).side > 0 ? 1 : -1
        const opening = emerging ? c.officer.exit / .68 : t.t / 1.12
        door.position.x = sign * .99
        door.rotation.y = sign * 1.12 * clamp(Math.min(opening, 1 - opening) * 4, 0, 1)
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
  return (s, third) => {
    const p = s.player
    avatar.visible = third
    if (third) {
      avatar.position.set(p.x, ground(p.x, p.z) + .018, p.z)
      avatar.rotation.y = -p.yaw
      avatar.animate({ idle: !s.walking, phase: s.stride * 2.15, alert: s.sprinting && s.walking,
        fall: s.stumble * 2.87, aim: s.blaster, pitch: s.pitch, draw: s.draw, swing: s.swing, side: s.side })
      glove.visible = s.blaster
    }
    hands.forEach((hand, i) => {
      const side = i === 0 ? -1 : 1
      hand.visible = !third && !s.car && !s.takeover && !s.ending && (s.blaster ? i === 1 : s.swing > 0)
      const swing = !s.blaster && s.side === side ? sin(PI * s.swing / .46) : 0
      hand.position.set(side * (.21 - swing * .13), -.19 + .105 * swing - s.draw * .57, -.485 - swing * .19 + .16 * s.swing)
      hand.rotation.y = .25 * side
    })
    pulse.visible = s.blaster
    beams.forEach((beam, i) => {
      const fx = s.bolts[i]
      beam.visible = !!fx
      if (!fx) return
      const origin = new T.Vector3().copy(fx.start)
      const delta = new T.Vector3().copy(fx.end).sub(origin)
      const length = delta.length()
      beam.position.copy(origin).addScaledVector(delta, .15 + .7 * fx.age / .22)
      beam.quaternion.setFromUnitVectors(up, delta.normalize())
      beam.scale.set(.037, .3 * length, .037)
      beam.material.color.set(fx.police ? 0xff4c3b : 0x28ffed)
      beam.material.opacity = 1 - fx.age / .3
    })
    const blink = (s.time * 6) % 2 < 1
    red.color.set(blink ? 0xff153d : 0x920014)
    blue.color.set(blink ? 0x082186 : 0x168dff)
    flares[0].opacity = blink ? 1 : .07
    flares[1].opacity = blink ? .07 : 1
    siren.intensity = 0
    let closest = Infinity
    const visible = new Set()
    for (const c of [...s.cars, ...s.patrols, ...s.people, ...s.police.flatMap(c => c.officer || [])]) {
      const d = distance(c, s.player), human = c.style !== undefined
      if (d > (c.unit ? 225 : human ? 49 : 102) || (s.car === c && s.hood)) continue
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
      if (c.responding && d < closest) {
        closest = d
        siren.position.set(c.x, 2.16, c.z)
        siren.color.set(blink ? 0xff1029 : 0x105fff)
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
