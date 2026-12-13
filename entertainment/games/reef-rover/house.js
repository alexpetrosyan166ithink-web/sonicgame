import * as T from './vendor/three.module.min.js';
import {box,orb,rod,hoop,group,mesh,put,batch,TAU,PI,sin,cos,clock} from './models.js';
import {species} from './catalog.js';
import {outing,chatter} from './friends.js';
import {fish} from './fish.js';
import {coast,houseFinish} from './coast.js';
import {houseParking,parkingBlocks,parkingDoor} from './parking.js';
import {advanceHelpers} from './helpers.js';
import {skyLighting,renderDaylight} from './visuals.js';

export const rooms=[
 ['Kitchen','Hall','Dining room','Aquarium','Lounge','Workshop','Stairs up','Dock','Parking'],
 ['Bedroom','Upper hall','Library','Music room','Upstairs kitchen','Sunroom','Stairs down','Nia’s room','Kai’s room']
];
export const activity={
 Kitchen:'Cook',Aquarium:'Fish tank',Lounge:'Talk to friends','Dining room':'Share a meal',
 Bedroom:'Sleep',Workshop:'Gear shop',Library:'Open index','Music room':'Play piano',Sunroom:'Plan a dive',
 'Stairs up':'Go upstairs','Stairs down':'Go downstairs','Upstairs kitchen':'Cook upstairs',
 Hall:'Daily quests','Upper hall':'Daily quests',Dock:'Dock BBQ',Parking:'Go to car',
 'Nia’s room':'Check on Nia','Kai’s room':'Check on Kai'
};
const couches={Lounge:1,Sunroom:8.94};
const stairsX=-11.52;
const oak=0xb66939,pale=0xffe5ad,ivory=0xfff3db,aqua=0x068b91,navy=0x133657,red=0xef633f,sun=0xffaa19;
export function human(shirt,hair,skin,pose='walk'){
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
   arm.rotation.z=0;
  }
  g.rotation.z=.044*swing;
  g.position.y=seated?.235:.072*pace*Math.abs(sin(phase));
  return pace>0&&Math.floor(stride)!==oldStep;
 };
 const spoon=group(limbs.find(l=>l.s===1).arm,.04,-.43,.035);
 rod(spoon,0xb3c6cf,[0,0,0],[0,-.32,.04],.018);
 orb(spoon,0xb3c6cf,0,-.34,.04,.066,.082,.019);
 spoon.visible=false;
 const walk=avatar.walk;
 avatar.walk=(...args)=>{spoon.visible=false;return walk(...args)};
 avatar.cook=(time,grill=false)=>{
  spoon.visible=true;
  for(const {s,arm} of limbs){
   arm.rotation.x=-.8+(s===1?.19*sin(time*(grill?3:4)):0);
   arm.rotation.z=s===1?.19*cos(time*3):-.12;
  }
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
  if((name==='Bedroom'||name==='Upper hall')&&sign<0){
   // Connect the three bedrooms and library through the front hallway.
   box(g,trim,3.455,.59,-1.045,.135,1.18,3.56);
   box(g,pale,3.455,1.2,-1.045,.17,.105,3.56);
  }else if(x<=0&&name!=='Bedroom'&&name!=='Upper hall'){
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
 if(name==='Kitchen'||name==='Upstairs kitchen'){
  for(let j=0;j<5;j++){
   box(g,ivory,j-1.81,.499,-1.935,.967,.998,1.26);
   box(g,oak,j-1.81,.778,-1.285,.342,.056,.06);
  }
  box(g,0xa6633e,.19,1.046,-1.91,5.09,.139,1.36);
  box(g,navy,-1.28,1.15,-1.98,1.634,.048,1.018);
  for(let j=0;j<2;j++)hoop(g,0xabbcc3,-1.61+j*.72,1.181,-1.97,.253,.042).rotation.x=PI/2;
  rod(g,red,[-1.61,1.2,-1.97],[-1.61,1.56,-1.97],.295,.33);
  orb(g,ivory,-1.61,1.56,-1.97,.33,.088,.33);orb(g,navy,-1.61,1.666,-1.97,.078);
  box(g,navy,-2.81,1.248,name==='Upstairs kitchen'?-1.28:-.049,.921,.055,.022);
  box(g,oak,-2.566,1.666,name==='Upstairs kitchen'?-1.28:-.031,.051,.48,.063);
  for(let k=0;k<5;k++)box(g,oak,-1.81+k,.695,-1.283,.357,.047,.066);
  for(let i=0;i<6;i++)orb(g,i%2?red:sun,1+.32*(i%3),1.27,-1.971+Math.floor(i/3)*.29,.163);
  box(g,0xb4d4d2,name==='Upstairs kitchen'?2.65:-2.81,1.09,name==='Upstairs kitchen'?-1.95:-.91,.918,2.18,1.69);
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
  else{
   // Two private bedrooms with separate entrances to the upper hall.
   box(g,0x1e7679,0,.78,-.928,.156,1.56,3.735);
   box(g,pale,0,1.57,-.928,.183,.088,3.735);
   for(const sign of [-1,1]){
    const color=sign<0?0x108da4:0xe06552;
    for(const edge of [.356,3.111]){
     box(g,color,sign*edge,.489,.924,.712,.98,.147);
     box(g,pale,sign*edge,.998,.924,.724,.072,.168);
    }
    box(g,color,sign*1.731,.048,.032,2.896,.027,1.287);
    box(g,ivory,sign*1.731,.065,.268,2.495,.013,.076);
   }
  }
  if(name==='Upper hall')for(const sign of [-1,1]){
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
 'Nia’s room':[-1.72,-2.684],'Kai’s room':[1.72,-2.684],
 'Music room':[-5.16,3.85],'Upstairs kitchen':[0,2.65],'Stairs up':[stairsX,2.66],
 'Stairs down':[stairsX,2.66],Dock:[11.51,2.66],Parking:parkingDoor
};

// An open enamel grill facing the house dock. Each part contributes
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
const floorHeight=3.5,outerX=stairsX-1.91;
// Two flights share a landing at the back of the balcony. The parameter
// measures distance along the route, from the lower door to the upper one.
const stairRoute=[[stairsX,0,2.66],[stairsX,0,1.15],[stairsX,1.75,-2.6],
 [stairsX,1.75,-3.44],[outerX,1.75,-3.44],[outerX,1.75,-2.6],
 [outerX,floorHeight,1.15],[outerX,floorHeight,2.66],[stairsX,floorHeight,2.66]];
const lengths=stairRoute.slice(1).map(([x,,z],i)=>Math.hypot(x-stairRoute[i][0],z-stairRoute[i][2]));
const run=lengths.reduce((a,b)=>a+b,0);
export function stairPoint(fraction){
 let distance=T.MathUtils.clamp(fraction,0,1)*run;
 for(const [i,length] of lengths.entries()){
  if(distance<=length||i===lengths.length-1){
   const [x,y,z]=stairRoute[i],[a,b,c]=stairRoute[i+1],u=Math.min(1,distance/length);
   const tread=u*10;
   const step=(Math.floor(tread)+T.MathUtils.smoothstep(tread%1,.03,.75))/10;
   return {x:x+(a-x)*u,y:y+(b-y)*step,z:z+(c-z)*u};
  }
  distance-=length;
 }
}
function staircase(){
 const g=new T.Group();
 for(const [x,sign] of [[stairsX,-1],[outerX,1]]){
  const y=sign===1?1.75:0;
  for(let j=0;j<10;j++){
   const top=y+(j+1)*.175,z=-.725+(j-4.5)*.375*sign;
   box(g,j%2?0x9d512a:oak,x,top-.1,z,1.91,.2,.376);
   box(g,pale,x,top-.024,z-sign*.175,1.91,.046,.045);
  }
  for(const dx of [-.9,.9]){
   const a=[x+dx,y+.99,-.725-sign*1.875],b=[x+dx,y+2.74,-.725+sign*1.875];
   rod(g,pale,a,b,.062);
   for(let j=0;j<=4;j++){
    const h=a[1]+j*.4375,z=a[2]+j*sign*.9375;
    rod(g,oak,[x+dx,h-1,z],[x+dx,h,z],.055);
   }
  }
 }
 for(let j=0;j<5;j++)box(g,oak,stairsX-.955,1.65,-2.78-j*.36,3.82,.2,.35);
 for(const x of [outerX-.9,stairsX+.9]){
  rod(g,oak,[x,-.83,-4.33],[x,2.74,-4.33],.092);
  rod(g,oak,[x,-.83,-2.6],[x,1.75,-2.6],.092);
  rod(g,pale,[x,2.74,-4.33],[x,2.74,-2.6],.065);
 }
 rod(g,pale,[outerX-.9,2.74,-4.33],[stairsX+.9,2.74,-4.33],.065);
 return g;
}
// The upper cutaway still needs a ground floor underneath it. Keep these
// exterior walls below the walkable plan so they do not block the upstairs.
function lowerStory(){
 const g=new T.Group();
 box(g,0x167570,0,1.13,0,21.02,3.04,11.41);
 box(g,oak,0,-.49,0,21.25,.82,11.62);
 for(let i=0;i<11;i++)box(g,0x115e5d,0,.065+i*.222,0,21.05,.02,11.43);
 for(const x of [-10.44,-3.47,3.47,10.44])for(const z of [-5.7,5.7])box(g,oak,x,1.16,z,.22,3.04,.23);
 for(const x of [-7.15,-1.7,1.7,7.15]){
  box(g,ivory,x,1.33,5.731,2.24,1.62,.13);
  box(g,0x1f6988,x,1.33,5.81,2.03,1.43,.074);
  box(g,ivory,x,1.33,5.86,.074,1.5,.074);
  box(g,ivory,x,1.33,5.86,2.12,.085,.074);
  box(g,pale,x,.52,5.86,2.4,.121,.28);
 }
 for(const x of [-14.33,-10.57])rod(g,oak,[x,-.86,4.18],[x,floorHeight,4.18],.11);
 for(let j=0;j<8;j++)box(g,oak,stairsX,-.14,1.35+j*.396,1.94,.282,.39);
 return g;
}
function balcony(root,side,floor){
 const g=group(root,side*11.52,0,0);
 if(side<0){
  const left=floor?-2.81:-.95;
  for(let j=0;j<8;j++)box(g,j%2?0xa5572a:0xc78047,(1+left)*.5,-.14,1.35+j*.396,1-left,.282,.39);
  for(const z of [1.16,4.18])rod(g,oak,[left,-.33,z],[left,.86,z],.084);
  if(floor)rod(g,pale,[left,.86,1.16],[left,.86,4.18],.063);
  else for(const [a,b] of [[1.16,1.81],[3.65,4.18]])rod(g,pale,[left,.86,a],[left,.86,b],.063);
  rod(g,pale,[left,.86,4.18],[1.04,.86,4.18],.063);
  for(const step of [1.95,2.42])for(const sign of [-1,1]){
   box(g,ivory,(floor?-1.91:0)+sign*.214,.043,step,.55,.026,.111).rotation.y=-sign*.555;
  }
  return;
 }
 for(let j=0;j<20;j++)box(g,j%2?0xa5572a:0xc78047,0,-.14,(j-9.5)*.433,2.22,.282,.409);
 for(let j=-1;j<=1;j++){
  const x=side*1.014,z=j*4.09;
  rod(g,oak,[x,-.54,z],[x,.71,z],.146);
  rod(g,pale,[x,.49,z],[x,.637,z],.159);
  if(j<1)rod(g,ivory,[x,.45,z],[x,.45,z+4.09],.042);
  if(j)rod(g,ivory,[x,.45,z],[-x,.45,z],.042);
 }
 barbecue(g);
 hoop(g,0xfe522a,0,.16,-1.12,.59,.151).rotation.x=PI/2;
 for(let j=0;j<4;j++)orb(g,ivory,.595*cos(j*PI/2),.16,-1.12+.595*sin(j*PI/2),.171);
 plant(g,0,-2.95);
}

function roomAt(floor,x,z){
 if(!floor&&x<-12.6)return 'Parking';
 if(floor&&Math.abs(x)<3.47&&z< -1.876)return x<0?'Nia’s room':'Kai’s room';
 if(x<-10.41)return rooms[floor][6];
 if(x>10.41)return 'Dock';
 return rooms[floor][Math.round(x/6.94)+1+(z>=0?3:0)];
}

export function floorPlan(floor){
 const root=new T.Group(),names=rooms[floor],blocks=[];
 // The skirt extends below the sand, including on the seaward side.
 box(root,0x935333,0,-.633,0,21.27,.974,11.72);
 box(root,0xf2d6a5,0,-.346,0,21.326,.106,11.824);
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
 blocks.push({left:-15,right:-9.96,back:-6,front:1.7});
 if(!floor){
  blocks.push(...parkingBlocks,
   {left:-26,right:-14.65,back:-6,front:-4.3},
   {left:-26,right:-14.65,back:4.5,front:6},
   {left:-14.65,right:-12.08,back:-6,front:1.95},
   {left:-14.65,right:-12.08,back:3.55,front:6});
 }
 if(!floor)for(const x of [-.2,2.2])blocks.push({left:x-.94,right:x+.94,back:.52,front:2.61});
 // The balconies end before the corners of the house.
 for(const sign of [-1,1])for(const side of [-1,1]){
  const x=11.44*sign,z=4.81*side;
  blocks.push({left:x-1.54,right:x+1.54,back:z-1.15,front:z+1.15});
 }
 // Skip smaller parts already within a solid object's footprint.
 const solids=blocks.filter((a,i)=>!blocks.some((b,j)=>j!==i&&b.left<=a.left&&b.right>=a.right&&
  b.back<=a.back&&b.front>=a.front&&(j<i||b.left<a.left||b.right>a.right||b.back<a.back||b.front>a.front)));
 const minX=floor?-12.08:-25.1,maxX=floor?9.76:12.08;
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
  const [gx,gz]=Array.isArray(destination)?destination:spawn(destination);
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
 const lighting=skyLighting(scene,false);
 const parking=houseParking(scene,state);
 const sand=mesh(scene,new T.PlaneGeometry(40,25),new T.ShadowMaterial({opacity:.32}),0,-.76,0);
 sand.rotation.x=-PI/2;sand.receiveShadow=true;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const sunLamp=put(scene,new T.DirectionalLight(0xffe8ba,2.06),-3,11,5);
 sunLamp.castShadow=true;Object.assign(sunLamp.shadow.camera,{left:-29,right:17,top:23,bottom:-18,far:60});sunLamp.shadow.camera.updateProjectionMatrix();
 sunLamp.shadow.mapSize.set(1024,1024);sunLamp.shadow.normalBias=.033;sunLamp.shadow.bias=-.0004;
 const sky=put(scene,new T.HemisphereLight(0xfff4dd,0xefa980,1.25));
 const skyTint=new T.Color(0xfff4dd),sunTint=new T.Color(0xffedc9);
 const lamps=[-7,0,7].map(x=>put(scene,new T.PointLight(0xffb96e,0,8,1.5),x,3.1,-2.32));
 const finish=houseFinish();
 const flights=put(scene,batch(staircase(),finish));
 flights.castShadow=flights.receiveShadow=true;
 const exterior=put(scene,batch(lowerStory(),finish),0,-floorHeight,0);
 exterior.castShadow=exterior.receiveShadow=true;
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
  const walker=put(scene,human(...colors));
  return {sitting,sleeping,walker};
 });
 let phrase=null;
 const steam=group(scene,11.52,1.19,.48);
 const mist=new T.MeshBasicMaterial({color:0xfff4da,transparent:true,opacity:.23,depthWrite:false});
 for(let i=0;i<5;i++)mesh(steam,new T.SphereGeometry(1,8,6),mist);
 const tank=group(scene);let fishes=[],t=0,path=[],stairGoal=null,walkGoal=null,tankView=false,tankZoom=0;
 const mealProp=group(scene);
 orb(mealProp,0xf8a36a,0,0,0,.38,.055,.19);
 for(let j=-2;j<=2;j++)box(mealProp,0x7c452d,j*.12,.052,0,.019,.009,.25).rotation.y=.38;
 function watchTank(value=true){
  tankView=value;path=[];walkGoal=stairGoal=null;state.seated=false;
 }
 function walkToCar(plan=null){
  tankView=false;state.seated=false;stairGoal=null;walkGoal={parked:true,plan};
  path=floors[0].route(state.hx,state.hz,'Parking');
 }
 function walkInside(then=''){
  state.seated=false;stairGoal=null;walkGoal=then;
  path=floors[0].route(state.hx,state.hz,'Lounge');
 }
 const atDock=()=>state.floor===0&&state.room==='Dock';
 function walkStairs(then=''){
  if(state.stairs)return;
  walkGoal=null;tankView=false;
  state.seated=false;
  stairGoal=then;
  path=floors[state.floor].route(state.hx,state.hz,state.floor?'Stairs down':'Stairs up');
 }
 function walkToDock(){
  if(state.floor)return walkStairs('Dock');
  walkGoal=null;tankView=false;
  state.seated=false;stairGoal=null;
  path=floors[0].route(state.hx,state.hz,'Dock');
 }
 function fill(){
  tank.clear();
  fishes=Object.keys(state.tankFish).slice(-6).map(k=>{
   const o=put(tank,fish(species[k]));
   const size=new T.Box3().setFromObject(o).getSize(new T.Vector3());
   o.scale.setScalar(Math.min(.656,.82/Math.max(size.x,size.y*1.4,size.z*1.4)));
   return o;
  });
 }
 function enter(name){
  tankView=false;tankZoom=0;
  if(name==='Landing')name='Upstairs kitchen';
  path=[];walkGoal=null;stairGoal=state.stairs=null;
  if(!rooms.some(names=>names.includes(name)))name='Lounge';
  state.floor=rooms.findIndex(names=>names.includes(name));
  state.room=name;state.seated=false;
  [state.hx,state.hz]=floors[state.floor].spawn(name);
  avatar.position.set(state.hx,.065,state.hz);avatar.rotation.y=0;
 }
 function restore(){
  tankView=false;tankZoom=0;
  path=[];walkGoal=null;stairGoal=null;avatar.rotation.y=0;
  // Old saves can have a player inside a wall or a relocated piece of furniture.
  if(state.seated&&state.room in couches){state.hx=couches[state.room];state.hz=2.8}
  if(floors[state.floor]?.clear(state.hx,state.hz)&&roomAt(state.floor,state.hx,state.hz)===state.room)avatar.position.set(state.hx,.065,state.hz);
  else enter(state.room);
  fill();
 }
 restore();
 function seat(){
  walkGoal=null;tankView=false;
  path=[];stairGoal=null;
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
  t+=dt;clock.value=t;
  let night=state.hours>=19;
  const daylight=1-T.MathUtils.smoothstep(state.hours,17,19);
  sky.color.set(0x8bb2f4).lerp(skyTint,daylight);
  sky.intensity=.71+.54*daylight;
  sunLamp.color.set(0x98bff6).lerp(sunTint,daylight);
  sunLamp.intensity=.44+1.62*daylight;
  for(const lamp of lamps)lamp.intensity=11*(1-daylight);
  if(mx||my){path=[];stairGoal=null;walkGoal=null;tankView=false}
  tankZoom+=(Number(tankView)-tankZoom)*(1-Math.exp(-dt*7));
  avatar.visible=tankZoom<.1;
  if(path.length&&dt>0){
   const next=path[0],dx=next.x-state.hx,dz=next.z-state.hz;
   const scale=Math.max(dt*5.5,Math.hypot(dx,dz));
   mx=dx/scale;my=-dz/scale;
  }
  if(mx||my||!(state.room in couches))state.seated=false;
  let zoom=0,level=state.floor,height=0,landed;
  if(state.stairs){
   const travel=state.stairs;
   travel.time=Math.min(1,travel.time+dt/3.75);
   const u=state.floor?1-travel.time:travel.time;
   const point=stairPoint(u);
   level=point.y>floorHeight/2?1:0;
   height=point.y-level*floorHeight;
   zoom=T.MathUtils.smoothstep(Math.min(travel.time,1-travel.time),0,.19);
   if(avatar.walk(point.x-avatar.position.x,point.z-avatar.position.z,dt,false))onStep();
   avatar.position.set(point.x,.065+height,point.z);
   shadow.position.set(point.x,.079+height,point.z);
   if(travel.time===1){
    landed=travel.then;
    state.stairs=null;state.floor=level;
    state.hx=stairsX;state.hz=2.66;
    state.room=level?'Stairs down':'Stairs up';
    if(landed==='Dock')walkToDock();
   }
  }else{
   const [x,z]=floors[state.floor].move(state.hx,state.hz,mx*dt*5.5,-my*dt*5.5);
   if(avatar.walk(x-state.hx,z-state.hz,dt,state.seated))onStep();
   state.hx=x;state.hz=z;state.room=roomAt(state.floor,x,z);
   avatar.position.set(x,.065,state.seated?1.56:z);
   shadow.position.set(x,.079,z);
   if(path.length&&Math.hypot(path[0].x-x,path[0].z-z)<.001){
    path.shift();
    if(!path.length&&stairGoal!==null){
     state.stairs={time:0,then:stairGoal};stairGoal=null;
    }
    if(!path.length&&walkGoal!==null){landed=walkGoal;walkGoal=null}
   }
  }
  shadow.visible=!state.seated;
  avatar.scale.setScalar(1);
  // Both landings, the sand and the staircase use the same ground plane,
  // even when the camera follows the player below the upstairs floor.
  const ground=-level*floorHeight;
  coastStep(t,daylight,ground);
  lighting(daylight);
  parking.root.position.y=ground;
  sand.position.y=ground-.76;
  flights.position.y=ground;
  exterior.visible=!!level;
  floors.forEach((o,i)=>o.model.visible=level===i);
  steam.visible=!level;
  steam.children.forEach((o,i)=>{
   const v=(t*.61+i*.2)%1;
   o.position.set(.34*sin(i*7+v)+v*v*.51,v*1.67,.14*cos(v*3+i));
   o.scale.setScalar(.125*sin(PI*v));
  });
  tank.visible=!level;
  const visit=outing(state.hours,state.days);
  const helpers=advanceHelpers(state,dt,floors,stairPoint);
  const cooking=state.houseJob,chef=cooking?.chef;
  const working=cooking?.phase==='cooking';
  mealProp.visible=working&&level===(chef===0?1:0);
  mealProp.position.set(chef===0?-.89:11.52,(chef===0?3.5:0)+1.205+ground,chef===0?1.18:.48);
  mealProp.rotation.x=chef===1?.12*sin(t*3):0;
  phrase=null;
  pals.forEach(({sitting,sleeping,walker},i)=>{
   const invited=state.guests.includes(i);
   const moving=invited||!!visit.progress;
   sitting.visible=!night&&!level&&!moving;
   walker.visible=!night&&!level&&moving;
   sleeping.visible=night&&level===1;
   sitting.rotation.y=(i?-.12:.12)+.08*sin(t+i);
   sitting.position.y=.298+.012*sin(t*2+i);
   sleeping.position.y=1.187+.014*sin(t*1.5+i);
   const helper=helpers[i];
   if(!night&&helper?.active){
    sitting.visible=false;walker.visible=!!helper.stair||helper.floor===level;
    if(!walker.visible)return;
    walker.walk(helper.x-walker.position.x,helper.z-walker.position.z,dt,false);
    walker.position.set(helper.x,helper.y+ground+.065,helper.z);
    if(helper.arrived){
     walker.rotation.y=PI;
     if(working&&chef===i){
      walker.cook(t,i===1);
      const lines=i?['Your fish is sizzling','I’m turning the fish','Almost ready to serve']:['I’m preparing your fish','This smells delicious','Dinner is almost ready'];
      const point=new T.Vector3(helper.x,helper.y+ground+2.7,helper.z).project(cam);
      phrase={name:i?'Kai':'Nia',line:lines[Math.min(2,Math.floor(cooking.time/3))]+', '+state.playerName+'.',x:50+point.x*50,y:50-point.y*50};
     }
    }
    return;
   }
   if(!walker.visible)return;
   let px=(i?2.2:-.2)+visit.shift;
   state.guestX??=[];
   if(invited){
    const dest=i?10.14:8.73;
    px=Math.min(dest,(state.guestX[i]??px)+dt*2.35);
    state.guestX[i]=px;
   }else state.guestX[i]=px;
   walker.walk(px-walker.position.x,0,dt,false);
   walker.position.set(px,.065,2.81);
   if(visit.progress===1)walker.rotation.y=(i?-1:1)*1.31+.09*sin(t*2+i);
   if(invited)walker.rotation.y=1.44;
   if(!state.guests.length&&visit.speaker===i){
    const pos=new T.Vector3(px,2.76,2.81).project(cam);
    phrase={name:i?'Kai':'Nia',line:chatter(visit),x:50+pos.x*50,y:50-pos.y*50};
   }
  });
  fishes.forEach((o,i)=>{
   const phase=t*.48+i*2.4;
   o.position.set(-9+.65*sin(phase),1.19+.22*sin(t*.68+i*2.1),1.03+.19*cos(phase));
   o.rotation.y=cos(phase)>0?0:PI;o.userData.swim(t,i,1);
  });
  const aspect=innerWidth/innerHeight,parkingView=T.MathUtils.smoothstep(-state.hx,9,24);
  const wide=T.MathUtils.lerp(Math.max(44-parkingView*16,aspect*(24-parkingView*8)),Math.max(12,aspect*8.8),zoom);
  const width=T.MathUtils.lerp(wide,Math.max(3.8,aspect*2.1),tankZoom);
  cam.left=-width/2;cam.right=width/2;cam.top=width/aspect/2;cam.bottom=-cam.top;
  const cx=T.MathUtils.lerp(-4.8-parkingView*12.8,-12.47,zoom),cy=.45+height+zoom*.62,cz=avatar.position.z*zoom;
  cam.position.set(cx+5.7-20*zoom,cy+21.55-4*zoom,cz+25);
  cam.position.lerp(new T.Vector3(-8.83,1.63,5.4),tankZoom);
  cam.lookAt(new T.Vector3(cx,cy,cz).lerp(new T.Vector3(-9,1.21,1.13),tankZoom));
  cam.updateProjectionMatrix();
  renderDaylight(renderer,scene,cam);
  return landed;
 }
 function pick(x,y){
  const ray=new T.Raycaster();ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);
  if(!state.floor&&parking.cars.some(car=>ray.intersectObject(car,true).length))return 'Parking';
  if(!state.floor&&ray.ray.intersectsBox(new T.Box3(new T.Vector3(10.78,.2,-.32),new T.Vector3(12.28,2.13,1.03))))return 'bbq';
  for(const [i,{walker}] of pals.entries()){
   if(walker.visible&&ray.intersectObject(walker,true).length)return i?'Kai':'Nia';
  }
  const seatX=state.floor?couches.Sunroom:couches.Lounge,seatWidth=state.floor?1.11:2.04;
  if(ray.ray.intersectsBox(new T.Box3(new T.Vector3(seatX-seatWidth,.06,.43),new T.Vector3(seatX+seatWidth,1.52,1.89))))return 'seat';
  const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  if(point&&!state.floor&&point.x<-12.6&&floors[0].clear(point.x,point.z))return 'Parking';
  if(!point||Math.abs(point.z)>5.6)return;
  if(Math.abs(point.x)>10.41&&(Math.abs(point.x)>12.66||Math.abs(point.z)>4.3||state.floor&&point.x>0))return;
  return roomAt(state.floor,point.x,point.z);
 }
 function labels(){
  return rooms[state.floor].map((name,i)=>{
   if(name==='Parking'){
    const pos=new T.Vector3(-22.4,2.4,-.7).project(cam);
    return [name,(1+pos.x)*50,(1-pos.y)*50];
   }
   if(name==='Nia’s room'||name==='Kai’s room'){
    const pos=new T.Vector3((i===7?-1:1)*2.01,2.46,-4.64).project(cam);
    return [name,(1+pos.x)*50,(1-pos.y)*50];
   }
   if(i>=6){
    const pos=new T.Vector3(i===6?stairsX:11.52,1.43,i===6?-1.81:-1.74).project(cam);
    return [name,T.MathUtils.clamp((1+pos.x)*50,7,93),(1-pos.y)*50];
   }
   const high=i<3&&state.room===name;
   let c=new T.Vector3((i%3-1)*6.94,high?1.59:i<3?1.04:.1,name==='Upper hall'?(high?1.39:-.45):high?-3.85:i<3?-1.19:5.454).project(cam);
   return [name,(1+c.x)*50,(1-c.y)*50];
  });
 }
 return {tick,pick,enter,restore,fill,watchTank,get viewingTank(){return tankView},get phrase(){return phrase},labels,seat,walkToDock,walkStairs,walkToCar,walkInside,atDock,onOtherFloor:name=>rooms[1-state.floor].includes(name),get viewKey(){return Math.round(cam.position.x*20)},get walking(){return !!path.length||!!state.stairs},get canSit(){return state.room in couches}};
}
