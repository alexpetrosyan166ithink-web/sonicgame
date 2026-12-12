import * as T from './vendor/three.module.min.js';
import {TAU,PI,cos,sin,orb,mesh,canvasTexture,group,put,batch,box,rod,sway,hoop} from './models.js';

const rand=Math.random;
export function wreck(){
 const g=new T.Group(), wood=0x684535,trim=0x975a31,rope=0x47332a;
 for(let i=0;i<10;i++){
  let w=4.8+Math.sqrt(i)*1.32;
  box(g,i%2?wood:0x603c29,0,i*.213,0,w,.201,2.1+i*.107);
  if(i===9||i===5)box(g,trim,0,i*.213,0,w+.04,.127,3.27);
 }
 for(let i=-3;i<=3;i++){
  box(g,0x171d21,i*.97,1.495,1.48,.46,.45,.17);
  box(g,rope,i*.97-.43,1.011,1.432,.12,1.72,.13);
 }
 box(g,wood,-3.06,2.455,0,2.02,.991,2.73);
 for(let i=0;i<4;i++)box(g,0x283131,-3.79+i*.46,2.5,1.391,.267,.47,.15);
 for(let side of [-1,1]){
  for(let i=-8;i<10;i++)box(g,trim,i*.432,2.195,1.526*side,.079,.41,.079);
  box(g,trim,.2,2.4,side*1.526,7.91,.079,.086);
 }
 for(let x of [-2.64,.354,2.735]){
  let h=x===.354?7.81:x>2?5.35:6.45;
  rod(g,wood,[x,2,0],[x-.16,h,0],.125,.064);
  for(let y of [h-.49,h-2.08]){
   rod(g,wood,[x-1.56,y,.09],[x+1.17,y-.03,.09],.054);
   for(let i=0;i<9;i++)if(rand()>.36){
    let l=.21+rand()*.629;
    box(g,0x8f8c6c,x-1.41+i*.288,y-l*.5,.076,.291,l,.042).rotation.z=.07;
   }
  }
  for(let d of [1,-1])rod(g,rope,[x-.16,h-.1,0],[x+d*1.34,2.12,1.42],.022,.019,5);
 }
 rod(g,wood,[3.1,1,0],[6.12,3.021,0],.109,.069);
 rod(g,rope,[2.64,5.35,0],[6.11,3.02,0],.024);
 let o=batch(g);o.material.transparent=true;o.material.opacity=.82;o.rotation.set(.09,-.32,-.204);return o;
}

const rockGeo=new T.IcosahedronGeometry(1,1);
export function arch(){
 const g=new T.Group();
 orb(g,0x023554,0,1.01,-.53,2.36,2.726,.64);
 orb(g,0x016586,0,.956,.1,1.59,2.12,.17);
 orb(g,0x108da1,0,.8,.24,1.29,1.69,.08);
 for(let j=0;j<28;j++){
  let a=j*PI/27;
  let o=mesh(g,rockGeo,[0x126483,0x224d69,0x177591,0x19587c][j%4],2.59*cos(a),3.76*sin(a),rand()*.67);
  o.scale.set(.64+rand()*.64,.66+rand()*.58,1);o.rotation.set(a,rand(),rand());
  if(j%3===0)rod(g,0x80f8f5,[2.3*cos(a),3.343*sin(a),.95],[2*cos(a),2.89*sin(a),.95],.165,.018,5);
 }
 return batch(g);
}

export function rocks(){
 const g=new T.Group();
 for(let i=0;i<19;i++){
  let x=rand()*5-2.5, y=rand()*.31;
  let m=mesh(g,rockGeo,[0x386876,0x366570,0x478388,0x30767e][i%4],x,y,rand()-.5);
  m.scale.set(.4+rand()*.72,.35+rand()*.4,.38+rand()*.53);m.rotation.set(x,0,rand());
 }
 for(let i=0;i<58;i++){
  let x=rand()*5-2.5,z=rand()-.5,h=.28+rand();
  let c=[0x84d451,0x13a585,0x55d596][i%3];
  rod(g,c,[x,.51,z],[x+.28*sin(i),.51+h,z+.03],.063,.004,4);
 }
 return batch(g,sway(new T.MeshPhongMaterial({vertexColors:true}),
 'transformed.x+=0.09*sin(uTime*1.4+position.x+modelMatrix[3].x)*max(position.y-0.74,0.0);'));
}
export function backdrop(scene,site){
 let tex=new T.TextureLoader().load('art/'+site+'.webp');
 tex.wrapS=T.MirroredRepeatWrapping;tex.colorSpace=T.SRGBColorSpace;scene.background=tex;
 return tex;
}

export function shoal(){
 let g=new T.Group();
 for(let i=0;i<21;i++){
  let x=rand()*4.2,y=sin(x*1.2)*.6+rand()*(.43+x*.35),z=rand()*2;
  let l=.125+.141*rand();
  orb(g,0x06447b,x,y,z,l,l*.29,.048);
  rod(g,0x06447b,[x-l*.88,y,z],[x-l*1.5,y,z],.01,l*.36,4);
 }
 return batch(g,new T.MeshBasicMaterial({color:0x096592,transparent:true,opacity:.56}));
}

const puff=canvasTexture(96,96,c=>{
 let gr=c.createRadialGradient(48,48,0,48,48,47);
 for(let [a,k] of [[0,'#ffffff00'],[.68,'#6dedff30'],[.89,'#b1ffffb0'],[.96,'#fff9'],[1,'#fff0']])gr.addColorStop(a,k);
 c.fillStyle=gr;c.fillRect(0,0,96,96);
 c.fillStyle='white';c.beginPath();c.ellipse(29,21,11,5,-.6,0,TAU);c.fill();
});
const motes=canvasTexture(32,32,c=>{
 let gr=c.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'white');gr.addColorStop(.35,'#fff9');gr.addColorStop(1,'#fff0');c.fillStyle=gr;c.fillRect(0,0,32,32);
});
export function particles(g){
 function points(n,size,map,opacity){
  const geo=new T.BufferGeometry(),data=new Float32Array(n*3);
  geo.setAttribute('position',new T.BufferAttribute(data,3));
  const o=new T.Points(geo,new T.PointsMaterial({size,map,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending}));
  g.add(o);o.frustumCulled=false;return o;
 }
 let bubbles=points(31,.179,puff,.92),foam=points(22,.064,puff,1),dust=points(680,.057,motes,.65);
 let seeds=Array.from({length:680},()=>[rand()*40,rand()*19,rand()*11-7]);
 return (t,cam,p,dx,dy)=>{
  for(let o of [dust,bubbles,foam]){
   let a=o.geometry.attributes.position;
   for(let i=0;i<a.count;i++){
    const [x,y,z]=seeds[i];
    if(o===dust){
     a.setXYZ(i,cam.position.x+T.MathUtils.euclideanModulo(x-cam.position.x+sin(t*.27+i)*.39,40)-20,(y+t*.109)%19,z);
    }else{
     let u=(t*.54+i*.193+x)%1;
     a.setXYZ(i,p.x-(p.diving?-.86:1.74)*p.dir-u*(dx*1.28+2.31*p.dir)+.186*sin(i+t*3),p.y+.16-u*dy*1.07+u*u*(y*.146+1.12)+z*.056,z*.046);
    }
   }a.needsUpdate=true;
  }
 };
}
export function toyModels(){
 let toys={};
 for(let k of ['ring','ball','bubbles','star','net'])toys[k]=new T.Group();
 hoop(toys.ring,0xff5620,0,0,0,.81,.079);
 for(let i=0;i<8;i++)orb(toys.ring,0xffda26,.811*cos(i*PI/4),.811*sin(i*PI/4),0,.086);
 for(let i=0;i<6;i++)mesh(toys.ball,new T.SphereGeometry(.41,14,16,i*PI/3,PI/3),[0xff681e,0xfffdcd,0x00c3f9][i%3]);
 for(let i=0;i<10;i++)put(toys.bubbles,new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,depthWrite:false})),sin(i*1.74)*.49,i*.17-.79,cos(i)*.32).scale.setScalar(.27+i*.04);
 for(let i=0;i<5;i++)rod(toys.star,0xffb519,[0,0,0],[.58*sin(i*TAU/5),.58*cos(i*TAU/5),0],.225,.02);
 hoop(toys.net,0xffcc42,0,0,0,.81,.055);
 mesh(toys.net,new T.SphereGeometry(.8,14,12),new T.MeshBasicMaterial({color:0xfffed6,wireframe:true,transparent:true,opacity:.68}));
 return toys;
}
