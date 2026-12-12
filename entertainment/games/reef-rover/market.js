import * as T from './vendor/three.module.min.js';
import {mesh,group,put,box,rod,batch,PI,canvasTexture} from './models.js';
import {human} from './house.js';
import {shelves,storeWalk} from './groceries.js';
import {placeAt} from './city.js';

const colors=['#d95043','#138460','#d98925','#288ace','#7a589e','#ae3957','#1976ac','#d75b8b'];
const packs=[
 [0xf8473e,0xffb612,0x94d832,0xe8496b],[0x6aa330,0xff6644,0xffa60e,0x228355],
 [0xf3bb63,0xad6631,0xe39f46,0xe9ae68],[0x77bdff,0xffea70,0xfdffff,0x67bcdb],
 [0xe44535,0xfdd865,0x43b77e,0xed8942],[0xe98783,0xe85c57,0xffc0a5,0xe58e64],
 [0x5085e5,0xf9c837,0xf7731f,0xc24656],[0xca69ae,0x773c39,0x9076d7,0xe0527a]
];
function sign(g,name,color,x,y,z,w,h){
 const tex=canvasTexture(512,110,(c,width,height)=>{
  c.fillStyle=color;c.fillRect(0,0,width,height);
  c.fillStyle='white';c.font='bold 67px Arial';c.textAlign='center';c.fillText(name,width/2,80,width-26);
 });
 const o=mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z);
 o.rotation.x=-.65;return o;
}
export function supermarket(renderer,s,step){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.1,78);
 scene.background=new T.Color(0x064265);
 scene.add(new T.HemisphereLight(0xfffffc,0xffd3a4,1.9));
 const sun=put(scene,new T.DirectionalLight(0xfff3df,2.1),-4,13,6);
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.1,far:38});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.031;
 const g=new T.Group(),white=0xfbf8eb,wood=0xb47343,navy=0x16354c,ball=new T.IcosahedronGeometry(1,0);
 box(g,navy,0,-.31,0,16,.55,13.5);
 for(let x=-8;x<8;x++)for(let z=-7;z<7;z++)box(g,(x+z)%2?0xd7e4df:0xe8f0e7,x+.5,-.061,z+.5,.993,.12,.993);
 box(g,0x067b83,0,2.19,-7.1,16,4.48,.28);
 for(const x of [-8,8]){
  box(g,0x068692,x,1.26,0,.2,2.64,14);
  for(let i=-3;i<=3;i++){
   box(g,white,x*.98,1.37,i*1.94,.28,2.47,1.86);
   box(g,0x538da1,x*.96,1.37,i*1.94,.12,2.19,1.64);
   for(let j=-1;j<=1;j++)box(g,0x96dcea,x*.95,1.35+j*.66,i*1.94,.054,.085,1.64);
  }
 }
 for(let i=-8;i<=8;i++){
  const x=i*.926;
  box(g,i%2?0xffedca:0xf34b3b,x,3.9,-6.68,.928,.14,1.22).rotation.x=.24;
  box(g,i%2?0xffedca:0xf34b3b,x,3.62,-6.09,.927,.34,.092);
  for(let j=0;j<4;j++)box(g,packs[(j+8+i)%8][j],x,.38+j*.715,-6.64,.746,.63,.56);
 }
 const signs=['Coral Market','Bay Supermarket','Sunrise Foods','Pier Café'].map((name,i)=>sign(scene,name,['#00656d','#3e77b1','#cc571f','#51302b'][i],0,3.35,-5.79,6.11,1.12));
 const handles=[];
 shelves.forEach(({name,x,z},i)=>{
  const shelf=group(g,x,0,z);
  box(shelf,wood,0,.46,0,2.62,.9,1.16);
  for(const side of [-1,1])box(shelf,0xe2a460,1.28*side,.88,0,.08,1.83,1.21);
  for(let level=0;level<2;level++){
   const y=.57+level*.56,offset=.294-level*.414;
   box(shelf,white,0,y,offset,2.62,.077,.74);
   for(let k=0;k<12;k++){
    const x=(k-5.5)*.206,c=packs[i][Math.floor(k/3)];
    if(i<3){
     for(let a=0;a<3;a++)mesh(shelf,ball,c,x,y+.18+.037*Math.sin(k+a),offset+(a-1)*.209).scale.set(.154,.165,i===2?.24:.148);
    }else if(i===6){
     rod(shelf,c,[x,y,offset],[x,y+.42,offset],.092,.084,7);
     box(shelf,white,x,y+.46,offset,.094,.08,.091);
    }else{
     box(shelf,c,x,y+.223,offset,.19,.375,.266);
     box(shelf,white,x,y+.228,offset+.135,.133,.113,.014);
    }
   }
   box(shelf,0x754421,0,y+.061,offset+.373,2.61,.111,.043);
  }
  const plaque=sign(scene,name,colors[i],x,1.87,z-.48,2.84,.67);
  handles.push({plaque,box:new T.Box3(new T.Vector3(x-1.42,.03,z-.76),new T.Vector3(x+1.42,2.09,z+.7))});
 });
 // Checkout runs along the front wall with a wide exit in the middle.
 for(const side of [-1,1]){
  box(g,0x04757c,side*5.02,.55,6.58,5.62,1.12,.76);
  box(g,white,side*5.02,1.16,6.58,5.72,.09,.82);
  box(g,navy,side*3.24,1.5,6.53,.81,.49,.31);
  box(g,0x53c8b6,side*3.24,1.51,6.71,.68,.32,.065);
  put(scene,human(0x087c87,0x442917,side<0?0xd18e57:0x9c6749),side*4.5,.04,7.1).rotation.y=PI;
 }
 box(g,0x06938d,0,.009,6.11,3.25,.01,1.47);
 const floor=put(scene,batch(g));floor.castShadow=floor.receiveShadow=true;
 const player=put(scene,human(0xffaa19,0x513125,0xe39a67));player.scale.setScalar(.85);
 function tick(dt,mx,my){
  const t=s.trip,x=t.shopX,z=t.shopZ;
  storeWalk(t,dt,mx,-my);
  if(player.walk(t.shopX-x,t.shopZ-z,dt,false))step();
  player.position.set(t.shopX,.053,t.shopZ);
  signs.forEach((o,i)=>o.visible=i===['coral','fresh','sun','cafe'].indexOf(placeAt(t)?.id));
  cam.aspect=innerWidth/innerHeight;
  const scale=Math.max(1,1.45/cam.aspect);
  cam.position.set(t.shopX*.42,11.5*scale,10.1*scale+t.shopZ*.48);
  cam.lookAt(t.shopX*.42,.7,t.shopZ*.55);cam.updateProjectionMatrix();renderer.render(scene,cam);
 }
 function pick(x,y){
  const ray=new T.Raycaster();ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);
  return handles.findIndex(h=>ray.ray.intersectsBox(h.box));
 }
 return {tick,pick};
}
