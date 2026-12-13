import { T, PI, sin, cos, put, group, mesh, orb, box, rod, plane, bake, canvas, shade,label } from './mesh.js'
import { clamp } from './plan.js'
import { strideLength } from './traffic.js'
import { punchPose } from './action.js'
import { badge } from './bodywork.js'

const shirts = [0xdb5a39, 0x278a83, 0xfcb838, 0xedeade, 0x355583, 0xc76869, 0x272836,
  0xffe3ae, 0x9b2735, 0x6d9498, 0xdf9930, 0x793561, 0x152c4c, 0x07525a,0x202b31]
const skin = [0xb57250, 0xd49470, 0x75452e, 0xe0a786, 0xc48e6c, 0x82492f, 0xb87650, 0xe7ab88]
const hair = [0x241715, 0x472310, 0x191417, 0x1f1311, 0x756459, 0x1a1210, 0x181216, 0x915134]
const ink = 0x151921, cream = 0xf2ead4, gold = 0xe1b16c
const mix = (a, b, t) => a + (b - a) * t
const unit = x => clamp(x, 0, 1)

// Horizontal cross sections in metres, with separate UV islands for front and back.
// A row is [height, half width, half depth, centre Z, optional texture height].
function surface(g, material, rows, { front = 2, tile = 0, back = tile, tint, face = false, sculpt } = {}) {
  const segments = face ? 26 : 10, columns = face ? 4 : 2
  const vertices = [], uv = [], indices = []
  for (const side of front === 2 ? [0, 1] : [front]) {
    const index = side ? back : tile
    for (let j = 0; j < rows.length; j++) {
      const [y, w, depth, shift = 0, v = j / (rows.length - 1)] = rows[j]
      for (let i = 0; i <= segments; i++) {
        const a = PI * (i / segments - .5 + side)
        const x = w * sin(a), z = shift - depth * cos(a)
        const u = face ? .5 - x / .202 : 1 - i / segments
        uv.push((index % columns + .008 + .984 * u) / columns,
          1 - (Math.floor(index / columns) + .992 - .984 * unit(v)) / 2)
        const k = vertices.length / 3
        vertices.push(x, y, sculpt ? sculpt(x, y, z) : z)
        if (j && i) indices.push(k - segments - 2, k - 1, k, k - segments - 2, k, k - segments - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const part = mesh(g, geo, material)
  if (tint) part.tint = new T.Color(tint)
  return part
}

function portrait(head, m, id, style, cut='cap') {
  const tone = skin[id], color = hair[id]
  const rows = [[0,.021,.028,-.058], [.01,.045,.053,-.046], [.028,.058,.074,-.021],
    [.047,.068,.087,-.01], [.06,.071,.091,-.006], [.077,.075,.096,0],
    [.089,.077,.099,.003], [.097,.08,.1,.004], [.109,.082,.101,.006],
    [.122,.084,.103,.007], [.137,.083,.103,.008], [.15,.083,.104,.008],
    [.164,.083,.105,.008], [.185,.082,.105,.009], [.2,.076,.096,.012],
    [.22,.055,.069,.01], [.23,.002,.003,.01]]
  const bump = (x, w) => Math.exp(-((x / w) ** 2))
  surface(head, m.faces, rows.map(r => [...r, r[0] / .2]), {
    tile: id, front: 0, face: true, sculpt(x, y, z) {
      const nose = bump(x, .013) * (.014 * bump(y - .117, .031) + .013 * bump(y - .093, .012))
      const cheek = bump(Math.abs(x) - .043, .025) * (.009 * bump(y - .109, .02) - .005 * bump(y - .137, .012))
      return z - nose - cheek - .005 * bump(x, .026) * bump(y - .056, .01)
    }
  })
  surface(head, tone, rows, {front: 1})
  for (const s of [-1, 1]) orb(head, tone, s * .081, .108, .002, .014, .029, .017)
  orb(head, color, 0, cut==='buzz'?.194:.201, .008, .09, cut==='buzz'?.036:.052, .103)
  orb(head, color, 0, .151, .047, .091, cut==='buzz'?.079:.093, .079)
  if(style===13&&cut!=='cap') {
    if(cut!=='buzz')for(let i=-4;i<=4;i++)
      orb(head,color,i*.017,.218-.0012*i*i,cut==='swept'?.018:-.029,.029,cut==='swept'?.049:.027,.084).rotation.x=cut==='swept'?-.34:.14
    return
  }
  if(style===14) {
    orb(head,0x1b242b,0,.193,.012,.108,.087,.124)
    box(head,0x27343b,0,.149,-.107,.184,.054,.017)
    for(const side of [-1,1])rod(head,0x30363b,[side*.09,.13,.02],[side*.04,.014,-.043],.012)
  } else if (style === 13 || style === 12 || style === 8) {
    const cap = style === 12 ? shirts[12] : ink
    orb(head, cap, 0, .196, .002, .103, .073, .117)
    orb(head, cap, 0, .184, -.104, .106, .012, .101).rotation.x = -.07
    orb(head, cap, 0, .267, .002, .01, .006, .01)
    box(head, gold, 0, .204, -.115, .023, .021, .004)
    box(head, gold, 0, .182, .118, .043, .011, .005)
  } else if (id % 2) {
    for (const s of [-1, 1]) orb(head, color, s * .079, .148, .024, .021, .079, .082)
    if (style % 3 === 1) orb(head, color, 0, .208, .106, .067)
    else {
      orb(head, color, 0, .081, .087, .096, .158, .053)
      for (const s of [-1, 1]) orb(head, color, s * .084, .054, .041, .025, .119, .05)
    }
    for (const s of [-1, 1]) orb(head, gold, s * .09, .082, -.003, .009)
  } else if (id !== 2) {
    for (let i = -4; i <= 4; i++) orb(head, color, i * .016, .208 - .0011 * i * i, -.021, .027, .034, .078).rotation.z = -.48
  }
}

function clothes(m, style) {
  const id = style === 13 ? 0 : style === 12 || style===14 ? 2 : style % 8
  const tone = skin[id], player = style === 13, cop = style === 12 || style===14
  const shirt = shirts[style], jacket = player || style === 4 || style === 8
  const width = player ? 1.06 : id % 2 ? .86 : 1
  const waist = id % 2 ? .135 : .168, sleeve = player ? gold : shirt
  const chest = new T.Group(), head = new T.Group(), upper = new T.Group(), fore = new T.Group()
  const thigh = new T.Group(), calf = new T.Group(), shoe = new T.Group(), hips = new T.Group()
  const denim = player || !cop && style % 3 !== 1
  const pants = denim ? 0x263042 : cop ? 0x161f2f : style === 1 ? 0xb89972 : 0x2b2b32
  const cloth = { tile: player ? 1 : 2, back: player ? 0 : 2, tint: player ? 0xffffff : shirt }
  surface(chest, m.cloth, [
    [.041,.166,.116,0,0],[.066,.171,.12,0,.045],[.085,.179,.123,.004,.073],
    [.117,.177,.119,0,.15],[.155,waist,.111,.002,.22],[.23,waist+.008,.119,0,.39],
    [.325,.192*width,.134,-.008,.59],[.369,.204*width,.142,-.01,.685],
    [.433,.216*width,.123,0,.815],[.47,.203*width,.105,.004,.891],
    [.497,.152*width,.089,0,.94],[.526,.074,.076,0,1]
  ], cloth)
  rod(chest, tone, [0,.5,0], [0,.62,-.018], .074, .056, 14)
  rod(chest, player ? gold : shirt, [0,.501,0], [0,.529,0], .09, .084, 16)
  if (player) {
    for (const y of [.053,.068,.516]) rod(chest, 0x0b393c, [0,y,0], [0,y+.007,0], y < .1 ? .172 : .088, y < .1 ? .172 : .088, 18).scale.z *= y < .1 ? .713 : 1
  }
  if (cop) {
    box(chest, gold, -.084, .398, -.137, .041, .057, .019)
    plane(chest, badge, 0, .376, .133, .224, .063)
    for (const s of [-1, 1]) box(chest, ink, s * .168, .071, 0, .073, .111, .081)
  }
  if(style===14) {
    box(chest,0x101c23,0,.295,-.14,.34,.33,.048)
    plane(chest,label('SWAT','#101c23','#edf1e7',256,96,'900'),0,.381,-.168,.25,.078,PI)
    plane(chest,label('SWAT','#101c23','#edf1e7',256,96,'900'),0,.376,.139,.28,.084)
  }
  portrait(head, m, id, style)
  orb(hips, pants, 0, .012, .005, .177, .115, .123)
  rod(hips, ink, [0,.027,0], [0,.057,0], .172, .17, 18).scale.z *= .717
  box(hips, cop ? gold : 0x8e8478, 0, .042, -.123, .051, .025, .009)

  const clothLeg = (part, rows) => surface(part, denim ? m.cloth : pants, rows, {tile: 3})
  const top = [[-.452,.064,.065,0,.45],[-.413,.076,.078,0,.5],[-.374,.072,.082,.002,.55],
    [-.277,.084,.093,0,.65],[-.177,.093,.11,0,.77],[-.091,.096,.117,.006,.88],[.03,.091,.11,.012,1]]
  clothLeg(thigh, top)
  clothLeg(calf, [[-.422,.056,.068,0,0],[-.382,.065,.072,0,.04],[-.354,.057,.063,0,.08],
    [-.313,.064,.071,0,.13],[-.241,.067,.074,.014,.21],[-.153,.073,.089,.016,.31],
    [-.094,.074,.082,.01,.41],[-.05,.071,.073,0,.45],[.003,.072,.075,0,.51]])
  orb(calf, pants, 0, -.008, 0, .073, .07, .076)
  const leather = player ? 0xe1d6be : style % 2 ? 0xe8e3d9 : ink
  surface(shoe, leather, [[-.061,.066,.145,-.066],[-.027,.065,.143,-.066],[.003,.058,.115,-.047],
    [.043,.056,.074,-.004],[.057,.054,.058,0]])
  orb(shoe, cop ? ink : cream, 0, -.061, -.063, .069, .024, .151)
  for (let j = 0; j < 3; j++) box(shoe, player ? ink : 0xa5a59f, 0, .025 - j*.01, -.078 - j*.023, .077,.009,.012)
  for (const side of [-1, 1]) box(shoe, player ? 0x14524e : 0x765e46, side*.061,-.027,-.059,.008,.02,.133).rotation.x = .18

  const armCloth = {tile: 2, tint: sleeve}
  surface(upper, m.cloth, [[-.193,.072,.071],[-.175,.076,.076],[-.15,.072,.07],
    [-.105,.08,.081],[-.038,.084,.088],[.005,.08,.086],[.038,.063,.065],
    [.055,.037,.044],[.061,.001,.001]], armCloth)
  surface(upper, jacket ? m.cloth : tone, [[-.316,.053,.055],[-.286,.056,.06],[-.248,.065,.067],
    [-.213,.068,.069],[-.17,.065,.065]], jacket ? armCloth : {})
  orb(fore, jacket ? sleeve : tone, 0,0,0,.055)
  surface(fore, jacket ? m.cloth : tone, [[-.267,.041,.039],[-.22,.045,.043],[-.176,.044,.048],
    [-.113,.055,.056],[-.068,.061,.064],[-.027,.057,.054],[.009,.051,.053]], jacket ? armCloth : {})
  if (jacket) {
    rod(fore, shirt, [0,-.267,0],[0,-.231,0], .044,.049)
    rod(fore, cream, [0,-.248,0],[0,-.24,0], .048)
  }
  const hand = player ? 0x212431 : tone, closedHand = new T.Group(), openHand = new T.Group()
  orb(closedHand, hand, 0, -.303, -.004, .04,.064,.045)
  orb(closedHand, hand, -.03, -.297, -.029,.02,.039,.021)
  for (let i = 0; i < 4; i++) orb(closedHand, hand, 0, -.342, -.035 + i*.021, .032, .033 - i*.002, .013)
  orb(openHand,hand,0,-.303,-.004,.039,.05,.019)
  for (let i=0;i<4;i++) {
    const x=-.029+i*.019,end=[-.399,-.416,-.409,-.389][i]
    rod(openHand,hand,[x,-.328,-.004],[x*1.28,end,-.009],.009,.007,8)
    orb(openHand,hand,x*1.28,end,-.009,.007,.009,.008)
  }
  rod(openHand,hand,[-.032,-.29,-.003],[-.063,-.334,-.013],.012,.009,8)
  return { head: bake(head), chest: bake(chest), hips: bake(hips), thigh: bake(thigh), calf: bake(calf),
    shoe: bake(shoe), upper: bake(upper), fore: bake(fore), hand:bake(closedHand), openHand:bake(openHand), shoulder: .197*width,
    height: player ? 1.055 : cop ? 1.037 : .969 + (id % 2 ? 0 : .042) + .036*sin(style*17) }
}

export const peopleModels = m => {
  const parts=shirts.map((_,i)=>clothes(m,i))
  parts[13].heads={cap:parts[13].head}
  for(const cut of ['crop','buzz','swept']) {
    const head=new T.Group()
    portrait(head,m,0,13,cut)
    parts[13].heads[cut]=bake(head)
  }
  return parts
}

export function passenger(parts) {
  const root = new T.Group()
  root.add(parts.chest.clone())
  put(root, parts.head.clone(), 0, .55, -.022)
  return root
}

const shadow = new T.Group()
shade(shadow, 0, .018, 0, 1.02, .93)
const groundShadow = bake(shadow)
function mark(inner, outer) {
  const map = canvas(96, 96, c => {
    const g = c.createRadialGradient(43, 44, 6, 48, 48, 47)
    g.addColorStop(0, inner)
    g.addColorStop(.57, outer)
    g.addColorStop(1, '#430a2100')
    c.fillStyle = g
    c.fillRect(0, 0, 96, 96)
  })
  return new T.MeshBasicMaterial({map, transparent: true, depthWrite: false})
}
const bruise = mark('#361233ef', '#822849aa'), stain = mark('#560716', '#a11219ed')
const drop = new T.MeshBasicMaterial({color: 0x8a0d1d})
function injuries(head, chest) {
  const cheek = plane(head, bruise, 0, .113, -.093, .079, .049)
  const marks = [1,-1].map(d => plane(chest, stain, -.059, .362, d > 0 ? .135 : -.153, .152, .139, d < 0 ? PI : 0))
  const drops = Array.from({length: 6}, () => orb(chest, drop, 0,0,0,.011,.022,.012))
  return p => {
    cheek.visible = p.bruise > 0
    if (cheek.visible) {
      cheek.position.x = -.039 * p.cheek
      cheek.rotation.set(-.1, PI + .55 * p.cheek, .27 * p.cheek, 'YXZ')
      cheek.scale.x = .081 * unit(p.bruise)
    }
    const age = 8 - (p.bleed || 0)
    for (const patch of marks) {
      patch.visible = p.bleed > 0
      if (patch.visible) patch.scale.set(.158,.155,1).multiplyScalar(unit(.34 + age * 1.5) * unit(p.bleed))
    }
    drops.forEach((o, i) => {
      const t = age - i * .183
      o.visible = t >= 0 && t < .42
      if (o.visible) o.position.set(-.057 + sin(i*7.2)*t*.25, .366 - 2.3*t*t, -.162 - .157*t)
    })
  }
}

// During stance the ankle travels backwards exactly as fast as the hips travel
// forwards. In swing it arcs back to the next heel strike. Solve both knee
// angles from that ankle target so the shoe can stay level on the ground.
function stepPose(limb, cycle, pace, height, forward, sideways, guard, fall) {
  const { sign, leg, shin, foot } = limb
  const move = unit(pace / 1.23), run = unit((pace - 1.95) / 2.55)
  const contact = mix(.51, .255, run)
  const phase = (cycle + (sign === 1 ? 0 : .5)) % 1
  const u = unit((phase - contact) / (1 - contact))
  const length = strideLength(pace) * contact
  // Match foot speed at toe-off and heel strike across the phase boundary.
  const sweep = u ? u*u*(3 - 2*u) - .5 - u*(1-u)*(1-2*u)*(1-contact)/contact : .5 - phase/contact
  const reach = sweep * length * move
  const lift = sin(u*PI)**2 * (.129 + .275*run) * (1 + .42*cos(u*PI)) * move
  const forwardOffset = forward * reach + sign * (.057 + .121*guard) * (1 - move)
  // Use a wider stance and a shorter sideways step so neither foot crosses
  // through the other one, even when reversing the stick diagonally.
  const width = .036 + .041*guard + .102*Math.abs(sideways)*move
  const sideOffset = sign * width + (.036 + .1*Math.abs(sideways)) * clamp(2*sweep, -1, 1) * sideways * move
  const y = height - .084 - lift
  const distance = clamp(Math.hypot(forwardOffset, sideOffset, y), .15, .866)
  const flex = Math.acos(distance / .866)
  const pitch = Math.atan2(forwardOffset, Math.hypot(y, sideOffset)) + flex
  leg.rotation.set(mix(pitch, .19 * sign, fall), 0, mix(Math.atan2(sideOffset, y), sign * .17, fall), 'ZXY')
  shin.rotation.x = mix(-2 * flex, -.16, fall)
  const roll = sin(u*PI) * cos(u*PI*.68) * (.43 + .61*run) * move
  foot.rotation.x = mix(2 * flex - pitch - roll, -.31, fall)
  foot.rotation.z = -leg.rotation.z * (1 - fall)
  foot.rotation.y = -.094 * sign
}

export function walker(parts) {
  const root = new T.Group(), shadow = put(root, groundShadow.clone())
  const rig = group(root)
  rig.scale.setScalar(parts.height)
  const body = put(rig, parts.hips.clone()), chest = put(body, parts.chest.clone())
  const head = group(chest,0,.55,-.022)
  let hair='cap',portraitNode=put(head,parts.head.clone())
  root.setHair=cut=>{
    if(hair===cut||!parts.heads?.[cut])return
    head.remove(portraitNode)
    portraitNode=put(head,parts.heads[cut].clone())
    hair=cut
  }
  const wounds = injuries(head, chest)
  const limbs = [-1,1].map(sign => {
    const leg = put(body, parts.thigh.clone(), .092*sign)
    const shin = put(leg, parts.calf.clone(), 0, -.433)
    const foot = put(shin, parts.shoe.clone(), 0, -.433)
    const arm = put(chest, parts.upper.clone(), sign * parts.shoulder, .444)
    const elbow = put(arm, parts.fore.clone(), 0, -.304)
    elbow.scale.x = sign
    const closedHand = put(elbow,parts.hand.clone()), openHand = put(elbow,parts.openHand.clone())
    openHand.visible=false
    return { sign, leg, shin, foot, arm, elbow, closedHand, openHand }
  })
  root.rightArm = limbs[1].elbow
  root.animate = (p, time) => {
    if (p.dead) time = 0
    const pace = p.idle ? 0 : p.pace || p.speed || 0
    const move = unit(pace / 1.23), run = unit((pace - 1.95) / 2.55)
    const phase = p.phase, cycle = phase / (2*PI)
    const breath = sin(time * 2.53 + parts.height*77)
    const beat = cos(phase) * move, sway = sin(phase) * move
    const fall = unit(Math.min(p.fall, 3.4 - p.fall) * 2.55)
    const hit = (p.flinch || 0) / .68, recoil = sin(hit * PI) * hit * 1.6
    const guard = unit(Math.min((p.guard || 0) * 3.6, (1.32 - (p.guard || 0)) * 9))
    const raised = p.dead || p.fall ? 0 : unit(p.handsUp || 0)
    const surrender = raised*raised*(3-2*raised)
    const { extend, load } = punchPose(p.aim || p.dead ? 0 : p.swing || 0)
    const drive = extend - .47 * load
    const twist = (p.side || 1) * drive
    const height = .93 - move * (.055 + .034*cos(phase*2 - run*1.42)) - guard * .037
    shadow.visible = !p.swimming
    shadow.position.y=-(p.jumpHeight||0)
    shadow.scale.setScalar(1+Math.max(0,p.jumpHeight||0)*.25)
    body.position.set(.035*sway, mix(height, .183, fall), -.118*drive + .09*recoil)
    if (p.exit < .5) body.position.y -= .35*(1 - p.exit*2)
    body.rotation.set((p.fallBack ? 1 : -1)*fall*1.49, .16*twist, fall*.18)
    chest.rotation.set(-.044 - .176*run - .16*drive + .28*recoil + .009*breath,
      -.14*beat + .59*twist - .25*recoil, -.046*sway + .067*twist, 'YXZ')
    head.rotation.set(.031 + .135*run + .081*drive + .27*recoil + .02*breath,
      -chest.rotation.y * .87 + .13*sin(time*1.4+phase) * (1-move) + recoil*.74*(p.cheek || 1), .034*sway)
    chest.scale.y = 1 + .008*breath
    const airborne=Math.min(1,(p.jumpHeight||0)*4),land=Math.sin(Math.PI*(p.landing||0)/.2)
    body.position.y-=land*.16
    chest.rotation.x-=airborne*.13+land*.12
    if (p.swimming) {
      body.position.set(0, .89 + .125*move + .042*sin(time * 3.6), .08)
      body.rotation.set(-.43 - move*.62, 0, .145 * sin(phase))
      head.rotation.x = .47 + move*.57
    }
    for (const limb of limbs) {
      const {sign, leg, shin, arm, elbow, closedHand, openHand} = limb
      stepPose(limb, cycle, pace, height, p.forward ?? 1, p.sideways || 0, guard, fall)
      const swing = -beat * sign * (p.forward ?? 1)
      const strike = p.side === sign
      const flex = strike ? drive : 0
      let lift = mix(-.214 + swing*(.44 + .37*run) - .27*run, .589 + 1.36*flex, guard)
      let bend = mix(.33 + .84*run + .17*move + .17*swing, 2.15 - 1.942*extend*(strike ? 1 : 0), guard)
      let spread = sign * (.128 + .021*breath + .037*move + guard*.061)
      if (p.aim && sign === 1) {
        lift = 1.48 + (p.pitch || 0) - (p.draw || 0)*4.5 + p.swing*.6
        bend = .166
        spread = .024
      }
      lift=mix(lift,.08,surrender)
      bend=mix(bend,.1,surrender)
      spread=mix(spread,sign*1.3,surrender)
      arm.rotation.set(mix(lift, -.55, fall), mix(-.44*twist + sign*.08*guard,sign*.08,surrender), mix(spread, sign*1.18, fall), 'YXZ')
      elbow.rotation.set(mix(bend, .38, fall), 0, mix(-.1*guard*sign,sign*1.6,surrender))
      openHand.visible=raised>.08
      closedHand.visible=!openHand.visible
      if(airborne||land) {
        leg.rotation.x+=airborne*(.35+(p.jumpSpeed<0?.15:0))+land*.18
        shin.rotation.x-=airborne*.65+land*.34
        if(!p.aim){arm.rotation.x+=airborne*.5;elbow.rotation.x+=airborne*.35}
      }
      if (p.swimming) {
        const stroke = time * 2.75 + sign*PI/2
        leg.rotation.x = -.16 + sign*.33*sin(time*6)
        shin.rotation.x = -.51 + sign*.33*sin(time*6)
        arm.rotation.set(.93 + move*1.02 + .47*cos(stroke), 0, sign*(.97 + .58*sin(stroke)))
        elbow.rotation.x = .61
      }
    }
    wounds(p)
  }
  return root
}
