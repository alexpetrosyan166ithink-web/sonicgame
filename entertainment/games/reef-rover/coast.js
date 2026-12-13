import * as T from './vendor/three.module.min.js';
import {put,mesh,box,orb,rod,group,batch,sin,cos,PI} from './models.js';
import {realisticBatch} from './visuals.js';


function gull(scene){
 const bird=group(scene),body=new T.Group();
 const white=0xfffcf0,grey=0xa3b2c4,black=0x213447;
 orb(body,white,0,0,0,.44,.133,.14);
 orb(body,white,.31,.087,0,.162,.147,.129);
 rod(body,0xffa327,[.43,.082,0],[.636,.053,0],.054,.013,8);
 for(const sign of [-1,1]){
  orb(body,black,.362,.127,.107*sign,.025);
  orb(body,white,-.425,.033,sign*.073,.249,.031,.088).rotation.y=.19*sign;
 }
 bird.add(batch(body));
 const wings=[-1,1].map(sign=>{
  const shoulder=group(bird,0,.046,sign*.09),wrist=group(shoulder,.08,.015,sign*.48);
  const inner=new T.Group(),outer=new T.Group();
  orb(inner,grey,.045,0,sign*.241,.197,.057,.334).rotation.y=sign*.16;
  for(let i=0;i<6;i++){
   orb(inner,white,-.09+i*.014,-.012,sign*(.07+i*.08),.152,.029,.081).rotation.y=sign*.32;
   const feather=orb(outer,i>3?black:i===3?0x475465:grey,
    -.13+i*.035,-.024,sign*(.095+i*.061),.079,.028,.218+i*.019);
   feather.rotation.y=sign*(-.84+i*.099);
  }
  shoulder.add(batch(inner));wrist.add(batch(outer));
  return {sign,shoulder,wrist};
 });
 bird.traverse(o=>{if(o.isMesh)o.castShadow=true});
 return {bird,wings};
}
function houseRoads(scene){
 const root=group(scene),g=new T.Group();
 const grass=new T.MeshLambertMaterial({color:0x8aaf69});
 grass.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 groundPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngroundPoint=position;');
  s.fragmentShader='varying vec3 groundPoint;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat n=fract(sin(dot(floor(groundPoint.xz*90.),vec2(37.1,91.7)))*43321.);diffuseColor.rgb*=.92+.16*n;');
 };
 mesh(root,new T.PlaneGeometry(200,180),grass,0,-.21,0).rotation.x=-PI/2;
 const asphalt=0x4c5965,sidewalk=0xcfc9b9;
 // The driveway joins the road along the entrance and the Garden Road loop.
 for(const [x,z,w,l] of [[-4,10,64,8],[23,-1,8,82],[-32,1,8,26]]){
  box(g,sidewalk,x,-.115,z,w+2.2,.15,l+2.2);
  box(g,asphalt,x,-.025,z,w,.13,l);
 }
 for(let x=-35;x<27;x+=3.5){
  if(Math.abs(x+32)<5||Math.abs(x-23)<5)continue;
  box(g,0xf7df93,x,.047,10,1.9,.018,.095);
  for(const z of [6.23,13.77])box(g,0xe6e5d9,x,.048,z,3.52,.02,.08);
 }
 for(let z=-40;z<39;z+=3.5){
  if(Math.abs(z-10)<6)continue;
  box(g,0xf6db91,23,.05,z,.1,.02,1.9);
  for(const x of [19.23,26.77])box(g,0xe6e5d9,x,.05,z,.08,.02,3.52);
 }
 // The former waterside dock is now a solid patio beside the entrance road.
 box(g,0xdac8aa,13,-.12,.3,8,.22,9.3);
 for(let i=0;i<8;i++)for(let j=0;j<9;j++)box(g,0xb5a990,9.7+i,.002,-3.7+j,.02,.012,.99);
 for(let z=-24;z<30;z+=13){
  const x=29.5;
  rod(g,0x546679,[x,0,z],[x,5.7,z],.08);
  rod(g,0x546679,[x,5.7,z],[x-2.4,5.7,z],.06);
  box(g,0xf7eed3,x-2.4,5.63,z,.77,.15,.28);
 }
 const surface=put(root,realisticBatch(g));
 return (_day,ground)=>{root.position.y=ground};
}
export function coast(scene){
 const setDay=houseRoads(scene);
 const birds=Array.from({length:4},()=>gull(scene));
 // Wide, banked circuits over the water, with long glides between wing beats.
 return (t,day,ground=0)=>{
  setDay(day,ground);
  birds.forEach(({bird,wings},i)=>{
   bird.visible=day>.22;
   if(!bird.visible)return;
   const angle=t*(.247+.014*i)+[.22,.52,2.73,4.1][i];
   const radius=i<2?9.4:13.5;
   const x=5.7+radius*cos(angle),z=3+9.6*sin(angle);
   bird.position.set(x,4.35+.57*i+.36*sin(angle*3),z);
   bird.rotation.set(-.25+.13*cos(angle),-Math.atan2(9.6*cos(angle),-radius*sin(angle)),.06*sin(t*2+i),'YXZ');
   const phase=t*6.92+1.8*i,flap=Math.pow(Math.max(0,sin(t*1.25+i)),.56);
   for(const {sign,shoulder,wrist} of wings){
    shoulder.rotation.x=-sign*(.2+.57*sin(phase)*flap);
    wrist.rotation.x=sign*(.22-.36*sin(phase-1.04)*flap);
   }
  });
 };
}

// Fine directional grain on wooden surfaces and a subtle weave in the rugs.
export function houseFinish(){
 const material=new T.MeshPhongMaterial({vertexColors:true,shininess:12,specular:0x15110d});
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPoint=position;');
  shader.fragmentShader='varying vec3 localPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 loc=localPoint;
   vec3 base=diffuseColor.rgb;
   float fibers=sin(loc.z*95.+loc.y*124.+4.*sin(loc.x*1.2)+.8*sin(loc.x*7.+loc.z*25.));
   float speck=fract(sin(dot(floor(loc*86.),vec3(27.13,9.164,72.33)))*4465.);
   if(base.r>base.g*1.48&&base.g>base.b*1.46){
    diffuseColor.rgb*=.97+.06*fibers+.085*(speck-.5)+.043*sin(36.*loc.z+loc.x*.88);
   }else diffuseColor.rgb*=.99+.061*(speck-.5);
  `);
 };
 return material;
}
