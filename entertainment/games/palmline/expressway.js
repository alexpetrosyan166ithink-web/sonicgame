import {T,PI,group,box,floor,rod,plane,bake,tile,label} from './mesh.js'
import {highway} from './region.js'

export function expressway(scene,m) {
  const pieces=[]
  const asphalt=m.asphalt.clone()
  asphalt.map=m.asphalt.map.clone()
  asphalt.map.repeat.set(1,1)
  const white=0xf7ecda,yellow=0xfacb55
  function section(x,z,length,east,junction=false) {
    const source=new T.Group(),g=group(source,x,0,z)
    if(east)g.rotation.y=PI/2
    box(g,0x81878b,0,-.33,0,34,.65,length)
    tile(floor(g,asphalt,0,.007,0,34,length),5,length/6)
    for(const k of [-1,1]) {
      floor(g,yellow,k*1.37,.024,0,.13,length)
      floor(g,white,k*14.6,.024,0,.16,length)
      for(const lane of [6,10])for(let j=3;j<length;j+=12)floor(g,white,k*lane,.027,j-length/2,.15,5.1)
      if(!junction) {
        box(g,0x545c62,k*16.5,.38,0,.19,.76,length)
        rod(g,0xa1a9ae,[k*16.5,.73,-length/2],[k*16.5,.73,length/2],.06)
      }
      for(let j=12;j<length;j+=42) {
        const at=j-length/2
        rod(g,0x3a4856,[k*16,0,at],[k*16,10.4,at],.13,.09)
        rod(g,0x3a4856,[k*16,10.4,at],[k*11.8,11,at],.09,.065)
        box(g,m.tube,k*11.8,10.96,at,1.79,.14,.48)
      }
    }
    if(!east&&!junction)box(g,0x9f9d91,0,.4,0,1.25,.8,length)
    const chunk=bake(source)
    scene.add(chunk)
    pieces.push({x,z,chunk,range:length/2+320})
  }
  for(let z=highway.north;z<highway.south;z+=144) {
    const len=Math.min(144,highway.south-z)
    const split=z<=-18&&z+len>=-18
    if(split) {
      const before=-36-z,after=z+len
      if(before>0)section(highway.x,z+before/2,before,false)
      section(highway.x,-18,36,false,true)
      if(after>0)section(highway.x,after/2,after,false)
    } else section(highway.x,z+len/2,len,false)
  }
  for(const z of [highway.north,highway.south])section((highway.x-180)/2,z,-180-highway.x,true,true)
  section((highway.x-476)/2,-18,-476-highway.x,true,true)
  const props=new T.Group()
  const signs=[
    {z:-530,text:'NORTH POINT   ↑   SKYLINE DISTRICT',exit:'COASTAL EXPRESSWAY   •   NORTH'},
    {z:490,text:'SOUTH HARBOR   ↑   COCONUT GARDENS',exit:'COASTAL EXPRESSWAY   •   SOUTH'},
    {z:-45,text:'MIRAGE ISLE   →   CITY CENTER',exit:'EXIT 02   •   KEEP RIGHT'}
  ]
  for(const sign of signs) {
    for(const k of [-1,1])rod(props,0x7b8c91,[highway.x+k*16,0,sign.z],[highway.x+k*16,9.3,sign.z],.23)
    box(props,0x7b8c91,highway.x,9.17,sign.z,32.5,.27,.27)
    for(const dir of [-1,1]) {
      plane(props,label(sign.text,'#115c48','#faf2d8',1024,160),highway.x,8.03,sign.z+dir*.21,25.3,3,dir<0?PI:0)
      plane(props,label(sign.exit,'#214333','#edcc77',768,80),highway.x,6.29,sign.z+dir*.21,19.7,.74,dir<0?PI:0)
    }
  }
  scene.add(bake(props))
  return s=>{for(const p of pieces)p.chunk.visible=Math.hypot(p.x-s.player.x,p.z-s.player.z)<p.range}
}
