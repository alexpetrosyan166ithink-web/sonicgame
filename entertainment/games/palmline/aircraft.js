import {T,PI,group,put,box,orb,rod,plane,floor,bake,label} from './mesh.js'
import {airBase} from './response.js'

export function aircraft(scene,m) {
 const pad=new T.Group()
 box(pad,0x444d55,airBase.x,.1,airBase.z,16,.2,14)
 plane(pad,label('H','#444d55','#f3e6bd',256,256,'900'),airBase.x,.21,airBase.z,8,8).rotation.x=-PI/2
 const base=bake(pad);scene.add(base)
 const root=group(scene),body=new T.Group()
 const paint=new T.MeshPhysicalMaterial({color:0x202d37,roughness:.3,metalness:.5,clearcoat:.7})
 const glass=new T.MeshPhysicalMaterial({color:0x568092,roughness:.1,metalness:.55,clearcoat:1})
 orb(body,paint,0,0,0,1.02,.89,2.12)
 orb(body,glass,0,.18,-1.17,.88,.62,.88)
 box(body,paint,0,-.29,-1.63,1.67,.18,.55)
 rod(body,paint,[0,.2,1.31],[0,.66,5.4],.39,.11,16)
 box(body,paint,0,1.06,5.17,.15,1.45,.86).rotation.x=-.26
 box(body,paint,0,.56,4.13,2.8,.11,.67)
 for(const side of [-1,1]) {
   for(const z of [-.95,.88])rod(body,0xa0a8ad,[side*.65,-.48,z],[side*1.16,-1.03,z],.064)
   rod(body,0x8b959d,[side*1.16,-1.03,-1.66],[side*1.16,-1.03,1.8],.072)
   plane(body,label('POLICE','#202d37','#f5eed9',512,96,'900'),side*1.025,.03,.5,1.9,.4,side*PI/2)
 }
 rod(body,0x929ea4,[0,.7,0],[0,1.46,0],.12)
 root.add(bake(body))
 const rotor=group(root,0,1.47,0),blades=new T.Group()
 for(let i=0;i<4;i++) {
   const b=box(blades,0x303a41,0,0,2.65,.24,.045,5.3)
   const angle=i*PI/2;b.rotation.y=angle;b.position.set(Math.sin(angle)*2.65,0,Math.cos(angle)*2.65)
 }
 rotor.add(bake(blades))
 const tail=group(root,.19,.8,5.3),small=new T.Group()
 box(small,0x8e999d,0,0,0,.055,1.6,.12);box(small,0x8e999d,0,0,0,.055,.12,1.6)
 tail.add(bake(small))
 const red=put(root,new T.PointLight(0xff1635,0,8),-.97,.18,0),blue=put(root,new T.PointLight(0x2087ff,0,8),.97,.18,0)
 const search=put(scene,new T.SpotLight(0xe4efff,0,240,.22,.66,1.5))
 scene.add(search.target)
 return s=>{
   const h=s.displayAircraft||s.aircraft
   root.position.set(h.x,h.y,h.z);root.rotation.set(0,-h.yaw,0)
   rotor.rotation.y=h.rotor;tail.rotation.x=h.rotor*1.7
   red.intensity=h.active&&s.time%.7<.35?7:0
   blue.intensity=h.active&&s.time%.7>=.35?7:0
   search.position.set(h.x,h.y-.6,h.z)
   search.target.position.set(s.player.x,.3,s.player.z)
   search.intensity=h.active&&h.spotted?1800+11200*m.night.value:0
 }
}
