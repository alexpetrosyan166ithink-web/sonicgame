import * as T from './vendor/three.module.min.js';
import {box,rod,mesh,put,group,canvasTexture,batch,PI,TAU,sin,cos} from './models.js';
import {streets,point,busStops,junctions,destinations,routePoint,signal,clamp,upcoming,hazards} from './city.js';
import {driver,driveNPC} from './drivers.js';
import {sweptClear} from './vehicle.js';
import {realisticBatch} from './visuals.js';

const white=0xfff6de,navy=0x123449,metal=0x435664,glass=0x266788,slate=0x525f6b,red=0xdc3632;
const leaf=new T.IcosahedronGeometry(1,1);
function build(parent,g){
 return put(parent,realisticBatch(g));
}
function sign(parent,text,x,y,z,width,height,color='#064b5d',yaw=0){
 const map=canvasTexture(512,128,(c,w,h)=>{
  c.fillStyle=color;c.fillRect(0,0,w,h);c.strokeStyle='#ffffffb0';c.lineWidth=5;c.strokeRect(5,5,w-10,h-10);
  c.fillStyle='#fff';c.textAlign='center';c.font='900 74px Arial';c.fillText(text,w/2,91,w-35);
 });
 const label=mesh(parent,new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}),x,y,z);
 label.rotation.y=yaw;return label;
}
function tree(g,x,z,size=1){
 rod(g,0x795331,[x,0,z],[x,2.45*size,z],.16,.1,7);
 for(let i=0;i<3;i++)for(let j=0;j<4;j++){
  const a=j*1.57+i*.7;
  mesh(g,leaf,[0x3a6540,0x507a43,0x6c8b4e][i],x+size*.7*cos(a),size*(2.4+.7*i+.17*sin(j*7)),z+size*.7*sin(a)).scale.set(size*(1.07-i*.12),size*.95,size*(1.03-i*.12));
 }
}
function roadFrame(scene,road,d,side=0,reverse=false){
 const p=point(road,d,side),root=group(scene,p.x,p.y||0,p.z);
 root.rotation.y=p.yaw+(reverse?PI:0);return root;
}
function tower(scene,x,z,n){
 const g=new T.Group(),tall=n%8+3;
 const paint=[0xe09571,0xe9bc6b,0x6bb5b7,0xc4d9dd,0x678491][n%5];
 box(g,paint,0,tall*1.58,0,14,tall*3.16,13);
 for(let i=0;i<tall;i++){
  const h=i*3.16+1.63;
  for(const k of [-1,1]){
   box(g,glass,0,h,k*6.51,13,1.82,.14);
   box(g,glass,k*7.01,h,0,.14,1.82,12.42);
  }
  box(g,white,0,h+1.36,0,14.3,.23,13.32);
 }
 for(let j=-2;j<=2;j++)for(const k of [-1,1]){
  box(g,paint,j*2.36,tall*1.58,k*6.63,.24,tall*3.16,.12);
  box(g,paint,k*7.16,tall*1.58,j*2.36,.14,tall*3.16,.24);
 }
 box(g,slate,2,tall*3.16+.71,1,6,1.42,4);
 const m=build(scene,g);m.position.set(x,0,z);
}
function building(scene,place){
 const {road,d,name,kind}=place;
 const root=roadFrame(scene,road,d,-14.6);
 root.rotation.y+=PI/2;
 const g=new T.Group(),shop=kind==='market'||kind==='cafe';
 const paint={hospital:0x69bad0,fire:0xd44036,police:0x275989,train:0x0f7d7d,garage:0x444e6b,market:place.id==='fresh'?0x2877c6:0xee7840,cafe:0xab5832,school:0xf0aa45}[kind]||0xe1bd92;
 const floors=kind==='hospital'?5:shop||kind==='garage'||kind==='train'?1:2;
 box(g,0xc7bcaa,0,.012,0,19,.09,14.24);
 if(kind==='park'||kind==='view'){
  box(g,0x6ca843,0,.14,0,19,.25,13.2);
  rod(g,white,[0,.24,0],[0,.72,0],3.1,3.15,24);
  rod(g,0x22bceb,[0,.73,0],[0,.76,0],2.93,2.93,24);
  rod(g,white,[0,.75,0],[0,2.1,0],.61,.32);
  rod(g,white,[0,2,0],[0,2.27,0],1.3,1.5,20);
  for(let i=0;i<12;i++){
   const a=i*PI/6;
   rod(g,0x65e3f7,[cos(a)*1.4,2.23,sin(a)*1.4],[cos(a)*1.79,.71,sin(a)*1.79],.05,.11,5);
  }
  sign(root,name,0,1.04,5.27,5,1.1);
  for(const k of [-1,1]){
   tree(g,k*6.5,-3,1.26);tree(g,k*7.4,3);
   for(let j=0;j<3;j++)box(g,0xa86133,k*4.7,.61+.27*j,3-.12*j,2.6,.15,.38);
  }
 }else{
  const h=floors*3.15+2;
  box(g,paint,0,h/2,0,15,h,10.2);
  box(g,white,0,h,0,15.35,.34,10.67);
  box(g,navy,0,.39,5.12,14.83,.78,.26);
  for(let j=0;j<floors;j++){
   const y=j?4.24+j*3.15:1.86;
   for(let i=-3;i<=3;i++){
    const door=!j&&i===0;
    box(g,white,i*2.04,y,5.16,2.01,door?3.69:2.29,.19);
    box(g,door?navy:glass,i*2.04,y,5.27,1.85,door?3.56:2.13,.065);
    box(g,0x70b8ce,i*2.04,y+.36,5.32,1.78,1.13,.025);
    box(g,white,i*2.04,y,5.35,.056,door?3.53:2.19,.04);
   }
   for(const k of [-1,1])for(let i=-1;i<=1;i++)box(g,glass,k*7.52,y,i*2.92,.07,1.88,2.08);
  }
  box(g,navy,0,4.24,5.4,15.53,1.51,.58);
  sign(root,name.toUpperCase(),0,4.23,5.71,11,1.33,kind==='fire'?'#a72625':'#074360');
  for(let i=-10;i<=10;i++){
   const color=shop&&i%2?white:paint;
   box(g,color,i*.715,3.31,5.87,.719,.133,1.47).rotation.x=.19;
   box(g,color,i*.715,3,6.59,.718,.39,.072);
  }
  for(let k of [-1,1]){
   tree(g,8.22*k,4.23,.76);
   if(shop)for(let j=0;j<4;j++){
    const x=k*(2.4+1.22*j);
    box(g,0x9b5d30,x,.49,5.99,1.15,.95,.84);
    for(let m=-1;m<=1;m++)mesh(g,leaf,[0xffab19,0xf65a31,0x83c84a,0xffd23a][j],x+m*.342,1.07,6).scale.setScalar(.235);
   }
  }
  if(kind==='hospital'){
   box(g,white,0,h+1.24,0,4.5,3.47,.61);
   for(const k of [0,1])box(g,0x159785,0,h+1.24,.36,k?.77:2.76,k?2.76:.77,.15);
  }
  if(kind==='hall'){
   for(let j=-2;j<=2;j++)rod(g,white,[j*3,.03,6.21],[j*3,6.83,6.21],.31,.27);
   box(g,white,0,7.04,6.21,15,.57,1.64);
  }
  if(kind==='fire'||kind==='garage')for(const k of [-1,1])for(let j=0;j<9;j++)box(g,j%2?0xb8c8c9:0xeaedda,k*4.42,.2+j*.36,5.47,5.51,.344,.096);
 }
 build(root,g);
}
function highlands(scene){
 // Adjacent strips share the same edge heights, including on steep slopes.
 for(let start=200;start<1360;start+=80){
  const g=new T.Group(),stop=Math.min(1360,start+80);
  for(let d=start;d<stop;d+=2){
   const a=point('harbor',d),b=point('harbor',d+2),p=point('harbor',d+1);
   function strip(side,width,y,height,color){
    const geom=new T.BoxGeometry(2.01,height,width),attr=geom.attributes.position;
    for(let i=0;i<attr.count;i++){
     const tip=attr.getX(i)>0?a:b;
     attr.setY(i,attr.getY(i)+(tip.y||0)+y);attr.setZ(i,attr.getZ(i)+tip.z-side);
    }
    geom.computeVertexNormals();mesh(g,geom,color,p.x,0,0);
   }
   strip(0,11,-.26,.6,0x57626a);
   if(d%4===0)strip(0,.14,.057,.012,0xffc43a);
   for(const k of [-1,1]){
    strip(k*4.79,.107,.058,.013,white);
    strip(k*5.35,.26,.39,.75,0x959fa7);
    strip(k*5.35,.22,.85,.13,white);
    if(d%16===0)box(g,metal,p.x,p.y*.5-1,p.z+k*4.22,1.52,p.y+2,1.14);
    if(d%12===0){
     const seed=d*.57+k*3,h=10+18*(1+sin(seed*.17));
     mesh(g,leaf,k>0?0x678585:0x73897c,p.x,0,p.z+k*(27+9*cos(seed))).scale.set(17,h,13.1);
     mesh(g,leaf,0x4d9b66,p.x,h*.7,p.z+k*(27+9*cos(seed))).scale.set(11,h*.42,9.1);
    }
   }
   if(d%104===0){
    for(const k of [-1,1])box(g,slate,p.x,p.y+3.38,p.z+k*5.35,1.16,6.84,.87);
    box(g,slate,p.x,p.y+6.85,p.z,1.28,.78,11.52);
    for(let j=-2;j<=2;j++)box(g,0xffde71,p.x,p.y+6.82,p.z+j*2,1.32,.42,1.37);
   }
  }
  build(scene,g);
 }
 for(const h of hazards){
  const g=new T.Group(),p=point('harbor',h.d,h.side*2.54);
  for(let j=-1;j<=1;j++){
   if(h.name==='Rocks'){
    mesh(g,leaf,j===0?0x776454:0x91887b,0,.51,j*1.08).scale.set(.89,j===0?1.15:.67,.94);
   }else{
    box(g,navy,0,.086,j*1.19,.64,.14,.64);
    rod(g,0xff5f16,[0,.094,j*1.19],[0,1.15,j*1.19],.31,.042,10);
    rod(g,white,[0,.53,j*1.19],[0,.72,j*1.19],.213,.165,10);
    if(h.name==='Roadworks')box(g,j?0xff7d11:white,0,1.19,j*1.18,.33,.45,1.18);
   }
  }
  const o=build(scene,g);o.position.set(p.x,p.y+.05,p.z);
 }
}
function roadGrid(scene){
 const g=new T.Group();
 for(const [road,r] of Object.entries(streets)){
  if(road==='coast')continue;
  const west=r.axis==='west';
  const segment=(d,side,width,len,y,h,color)=>{
   const {x,z}=point(road,d,side);return box(g,color,x,y,z,west?len:width,h,west?width:len);
  };
  const max=road==='harbor'?200:r.max,mid=(max+r.min)/2,span=max-r.min+9.6;
  segment(mid,0,10,span,.017,.052,0x5e676e);
  for(const side of [-1,1])segment(mid,side*6.48,3,span,-.004,.066,0xd3c5ad);
  for(let i=r.min+2;i<max;i+=4){
   const crossing=junctions.some(j=>Math.abs(j.at[road]-i)<6);
   if(!crossing){
    segment(i,0,.121,2.18,.057,.024,0xffc94d);
    for(const k of [-1,1])segment(i,k*4.73,.11,3.99,.057,.026,white);
   }
   if(road==='harbor'&&i>195){
    for(const k of [-1,1]){
     segment(i,k*5.61,.26,4.02,.39,.76,0xb5c8ca);
     segment(i,k*5.61,.13,4.02,.97,.12,white);
     if(i%32===2)segment(i,k*5.7,.84,1.61,-1.5,3,metal);
    }
   }
   if(i%24===2&&!crossing){
    const {x,z,yaw}=point(road,i,5.48),lamp=group(g,x,0,z);lamp.rotation.y=yaw;
    box(lamp,metal,0,2.76,0,.13,5.5,.13);
    box(lamp,metal,-.91,5.5,0,2.04,.145,.16);
    box(lamp,white,-1.63,5.41,0,1.12,.14,.36);
   }
  }
 }
 box(g,0x86b052,-1330,-.26,-101,144,.45,87);
 for(let i=0;i<7;i++)tree(g,-1310-i*7,-116,1.16);
 build(scene,g);
 for(const d of [194,365,732,1201]){
  for(const dir of [1,-1]){
   const a=roadFrame(scene,'harbor',d,dir*5.27,dir===-1);
   box(a,metal,0,1.49,0,.084,3,.084);
   sign(a,dir===-1&&d===194?'35 MPH':'200 MPH',0,3.27,0,3,1.01,'#086759');
  }
 }
}
function intersection(scene,j){
 const g=new T.Group(),lamps=[];
 box(g,0x5b6469,j.x,.071,j.z,10.21,.04,10.22);
 for(const road of [j.n,j.w])for(const dir of [-1,1]){
  const d=j.at[road],r=streets[road];
  if(d-dir*9<r.min||d-dir*9>r.max)continue;
  const p=point(road,d-dir*6.65),a=group(g,p.x,0,p.z);
  a.rotation.y=p.yaw+(dir===1?0:PI);
  box(a,white,2.48,.109,0,4.81,.036,.366);
  for(let i=-4;i<=4;i++)box(a,white,i*1.074,.104,-.97,.59,.024,1.21);
  const root=roadFrame(scene,road,d-dir*6.4,5.61*dir,dir===-1);
  box(a,metal,5.61,2.26,-.25,.184,4.51,.184);
  if(j.rule==='stop'){
   const tex=canvasTexture(160,160,c=>{
    c.beginPath();for(let i=0;i<8;i++)c.lineTo(80+80*cos(PI*(i+.5)/4),80+80*sin(PI*(i+.5)/4));c.closePath();
    c.fillStyle='#cf2e2c';c.fill();c.strokeStyle='white';c.lineWidth=6;c.stroke();
    c.font='900 43px Arial';c.fillStyle='white';c.textAlign='center';c.fillText('STOP',80,95);
   });
   mesh(root,new T.PlaneGeometry(1.95,1.95),new T.MeshBasicMaterial({map:tex,alphaTest:.5}),0,3.6,.13);
  }else{
   box(a,metal,3,5.52,-.25,5.42,.151,.156);
   box(a,metal,5.61,5,-.25,.18,1.19,.18);
   for(const x of [-3.32,0]){
    const h=x?5.3:3.76;
    box(a,0x112939,5.61+x,h,-.25,.91,2.36,.43);
    for(const [i,color] of ['red','amber','green'].entries()){
     const disk=mesh(root,new T.CircleGeometry(.292,16),new T.MeshBasicMaterial(),x,h+.718-i*.71,.26);
     lamps.push({obj:disk,color,road,lit:[0xff3629,0xffb801,0x25f992][i]});
    }
   }
  }
  sign(root,streets[road===j.n?j.w:j.n].name,-.18,2.21,.105,3.69,.62,'#09755a');
 }
 build(scene,g);
 return time=>{
  for(const l of lamps)l.obj.material.color.set(signal(j,l.road,time)===l.color?l.lit:0x21363c);
 };
}
function vehicle(type,color){
 const root=new T.Group(),g=new T.Group();
 root.userData.movingVehicle=true;
 const bus=type==='bus',train=type==='train',police=type==='police',len=train?12:bus?7.6:4.05;
 const w=bus||train?2.45:1.89,h=bus||train?3.04:1.54;
 box(g,color,0,h*.39,0,w,h*.52,len);
 box(g,glass,0,h*.73,0,w*.96,h*.42,bus||train?len*.992:len*.655);
 box(g,police?navy:color,0,h*.962,0,w*.982,h*.108,bus||train?len:len*.668);
 for(const k of [-1,1]){
  for(const end of [-1,1]){
   const z=.33*len*end;
   rod(g,0x142333,[k*(w/2-.29),.389,z],[k*(w/2+.054),.389,z],.395,.395,12);
   rod(g,0xa6afb1,[k*(w/2+.05),.389,z],[k*(w/2+.061),.389,z],.223,.223,10);
   box(g,end<0?0xfff1a2:0xd33239,k*w*.32,h*.44,end*(len/2+.017),.42,.19,.045);
  }
  for(let j=1;j<len-1;j++)box(g,color,k*w*.484,h*.75,-len/2+j,.067,h*.38,.088);
  box(g,police?navy:white,k*w*.503,h*.572,0,.033,.144,len*.993);
 }
 build(root,g);
 if(police){
  sign(root,'POLICE',0,1.16,1.357,1.21,.36,'#143358');
  sign(root,'POLICE',0,.79,-2.043,1.08,.37,'#143358',PI);
  for(let k of [-1,1])sign(root,'POLICE',k*.961,.82,0,1.37,.37,'#143358',k*PI/2);
  root.beacons=[-1,1].map(k=>box(root,new T.MeshBasicMaterial(),k*.34,1.696,0,.623,.227,.34));
 }
 return root;
}
function transit(scene){
 const g=new T.Group();
 for(const [r,d] of busStops){
  const stop=roadFrame(scene,r,d,6.69);
  box(stop,0x469aab,.94,1.41,0,.12,2.81,5);
  box(stop,0xffbf33,0,2.86,0,2.36,.23,5.27);
  box(stop,navy,.44,.68,0,.8,.16,4.11);
  for(const i of [-1,1])box(stop,metal,.51,.31,i*1.81,.128,.6,.142);
  sign(stop,'BUS',0,2.93,2.67,2.21,.78);
  sign(stop,'CITY BUS',-.78,2.25,0,3.69,.79,'#155975',-PI/2);
 }
 for(const k of [-1,1])box(g,metal,-164+k*.89,5.12,-88,.148,.17,365);
 box(g,0x8696a0,-164,4.84,-88,4.44,.55,366);
 for(let i=-72;i<255;i+=16)if(Math.abs(i-102)>6)box(g,0x9babb3,-164,2.38,-i,2.5,5,1.21);
 box(g,white,-160.3,5.36,-136,3.76,1.26,38);
 box(g,0x20a697,-160.3,9.57,-136,5,.326,37);
 for(let i=-3;i<=3;i++)box(g,white,-160.1,7.58,-136+i*5,.21,4.17,.217);
 sign(scene,'CENTRAL',-157.8,8.25,-136,11,1.73,'#0a6668',PI/2);
 build(scene,g);
 const train=Array.from({length:4},(_,i)=>put(scene,vehicle('train',i%2?0x0989a5:0xf5c14a)));
 const buses=['palm','civic'].map((road,i)=>({road,obj:put(scene,vehicle('bus',i?0xffad1a:0x159c8f)),stops:busStops.filter(b=>b[0]===road).map(a=>a[1]).sort((a,b)=>a-b)}));
 const animate=(time,dt,others)=>{
  const u=(time+4)%34,at=u<15?-68+186*(1-(1-u/15)**2):u<21?118:118+170*((u-21)/13)**2;
  train.forEach((train,i)=>train.position.set(-164,5.213,-at-i*12.25));
  for(const [i,b] of buses.entries()){
   const tick=(b.time??i*11)+dt,p=tick%42,k=Math.floor(p/10.5),v=clamp((p%10.5-3)/7.5,0,1);
   const seq=[0,1,2,1,0],start=b.stops[seq[k]],end=b.stops[seq[k+1]],dir=Math.sign(end-start);
   const d=start+(end-start)*v*v*(3-2*v);
   const next={x:-streets[b.road].at+dir*3.5,z:-d,yaw:dir>0?0:PI,w:1.25,l:3.85};
   if(b.pose&&!sweptClear(b.pose,next,others))continue;
   b.time=tick;b.pose=next;
   b.obj.position.set(next.x,.032,next.z);b.obj.rotation.y=next.yaw;
  }
 };
 animate.cars=()=>buses.map(b=>({x:b.obj.position.x,z:b.obj.position.z,yaw:b.obj.rotation.y,w:1.25,l:3.85,id:'bus'}));
 return animate;
}
export function district(scene,car){
 roadGrid(scene);highlands(scene);
 for(const site of destinations.slice(3))building(scene,site);
 for(const [i,x] of [-32,-54,-98,-124,-184].entries())for(let j=0;j<7;j++){
  const d=[-2,52,76,126,148,194,218][j];
  if(x===-98&&d===194)continue;
  tower(scene,x,-d,i*7+j);
 }
 for(const [i,x] of [27,47].entries())for(const [j,d] of [4,57,80].entries())tower(scene,x,-d,i*3+j);
 const lights=junctions.map(j=>intersection(scene,j));
 const moveTransit=transit(scene);
 const g=new T.Group();
 for(let i=0;i<23;i++){
  const d=i*9-4;
  if(junctions.some(j=>Math.abs(-j.z-d)<9)||busStops.some(([,at])=>Math.abs(at-d)<4))continue;
  for(let x of [-62,-134])tree(g,x,-d,.78+(i%3)*.136);
 }
 build(scene,g);
 const patrol=put(scene,car.traffic(0xf5faff,'POLICE',true));
 const drivers=Array.from({length:6},(_,i)=>({...driver(i),obj:put(scene,car.traffic([0x235dc7,0xe3e9f3,0xe76b17,0x853c63,0x16866c,0x363e4b][i],'AZ '+(101+i)))}));
 const firetruck=put(scene,vehicle('bus',0xd7372c),-78.2,.02,-86);
 firetruck.scale.setScalar(.82);
 return (t,time,dt,player)=>{
  lights.forEach(fn=>fn(t.clock||0));
  const positions=drivers.map(a=>({...routePoint(a),w:1.12,l:2.44}));
  const companions=(t.nearby||[]).filter(o=>o.id==='friend');
  moveTransit(time,dt,[player,...positions,...companions]);
  for(const a of drivers){
   const p=driveNPC(a,dt,t.clock||0,[player,...positions.filter((_,i)=>drivers[i]!==a),...moveTransit.cars(),...companions]);
   a.obj.position.set(p.x,.055,p.z);a.obj.rotation.y=p.yaw;a.obj.visible=Math.hypot(p.x-player.x,p.z-player.z)<120;
   a.obj.roll(dt,a.speed,true,p.steer);
  }
  if(t.police){
   const p=routePoint(t,-(5.8+Math.max(0,3-t.police.age)*1.7),t.lane-t.dir*2.87);
   patrol.position.set(p.x,(p.y||0)+.066,p.z);patrol.rotation.y=p.yaw;
  }else{patrol.position.set(-150.36,.027,-83.3);patrol.rotation.y=0}
  patrol.beacons.forEach((m,i)=>m.material.color.set(t.police&&Math.floor(time*5)%2===i?0xffffff:i?0xff1737:0x2752ff));
  patrol.roll(dt,t.police?t.speed:0,true);
  return [...drivers.map(a=>({x:a.obj.position.x,z:a.obj.position.z,yaw:a.obj.rotation.y,w:1.12,l:2.44,id:'traffic'})),...moveTransit.cars(),
   ...(!t.police?[{x:patrol.position.x,z:patrol.position.z,yaw:patrol.rotation.y,w:1.12,l:2.44,id:'police'}]:[])];
 };
}
