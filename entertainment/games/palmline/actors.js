import { T, PI, sin, cos, group, mesh, box, orb, rod, lamp, bake, put, canvas,plane } from './mesh.js'
import { clamp, ground, distance } from './plan.js'
import { models, colors, relative } from './traffic.js'
import { coupe } from '../reef-rover/coupe.js'
import { buildCar, wheel, red, blue, plate } from './bodywork.js'
import { walker, peopleModels, passenger } from './people.js'
import { punchPose } from './action.js'
import { crumple, tireTracks, crashEffects,brokenPanels } from './damage.js'
import {vehicleHeight} from './marina.js'

// Original stylized silhouette, shared by the two camera rigs and patrols.
function pistolModel() {
  const g = new T.Group(), shape = new T.Shape()
  shape.moveTo(-.064,.119)
  for (const [x,y] of [[.208,.119],[.208,.063],[.049,.055],[.023,-.093],[-.049,-.093],[-.024,.049],[-.064,.061]])
    shape.lineTo(x,y)
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, {depth:.046, bevelSize:.006, bevelThickness:.006, bevelSegments:2})
  geo.translate(0,0,-.023)
  mesh(g,geo,0x2d3440).rotation.y = PI/2
  box(g,0x161b22,0,.063,-.073,.061,.024,.235)
  box(g,0x515763,0,.113,-.073,.057,.024,.27)
  box(g,0x1c202c,0,-.093,.012,.066,.022,.086)
  for (const side of [-1,1]) {
    box(g,0xffad55,.03*side,.087,-.131,.004,.008,.118)
    for (let i=0;i<5;i++) box(g,0x111923,.03*side,.096,.048-i*.013,.004,.038,.006).rotation.x = -.22
  }
  return bake(g)
}
export function actors(scene, camera, m) {
  const fleet = models.map((_, i) => buildCar(i)), walkers = peopleModels(m)
  const avatar = put(scene, walker(walkers[13]))
  const prop = pistolModel()
  function equip(actor) {
    actor.pistol = put(actor.rightArm, prop.clone(), 0, -.318, -.012)
    actor.pistol.rotation.x = -PI / 2
  }
  equip(avatar)
  const hands = [-1, 1].map(side => {
    const hand = new T.Group()
    orb(hand, 0x202638, 0, 0, 0, .085, .079, .105)
    orb(hand, 0x202638, -side * .06, -.015, 0, .041, .044, .055)
    for (let i = 0; i < 4; i++) orb(hand, 0x303647, -.053 + i*.035, .031, -.054, .025, .044, .044)
    rod(hand, 0xd4a457, [side*.197, -.348, .52], [0, -.04, .06], .112, .071, 16)
    rod(hand, 0x10514a, [side*.019, -.071, .107], [0,-.039,.058], .078, .074, 16)
    return put(camera, bake(hand))
  })
  const firstPersonProp = put(hands[1], prop.clone(), 0, -.014, -.029)
  const beams = Array.from({ length: 8 }, () => {
    const beam = put(scene, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 7), new T.MeshBasicMaterial({
      transparent: true, blending: T.AdditiveBlending, depthWrite: false
    })))
    return beam
  })
  const up = new T.Vector3(0, 1, 0)
  // The personal coupe uses the detailed curved body and running gear shared with Reef Rover.
  const personal = coupe()
  const tracks = tireTracks(scene)
  const crashParticles=crashEffects(scene)
  const loosePanels=brokenPanels(scene)
  const tag = plate.clone()
  tag.vertexColors = false
  personal.getObjectByName('plate').material = tag
  personal.deform = crumple(personal.getObjectByName('bodywork'), models[0].length,models[0].height)
  const personalPaint=new Set()
  personal.traverse(o => {
    if (o.material?.isMeshPhysicalMaterial && !o.material.transparent) {o.material.color.set(0xff4c06);personalPaint.add(o.material)}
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
  const flashMat = new T.SpriteMaterial({color:0xffba59,map:glow,depthWrite:false,blending:T.AdditiveBlending})
  for (const gun of [firstPersonProp,avatar.pistol]) {
    const spark = put(gun,new T.Sprite(flashMat),0,.09,-.248)
    spark.scale.set(.52,.52,.52)
  }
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
    node.deform = crumple(shell, models[c.type].length,models[c.type].height)
    const driver = put(node, passenger(walkers[c.swat?14:c.unit ? 12 : c.driver || 13]), -.39, models[c.type].height - .867, 0)
    if(c.type===10){driver.position.set(0,.38,.25);driver.rotation.x=-.12}
    const beacons = group(node)
    const covers = group(node)
    if (c.unit) for (const side of [-1, 1]) {
      const light = put(beacons, new T.Sprite(flares[side < 0 ? 0 : 1]), side * .39, 1.79, .08)
      light.scale.set(2.45, 1.7, 1)
      const lens = new T.Group()
      box(lens, side < 0 ? 0x6a1523 : 0x183765, .36 * side, 1.72, .08, .678, .152, .28)
      covers.add(bake(lens))
    }
    if(c.swat) {
      beacons.position.y=covers.position.y=.73
      const signs=new T.Group()
      box(signs,0x18222b,0,2.33,.08,1.42,.14,.34)
      for(const side of [-1,1])box(signs,side<0?red:blue,side*.36,2.45,.08,.67,.14,.28)
      for(const side of [-1,1])plane(signs,new T.MeshBasicMaterial({map:canvas(512,128,ctx=>{
        ctx.fillStyle='#18252c';ctx.fillRect(0,0,512,128);ctx.fillStyle='#f1f2ea';ctx.font='900 92px Arial';ctx.textAlign='center';ctx.fillText('S W A T',256,100)
      })}),side*1.04,1.34,.25,2.46,.61,side*PI/2)
      node.add(bake(signs))
    }
    const wheels = []
    if(c.type!==10)for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const w = put(node, wheel.clone(), (models[c.type].exotic ? .928 : .89) * a, .36, (models[c.type].length / 2 - .9) * b)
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
      driver.visible = !!(c.driver || c.netOwner || (c.unit && !c.officer && !c.disabled) || s.car === c) && d < 34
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
    if(personal.paint!==s.own.paint) {
      personal.paint=s.own.paint
      for(const material of personalPaint)material.color.set(colors[s.own.paint])
      personal.traverse(o=>{if(o.material?.isMeshPhysicalMaterial&&!o.material.transparent)o.material.color.set(colors[s.own.paint])})
    }
    tracks(s)
    crashParticles(s)
    const p = s.player
    avatar.visible = third
    avatar.setHair(s.hair)
    if (third) {
      avatar.position.set(p.x, ground(p.x, p.z) + .018 - 2.18*s.depth+s.jumpHeight, p.z)
      avatar.rotation.y = -p.yaw
      const moving = Math.hypot(s.gaitForward, s.gaitSide)
      const fall = s.ending === 'WASTED' ? Math.max(s.stumble * 2.87, 1.7 * clamp((3.8 - s.countdown) * 1.7, 0, 1)) : s.stumble * 2.87
      avatar.animate({ idle: moving < .01, phase: s.stride, pace: moving, swimming: s.swimming,
        forward: s.gaitForward / (moving || 1), sideways: s.gaitSide / (moving || 1),
        fall, jumpHeight:s.jumpHeight,jumpSpeed:s.jumpSpeed,landing:s.landing, aim: s.pistol, pitch: s.pitch, draw: s.draw, swing: s.swing, side: s.side, guard: s.guard }, s.time)
      avatar.pistol.visible = s.pistol
    }
    hands.forEach((hand, i) => {
      const side = i === 0 ? -1 : 1
      hand.visible = !third && !s.car && !s.takeover && !s.ending && !s.swimming && (s.pistol ? i === 1 : s.guard > 0)
      const {extend, load} = punchPose(!s.pistol && s.side === side ? s.swing : 0)
      const swing = extend - .24*load
      const rest = s.pistol ? s.draw : .18 * (1 - clamp(Math.min(s.guard, 1.32 - s.guard)*9, 0, 1))
      hand.position.set(side * (.18 - swing * .15), -.196 + .259 * swing - rest, -.48 - swing * .32 + (s.pistol ? .16*s.swing : 0))
      hand.rotation.set(s.pistol ? .62*s.swing : .24*swing,.24 * side, -.2*swing*side)
    })
    firstPersonProp.visible = s.pistol
    flashMat.opacity = clamp((s.swing-.23)*21,0,1)
    beams.forEach((beam, i) => {
      const fx = [...s.shots,...(s.peerShots||[])][i]
      beam.visible = !!fx && fx.age < .095
      if (!beam.visible) return
      const origin = new T.Vector3().copy(fx.start)
      const delta = new T.Vector3().copy(fx.end).sub(origin)
      const length = delta.length()
      beam.position.copy(origin).addScaledVector(delta, .2 + .72 * fx.age / .095)
      beam.quaternion.setFromUnitVectors(up, delta.normalize())
      beam.scale.set(.009, Math.min(2,.17 * length), .009)
      beam.material.color.set(0xffcf87)
      beam.material.opacity = .8 * (1 - fx.age / .095)
    })
    const blink = (s.time * 6) % 2 < 1
    red.color.set(blink ? 0xff153d : 0x920014)
    blue.color.set(blink ? 0x082186 : 0x168dff)
    flares[0].opacity = blink ? 1 : .07
    flares[1].opacity = blink ? .07 : 1
    siren.intensity = 0
    let closest = Infinity
    const visible = new Set()
    for (const c of [...s.cars, ...s.patrols, ...s.people, ...s.patrols.flatMap(c => c.officer || []),...(s.remotePlayers||[]).filter(p=>!p.carId)]) {
      const d = distance(c, s.player), human = c.style !== undefined
      if (d > (c.unit ? 225 : human ? 49 : 102) || (s.car === c && s.hood)) continue
      const id = c.isPlayer?'player:'+c.id:c === s.own&&c.type===0 ? personal : c
      visible.add(id)
      if (!items.has(id)) {
        const model = human ? walker(walkers[c.style]) : c === s.own&&c.type===0 ? personal : automobile(c)
        if (human && (c.style === 12||c.style===14)) equip(model)
        if(c.isPlayer) {
          equip(model)
          const texture=canvas(256,64,ctx=>{ctx.fillStyle='#14292bdd';ctx.fillRect(0,0,256,64);ctx.fillStyle='#b7fff0';ctx.font='bold 26px Arial';ctx.textAlign='center';ctx.fillText(c.name,128,42,242)})
          const tag=new T.Sprite(new T.SpriteMaterial({map:texture,depthWrite:false}))
          tag.scale.set(1.8,.45,1);model.add(tag);tag.position.y=2.3
        }
        scene.add(model)
        items.set(id, model)
      }
      const model = items.get(id)
      model.visible=true;model.lastSeen=s.time
      model.position.set(c.x, (human?ground(c.x,c.z)+(c.jumpHeight||0)-2.18*(c.depth||0):vehicleHeight(c,s.time)) + .013, c.z)
      model.rotation.y = -c.yaw
      if (model.pistol) model.pistol.visible = !!c.aim && !c.dead && !c.fall
      if (human) {if(c.hair)model.setHair(c.hair);model.animate(c, s.time)}
      else {
        model.deform(c.dents,c.detached)
        if(c.detached?.hood&&!model.engine) {
          const bay=new T.Group(),front=-models[c.type].length/2+.77
          box(bay,0x171d24,0,.34,front,1.43,.12,.94)
          box(bay,0x424a50,0,.49,front,.81,.28,.63)
          for(const side of [-1,1]) {
            box(bay,0x717d80,side*.37,.58,front,.18,.12,.69)
            rod(bay,0x1b2026,[side*.51,.56,front-.31],[side*.51,.39,front+.35],.055)
          }
          for(let i=0;i<5;i++)box(bay,0x8a9494,0,.644,front-.24+i*.12,.55,.025,.04)
          model.engine=bake(bay);model.add(model.engine)
        }
        if(model.engine)model.engine.visible=!!c.detached?.hood
        for(const event of s.wreckage)if(event.car===c&&!loosePanels.has(event))loosePanels.add(event,model.deform.fragment(event.part))
        model.animate(s, d)
        if(c.jolt) {
          const age=s.time-c.jolt.time
          const kick=Math.sin(age*24)*Math.exp(-age*7)*c.jolt.force
          model.rotation.x=kick*.057*c.jolt.front
          model.rotation.z=kick*.054*c.jolt.side
          model.position.y+=Math.abs(kick)*.035
        }
      }
      if (c.responding && d < closest) {
        closest = d
        siren.position.set(c.x, 2.16, c.z)
        siren.color.set(blink ? 0xff1029 : 0x105fff)
        siren.intensity = 45
      }
    }
    personal.last = s.time
    loosePanels.update(s)
    headlamp.intensity = s.car ? 180*m.night.value : 0
    if (s.car) {
      const c = s.car
      headlamp.position.set(c.x + sin(c.yaw) * 2.65, 1.1, c.z - cos(c.yaw) * 2.65)
      headlamp.target.position.set(c.x + sin(c.yaw) * 13, .1, c.z - cos(c.yaw) * 13)
    }
    for (const [item, model] of items) if (!visible.has(item)) {
      model.visible=false
      if(s.time-(model.lastSeen||0)>8||items.size>180) {
        model.deform?.(null)
        scene.remove(model)
        items.delete(item)
      }
    }
  }
}
