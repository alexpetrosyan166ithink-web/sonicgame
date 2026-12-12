import * as T from './vendor/three.module.min.js';
import {batch,group,mesh,rod,sway,PI,TAU,sin,cos} from './models.js';

// Small meshes are assembled once, batched and shared by the moving reef.
const pebble=new T.IcosahedronGeometry(1,0),slab=new T.IcosahedronGeometry(1,2);
const bud=new T.SphereGeometry(1,8,5);
function stone(g,color,x,y,z,w,h,d,geo=pebble){
 const o=mesh(g,geo,color,x,y,z);
 o.scale.set(w,h,d);return o;
}
function sponges(g,x,y,z,c){
 const patch=group(g,x,y,z);
 for(let i=0;i<6;i++){
  const a=i*2.4,r=i?.29:0,h=i?.69+.28*sin(a):1.23;
  const tube=group(patch,r*cos(a),0,r*sin(a));
  tube.rotation.set(.22*sin(a),0,-.22*cos(a));
  rod(tube,c,[0,0,0],[0,h,0],.12,.153,9);
  rod(tube,0xffc762,[0,h-.063,0],[0,h+.015,0],.157,.17,9);
  rod(tube,0x77204b,[0,h+.015,0],[0,h+.019,0],.12,.122,9);
 }
}
function fan(g,x,y,z,a,color,size){
 const b=group(g,x,y,z);
 b.rotation.y=a;b.scale.setScalar(size);
 // Gorgonians branch in a flat plane facing the current.
 for(let j=-4;j<=4;j++){
  let prev=[0,0,0];
  for(let k=1;k<=4;k++){
   const f=k/4,pt=[j*.29*f,f*(1.74-.045*j*j),.12*sin(j*5+k*.74)];
   rod(b,color,prev,pt,.061/f**.18,.046,5);
   if(k>1)for(const s of [-1,1]){
    const tip=[pt[0]+s*.124,pt[1]+.24+.06*sin(j*k),pt[2]+.064];
    rod(b,k===4?0xffb981:color,pt,tip,.04,.015,4);
   }
   prev=pt;
  }
 }
}
function garden(i){
 const g=new T.Group();
 for(let j=0;j<16;j++){
  const a=j*2.4,r=.36+j*.071;
  stone(g,[0xa59b75,0x529b87,0xc4b88b,0x428585][j%4],r*sin(a),.01,r*cos(a),.16+.1*sin(j),.17,.23);
 }
 if(!i){
  // Twisted fronds with a curved midrib and undulating edges.
  for(let j=0;j<18;j++){
   const a=j*2.4,base=.21+.62*(j/18),h=1.04+2.41*(1-j/18);
   const geo=new T.PlaneGeometry(1,1,2,10),attr=geo.attributes.position;
   for(let k=0;k<attr.count;k++){
    const f=.5+attr.getY(k),w=attr.getX(k)*(.06+.29*sin(f*PI)**.73);
    const bend=base+f*f*.53+.16*sin(f*7+a)-.16*Math.abs(w);
    attr.setXYZ(k,w*cos(a+f*2)+bend*sin(a),f*h-.11,w*sin(a+f*2)+bend*cos(a));
   }
   geo.computeVertexNormals();
   mesh(g,geo,[0x0b9b7e,0x49b944,0x89c844,0x18ad70][j%4]);
  }
 }else if(i===1){
  sponges(g,-.29,0,.17,0xf66a24);
  sponges(g,.54,-.09,-.24,0xa24bd6);
  for(let j=0;j<22;j++){
   const a=j*2.4;
   rod(g,0xff89ce,[.6,.02,.53],[.6+.31*sin(a),.52+.17*sin(j),.53+.31*cos(a)],.049,.033,5);
  }
 }else if(i===2){
  for(let j=0;j<2;j++){
   const star=group(g,j?.69:-.47,.16,j?.46:-.16);
   star.scale.setScalar(j?.71:1);star.rotation.y=j;
   for(let k=0;k<5;k++){
    const a=k*TAU/5,dx=cos(a),dz=sin(a);
    rod(star,j?0xff8549:0xf34930,[0,0,0],[dx*.69,-.024,dz*.69],.21,.033,6);
    for(let n=1;n<=4;n++)stone(star,0xffdc8e,dx*n*.124,.22-n*.039,dz*n*.124,.044,.036,.044);
   }
  }
  // Scallop shell with ridges on both halves and a pearl in the gap.
  for(const angle of [-.12,-.99]){
   const shell=group(g,.46,.13,-.98);shell.rotation.x=angle;
   for(let j=-5;j<=5;j++){
    const a=j*.159;
    stone(shell,j%2?0xffb99c:0xffefdb,sin(a)*.32,.03,cos(a)*.32,.08,.071,.36,bud).rotation.y=a;
   }
  }
  stone(g,0xfff9f2,.46,.319,-.56,.13,.13,.13,bud);
 }else{
  for(let k=0;k<10;k++){
   const a=k*2.4;
   stone(g,k%2?0x33536c:0x52758c,.45*sin(a),.24,.45*cos(a),.323,.39,.29);
  }
  rod(g,0x3e5265,[0,0,0],[0,.92,0],.53,.29,8);
  rod(g,0x6debd6,[0,.91,0],[0,.952,0],.31,.24,8);
  rod(g,0x13334e,[0,.952,0],[0,.957,0],.19,.19,8);
 }
 return batch(g,sway(new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:13}),
  i?'':'transformed.x+=0.093*position.y*sin(uTime+position.y*1.7+modelMatrix[3].x);'));
}
export const gardenModels=()=>[0,1,2,3].map(garden);

const colors={
 A:[0x245776,0x2e8286,0x46a085,0xf44971],C:[0x574478,0x5458a5,0x24a594,0xff8344],
 P:[0x234d67,0x287676,0x83ac62,0xff5a82],I:[0x425379,0x337990,0x5cb5af,0xeb56a1],
 R:[0x593e63,0x995858,0xe78a52,0xf5356a],sapphire:[0x102c73,0x1c5ebb,0x2ccadd,0xec57e3]
};
export function mountain(zone,sapphire=false){
 const [base,face,top,blossom]=colors[sapphire?'sapphire':zone],parts=[];
 const terraces=zone==='P',twin=zone==='C',spire=zone==='I',ridge=zone==='R';
 const material=sway(new T.MeshPhongMaterial({vertexColors:true,shininess:7,flatShading:true}));
 function ledge(x,z,y,r,h,d,seed,cap){
  const g=new T.Group();
  stone(g,base,x,y-h*.49,z,r,h*.74,d,slab);
  // Broken basalt stacked in shelves. A different footprint for each
  // shelf lets the pilot swim past a ledge and over the summit.
  for(let j=0;j<22;j++){
   const a=j*TAU/22,k=sin(j*7+seed*1.39),l=cos(j*4+seed);
   const dx=x+r*(.71+.09*l)*cos(a),dz=z+d*(.71+.09*l)*sin(a);
   const o=stone(g,j%3?face:base,dx,y-h*.52+k*.18,dz,r*(.32+.08*k),h*(.6+.092*l),d*.29,slab);
   o.rotation.y=-a;
   stone(g,top,dx,y+k*.13,dz,r*.318,.21,d*.32,pebble);
   if(j%5===1){
    const sx=x+r*cos(a),sz=z+d*sin(a),size=.36+.22*(1+k);
    for(let m=0;m<3;m++){
     const w=size*(1-m*.16),py=y-.66+m*.264;
     stone(g,0xffdf9a,sx,py,sz,w,.137,w*.8,bud);
     stone(g,m%2?blossom:0xff8a42,sx,py+.046,sz,w*.94,.124,w*.754,bud);
    }
   }
  }
  if(cap){
   fan(g,x,y,z,seed,blossom,.84);
   sponges(g,x+.42,y,z+.32,0xff672f);
  }else{
   fan(g,x+r*.83,y,z,PI/2,blossom,.69);
   fan(g,x,y,z-d*.81,0,blossom,.77);
   sponges(g,x-r*.89,y,z,0xf25c33);
   sponges(g,x,y,z+d*.84,0xa337a5);
  }
  if(sapphire){
   for(let j=-2;j<=2;j++){
    const gem=group(g,x-.38,y-.07,z+.2);
    gem.rotation.z=.25*j;
    const h=.94-.18*Math.abs(j);
    rod(g,0x2a75ff,[0,0,0],[0,h,0],.136,.1,5);
    rod(g,0x86ffff,[0,h,0],[0,h+.32,0],.1,.01,5);
   }
  }
  parts.push(batch(g,material));
 }
 ledge(0,0,2.15,4.05,2.45,3.54,1);
 ledge(.16,.05,4.14,spire?2.3:3.25,2.24,ridge?1.69:2.52,3);
 if(twin||ridge){
  for(const side of [-1,1])ledge(side*1.69,side*.28,side<0?6.57:7.79,1.21,side<0?2.9:3.91,1.31,5+side,true);
 }else{
  ledge(-.51,.03,6.13,terraces?2.33:spire?1.39:1.93,2.46,1.89,4);
  ledge(terraces?-1.08:-.41,.12,terraces?7.06:7.97,spire?.79:1.21,terraces?1.41:2.03,1.06,7,true);
 }
 return parts;
}
