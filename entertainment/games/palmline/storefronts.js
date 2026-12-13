import {T,PI,put,group,box,rod,orb,plane,floor,tile,shade,bake,label,lamp,mesh} from './mesh.js'
import {buildCar,wheel} from './bodywork.js'

export function storefronts(scene,m,plan) {
  const animated=[]
  for(const b of plan.businesses) {
    const g=new T.Group(),room=group(g,b.x,.15,b.z),front=b.d/2,half=b.w/2
    const accent={bank:0xcba85a,arms:0xed835c,barber:0x44bcb6,market:0x89c662,dealer:0x729fca}[b.id]
    tile(floor(room,m.cement,0,.008,0,b.w,b.d),b.w/2,b.d/2,0xffecda)
    box(room,0xd9d2bd,0,3.62,0,b.w,.16,b.d)
    for(let z=-front+2;z<front;z+=3.2)box(room,0xece3d0,0,3.5,z,b.w,.18,.19)
    for(let x=-half+2;x<half;x+=3.2)box(room,0xece3d0,x,3.5,0,.19,.18,b.d)
    for(let z=-front+.5;z<front;z+=1.6)floor(room,0xbeb3a2,0,.014,z,b.w,.009)
    for(let x=-half+.5;x<half;x+=1.6)floor(room,0xbeb3a2,x,.015,0,.009,b.d)
    box(room,0xd7cabb,0,1.85,-front,b.w,3.7,.23)
    tile(box(room,m.wood,0,.48,-front+.15,b.w,.91,.15),3,1,0x897d67)
    for(const k of [-1,1]) {
      tile(box(room,m.stucco,k*half,1.85,0,.23,3.7,b.d),2,4,0xf1e3d1)
      box(room,0x20343e,k*(half/2+.6),1.8,front,half-1.2,3.6,.17)
      plane(room,m.shop3,k*(half/2+.6),1.7,front+.1,half-1.45,2.86)
      box(room,0xdbcbb5,k*(half-.15),1.8,front,.38,3.6,.43)
      box(room,0x192b39,k*1.26,1.8,front,.12,3.6,.17)
      box(room,accent,k*(half/2+.6),.23,front+.13,half-1.2,.19,.19)
      for(let i=0;i<3;i++)box(room,lamp(0xffedcb),k*(half-2),3.47,-front+3+i*5,2.7,.06,.48)
      shade(room,k*(half-1),.025,0,3,b.d)
      rod(room,0xb99362,[k*(half-1.2),.01,-front+1.2],[k*(half-1.2),.63,-front+1.2],.33,.46,20)
      for(let i=0;i<7;i++) {
        const a=i*2.4
        rod(room,0x427055,[k*(half-1.2),.62,-front+1.2],[k*(half-1.2)+Math.sin(a)*.55,1.5+Math.cos(a)*.42,-front+1.2+Math.cos(a)*.54],.12,.014)
      }
    }
    const title=label(b.name.toUpperCase(),'#162d37','#ffe6ad',1024,128,'900')
    plane(room,title,0,4.02,front+.23,b.w-.66,1)
    box(room,accent,0,3.48,front+.43,b.w,.09,.13)
    box(room,0x25404c,2.4,.59,-2.4,6,1.17,.65)
    tile(box(room,m.wood,2.4,.66,-2.02,5.81,.94,.02),2,1,0x56766d)
    box(room,accent,2.4,1.2,-2.4,6.16,.11,.92)
    box(room,0x1c262d,3.9,1.37,-2.36,.44,.25,.39)
    box(room,lamp(0xa6ebdd),3.9,1.51,-2.37,.35,.22,.1).rotation.x=-.2
    const special=new T.Group()
    if(b.id==='bank') {
      box(room,0x293b48,-5.5,.79,3.9,.84,1.58,.72)
      box(room,0x9eb4bd,-5.5,1.35,4.29,.7,.54,.08)
      plane(room,label('BANK ATM','#173744','#8df0d5',256,128,'bold'),-5.5,1.4,4.34,.58,.29)
      box(room,0x101820,-5.5,.91,4.31,.36,.045,.04)
      box(room,0xc6ccca,-5.5,1.04,4.32,.36,.06,.17)
      plane(room,label('DEPOSIT  /  WITHDRAW','#213b4a','#f5dfad',512,96),-5.5,1.9,3.94,2.28,.45)
      for(const k of [-1,1])for(let j=0;j<3;j++) {
        const x=k*1.1,z=1.2+j*1.72
        rod(room,0xa59366,[x,.02,z],[x,.97,z],.055)
        rod(room,0xa59366,[x,.02,z],[x,.1,z],.24,.24,18)
        orb(room,0xd5ba83,x,1,z,.075)
        if(j<2)rod(room,0x493d39,[x,.91,z],[x,.91,z+1.72],.034)
      }
      for(let j=0;j<3;j++){
        box(room,0x27464d,-half+1.03,.48,1+j*1.28,1.2,.29,1.18)
        box(room,0x365a60,-half+.51,.9,1+j*1.28,.18,.9,1.19)
        rod(room,0x5f6666,[-half+1.03,.08,1+j*1.28],[-half+1.03,.38,1+j*1.28],.045)
      }
      plane(room,label('MEMBER SERVICES','#173139','#d9c9a4',512,128),half-.16,2.27,2,4.3,1.08,-PI/2)
      for(let j=0;j<4;j++)tile(box(room,m.linen,2.2+j*.28,1.29,-2.2,.21,.045,.36),1,1,0x88c8bb)
      floor(room,m.rug,0,.026,3,4.8,5)
      const emblem=label('UNION BAY','#17333b','#eacb81',512,128,'bold')
      plane(room,emblem,2.4,2.63,-front+.14,6.7,1.3)
      const metal=new T.MeshStandardMaterial({color:0x9da6ad,metalness:.79,roughness:.31})
      mesh(room,new T.TorusGeometry(1.55,.16,12,48),metal,-3.4,1.7,-front+.38)
      rod(room,metal,[-3.4,1.7,-front+.34],[-3.4,1.7,-front+.54],1.39,1.39,40)
      mesh(room,new T.TorusGeometry(.48,.045,8,28),0x474b51,-3.4,1.7,-front+.7)
      for(let i=0;i<5;i++) {
        const a=i*2*PI/5
        rod(room,0x565b61,[-3.4,1.7,-front+.69],[-3.4+Math.sin(a)*.49,1.7+Math.cos(a)*.49,-front+.69],.029)
      }
      plane(room,label('VAULT CASH  •  $2,400','#142c2c','#b5efb1',512,96),2.4,1.71,-2.75,3.7,.55)
      for(let i=0;i<18;i++) {
        box(special,0x6c936b,b.x+.5+(i%6)*.51,1.48+Math.floor(i/6)*.071,b.z-2.36,.44,.066,.24)
        box(special,0xf6eccb,b.x+.5+(i%6)*.51,1.518+Math.floor(i/6)*.071,b.z-2.36,.075,.012,.25)
      }
    } else if(b.id==='arms') {
      for(const k of [-1,1]) {
        box(room,0x21333e,k*(half-1.85),1.85,-front+.18,4.7,2.6,.16)
        for(let i=0;i<5;i++) {
          const x=k*(half-1.85)+(i-2)*.71,y=1.56+(i%2)*.51
          box(room,0x79848d,x,y,-front+.31,.52,.095,.12)
          box(room,0x2d343c,x-.16,y-.14,-front+.32,.11,.25,.13).rotation.z=-.2
        }
      }
      plane(room,label('PISTOLS   •   AMMO   •   ARMOR','#263941','#ffbf94',768,96),0,2.9,-front+.27,b.w-2,.65)
      for(let k=0;k<3;k++)box(room,0x6a775d,-half+1.3,1+k*.36,-1.5,1.1,.31,.61)
    } else if(b.id==='barber') {
      for(const x of [-5,0,5]) {
        tile(box(room,m.wood,x,.95,-front+1.4,3.35,.19,1.6),1,1,0x80614c)
        for(let j=0;j<4;j++)rod(room,[0x429993,0xf4dcc1,0x395077,0x7d2a3c][j],[x-1+j*.32,1.05,-front+1.4],[x-1+j*.32,1.3+(j%2)*.11,-front+1.4],.064,.055)
        box(room,0xbfa47b,x,2,-front+.18,3.35,2.62,.14)
        plane(room,new T.MeshStandardMaterial({color:0x9ebdc4,metalness:.81,roughness:.14}),x,2,-front+.26,3.08,2.37)
        for(const k of [-1,1])rod(room,lamp(0xffedc6),[x+k*1.49,.93,-front+.3],[x+k*1.49,3.08,-front+.3],.045)
        rod(room,0x8f9ca3,[x,0,-front+3.7],[x,.52,-front+3.7],.35,.13,24)
        box(room,0x143e42,x,.69,-front+3.7,1.18,.4,1.2)
        box(room,0x206269,x,1.16,-front+3.23,1.18,.89,.24)
        for(const k of [-1,1])box(room,0x393e47,x+k*.69,.98,-front+3.7,.16,.17,1.1)
      }
      for(let j=0;j<12;j++)box(room,j%2?0xd34e51:0xf8e3ce,half+.25,1.3+j*.105,front,.24,.11,.24)
    } else if(b.id==='dealer') {
      rod(room,0x3d4c54,[-4.6,0,-2],[-4.6,.12,-2],3.04,3.04,64)
      const display=group(room,-4.6,.14,-2),car=buildCar(8)
      display.add(car.body.clone())
      for(const side of [-1,1])for(const end of [-1,1]){
        const tire=put(display,wheel.clone(),side*.928,.36,end*1.43)
        tire.scale.x=side
      }
      plane(room,label('COASTLINE MOTORS','#18364a','#e1efff',768,128,'900'),0,2.88,-front+.23,b.w-2,1.1)
      plane(room,label('BUY HERE  •  COLLECT OUTSIDE','#18364a','#d5bb81',768,96),0,2.05,-front+.24,b.w-3,.65)
    } else {
      for(const k of [-1,1])for(let row=0;row<3;row++) {
        const x=k*(half-1.6),z=-front+2+row*3.5
        for(let shelf=0;shelf<4;shelf++) {
          box(room,0xc7c6ad,x,.35+shelf*.56,z,2.1,.075,2.65)
          for(let j=0;j<5;j++)box(room,[0xda6651,0xdec950,0x67a082,0x687eaf][j%4],x-.75+j*.36,.58+shelf*.56,z,.25,.36,.36)
        }
      }
      plane(room,label('COLD DRINKS   •   FOOD   •   FIRST AID','#214c36','#d2e9aa',768,96),0,2.86,-front+.25,b.w-1,.72)
    }
    scene.add(bake(g))
    const cash=bake(special)
    scene.add(cash)
    const leaf=new T.Group()
    box(leaf,0x253e48,1.14,1.74,0,2.28,3.48,.1)
    plane(leaf,new T.MeshStandardMaterial({color:0x426e77,transparent:true,opacity:.3,roughness:.15,metalness:.4}),1.14,1.85,.06,2.07,2.91)
    rod(leaf,0xddd7ad,[1.94,1.19,.14],[1.94,1.81,.14],.029)
    const entry=put(scene,bake(leaf),b.x-1.14,.16,b.z+front+.02)
    const light=put(scene,new T.PointLight(0xffd9ab,0,Math.max(b.w,b.d)),b.x,3.15,b.z+1)
    animated.push({b,entry,cash,light})
  }
  return s=>{
    for(const {b,entry,cash,light} of animated) {
      entry.rotation.y=b.door.open?-PI*.49:0
      cash.visible=!s.robbed.has(b.id)
      light.intensity=Math.hypot(s.player.x-b.x,s.player.z-b.z)<24?5.4:0
    }
  }
}
