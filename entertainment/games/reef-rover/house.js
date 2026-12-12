import * as T from './vendor/three.module.min.js';
import {box,orb,rod,hoop,group,mesh,put,batch,TAU,PI,sin,cos,clock,submarine} from './models.js';
import {species} from './catalog.js';
import {fish} from './fish.js';
import {coast,houseFinish} from './coast.js';

export const rooms=[
 ['Kitchen','Hall','Dining room','Aquarium','Lounge','Workshop','Stairs up','Dock'],
 ['Bedroom','Upper hall','Library','Music room','Landing','Sunroom','Stairs down']
];
export const activity={
 Kitchen:'Cook',Aquarium:'Fish tank',Lounge:'Talk to friends','Dining room':'Share a meal',
 Bedroom:'Sleep',Workshop:'Gear shop',Library:'Open index','Music room':'Play piano',Sunroom:'Watch the sea',
 'Stairs up':'Go upstairs','Stairs down':'Go downstairs',Landing:'Room guide',
 Hall:'Daily quests','Upper hall':'Daily quests',Dock:'Dock BBQ'
};
const couches={Lounge:1,Sunroom:8.94};
const stairsX=-11.52;
const oak=0xb66939,pale=0xffe5ad,ivory=0xfff3db,aqua=0x068b91,navy=0x133657,red=0xef633f,sun=0xffaa19;
function human(shirt,hair,skin,pose='walk'){
 let g=new T.Group();
 const limbs=[];
 for(let s of [-1,1]){
  const leg=group(g,s*.126,.598,0),knee=group(leg,0,-.265,0),arm=group(g,s*.304,.93,0);
  orb(leg,navy,0,-.123,0,.115,.204,.121);
  orb(knee,navy,0,-.101,0,.106,.184,.111);
  orb(knee,ivory,0,-.235,.047,.126,.092,.192);
  orb(arm,skin,s*.011,-.187,0,.089,.248,.092);
  orb(arm,shirt,0,-.064,0,.105,.168,.119);
  limbs.push({s,leg,knee,arm});
 }
 orb(g,shirt,0,.781,0,.323,.368,.205);
 orb(g,skin,0,1.325,.038,.322,.328,.314);
 orb(g,hair,0,1.48,-.072,.372,.255,.333);
 for(let j=0;j<6;j++)orb(g,hair,(j-2.5)*.092,1.57+sin(j)*.038,.18,.118,.118,.116);
 if(shirt===aqua){
  orb(g,hair,0,1.74,-.19,.245,.235,.219);orb(g,sun,.281,1.6,.11,.103);
 }
 if(shirt===sun){
  orb(g,red,0,1.665,-.03,.405,.205,.397);
  orb(g,red,0,1.607,.332,.399,.043,.239);
  orb(g,ivory,0,1.754,.266,.088,.088,.058);
 }
 for(let a of [-1,1])orb(g,skin,a*.321,1.301,0,.061,.094,.07);
 for(let s of [-1,1])orb(g,0x1e1821,s*.132,1.321,.334,.048,pose==='sleep'?.012:.06,.031);
 if(pose!=='walk'){
  if(pose==='sit')for(const {leg,knee,arm} of limbs){
   leg.rotation.x=-1.54;knee.rotation.x=1.54;arm.rotation.x=-.64;
  }
  const o=batch(g);o.scale.setScalar(1.23);o.castShadow=true;return o;
 }
 const avatar=new T.Group();
 avatar.add(g);g.scale.setScalar(1.23);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});
 let stride=0;
 // Advance the gait by distance actually walked, including sliding along furniture.
 avatar.walk=(dx,dz,dt,seated)=>{
  const distance=Math.hypot(dx,dz);
  const pace=dt?Math.min(1,distance/(dt*4)):0;
  const oldStep=Math.floor(stride);
  stride=pace?stride+distance/1.28:0;
  if(seated)avatar.rotation.y=0;
  else if(pace)avatar.rotation.y=Math.atan2(dx,dz);
  const phase=stride*PI,swing=cos(phase)*pace;
  for(const {s,arm,leg,knee} of limbs){
   const lift=Math.max(0,s*sin(phase))*pace;
   leg.rotation.x=seated?-1.54:s*.56*swing-.31*lift;
   knee.rotation.x=seated?1.54:.89*lift;
   arm.rotation.x=seated?-.64:-s*.6*swing;
  }
  g.rotation.z=.044*swing;
  g.position.y=seated?.235:.072*pace*Math.abs(sin(phase));
  return pace>0&&Math.floor(stride)!==oldStep;
 };
 return avatar;
}
function table(g,x,z,w,d,h=.8){
 box(g,oak,x,h,z,w,.11,d);
 for(let a of [-1,1])for(let b of [-1,1])box(g,0x663722,x+(w*.5-.14)*a,h*.5,z+(d*.5-.14)*b,.102,h,.102);
}
function plant(g,x,z){
 rod(g,0xe77640,[x,0,z],[x,.61,z],.253,.354);
 for(let i=0;i<8;i++){
  let a=i*TAU/8;
  let leaf=orb(g,i%2?0x4da545:0x189969,x+.235*sin(a),.93+.12*sin(i*4),z+.235*cos(a),.154,.526,.135);
  leaf.rotation.z=-.64*sin(a);leaf.rotation.x=.6*cos(a);
 }
}
function room(root,name,x,z,i){
 let g=group(root,x,0,z);
 const trim=[0x218891,0x248482,0x1b7387,0x0d8095,0x268177,0x1d7b89][i];
 // Plank floor and cutaway partition walls with wide doorways.
 for(let n=0;n<14;n++){
  let length=1.25+((n*13+i)%8)*.611;
  const colors=[0xefaf64,0xe4a564,0xe5a15e,0xeeb26d];
  box(g,colors[(n+i)%4],-3.45+length*.5,-.124,(n-6.5)*.4,length-.012,.25,.389);
  box(g,colors[(n+i+1)%4],length*.5,-.124,(n-6.5)*.4,6.89-length,.25,.389);
 }
 if(z<0){
  box(g,trim,0,1.625,-2.8,6.96,3.35,.19);
  box(g,pale,0,3.291,-2.8,7,.112,.267);
  box(g,ivory,0,1.977,-2.673,2.948,2.066,.121);
  box(g,0x6be3fe,0,1.977,-2.59,2.769,1.88,.12);
  box(g,0x1896d8,0,1.454,-2.514,2.77,.845,.06);
  box(g,ivory,0,2,-2.453,.098,1.966,.086);
  box(g,ivory,0,1.877,-2.453,2.78,.084,.086);
  box(g,pale,0,.966,-2.37,3.08,.092,.56);
  for(let sign of [-1,1]){
   for(let n=0;n<4;n++)box(g,n%2?0x2addbd:0x11b59a,sign*(1.31+n*.125),1.991,-2.38+.063*cos(n*3),.131,2.128,.107);
   orb(g,0xffdc88,2.55*sign,2.33,-2.41,.24,.29,.23);
   rod(g,oak,[2.55*sign,2.53,-2.41],[2.55*sign,2.66,-2.41],.33,.14);
  }
  box(g,oak,0,3.366,-2.64,6.98,.19,.35);
 }
 if(x!==0){
  const balcony=name==='Aquarium'||name==='Music room'||name==='Workshop';
  for(const side of balcony?[-1,1]:[0]){
   const length=balcony?1.79:5.6;
   box(g,trim,Math.sign(x)*3.476,.764,side*1.905,.164,1.54,length);
   box(g,pale,Math.sign(x)*3.476,1.55,side*1.905,.192,.083,length);
  }
 }
 for(let sign of [-1,1]){
  if(x<=0){
   box(g,trim,3.455,.59,sign*1.88,.135,1.18,1.89);
   box(g,pale,3.455,1.2,sign*1.88,.17,.105,1.94);
  }
  if(z>0){
   // The lounge wall stays solid. The stairs are on the outside balcony.
   const center=name==='Music room'?1.78:0,half=x===0?0:.98;
   const edge=sign*3.47,jamb=center+sign*half;
   const length=Math.abs(edge-jamb),mid=(edge+jamb)/2;
   box(g,trim,mid,.48,-2.8,length,.96,.11);
   box(g,pale,mid,.95,-2.8,length,.111,.145);
  }
 }
 let rug=[aqua,red,0x1da5ad,navy,0xe35445,0x148b84][i];
 box(g,rug,0,.015,.46,4.012,.042,2.826);
 for(let s of [-1,1]){
  box(g,pale,0,.041,.46+s*1.18,3.74,.013,.086);
  box(g,pale,s*1.834,.041,.46,.086,.013,2.32);
  for(let k=0;k<10;k++)box(g,ivory,-1.666+k*.37,.046,.46+s*.954,.13,.014,.13).rotation.y=.785;
 }
 for(let a of [-1,1])for(let b of [-1,1]){
   box(g,oak,a*3.339,.824,b*2.651,.245,1.695,.239);
   box(g,pale,a*3.339,1.695,b*2.651,.28,.116,.28);
 }
 if(!['Aquarium','Music room','Upper hall'].includes(name))plant(g,-2.82,-2.1);
 if(name==='Kitchen'){
  for(let j=0;j<5;j++){
   box(g,ivory,j-1.81,.499,-1.935,.967,.998,1.26);
   box(g,oak,j-1.81,.778,-1.285,.342,.056,.06);
  }
  box(g,0xa6633e,.19,1.046,-1.91,5.09,.139,1.36);
  box(g,navy,-1.28,1.15,-1.98,1.634,.048,1.018);
  for(let j=0;j<2;j++)hoop(g,0xabbcc3,-1.61+j*.72,1.181,-1.97,.253,.042).rotation.x=PI/2;
  rod(g,red,[-1.61,1.2,-1.97],[-1.61,1.56,-1.97],.295,.33);
  orb(g,ivory,-1.61,1.56,-1.97,.33,.088,.33);orb(g,navy,-1.61,1.666,-1.97,.078);
  box(g,navy,-2.81,1.248,-.049,.921,.055,.022);
  box(g,oak,-2.566,1.666,-.031,.051,.48,.063);
  for(let k=0;k<5;k++)box(g,oak,-1.81+k,.695,-1.283,.357,.047,.066);
  for(let i=0;i<6;i++)orb(g,i%2?red:sun,1+.32*(i%3),1.27,-1.971+Math.floor(i/3)*.29,.163);
  box(g,0xb4d4d2,-2.81,1.09,-.91,.918,2.18,1.69);
 }else if(name==='Aquarium'){
  // Leave a clear passage between the lounge and balcony.
  g=group(g,-2.06,0,0);g.scale.set(.5,.84,.94);
  box(g,navy,0,.355,-1.78,4.8,.71,1.576);
  box(g,0x0297c9,0,1.45,-2.44,4.75,1.67,.11);
  box(g,0xffde8e,0,.785,-1.812,4.65,.136,1.25);
  box(g,navy,0,2.295,-2.334,4.786,.121,.389);
  box(g,0x34e0fa,0,2.195,-2.372,4.776,.147,.073);
  for(let k=0;k<18;k++)orb(g,[0xf8555e,0x91f7ec,sun][k%3],1.97*cos(k*7),.933,-1.513+.36*sin(k),.13,.109+.143*(1+sin(k*3)),.16);
  for(let s of [-1,1]){
   box(g,navy,s*2.33,1.46,-1.136,.103,1.73,.103);
   for(let i=0;i<4;i++)orb(g,0x87e76a,s*(2-.173*i),1.12,-1.97,.105,.31+.131*sin(i),.128);
  }
 }else if(name==='Dining room'){
  table(g,0,-.693,3.231,1.854);
  for(let x of [-.93,.93])for(let z of [-1.977,.549]){
   box(g,0xa04d26,x,.32,z,.7,.64,.64);
   box(g,red,x,.663,z,.778,.098,.67);
   orb(g,ivory,x,.923,z*.416-.412,.357,.038,.357);
  }
  orb(g,sun,0,1.035,-.671,.315,.187,.315);
  for(let x of [-1,1])for(let y of [-1,1]){
   box(g,0x734328,x*.93,.743,-.687+1.587*y,.71,.929,.098);
   rod(g,0x61bdd5,[x*.378,.869,-.69+y*.5],[x*.378,1.161,-.69+y*.5],.088,.107);
  }
 }else if(name==='Lounge'||name==='Sunroom'){
  const roomGroup=g;
  const width=name==='Lounge'?1:.52;
  g=group(roomGroup,couches[name]-x-.507*width,0,-.134);g.scale.set(width,1,1);
  box(g,aqua,.507,.42,-1.468,3.642,.78,1.364);
  box(g,0x20b9b5,.507,1.1,-2.02,3.673,.903,.372);
  for(let j=0;j<3;j++)box(g,j===1?ivory:sun,j*1.17-.66,1.04,-1.661,.781,.64,.2).rotation.x=-.14;
  for(let x of [-.739,.445,1.66])orb(g,x<0?sun:0xfe7562,x,1.212,-1.44,.434,.331,.195).rotation.z=x*.14;
  for(let x of [-1.31,2.344])box(g,0x13999a,x,.988,-1.503,.401,.409,1.273);
  g=group(roomGroup,-2.193,0,-1.974);g.scale.set(.74,1,.84);
  table(g,.31,.529,2.24,.988,.406);
  box(g,ivory,.322,.511,.457,.644,.094,.42).rotation.y=.222;
  box(g,0x0999ce,.322,.569,.457,.668,.026,.436).rotation.y=.222;
  rod(g,red,[-.331,.451,.441],[-.331,.694,.441],.119);
  if(name==='Sunroom')plant(roomGroup,2.625,1.62);
 }else if(name==='Workshop'||name==='Library'){
  for(const side of name==='Workshop'?[-1,1]:[0]){
   const rack=group(g,side*1.94,0,0);
   if(side)rack.scale.x=.39;
   box(rack,oak,.011,1.171,-2.054,4.808,2.342,1.026);
   for(let y of [.56,1.324,2.09]){
    box(rack,0x653929,0,y-.294,-1.48,4.612,.671,.113);
    for(let i=0;i<19;i++)box(rack,[sun,red,aqua,navy,ivory][(i+Math.floor(y*3))%5],(i-9)*.227,y-.31,-1.39,.185,.402+.088*cos(i),.27);
   }
  }
  if(name==='Workshop'){
   table(g,0,1.713,3,.91);
   for(let i=0;i<3;i++)rod(g,[oak,0xc3c5cf,navy][i],[2+i*.32,0,-1],[2.2+i*.32,2.63,-1.3],.076,.026);
  }
 }else if(name==='Bedroom'){
  box(g,oak,-.714,.346,-.301,3.202,.691,4.167);
  box(g,ivory,-.714,.749,-.301,3.222,.351,4.129);
  box(g,0x2388d2,-.714,.951,.382,3.235,.151,2.816);
  for(let j=0;j<6;j++)box(g,0x4ae1d1,-.714,1.033,j*.422-.6,3.212,.026,.085);
  box(g,ivory,-.709,1.066,-.852,3.318,.114,.511);
  for(let x of [-1.472,.071])orb(g,ivory,x,1.127,-1.64,.701,.216,.472);
  table(g,1.743,-1.764,1,1);
  rod(g,sun,[1.743,1.313,-1.764],[1.743,1.781,-1.764],.465,.253);
  rod(g,oak,[1.743,.841,-1.764],[1.743,1.5,-1.764],.053);
 }else if(name==='Music room'){
  g=group(g,-.88,0,-.42);
  box(g,navy,0,.802,-1.64,3.402,1.604,1);
  for(let n=0;n<20;n++){
   box(g,ivory,(n-9.5)*.155,1.021,-.859,.144,.109,.674);
   if(n%3)box(g,0x171121,(n-9.12)*.155,1.09,-1,.074,.096,.381);
  }
  table(g,0,1.74,1.792,.593,.43);
 }else if(name==='Hall'||name==='Upper hall'){
  // A nautical compass inlaid in the floor.
  hoop(g,pale,0,.06,.3,.93,.023).rotation.x=PI/2;
  const compass=group(g,0,.067,.3);compass.scale.y=.13;
  for(let n=0;n<8;n++){
   const a=n*PI/4,r=n%2?.54:.96;
   rod(compass,n%2?sun:ivory,[0,0,0],[r*sin(a),0,r*cos(a)],.118,.002,4);
  }
  if(name==='Hall')plant(g,2.82,-2.1);
  else for(const sign of [-1,1]){
   // Two guest beds under the window, leaving a corridor past the compass.
   const bed=group(g,1.59*sign,0,-1.48);
   box(bed,oak,0,.34,0,2.85,.6,1.41);
   box(bed,ivory,0,.73,0,2.83,.24,1.39);
   box(bed,oak,1.408*sign,.77,0,.096,1.25,1.43);
   orb(bed,ivory,.792*sign,.91,0,.465,.15,.561);
   box(bed,sign<0?0x12a7ae:0xf27b51,-.598*sign,.99,0,1.66,.35,1.42);
   for(const k of [-.012,-.144])box(bed,ivory,k*sign,1.171,0,.061,.018,1.39);
  }
 }else{plant(g,2.42,1.288)}
}
const friends=[[aqua,0x341d18,0x965238],[red,0x221e22,0xd3915e]];
const arrivals={
 Bedroom:[-5.16,-1.14],Workshop:[6.94,2.88],Aquarium:[-6.94,3.78],
 'Music room':[-5.16,3.85],Landing:[0,2.65],'Stairs up':[stairsX,2.66],
 'Stairs down':[stairsX,2.66],Dock:[11.51,2.66]
};

// An open enamel grill facing the boarding area. Each part contributes
// to the same floor plan as the rest of the furniture.
function barbecue(dock){
 const grill=group(dock,-.01,0,.48),steel=0xb8d8df,coal=0x172335;
 for(const x of [-.54,.54])for(const z of [-.32,.32]){
  rod(grill,steel,[x,.13,z],[x*.82,1.08,z*.86],.05);
  orb(grill,coal,x,.14,z,.07,.13,.13);
 }
 box(grill,navy,0,.46,0,1.14,.07,.7);
 box(grill,0xcc331b,0,.92,0,1.38,.36,.91);
 box(grill,coal,0,1.09,0,1.45,.104,.99);
 box(grill,0xff6b19,0,1.154,0,1.3,.044,.81);
 for(let i=-6;i<=6;i++)rod(grill,coal,[i*.1,1.19,-.43],[i*.1,1.19,.43],.031);
 for(const x of [-.37,0,.37])orb(grill,steel,x,.939,.49,.089,.089,.068);
 const lid=group(grill,0,1.11,-.47);lid.rotation.x=-.22;
 box(lid,red,0,.436,0,1.41,.912,.179);
 box(lid,coal,0,.436,.098,1.276,.78,.035);
 rod(lid,steel,[-.39,.9,.13],[.39,.9,.13],.059);
 for(const x of [-.36,.36])rod(lid,steel,[x,.805,0],[x,.903,.144],.042);
}
function balcony(root,side,floor){
 const g=group(root,side*11.52,0,0);
 for(let j=0;j<20;j++)box(g,j%2?0xa5572a:0xc78047,0,-.14,(j-9.5)*.433,2.22,.282,.409);
 for(let j=-1;j<=1;j++){
  const x=side*1.014,z=j*4.09;
  rod(g,oak,[x,-.54,z],[x,.71,z],.146);
  rod(g,pale,[x,.49,z],[x,.637,z],.159);
  if(j<1)rod(g,ivory,[x,.45,z],[x,.45,z+4.09],.042);
  if(j)rod(g,ivory,[x,.45,z],[-x,.45,z],.042);
 }
 if(side<0){
  for(let j=0;j<10;j++){
   const h=.161*(floor?j:9-j);
   box(g,oak,0,h/2+.06,-3.31+j*.467,1.84,h+.12,.468);
   box(g,pale,0,h+.13,-3.09+j*.467,1.84,.03,.05);
  }
  for(const x of [-.91,.91]){
   const start=[x,floor?.86:2.3,-3.32],end=[x,floor?2.3:.86,1.04];
   rod(g,pale,start,end,.07);
   for(const v of [start,end])rod(g,oak,[x,0,v[2]],v,.074);
  }
  for(const step of [1.95,2.42])for(const sign of [-1,1]){
   box(g,ivory,sign*.214,.043,step,.55,.026,.111).rotation.y=-sign*.555;
  }
 }else{
  barbecue(g);
  hoop(g,0xfe522a,0,.16,-1.12,.59,.151).rotation.x=PI/2;
  for(let j=0;j<4;j++)orb(g,ivory,.595*cos(j*PI/2),.16,-1.12+.595*sin(j*PI/2),.171);
  plant(g,0,-2.95);
 }
}

function roomAt(floor,x,z){
 if(x<-10.41)return rooms[floor][6];
 if(x>10.41)return 'Dock';
 return rooms[floor][Math.round(x/6.94)+1+(z>=0?3:0)];
}

export function floorPlan(floor){
 const root=new T.Group(),names=rooms[floor],blocks=[];
 box(root,0x60361d,0,-.447,0,21.264,.537,11.713);
 names.slice(0,6).forEach((name,i)=>room(root,name,(i%3-1)*6.94,(i<3?-1:1)*2.8,i));
 balcony(root,-1,floor);
 if(!floor)balcony(root,1,floor);
 // Measure the individual meshes before batching. Floors, rugs and overhead
 // trim don't obstruct the pilot. Taller objects also need to clear the cap.
 root.updateMatrixWorld(true);
 const bounds=new T.Box3();
 root.traverse(o=>{
  if(!o.isMesh)return;
  const {min,max}=bounds.setFromObject(o);
  if(max.y<.1||min.y>2.45)return;
  const r=max.y>1.94?.71:.54;
  blocks.push({left:min.x-r,right:max.x+r,back:min.z-r,front:max.z+r});
 });
 // Seated friends' shoes extend slightly past the front of the couch.
 if(!floor)for(const x of [-.2,2.2])blocks.push({left:x-.94,right:x+.94,back:.52,front:2.61});
 // The balconies end before the corners of the house.
 for(const sign of [-1,1])for(const side of [-1,1]){
  const x=11.44*sign,z=4.81*side;
  blocks.push({left:x-1.54,right:x+1.54,back:z-1.15,front:z+1.15});
 }
 // Skip smaller parts already within a solid object's footprint.
 const solids=blocks.filter((a,i)=>!blocks.some((b,j)=>j!==i&&b.left<=a.left&&b.right>=a.right&&
  b.back<=a.back&&b.front>=a.front&&(j<i||b.left<a.left||b.right>a.right||b.back<a.back||b.front>a.front)));
 const minX=-12.08,maxX=floor?9.76:12.08;
 function clear(x,z){
  return x>=minX&&x<=maxX&&Math.abs(z)<=5.05&&
   !solids.some(b=>x>b.left&&x<b.right&&z>b.back&&z<b.front);
 }
 function spawn(name){
  const i=names.indexOf(name);
  return arrivals[name]||[(i%3-1)*6.94,i<3?-.9:4.24];
 }
 function move(x,z,dx,dz){
  // Sweep each axis to the nearest solid face. Small diagonal steps allow
  // sliding along walls without cutting corners during a slow frame.
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.13));
  for(let i=0;i<steps;i++){
   let nx=T.MathUtils.clamp(x+dx/steps,minX,maxX);
   for(const b of solids)if(z>b.back&&z<b.front){
    if(x<=b.left&&nx>b.left)nx=b.left;
    if(x>=b.right&&nx<b.right)nx=b.right;
   }
   x=nx;
   let nz=T.MathUtils.clamp(z+dz/steps,-5.05,5.05);
   for(const b of solids)if(x>b.left&&x<b.right){
    if(z<=b.back&&nz>b.back)nz=b.back;
    if(z>=b.front&&nz<b.front)nz=b.front;
   }
   z=nz;
  }
  return [x,z];
 }
 // A tap on the dock walks the same walkable space as the joystick.
 function route(x,z,destination){
  const [gx,gz]=spawn(destination);
  const queue=[],seen=new Set();
  function add(i,j,prev){
   const key=i*100+j;
   if(seen.has(key)||!clear(i/5,j/5))return;
   const a=prev?.x??x,b=prev?.z??z;
   const [nx,nz]=move(a,b,i/5-a,j/5-b);
   if(Math.hypot(nx-i/5,nz-j/5)>.001)return;
   seen.add(key);queue.push({i,j,x:i/5,z:j/5,prev});
  }
  for(const i of [Math.floor(x*5),Math.ceil(x*5)])for(const j of [Math.floor(z*5),Math.ceil(z*5)])add(i,j,null);
  for(const v of queue){
   if(Math.hypot(v.x-gx,v.z-gz)<.15){
    const points=[];
    for(let node=v;node;node=node.prev){
     const last=points.at(-1),prev=node.prev;
     if(!last||!prev||(last.i-node.i)*(node.j-prev.j)!==(last.j-node.j)*(node.i-prev.i))points.push(node);
    }
    return points.reverse();
   }
   add(v.i+1,v.j,v);add(v.i-1,v.j,v);add(v.i,v.j-1,v);add(v.i,v.j+1,v);
  }
  return [];
 }
 return {root,clear,spawn,move,route};
}

export function house(renderer,state,onStep=()=>{}){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,100);
 const coastStep=coast(scene);
 const sand=mesh(scene,new T.PlaneGeometry(40,25),new T.ShadowMaterial({opacity:.32}),0,-.76,0);
 sand.rotation.x=-PI/2;sand.receiveShadow=true;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const sunLamp=put(scene,new T.DirectionalLight(0xffe8ba,2.06),-3,11,5);
 sunLamp.castShadow=true;Object.assign(sunLamp.shadow.camera,{left:-13,right:13,top:13,bottom:-13,far:40});sunLamp.shadow.camera.updateProjectionMatrix();
 sunLamp.shadow.mapSize.set(1024,1024);sunLamp.shadow.normalBias=.033;sunLamp.shadow.bias=-.0004;
 const sky=put(scene,new T.HemisphereLight(0xfff4dd,0xefa980,1.25));
 const skyTint=new T.Color(0xfff4dd),sunTint=new T.Color(0xffedc9);
 const lamps=[-7,0,7].map(x=>put(scene,new T.PointLight(0xffb96e,0,8,1.5),x,3.1,-2.32));
 const finish=houseFinish();
 const avatar=put(scene,human(sun,0x513125,0xe39a67)),shadow=orb(scene,0x77442f,0,.073,0,.447,.014,.341);
 const floors=rooms.map((_,f)=>{
  const {root,...plan}=floorPlan(f);
  const model=put(scene,batch(root,finish));model.castShadow=model.receiveShadow=true;
  return {model,...plan};
 });
 const pals=friends.map((colors,i)=>{
  const sign=i?1:-1;
  const sitting=put(scene,human(...colors,'sit'),1+sign*1.2,.298,1.56);
  const sleeping=put(scene,human(...colors,'sleep'),sign*.72,1.187,-4.28);
  sleeping.rotation.set(-PI/2,-sign*PI/2,0,'YXZ');
  return {sitting,sleeping};
 });
 const moored=put(scene,submarine(),14.42,0,1.2);moored.rotation.y=-1.86;moored.scale.setScalar(1.35);
 const steam=group(scene,11.52,1.19,.48);
 const mist=new T.MeshBasicMaterial({color:0xfff4da,transparent:true,opacity:.23,depthWrite:false});
 for(let i=0;i<5;i++)mesh(steam,new T.SphereGeometry(1,8,6),mist);
 const tank=group(scene);let fishes=[],t=0,path=[],boarding=0;
 const atDock=()=>state.floor===0&&state.room==='Dock'&&Math.hypot(state.hx-14.42,state.hz-1.2)<3.55;
 function walkToDock(){
  state.seated=false;
  path=floors[state.floor].route(state.hx,state.hz,state.floor?'Stairs down':'Dock');
 }
 function board(){
  if(!atDock()||state.hours>=19)return false;
  path=[];boarding=.001;return true;
 }
 function fill(){
  tank.clear();
  fishes=Object.keys(state.tankFish).slice(-6).map(k=>{let o=put(tank,fish(species[k]));o.scale.setScalar(.656);return o});
 }
 function enter(name){
  path=[];boarding=0;
  if(!rooms.some(names=>names.includes(name)))name='Lounge';
  state.floor=rooms.findIndex(names=>names.includes(name));
  state.room=name;state.seated=false;
  [state.hx,state.hz]=floors[state.floor].spawn(name);
  avatar.position.set(state.hx,.065,state.hz);avatar.rotation.y=0;
 }
 function restore(){
  path=[];boarding=0;avatar.rotation.y=0;
  // Old saves can have a player inside a wall or a relocated piece of furniture.
  if(state.seated&&state.room in couches){state.hx=couches[state.room];state.hz=2.8}
  if(floors[state.floor]?.clear(state.hx,state.hz)&&roomAt(state.floor,state.hx,state.hz)===state.room)avatar.position.set(state.hx,.065,state.hz);
  else enter(state.room);
  fill();
 }
 restore();
 function seat(){
  path=[];
  const name=state.floor?'Sunroom':'Lounge';
  if(state.room!==name)enter(name);
  state.seated=!state.seated;
  // Keep the saved walking position on the floor in front of the cushion.
  if(state.seated){
   state.hx=couches[name];state.hz=2.8;
  }
  tick(0,0,0);
 }
 function tick(dt,mx,my){
  t+=dt;clock.value=t;moored.position.y=-.316;
  moored.userData.yellow.color.set(['#ffb200','#00c7bf','#fa396b','#a36aff'][state.paint]);
  let night=state.hours>=19;
  const daylight=1-T.MathUtils.smoothstep(state.hours,17,19);
  coastStep(t,daylight);
  sky.color.set(0x8bb2f4).lerp(skyTint,daylight);
  sky.intensity=.71+.54*daylight;
  sunLamp.color.set(0x98bff6).lerp(sunTint,daylight);
  sunLamp.intensity=.44+1.62*daylight;
  for(const lamp of lamps)lamp.intensity=11*(1-daylight);
  if(night){path=[];boarding=0}
  if(mx||my)path=[];
  if(path.length&&dt>0){
   const next=path[0],dx=next.x-state.hx,dz=next.z-state.hz;
   const scale=Math.max(dt*5.5,Math.hypot(dx,dz));
   mx=dx/scale;my=-dz/scale;
  }
  if(boarding){mx=my=0;boarding+=dt}
  if(mx||my||!(state.room in couches))state.seated=false;
  const [x,z]=floors[state.floor].move(state.hx,state.hz,mx*dt*5.5,-my*dt*5.5);
  if(avatar.walk(x-state.hx,z-state.hz,dt,state.seated||boarding>.4))onStep();
  state.hx=x;state.hz=z;
  avatar.position.set(x,.065,state.seated?1.56:z);
  shadow.visible=!state.seated&&!boarding;shadow.position.set(x,.079,z);
  avatar.scale.setScalar(1);
  if(boarding){
   const u=Math.min(1,boarding/.55);
   avatar.scale.setScalar(1-u*.26);
   avatar.position.lerp(new T.Vector3(14.16,moored.position.y+.78,1.99),u);
   avatar.position.y+=.92*sin(u*PI);avatar.rotation.y=-.25;
  }
  floors.forEach((o,i)=>o.model.visible=state.floor===i);
  steam.visible=!state.floor;
  steam.children.forEach((o,i)=>{
   const v=(t*.61+i*.2)%1;
   o.position.set(.34*sin(i*7+v)+v*v*.51,v*1.67,.14*cos(v*3+i));
   o.scale.setScalar(.125*sin(PI*v));
  });
  tank.visible=!state.floor;
  pals.forEach(({sitting,sleeping},i)=>{
   sitting.visible=!night&&!state.floor;sleeping.visible=night&&state.floor===1;
   sitting.rotation.y=(i?-.12:.12)+.08*sin(t+i);
   sitting.position.y=.298+.012*sin(t*2+i);
   sleeping.position.y=1.187+.014*sin(t*1.5+i);
  });
  fishes.forEach((o,i)=>{o.position.set(-9+.727*sin(t+i*3),1.196+.235*sin(t+i),1.13);o.rotation.y=cos(t+i*3)>0?0:PI;o.userData.swim(t,i,1)});
  state.room=roomAt(state.floor,x,z);
  if(path.length&&Math.hypot(path[0].x-x,path[0].z-z)<.001){
   path.shift();
   if(!path.length&&state.floor){enter('Stairs up');walkToDock()}
  }
  const aspect=innerWidth/innerHeight,wide=Math.max(32,aspect*18.1);
  cam.left=-wide/2;cam.right=wide/2;cam.top=wide/aspect/2;cam.bottom=-cam.top;
  cam.position.set(7.62,22,25);cam.lookAt(1.92,.45,0);cam.updateProjectionMatrix();
  renderer.render(scene,cam);
 }
 function pick(x,y){
  const ray=new T.Raycaster();ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);
  if(!state.floor&&ray.ray.intersectsBox(new T.Box3(new T.Vector3(10.78,.2,-.32),new T.Vector3(12.28,2.13,1.03))))return 'bbq';
  const seatX=state.floor?couches.Sunroom:couches.Lounge,seatWidth=state.floor?1.11:2.04;
  if(ray.ray.intersectsBox(new T.Box3(new T.Vector3(seatX-seatWidth,.06,.43),new T.Vector3(seatX+seatWidth,1.52,1.89))))return 'seat';
  const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  if(point&&Math.hypot(point.x-14.42,point.z-1.2)<2.31)return 'sub';
  if(!point||Math.abs(point.z)>5.6)return;
  if(Math.abs(point.x)>10.41&&(Math.abs(point.x)>12.66||Math.abs(point.z)>4.3||state.floor&&point.x>0))return;
  return roomAt(state.floor,point.x,point.z);
 }
 function labels(){
  return rooms[state.floor].map((name,i)=>{
   if(i>=6){
    const pos=new T.Vector3(i===6?stairsX:11.52,1.43,i===6?-1.81:-1.74).project(cam);
    return [name,T.MathUtils.clamp((1+pos.x)*50,7,93),(1-pos.y)*50];
   }
   const high=i<3&&state.room===name;
   let c=new T.Vector3((i%3-1)*6.94,high?1.59:i<3?1.04:.1,high?-3.85:i<3?-1.19:5.454).project(cam);
   return [name,(1+c.x)*50,(1-c.y)*50];
  });
 }
 return {tick,pick,enter,restore,fill,labels,seat,walkToDock,board,atDock,get walking(){return !!path.length},get boarding(){return boarding},get canSit(){return state.room in couches}};
}
