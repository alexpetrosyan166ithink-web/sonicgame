import {T,PI,group,box,floor,rod,plane,bake,tile,label,mesh} from './mesh.js'
import {highway,highwaySections,highwayBends,bendPoint} from './region.js'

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
  for(const [start,end,junction] of highwaySections)for(let z=start;z<end;z+=144) {
    const len=Math.min(144,end-z)
    section(highway.x,z+len/2,len,false,junction)
  }
  for(const bend of highwayBends) {
    const end=bendPoint(bend,1)
    section((bend.x-180)/2,end.z,-180-bend.x,true,true)
    const source=new T.Group()
    function strip(material,radius,width,y,height=0,from=0,to=1) {
      const positions=[],uv=[],indices=[],steps=Math.max(1,Math.ceil((to-from)*64))
      const tri=(a,b,c)=>indices.push(a,...(bend.sign<0?[b,c]:[c,b]))
      for(let i=0;i<=steps;i++) {
        const t=from+(to-from)*i/steps,inner=bendPoint(bend,t,radius-width/2),outer=bendPoint(bend,t,radius+width/2)
        for(const [p,h,v] of [[inner,y,0],[outer,y,width],[inner,y-height,0],[outer,y-height,width]]) {
          positions.push(p.x,h,p.z);uv.push(t*radius*PI/12,v/6)
        }
        if(i<steps) {
          const a=i*4
          tri(a,a+4,a+1);tri(a+1,a+4,a+5)
          if(height){tri(a+1,a+5,a+3);tri(a+3,a+5,a+7);tri(a+2,a+6,a);tri(a,a+6,a+4)}
        }
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(indices);geo.computeVertexNormals()
      mesh(source,geo,material)
    }
    strip(0x81878b,bend.radius,34,0,.65)
    strip(asphalt,bend.radius,34,.007)
    strip(0x9f9d91,bend.radius,1.25,.8,.8)
    for(const sign of [-1,1]) {
      strip(yellow,bend.radius+sign*1.37,.13,.024)
      strip(white,bend.radius+sign*14.6,.16,.024)
      strip(0x545c62,bend.radius+sign*16.5,.19,.76,.76)
      for(const lane of [6,10]) {
        const radius=bend.radius+sign*lane,length=radius*PI/2
        for(let j=3;j<length;j+=12)strip(white,radius,.15,.027,0,j/length,Math.min(1,(j+5.1)/length))
      }
    }
    for(const t of [.15,.5,.85]) {
      const post=bendPoint(bend,t,bend.radius+16),head=bendPoint(bend,t,bend.radius+11.8)
      rod(source,0x3a4856,[post.x,0,post.z],[post.x,10.4,post.z],.13,.09)
      rod(source,0x3a4856,[post.x,10.4,post.z],[head.x,11,head.z],.09,.065)
      box(source,m.tube,head.x,10.96,head.z,1.79,.14,.48)
    }
    const chunk=bake(source)
    scene.add(chunk);pieces.push({x:bend.x,z:bend.z,chunk,range:420})
  }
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
