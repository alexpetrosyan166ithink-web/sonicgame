import { T, PI, group, box, rod, mesh, floor, plane, tile, label, canvas } from './mesh.js'
import { bridges, ring, coast } from './bay.js'
import { shrub } from './home.js'

// Join matching samples of two concentric curves. UVs follow distance
// around the bends, so neither the lane paint nor the pavement stretches.
function strip(g,material,outside,inside,y,scale) {
  const a = ring(outside), b = ring(inside)
  const positions = [], uvs = [], indices = []
  let meters = 0
  for (let i=0;i<=a.length;i++) {
    const p = a[i%a.length], q = b[i%a.length]
    if (i>0) meters+=Math.hypot(p.x-a[i-1].x,p.z-a[i-1].z)
    positions.push(p.x,y,p.z,q.x,y,q.z)
    uvs.push(0,meters/scale,(inside-outside)/scale,meters/scale)
    const j=i*2
    if (i<a.length) indices.push(j,j+1,j+2,j+1,j+3,j+2)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(g,geo,material).castShadow = false
}

function bridge(g,m,z,sign) {
  const span = group(g,-352,0,z)
  for (const side of [-1,1]) {
    const edge=side*7.49
    for (const k of [-1,1]) {
      const x = k*21
      rod(span,0xdee4d8,[x,.01,edge],[x,20,edge*.84],.48,.27)
      tile(rod(span,m.neon,[x-.32,.01,edge],[x-.24,20,edge*.84],.073),1,1,0x64e4ec)
      for (let j=1;j<=4;j++) for (const dir of [-1,1])
        rod(span,0xc6cee1,[x+dir*j*4.55,.98,edge],[x,12+j*1.9,edge*.84],.051)
    }
  }
  for (const x of [-21,21]) box(span,0xdce5da,x,16,0,.73,.82,13.19)
  box(span,0x1e3845,21,6.51,0,.33,1.97,11)
  plane(span,sign,21.174,6.51,0,10.68,1.72,PI/2)
}

function crane(g,m,x) {
  const arm = group(g,x,.15,141)
  const ochre = 0xf47d38
  for (const k of [-1,1]) {
    for (const j of [-1,1]) {
      rod(arm,ochre,[k*4.44,0,j*3],[k*2.96,16,j*2],.42)
      rod(arm,ochre,[k*2.96,16,j*2],[k*1.8,25,0],.19)
    }
    rod(arm,0x28343d,[k*1.8,25,0],[k*1.58,16,29],.065)
    rod(arm,0x28343d,[k*1.8,25,0],[k*1.58,16,-14],.065)
    rod(arm,0x28343d,[k*1.05,16,18],[k*1.05,6,18],.038)
  }
  box(arm,ochre,0,16,7,4.58,.88,45)
  box(arm,0x315766,0,14.58,4,3.36,2.26,3.36)
  box(arm,0x30343d,0,17,-10,3.93,1.7,6)
  box(arm,0x197c83,0,5,18,2.8,2.7,8.1)
  tile(box(arm,m.neon,0,25,0,3.84,.26,.41),1,1,0xff4352)
}

export function mirage(g,m,road) {
  const outline = new T.Shape(coast.map(p=>new T.Vector2(p.x,-p.z)))
  const shore = new T.ExtrudeGeometry(outline,{depth:.92,bevelEnabled:false})
  mesh(g,shore,0xaba498,0,-.946,0).rotation.x = -PI/2
  const pave = (shape,y) => {
    const deck = new T.ShapeGeometry(shape)
    const {uv} = deck.attributes
    for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/4,uv.getY(i)/4)
    mesh(g,deck,m.road,0,y,0).rotation.x = -PI/2
  }
  pave(outline,-.019)
  // Recess the carriageway between the two raised plaza sections.
  for (const side of [-1,1]) {
    const half = ring(6).filter(p=>(p.z+18)*side>=0)
    const shape = new T.Shape(half.map(p=>new T.Vector2(p.x,p.z===-18 ? 18-side*6 : -p.z)))
    mesh(g,new T.ExtrudeGeometry(shape,{depth:.151,bevelEnabled:false}),0xd8ccba,0,-.01,0).rotation.x=-PI/2
    pave(shape,.145)
  }
  const asphalt = m.asphalt.clone()
  asphalt.map = m.asphalt.map.clone()
  asphalt.map.repeat.set(1,1)
  asphalt.map.needsUpdate = true
  strip(g,asphalt,-6,6,0,6)
  strip(g,m.grass,-19,-10,-.011,3.6)
  for (const s of [-1,1]) {
    strip(g,0xffb934,s*.12-.05,s*.12+.05,.014,1)
    strip(g,0xffeace,s*5.69-.055,s*5.69+.055,.014,1)
    strip(g,0xe8dbc8,s*19.6-.17,s*19.6+.17,.125,1)
  }
  road(g,m,-428,-18,96,true,false)
  const name = label('M I R A G E    I S L E','#094344','#ffe4a7',768,128,'italic 900')
  for (const z of bridges) {
    road(g,m,-345,z,142,true,false)
    road(g,m,-352,z,79,true,true)
    bridge(g,m,z,name)
  }
  const board = canvas(144,1024,(c,w,h)=>{
    c.fillStyle='#262339'
    c.fillRect(0,0,w,h)
    c.textAlign='center'
    c.font='900 112px Arial'
    c.shadowColor='#ff1c7f'
    c.shadowBlur=19
    c.fillStyle='#ffbdcf'
    Array.from('MIRAGE').forEach((ch,i)=>c.fillText(ch,w/2,i*161+145))
  })
  const sign = new T.MeshBasicMaterial({map:board})
  for (const k of [-1,1]) {
    const x=-428+17*k
    for (const n of [8,26]) {
      const edge = -428+k*n
      box(g,0xf8e8ce,edge,.33,-26.84,3.86,.41,1.77)
      shrub(g,m,edge,-26.84,n===8?1:0,4.6,1.83)
      tile(box(g,m.neon,edge,.4,-25.94,3.82,.062,.03),1,1,0x50f9d8)
      floor(g,m.pool,edge,.16,-25.7,9,6)
    }
    for (const k2 of [-1,1]) {
      const pos = -428+36*k
      for (let z=0;z<5;z++) {
        const dz = -18+k2*(18+z*19)
        box(g,0x906c54,pos,.291,dz,2.42,.35,4.96)
        shrub(g,m,pos,dz,2,3.2,2.16)
        shrub(g,m,pos,dz+1.41,3,2.52,1.35)
      }
    }
    box(g,0x302341,x,12,-31.67,2.56,16.78,1.11)
    plane(g,sign,x,12,-31.082,2.32,16.52)
    crane(g,m,-428+k*12)
    const garden=group(g,0,-.145,0)
    for (let z=-120;z<90;z+=14) {
      const offset=-428+k*63
      shrub(garden,m,offset,z,2,4.1,3.14)
      shrub(garden,m,offset,z+2.72,1,3.7,2.48)
      rod(g,0x1b3442,[-428+k*58,0,z],[-428+k*58,5.3,z],.1,.062)
      box(g,m.tube,-428+k*58,5.31,z,1.09,.15,.64)
    }
    for (let i=0;i<7;i++) {
      const a=group(g,-428+k*(5+i*3.29),0,105)
      for (let j=0;j<1+i%3;j++) {
        const y=1.38+j*2.65
        box(a,[0xd9633e,0x176781,0xd2a345,0x733944][(i+j)%4],0,y,0,2.9,2.61,10)
        for (let n=-2;n<=2;n++) box(a,0x39393b,.55*n,y,5.03,.057,2.52,.065)
      }
    }
  }
  for (let i=-3;i<=3;i++) floor(g,0xffe9cc,-428+i*.87,.026,-18,.5,11.22)
}
