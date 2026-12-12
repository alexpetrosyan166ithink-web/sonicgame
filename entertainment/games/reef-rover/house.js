import * as T from './vendor/three.module.min.js';
import {box,orb,rod,hoop,group,mesh,put,batch,TAU,PI,sin,cos,clock,submarine} from './models.js';
import {species} from './catalog.js';
import {fish} from './fish.js';

export const rooms=[
 ['Kitchen','Stairs up','Dining room','Aquarium','Lounge','Workshop'],
 ['Bedroom','Stairs down','Library','Music room','Landing','Sunroom']
];
export const activity={
 Kitchen:'Cook',Aquarium:'Fish tank',Lounge:'Talk to friends','Dining room':'Share a meal',
 Bedroom:'Sleep',Workshop:'Gear shop',Library:'Open index','Music room':'Play piano',Sunroom:'Watch the sea',
 'Stairs up':'Go upstairs','Stairs down':'Go downstairs',Landing:'Room guide'
};
const oak=0xb66939,pale=0xffe5ad,ivory=0xfff3db,aqua=0x068b91,navy=0x133657,red=0xef633f,sun=0xffaa19;
function human(shirt,hair,skin){
 let g=new T.Group();
 for(let s of [-1,1]){
  orb(g,navy,s*.126,.319,0,.115,.31,.121);
  orb(g,ivory,s*.125,.098,.047,.126,.092,.192);
  orb(g,skin,s*.315,.743,0,.089,.248,.092);
  orb(g,shirt,s*.304,.866,0,.105,.168,.119);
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
 for(let s of [-1,1])orb(g,0x1e1821,s*.132,1.321,.334,.041,.06,.031);
 let o=batch(g);o.scale.setScalar(1.23);o.castShadow=true;return o;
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
  box(g,trim,Math.sign(x)*3.476,.764,0,.164,1.54,5.6);
  box(g,pale,Math.sign(x)*3.476,1.55,0,.192,.083,5.61);
 }
 for(let sign of [-1,1]){
  if(x<=0){
   box(g,trim,3.455,.59,sign*1.88,.135,1.18,1.89);
   box(g,pale,3.455,1.2,sign*1.88,.17,.105,1.94);
  }
  if(z>0){
   box(g,trim,sign*2.242,.48,-2.8,2.45,.96,.11);
   box(g,pale,sign*2.242,.95,-2.8,2.47,.111,.145);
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
 plant(g,-2.82,-2.1);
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
  box(g,aqua,.507,.42,-1.468,3.642,.78,1.364);
  box(g,0x20b9b5,.507,1.1,-2.02,3.673,.903,.372);
  for(let j=0;j<3;j++)box(g,j===1?ivory:sun,j*1.17-.66,1.04,-1.661,.781,.64,.2).rotation.x=-.14;
  table(g,.31,.529,2.24,.988,.406);
  for(let x of [-.739,.445,1.66])orb(g,x<0?sun:0xfe7562,x,1.212,-1.44,.434,.331,.195).rotation.z=x*.14;
  for(let x of [-1.31,2.344])box(g,0x13999a,x,.988,-1.503,.401,.409,1.273);
  box(g,ivory,.322,.511,.457,.644,.094,.42).rotation.y=.222;
  box(g,0x0999ce,.322,.569,.457,.668,.026,.436).rotation.y=.222;
  rod(g,red,[-.331,.451,.441],[-.331,.694,.441],.119);
  if(name==='Sunroom')plant(g,2.625,1.62);
 }else if(name==='Workshop'||name==='Library'){
  box(g,oak,.011,1.171,-2.054,4.808,2.342,1.026);
  for(let y of [.56,1.324,2.09]){
   box(g,0x653929,0,y-.294,-1.48,4.612,.671,.113);
   for(let i=0;i<19;i++)box(g,[sun,red,aqua,navy,ivory][(i+Math.floor(y*3))%5],(i-9)*.227,y-.31,-1.39,.185,.402+.088*cos(i),.27);
  }
  if(name==='Workshop'){
   table(g,-.347,.23,3,.91);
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
  box(g,navy,0,.802,-1.64,3.402,1.604,1);
  for(let n=0;n<20;n++){
   box(g,ivory,(n-9.5)*.155,1.021,-.859,.144,.109,.674);
   if(n%3)box(g,0x171121,(n-9.12)*.155,1.09,-1,.074,.096,.381);
  }
  table(g,0,.42,1.792,.593,.43);
 }else if(name.startsWith('Stairs')){
  for(let j=0;j<9;j++)box(g,oak,0,.151*j,-2.11+(name==='Stairs up'?8-j:j)*.419,3.211,.214,.425);
  for(let x of [-1.55,1.55])rod(g,pale,[x,1.995,name==='Stairs up'?-2.12:1.274],[x,.846,name==='Stairs up'?1.276:-2.117],.078);
 }else{plant(g,2.42,1.288)}
}
export function house(renderer,state){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,100);
 scene.background=new T.TextureLoader().load('art/island.webp');scene.background.colorSpace=T.SRGBColorSpace;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const sunLamp=put(scene,new T.DirectionalLight(0xffe8ba,2.06),-3,11,5);
 sunLamp.castShadow=true;Object.assign(sunLamp.shadow.camera,{left:-13,right:13,top:13,bottom:-13,far:40});sunLamp.shadow.camera.updateProjectionMatrix();
 sunLamp.shadow.mapSize.set(1024,1024);sunLamp.shadow.normalBias=.033;sunLamp.shadow.bias=-.0004;
 scene.add(new T.HemisphereLight(0xfff4dd,0xefa980,1.3));
 const avatar=put(scene,human(sun,0x513125,0xe39a67)),shadow=orb(scene,0x77442f,0,.073,0,.447,.014,.341);
 const floors=rooms.map((names,f)=>{
  let root=new T.Group();
  box(root,0x60361d,0,-.447,0,21.264,.537,11.713);
  names.forEach((name,i)=>room(root,name,(i%3-1)*6.94,(i<3?-1:1)*2.8,i));
  let o=put(scene,batch(root));o.castShadow=o.receiveShadow=true;return o;
 });
 const pals=[put(scene,human(aqua,0x341d18,0x965238),-1.5,.047,2.67),put(scene,human(red,0x221e22,0xd3915e),1.871,.047,2.625)];
 // The deck floats beside the house and the pilot can board the moored rover.
 const dock=new T.Group();
 for(let side of [-1,1]){
  for(let j=0;j<16;j++)box(dock,j%2?0xa5572a:0xc78047,side*11.567,-.387,(j-7.5)*.433,2.22,.282,.409);
  for(let j=0;j<3;j++){
   let x=side*12.545,z=(j-1)*3.19;
   rod(dock,oak,[x,-1.2,z],[x,.375,z],.194);
   rod(dock,pale,[x,.14,z],[x,.327,z],.215);
   if(j<2)rod(dock,ivory,[x,.087,z],[x,.087,z+3.191],.042);
  }
  const ring=hoop(dock,0xfe522a,side*11.603,-.022,1.774,.601,.157);ring.rotation.x=PI/2;
  for(let j=0;j<4;j++)orb(dock,ivory,side*11.603+.595*cos(j*PI/2),-.022,1.774+.595*sin(j*PI/2),.171,.171,.171);
  plant(dock,side*11.397,-2.396);
 }
 const shade=put(scene,batch(dock));shade.castShadow=shade.receiveShadow=true;
 const moored=put(scene,submarine(),14.42,0,1.2);moored.rotation.y=-1.86;moored.scale.setScalar(1.35);
 const tank=group(scene);let fishes=[],t=0;
 function fill(){
  tank.clear();
  fishes=Object.keys(state.tankFish).map(k=>{let o=put(tank,fish(species[k]));o.scale.setScalar(.835);return o});
 }
 function enter(name){
  state.floor=rooms.findIndex(names=>names.includes(name));
  state.room=name;
  let i=rooms[state.floor].indexOf(name);
  avatar.position.set((i%3-1)*6.94,.065,i<3?-1.496:4.08);state.hx=avatar.position.x;state.hz=avatar.position.z;
 }
 if(Number.isFinite(state.hx))avatar.position.set(state.hx,.065,state.hz);else enter(state.room);fill();
 function tick(dt,mx,my){
  t+=dt;clock.value=t;moored.position.y=-.316+.118*sin(t*1.465);
  moored.rotation.z=.046*sin(t*1.36);moored.userData.yellow.color.set(['#ffb200','#00c7bf','#fa396b','#a36aff'][state.paint]);
  let night=state.hours>=19;
  scene.backgroundIntensity=night?.16:.89;sunLamp.color.set(night?0xffad82:0xffedc9);
  const ap=avatar.position;
  let x=T.MathUtils.clamp(ap.x+mx*dt*5.5,-9.81,9.81),z=T.MathUtils.clamp(ap.z-my*dt*5.5,-4.82,5.11);
  if(Math.sign(z)!==Math.sign(ap.z)&&Math.abs(x-Math.round(x/6.94)*6.94)>.933)z=ap.z;
  if(Math.round(x/6.94)!==Math.round(ap.x/6.94)&&Math.abs(Math.abs(z)-2.8)>.864)x=ap.x;
  ap.x=x;ap.z=z;state.hx=x;state.hz=z;ap.y=.065+Math.abs(sin(t*12))*.098*Math.hypot(mx,my);
  shadow.position.set(x,.079,z);
  avatar.rotation.y=Math.atan2(mx,.46-my);
  floors.forEach((o,i)=>o.visible=state.floor===i);
  tank.visible=!state.floor;pals.forEach((o,i)=>{o.visible=!state.floor;o.rotation.y=.48*sin(t+i);o.position.y=.082+.052*sin(t*2+i)});
  fishes.forEach((o,i)=>{o.position.set(-6.91+1.447*sin(t+i*3),1.357+.291*sin(t+i),1.11);o.rotation.y=cos(t+i*3)>0?0:PI;o.userData.swim(t,i,1)});
  const idx=Math.round(x/6.94)+1+(z>=0?3:0);
  state.room=rooms[state.floor][idx];
  const aspect=innerWidth/innerHeight,wide=Math.max(26.55,aspect*17.72);
  cam.left=-wide/2;cam.right=wide/2;cam.top=wide/aspect/2;cam.bottom=-cam.top;
  cam.position.set(5.7,22,25);cam.lookAt(0,.45,0);cam.updateProjectionMatrix();
  renderer.render(scene,cam);
 }
 function pick(x,y){
  const ray=new T.Raycaster();ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);
  const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  if(point&&Math.hypot(point.x-14.42,point.z-1.2)<2.31)return 'sub';
  if(!point||Math.abs(point.x)>10.44||Math.abs(point.z)>6)return;
  let idx=Math.round(point.x/6.94)+1+(point.z>=0?3:0);
  return rooms[state.floor][idx];
 }
 function labels(){
  return rooms[state.floor].map((name,i)=>{
   let c=new T.Vector3((i%3-1)*6.94,i<3?1.04:.1,i<3?-1.19:5.454).project(cam);
   return [name,(1+c.x)*50,(1-c.y)*50];
  });
 }
 return {tick,pick,enter,fill,labels};
}
