import * as T from './vendor/three.module.min.js';
import {mesh,box,orb,group,rod,put,hoop,batch,canvasTexture,PI,TAU,sin,cos} from './models.js';

const grate=1.19;
export function grilling(time){
 const u=T.MathUtils.smoothstep(time,2.31,3.61);
 return {u,lift:sin(u*PI),done:time>=6,heat:T.MathUtils.clamp(time/6,0,1)};
}

function hand(side){
 const g=new T.Group(),skin=0xdf9860,knuckle=0xf2ac74;
 // Palm and thumb curl around the handle, with a cuff at the wrist.
 const wrist=[.126*side,-.063,.145],arm=[.303*side,-.17,.443];
 rod(g,skin,wrist,arm,.068,.102,22);
 rod(g,0xffb222,[.216*side,-.117,.313],arm,.112,.117,22);
 rod(g,0x153852,[.124*side,-.063,.136],[.152*side,-.075,.181],.074,.079,22);
 if(side<0){
  orb(g,0x152e43,-.14,.002,.162,.059,.024,.057);
  orb(g,0x3acaca,-.14,.022,.162,.047,.009,.044);
 }
 orb(g,skin,.069*side,-.017,.081,.083,.069,.118).rotation.y=side*.67;
 orb(g,knuckle,.03*side,.021,.02,.080,.064,.104).rotation.y=side*.676;
 for(let i=0;i<4;i++){
  const base=[side*(-.016+i*.026),.018-.008*i,-.029+i*.034];
  const joint=[base[0]-side*.041,-.037-i*.004,base[2]+.012];
  const end=[base[0]+side*.011,-.061,base[2]+.021];
  rod(g,skin,base,joint,.024,.022);rod(g,skin,joint,end,.022,.018);
  orb(g,knuckle,...base,.024,.028,.022);orb(g,skin,...joint,.022);orb(g,skin,...end,.018);
 }
 const a=[side*.069,.052,.043],b=[side*.011,.076,-.002],c=[-side*.041,.045,-.019];
 rod(g,skin,a,b,.036,.031);rod(g,knuckle,b,c,.032,.025);
 orb(g,knuckle,...b,.032);orb(g,knuckle,...c,.025);orb(g,0xffc696,c[0],.066,-.012,.018,.006,.015);
 return batch(g);
}

function utensil(spatula){
 const g=new T.Group(),metal=0xbccbd0;
 rod(g,0x352221,[0,0,.038],[0,0,-.158],.026,.029,18);
 rod(g,0xec9629,[0,0,-.144],[0,0,-.126],.032);
 rod(g,metal,[0,0,-.158],[0,0,-.416],.014,.013,16);
 if(spatula){
  box(g,metal,0,0,-.428,.175,.008,.041);
  for(let i=-2;i<=2;i++)box(g,metal,i*.038,0,-.519,.023,.008,.152);
  box(g,metal,0,0,-.591,.176,.008,.02);
 }else{
  box(g,metal,0,0,-.431,.078,.021,.05);
  for(let sign of [-1,1])rod(g,metal,[sign*.033,0,-.45],[sign*.032,-.009,-.56],.008,.002);
 }
 return batch(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.18}));
}

function cutlet(){
 const fish=new T.Group(),spots=[];
 const texture=canvasTexture(512,256,(c,w,h)=>{
  const gradient=c.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,'#f49862');gradient.addColorStop(.5,'#ff7047');gradient.addColorStop(1,'#ff9a63');
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  for(let i=-2;i<24;i++){
   const x=i*26;
   c.strokeStyle='#ffe5b3c9';c.lineWidth=i%3===1?5:3;
   c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+12,84,x+48,128);c.quadraticCurveTo(x+12,158,x-8,256);c.stroke();
  }
  for(let i=0;i<210;i++){
   c.fillStyle=i%3?'#77372c':'#48612a';
   c.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*4,1+Math.random()*3);
  }
 });
 const meat=new T.MeshStandardMaterial({map:texture,side:T.DoubleSide,roughness:.49});
 // Rounded, tapered sides with two separate cooking surfaces.
 const p=[],indices=[],uv=[];
 for(let i=0;i<=40;i++){
  const u=i/40,x=(u-.5)*.631,scale=.55+.51*sin(PI*u**.61);
  for(let j=0;j<=32;j++){
   const v=j/32,a=v*TAU;
   const z=Math.sign(cos(a))*Math.abs(cos(a))**.57*scale*.173;
   p.push(x,Math.sign(sin(a))*Math.abs(sin(a))**.46*.051*scale,z+.024*sin(6*u));uv.push(u,z/.39+.5);
   if(i<40&&j<32){
    const k=i*33+j;indices.push(k,k+1,k+33,k+1,k+34,k+33);
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
 mesh(fish,geo,meat);
 for(const side of [-1,1]){
  const end=orb(fish,0xf58249,side*.314,0,.002,.009,.03,.101);
  end.rotation.z=side*.02;
  const scorch=new T.MeshBasicMaterial({color:0x783411,transparent:true,opacity:0,depthWrite:false});
  spots.push(scorch);
  for(let i=-5;i<=5;i++){
   const u=i/12+.5,k=.55+.51*sin(PI*u**.61);
   orb(fish,scorch,i*.05,side*.047*k,.022*sin(u*6),.008,.007,.127*k).rotation.y=-.093;
  }
 }
 return {fish,spots,meat};
}

export function barbecueView(renderer,state){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(51,1,.02,13);
 scene.background=new T.TextureLoader().load('art/beach.webp');
 scene.background.colorSpace=T.SRGBColorSpace;
 scene.background.repeat.set(.117,.188);scene.background.offset.set(.872,.268);
 scene.add(new T.HemisphereLight(0xfff8eb,0xeea785,1.47));
 put(scene,new T.DirectionalLight(0xfff8d3,1.63),-3,5,3);
 const embers=put(scene,new T.PointLight(0xff5411,.138,1.76),0,1.133,.166);
 const frame=new T.Group(),coal=0x14181e;
 for(let i=-4;i<=4;i++)box(frame,i%2?0xbf7e46:0xce9055,0,0,i*.441,2.44,.09,.431);
 box(frame,0xc12e19,0,1,0,1.43,.281,1.04);
 box(frame,coal,0,1.104,0,1.39,.118,1.005);
 const lid=group(frame,0,1.164,-.50);lid.rotation.x=-.505;
 box(lid,0xda3712,0,.36,0,1.41,.843,.174);
 box(lid,0x222531,0,.359,.083,1.286,.752,.044);
 for(let i=-6;i<=6;i++)box(lid,0x34363d,i*.092,.38,.11,.033,.655,.017);
 for(const side of [-1,1]){
  box(frame,0xb0babc,side*.865,1.116,0,.306,.057,.916);
  box(frame,0x4e5b65,side*.688,1.18,0,.04,.074,.993);
 }
 for(let i=0;i<140;i++){
  const x=(i%14-6.5)*.091,z=(Math.floor(i/14)-4.5)*.092;
  const ember=mesh(frame,new T.IcosahedronGeometry(.046),[0xef5113,0x592621,0xff9939,coal][(i*13+Math.floor(i/9))%4],x,1.137,z);
  ember.rotation.set(i,i*7,i*4);
 }
 for(let i=-13;i<=13;i++)rod(frame,0x1a2024,[i*.05,grate,-.473],[i*.05,grate,.484],.011);
 for(const z of [-.437,.018,.462])rod(frame,0x273137,[-.666,grate-.015,z],[.666,grate-.015,z],.015);
 for(let i=0;i<3;i++){
  const x=-.493+i*.054;
  rod(frame,0x68a139,[x,1.214,-.245],[x-.062,1.214,.161],.018,.02);
  orb(frame,0x527d28,x,1.214,-.245,.027,.027,.048);
 }
 for(const [x,z] of [[.47,-.246],[.545,-.166],[.415,-.139]])orb(frame,0xc33518,x,1.254,z,.057,.05,.052);
 for(const [x,z] of [[.442,.072],[-.221,-.285]]){
  rod(frame,0xffb700,[x,1.205,z],[x,1.241,z],.092,.092,28);
  rod(frame,0xffe652,[x,1.241,z],[x,1.243,z],.082,.082,28);
  for(let i=0;i<8;i++)rod(frame,0xfffdc7,[x,1.245,z],[x+.079*cos(i*PI/4),1.245,z+.079*sin(i*PI/4)],.003);
 }
 scene.add(batch(frame));
 const {fish,spots,meat}=cutlet();scene.add(fish);
 const hands=[-1,1].map(side=>({side,arm:put(scene,hand(side)),tool:put(scene,utensil(side>0))}));
 const vapor=canvasTexture(128,128,(c,w,h)=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#ffffffe8');g.addColorStop(.4,'#e9f5ff6a');g.addColorStop(1,'#ffffff00');
  c.fillStyle=g;c.fillRect(0,0,w,h);
 });
 const smoke=Array.from({length:36},()=>put(scene,new T.Sprite(new T.SpriteMaterial({map:vapor,transparent:true,opacity:.28,depthWrite:false}))));
 let clock=0;
 function tick(dt){
  const cook=state.grilling;
  clock+=dt;cook.time=Math.min(6,cook.time+dt);
  scene.background.offset.y=.268+.0021*sin(clock*2.61);
  const t=cook.time,{u,lift,heat}=grilling(t);
  fish.position.set(.011,1.257+.245*lift,-.027);fish.rotation.set(PI*u,.013*sin(clock),.065*lift);
  spots[0].opacity=Math.min(1,t*.517);
  spots[1].opacity=Math.max(0,t-3.33)*.109;
  meat.color.set(0xffffff).lerp(new T.Color(0xffca8f),heat);
  embers.intensity=.16+.042*sin(clock*9);
  for(const {side,arm,tool} of hands){
   const right=side>0,reach=T.MathUtils.smoothstep(t,1,2.4)*(1-T.MathUtils.smoothstep(t,3.08,4.45));
   const px=side*(.413-.068*reach),y=1.31+(right?.17:.222)*lift+.012*sin(clock*3+side),z=.39+.05*sin(t*2.47+side)*(1-reach);
   arm.position.set(px,y,z);tool.position.copy(arm.position);
   arm.rotation.y=side*.066*sin(t*2);
   const targetX=side*(.274-.229*reach);
   const targetY=right?1.226+.235*lift:1.322+.31*lift;
   tool.rotation.set(Math.asin((targetY-y)/.55),Math.asin((px-targetX)/.55),right?-.52*lift:.14*lift,'YXZ');
  }
  smoke.forEach((v,i)=>{
   const life=(clock*.622+i*.137)%1;
   v.position.set(.221*sin(i*2.45)+life*.074*cos(clock*2+i),1.292+.785*life,-.036+.116*cos(i));
   v.scale.setScalar(.046+.327*life);
   v.material.opacity=.51*sin(PI*life)*(1-.56*life);
  });
  cam.aspect=innerWidth/innerHeight;cam.fov=Math.max(51,67/cam.aspect);
  cam.position.set(.008*cos(clock*1.42),1.941+.004*sin(clock*2.1),.98);cam.lookAt(0,1.214,.046);cam.updateProjectionMatrix();
  renderer.render(scene,cam);
 }
 return {tick};
}
