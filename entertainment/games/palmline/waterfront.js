import { T, PI, put, group, box, rod, plane, floor, bake, lamp, tile, label, mesh, shade } from './mesh.js'
import { bayRoad, islands, stations, distance } from './plan.js'
import { shrub } from './home.js'
import { mirage } from './mirage.js'

function road(g, m, x, z, length, east, bridge) {
  const deck = group(g,x,bridge ? .015 : east ? .004 : 0,z)
  if (east) deck.rotation.y = PI/2
  if (bridge) box(deck,0xa39388,0,-.335,0,16,.62,length)
  const surface = m.asphalt.clone()
  surface.map = m.asphalt.map.clone()
  surface.map.repeat.set(2,length/7)
  surface.map.needsUpdate = true
  floor(deck,surface,0,.006,0,12,length)
  for (const k of [-1,1]) {
    floor(deck,0xfebe48,k*.113,.013,0,.085,length)
    floor(deck,0xfef1d1,k*5.62,.014,0,.095,length)
    if (!bridge) continue
    box(deck,0xbebeb2,k*7,.018,0,2,.223,length)
    box(deck,0x445166,k*7.75,.43,0,.25,.97,length)
    box(deck,0x4cf3dd,k*7.75,.93,0,.29,.065,length)
    for (let j = 6; j < length; j+=12) {
      const at = j-length/2
      rod(deck,0x294456,[k*7.7,.86,at],[k*7.7,5,at],.076)
      box(deck,0x294456,k*6.9,5,at,1.8,.14,.25)
      box(deck,m.tube,k*6.36,4.919,at,.77,.065,.23)
    }
  }
}

function serviceStation(root, m, where) {
  const g = group(root,where.x,.15,where.z)
  box(g,0x1c4c4d,6.35,.6,5.1,1.1,1.2,.82)
  box(g,0xe7d0a1,6.35,1.24,5.1,1.22,.11,.94)
  box(g,0x252d37,6.35,1.43,5.1,.62,.29,.48)
  plane(g,label('CASH TILL','#184444','#f4dca5',256,80),6.35,.8,5.53,.96,.3)
  box(g,m.tube,6.35,1.63,5.16,.45,.15,.12)
  tile(floor(g,m.cement,0,.017,0,15,18),5,6)
  box(g,0x1b343d,0,4.87,0,13.9,.68,9.7)
  box(g,0x058c89,0,5.25,0,14,.18,9.8)
  box(g,m.tube,0,4.51,0,14,.07,9.8)
  for (const k of [-1,1]) {
    plane(g,m.gas,0,4.92,k*4.87,5.11,.61,k<0?PI:0)
    const pump = group(g,3.75*k,0,0)
    box(pump,0x485960,0,2.27,0,.43,4.54,.47)
    box(pump,0xf6d67a,0,.111,0,1.32,.217,3.79)
    for (const side of [-1,1]) {
      const tap = group(pump,0,.214,side*1.19)
      box(tap,0xf8efe1,0,1.02,0,.81,2.03,.86)
      box(tap,0x00817f,0,.43,0,.84,.86,.89)
      box(tap,0x213038,0,1.49,0,.836,.65,.73)
      box(tap,m.tube,0,1.58,0,.855,.173,.52)
      box(tap,0xf97444,0,2,0,.898,.121,.915)
      const hose = new T.CatmullRomCurve3([[0,1.9,.39],[0,1.56,.77],[.02,.42,.74],[.21,.39,.55],[.36,1.22,.42]].map(([x,y,z])=>new T.Vector3(-k*x,y,z*side)))
      mesh(tap,new T.TubeGeometry(hose,18,.034,6,false),0x181c24)
      floor(g,0xffcd64,k*2.72,.046,side*2.15,.095,3.9)
    }
  }
}

function villa(root, m, h) {
  const g = group(root,h.x,.156,h.z)
  const tone = [0xffedda,0xbad7cd,0xf6c189,0xe3907f][h.id%4]
  const wall = (x,z,w,d) => tile(box(g,m.stucco,x,1.76,z,w,3.52,d),3,2,tone)
  tile(floor(g,m.wood,0,.005,0,12,10),2,2)
  box(g,0xb95b40,0,3.61,0,12.78,.31,10.86)
  rod(g,0xb45e39,[-6.55,4.74,0],[6.55,4.74,0],.145)
  wall(0,4.9,12,.2)
  const wood = 0x663d2d
  for (const k of [-1,1]) {
    tile(box(g,m.terracotta,0,4.17,k*2.77,13.05,.185,5.74),6,2.6).rotation.x = k*.19
    shrub(root,m,h.x+4.66*k,h.z-5.78,(h.id+1)%3,2.82,1.58)
    shrub(root,m,h.x+2.89*k,h.z-5.82,3,1.18,.97)
    shrub(root,m,h.x+5.25*k,h.z+5.72,2,3.35,2.4)
    for (let i=0;i<8;i++) box(g,tone,k*5.94,3.74+i*.122,0,.2,.124,10.22-i*1.29)
    wall(k*5.9,0,.2,10)
    wall(k*3.55,-4.9,4.9,.2)
    box(g,wood,k*1.117,1.49,-4.958,.135,3.05,.24)
    box(g,0xfaf6e7,k*3.52,1.63,-5.035,3.02,1.91,.15)
    plane(g,m.shop3,k*3.52,1.63,-5.122,2.8,1.72,PI)
    box(g,0xf6ecdc,k*3.52,1.63,-5.142,.069,1.79,.051)
    box(g,0x785548,k*2.39,1.81,4.765,1.99,1.68,.076)
    plane(g,k<0 ? m.print : m.poster,k*2.39,1.81,4.718,1.8,1.51,PI)
  }
  box(g,wood,0,3.223,-4.9,2.34,.602,.233)
  box(g,0x4e4344,0,3.072,-5.42,4.2,.14,1.48)
  box(g,m.tube,0,2.981,-5.55,1.57,.058,.15)
  tile(floor(g,m.cement,0,.013,-5.95,2.98,2),1,1)
  floor(g,m.rug,-1.09,.027,.21,4.4,5.22)
  box(g,0x284d54,-4.8,.315,.2,1.4,.57,3.8)
  box(g,0x335e61,-5.38,.691,.2,.35,1.19,3.81)
  for (let i=-1;i<=1;i++) box(g,m.linen,-4.67,.63,.2+1.21*i,1.15,.248,1.19)
  box(g,m.wood,1.75,.828,1.4,1.51,.19,.84)
  for (const k of [-1,1]) box(g,wood,1.75+k*.63,.424,1.4,.112,.838,.73)
  box(g,wood,4.58,.44,2.88,2.16,.88,1.46)
  rod(g,0xc09455,[4.58,.88,2.88],[4.58,1.47,2.88],.034)
  rod(g,m.tube,[4.58,1.47,2.88],[4.58,1.95,2.88],.416,.26,16)
  shade(g,1.78,.023,1.4,2.5,1.35)
}

export function waterfront(scene,m,plan) {
  const g = new T.Group()
  m.tube = lamp(0xffe8ab)
  m.gas = label('TIDE   •   GAS', '#14383f','#ffdf6b',512,72,'italic 900')
  for (const island of islands) {
    const shape = new T.Shape()
    shape.moveTo(-35,-85)
    shape.lineTo(35,-85).quadraticCurveTo(47,-85,47,-73)
    shape.lineTo(47,73).quadraticCurveTo(47,85,35,85)
    shape.lineTo(-35,85).quadraticCurveTo(-47,85,-47,73)
    shape.lineTo(-47,-73).quadraticCurveTo(-47,-85,-35,-85)
    const bed = new T.ExtrudeGeometry(shape,{depth:1.08,bevelEnabled:false})
    mesh(g,bed,0x81a168,bayRoad,-1.094,island.z).rotation.x = -PI/2
    for (const k of [-1,1]) {
      for (const [a,b] of [[island.z-73,island.bridge-6],[island.bridge+6,island.z+73]]) {
        box(g,0x8fa864,bayRoad+k*25,.049,(a+b)/2,38,.175,b-a)
        tile(floor(g,m.grass,bayRoad+k*27,.144,(a+b)/2,33,b-a),8,(b-a)/4)
        tile(floor(g,m.road,bayRoad+k*8.5,.145,(a+b)/2,5,b-a),2,(b-a)/3)
      }
    }
    road(g,m,bayRoad,island.z,160,false,false)
    road(g,m,-230,island.bridge,87,true,false)
    road(g,m,-212,island.bridge,36,true,true)
    const sign = label(island.name.toUpperCase(),'#064548','#ffd46b',512,80,'italic 900')
    box(g,0x183d43,-230,3.082,island.bridge-6.88,.185,6.15,.18)
    plane(g,sign,-230,5.56,island.bridge-3.61,7.9,1.19,PI/2)
  }
  road(g,m,bayRoad,-18,56,false,true)
  const west = new T.Group()
  mirage(west,m,road)
  const port = bake(west)
  scene.add(port)
  for (const station of stations) serviceStation(g,m,station)
  for (const k of [-1,1]) {
    shrub(g,m,5.47*k,-4.42,1,2.53,1.94)
    shrub(g,m,5.58*k,-7.06,0,2.34,1.58)
    shrub(g,m,5.71*k,-9.38,2,2.35,1.47)
    shrub(g,m,3.64*k,-9.43,3,1.31,1.22)
  }
  for (const h of plan.houses) villa(g,m,h)
  scene.add(bake(g))

  const door = new T.Group(), bundle = new T.Group()
  box(door,0x734331,1.072,1.475,0,2.134,2.94,.124)
  for (let i=0;i<7;i++) box(door,0x995734,1.073,.264+i*.39,-.074,1.91,.34,.037)
  box(door,0xf7c266,1.831,1.25,-.16,.046,.53,.055)
  for (let i=0;i<4;i++) {
    box(bundle,0x5e9565,0,.034+i*.069,0,.432,.064,.208)
    box(bundle,0xffe9b3,0,.035+i*.069,0,.082,.068,.214)
  }
  const slab = bake(door), cash = bake(bundle)
  const entries = plan.houses.map(h => ({
    h, node: put(scene,slab.clone(),h.x-1.07,.16,h.z-4.91),
    bills: put(scene,cash.clone(),h.desk.x,1.09,h.desk.z)
  }))
  return s => {
    port.visible = s.player.x < -45
    for (const {h,node,bills} of entries) {
      node.rotation.y = h.door.open ? -PI*.495 : 0
      bills.visible = !s.collected.has(h.id) && distance(s.player,h)<18
    }
  }
}
