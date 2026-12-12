import * as T from './vendor/three.module.min.js';
import {clock,put,cos,sin,PI,TAU,submarine,diver,treasure} from './models.js';
import {fish,coral} from './fish.js';
import {region,localSpecies,species,paints} from './catalog.js';
import {backdrop,arch,wreck,shoal,rocks,particles,toyModels} from './scenery.js';

const {clamp,lerp}=T.MathUtils,rand=Math.random,choose=a=>a[Math.floor(rand()*a.length)];
const xEnd=74, maxY=11.4;
const sizes={angel:1.68,disk:1.33,small:.93,slim:1.3,catch:1.57,shark:3.62};
const project=new T.Vector3();
export function diving(renderer,state){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.1,65);
 const sun=put(scene,new T.DirectionalLight(0xfff7df,2.06),4,10,5);
 put(scene,new T.DirectionalLight(0xa9eeff,1.66),-2,6,-7);
 scene.add(new T.HemisphereLight(0xe1fbff,0x98cce8,1.69));
 const sub=put(scene,submarine()),person=put(scene,diver());
 const particleStep=particles(scene);
 const rock=rocks(),rock2=rocks(),boat=wreck(),gate=arch(),school=shoal();
 const chest=treasure(),toys=toyModels();
 Object.values(toys).forEach(o=>{scene.add(o);o.visible=false});
 const env=new T.Group();scene.add(env);
 const lineGeometry=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]);
 const line=put(scene,new T.Line(lineGeometry,new T.LineBasicMaterial({color:0xffeca9})));line.visible=false;line.frustumCulled=false;
 const p=state.pos;
 let t=0,dx=0,dy=0,angle=0,midX=0,midY=0,span=0,w=0,h=0,scale=0,firstFrame=true;
 let bg,swimmers=[],places=[],schools=[],sights=[],action,nearest,limit,roof,landmark;
 function add(s,x,y,z,size,dir,range=2,anchor=false){
  const plant=s.kind==='Coral';
  swimmers.push({s,x,y,z,size,dir,homeX:x,homeY:y,phase:rand()*6,range,plant,anchor,scanned:false,
    pace:rand()*.42+.36,turn:dir>0?0:PI,weight:Math.round(s.grams*(.78+rand()*.38))});
 }
 function site(type,x,y,obj,id){
  if(obj)put(env,obj,x,y,type==='wreck'?-5:type==='cave'?-2:.65);
  places.push({type,x,y,id,obj});
 }
 function populate(){
  env.clear();swimmers=[];places=[];schools=[];sights=[];nearest=action=landmark=null;
  let zone=region(state.zone),pool=localSpecies(state.zone),cave=p.cave;
  limit=cave?25:xEnd;roof=cave?8.8:maxY;
  bg?.dispose();bg=backdrop(scene,cave?'cave':zone.art);
  scene.fog=new T.Fog(cave?0x007b94:0x0786c1,14,28);
  const pick=type=>pool.filter(s=>type(s)&&!s.rare);
  const common=pick(s=>s.kind==='Fish'),sharks=pick(s=>s.kind==='Shark'),garden=pick(s=>s.kind==='Coral');
  const [hero,sh,tree,dinner,side]=zone.first.map(k=>species[k]);
  if(!cave){
   // Leave the central sight line clear for the first scan.
   add(hero,5.18,5.37,.6,hero.shape==='small'?1.64:2.01,-1,.27,true);
   add(sh,9.88,8.16,-2.32,3.57,-1,1.27,true);
   add(dinner,-2.42,7.56,-1.18,1.62,1,1.49,true);
   add(side,1.82,3.017,-.45,1.29,1,.84,true);
   add(zone.id==='A'?species.sergeant:choose(common),8.13,3.64,0,1.23,-1,.85,true);
   add(zone.id==='A'?species.tang:choose(common),-.61,8.61,-1,1.13,-1,1.02,true);
   add(zone.id==='A'?species.wrasse:choose(common),5.63,2.32,-.32,1.16,-1,.82,true);
   for(let i=0;i<4;i++){
    add(zone.id==='A'?species.chromis:choose(common),2.52+i*.81,8.06+sin(i*5)*.44,-3.1,.77,1,1,true);
   }
   add(tree,-.83,.73,.53,1.56,1);
   add(garden.find(q=>q!==tree),8.86,.69,.76,1.33,1);
   for(let [i,x] of [11.68,-48,61].entries()){
    let o=boat.clone();o.scale.setScalar(i===0?.88:1.05);if(i===1)o.scale.x*=-1;
    site('wreck',x,-1.17,o,'w'+i);
   }
   for(let [i,x] of [-17,39].entries())site('cave',x,-.2,gate.clone(),'c'+i);
  }
  function loot(x,id){
   let o=chest.clone();o.rotation.y=-.33;
   o.userData.lid=o.children[1];site('chest',x,1.19,o,zone.id+id);
  }
  if(cave){loot(-18,'ca');loot(21,'cb');}
  else {loot(15,'a');loot(-51,'b');loot(59,'d');}
  for(let x=-limit;x<limit+6;x+=5){
   let o=(rand()<.5?rock:rock2).clone();
   o.scale.y=.64+rand()*.47;put(env,o,x,-.32,-.14);
   if(cave||x<-3||x>12)add(choose(garden),x+rand()*1.6,.55,rand(),1+rand()*.79,1);
  }
  // Seed at least one of each common species before filling with random schools.
  const stock=[...common,...sharks,...garden].sort(()=>rand()-.5);
  for(let x=-limit+1,i=0;x<limit;x+=1.21,i++){
   if(!cave&&x>-6&&x<14.2)continue;
   let s=stock.pop()||(i%16===0?choose(sharks):choose(common));
   if(s.kind==='Coral'){add(s,x,.55,.86,1.28,1);continue}
   add(s,x,1.92+rand()*(roof-2.12),rand()*3.28-2.66,sizes[s.shape]*(.7+rand()*.51),rand()>.5?-1:1,1+rand()*3);
  }
  for(let s of pool.filter(q=>q.rare===(cave?'cave':'outer reef'))){
   add(s,(rand()<.5?-1:1)*(cave?13+rand()*10:49+rand()*22),3+rand()*(roof-4),-.6,s.id==='whale'?5.17:1.72,1,2);
  }
  for(let x=-limit;x<limit;x+=17){
   const o=put(env,school.clone(),x,3+rand()*5,-8-rand()*6);schools.push([o,x]);
  }
  line.visible=false;firstFrame=true;dx=dy=0;angle=p.dir===1?0:PI;
  Object.values(toys).forEach(o=>o.visible=false);
 }
 function dive(){
  if(action)return;
  p.diving=!p.diving;
  if(p.diving){p.sx=p.x;p.sy=p.y;p.sd=p.dir;p.x=clamp(p.x+1.86*p.dir,-limit,limit)}
 }
 function trigger(toy,f,onDone){
  if(action||!f||f.plant)return false;
  if(!p.diving&&toy!=='net')dive();
  action={f,toy,onDone,elapsed:0};
  return true;
 }
 function tick(dt,mx,my){
  t+=dt;clock.value=t;
  w=innerWidth;h=innerHeight;
  const aspect=w/h,view=Math.max(10.4,15.1/aspect);
  span=view*aspect;
  const camZ=view/(2*Math.tan(41*PI/360));
  const speed=p.diving?(state.gear.fins?6.53:4.35):6.15;
  if(action){
   const {f}=action;
   let tx=f.x-p.dir*2.03;
   mx=clamp((tx-p.x)*1.6,-1,1);my=clamp((f.y-p.y)*1.6,-1,1);
   if(action.toy==='net')mx=my=0;
  }else if(Math.abs(mx)>.12)p.dir=Math.sign(mx);
  dx=lerp(dx,mx*speed,1-Math.exp(-dt*6));dy=lerp(dy,my*speed,1-Math.exp(-dt*6));
  p.x=clamp(p.x+dx*dt,-limit,limit);p.y=clamp(p.y+dy*dt,1.66,roof);
  let ahead=Math.min(4,span*.197)*p.dir;
  midX=lerp(midX,p.x+ahead,firstFrame?1:1-Math.exp(-dt*3.14));
  midY=lerp(midY,5.18+(p.y-5.09)*.57,firstFrame?1:1-Math.exp(-dt*4.71));
  scene.fog.near=camZ-.3;scene.fog.far=camZ+10.4;cam.aspect=aspect;cam.position.set(midX,midY,camZ);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  firstFrame=false;scale=h/view;
  bg.repeat.set(.962,.938);
  bg.offset.set(.019+(midX-3.62)*.013,clamp(.028+(midY-5.18)*.013,0,.062));
  angle=lerp(angle,p.dir>0?0:PI,1-Math.exp(-dt*6.3));
  sub.position.set(p.diving?p.sx:p.x,(p.diving?p.sy:p.y)+.077*sin(1.86*t),p.diving?-1.12:.75);
  let a=p.diving?(p.sd===1?0:PI):angle;
  sub.rotation.set(0,a-cos(a)*.34,p.diving?.03:dy*.032+sin(t*1.47)*.028,'YXZ');
  sub.scale.setScalar(p.diving?.86:1.1);
  sub.userData.prop.rotation.x+=dt*(6+Math.abs(dx)*2.1);
  sub.userData.yellow.color.set(paints[state.paint][1]);
  person.visible=p.diving;person.position.set(p.x,p.y+sin(t*3)*.033,.97);
  person.rotation.set(0,angle-.21*cos(angle),dy*.064,'YXZ');
  person.userData.legs.forEach((leg,i)=>leg.rotation.z=.24*sin(t*6+i*PI));
  particleStep(t,cam,p,dx,dy);
  for(let [o,x] of schools)o.position.x=x+sin(t*.27+x)*4;
  let fade=clamp((state.hours-17)/2,0,1);
  sun.color.setRGB(1,.936-.53*fade,.76-.64*fade);
  scene.backgroundIntensity=1-fade*.49;
  sights=[];
  for(let f of swimmers){
   if(f.caught)continue;
   const {s,phase,homeX,homeY,range}=f;
   const playing=action?.f===f;
   if(Math.abs(homeX-midX)>span*.81+range&&!playing){if(f.m)f.m.visible=false;continue}
   if(!f.plant&&!playing){
    if(f.anchor){
     f.x=homeX+sin(t*.54+phase)*range;
    }else{
     f.x+=dt*f.pace*f.dir;
     if(Math.abs(f.x-homeX)>range||Math.abs(f.x)>=limit)f.dir=f.x>homeX?-1:1;
     f.x=clamp(f.x,-limit,limit);
    }
    f.y=homeY+sin(t*.94+phase)*(f.anchor?.154:.37);
   }
   if(!f.m){
    f.m=put(env,f.plant?coral(s):fish(s));f.m.scale.setScalar(f.size);
   }
   let m=f.m;m.visible=true;
   m.position.set(f.x,f.y,f.z);
   if(!f.plant){
    f.turn=lerp(f.turn,f.dir>0?0:PI,1-Math.exp(-dt*4.7));
    m.rotation.set(.036*sin(phase+t*3),f.turn+.185*cos(phase+t*2.51),.075*cos(t*1.06+phase),'YXZ');
    m.userData.swim(t,phase,playing?1.33:1);
   }
   const height=f.plant?f.size*(s.id==='brain'||s.id==='mush'?.52:1.1):f.size*({shark:.436,disk:.64,angel:.66,small:.44}[s.shape]||.39);
   project.copy(m.position);if(f.plant)project.y+=height*.5;project.project(cam);
   let px=scale*camZ/(camZ-f.z);
   f.cx=(1+project.x)*w*.5;f.cy=(1-project.y)*h*.5;
   f.w=px*f.size*(f.plant?1.44:1);f.h=px*height;
   if(f.cx>10&&f.cx<w-10&&f.cy>10&&f.cy<h-10)sights.push(f);
  }
  line.visible=false;
  if(action){
   const {f,toy,onDone}=action,o=toys[toy];
   const dist=Math.hypot(f.x-p.x,f.y-p.y);
   if(toy==='net'||dist<3.01||action.elapsed>0){
    action.elapsed+=dt;let u=Math.min(1,action.elapsed/(toy==='net'?1:2.5));
    o.visible=true;o.position.set(lerp(p.x,f.x,Math.min(1,u*3)),f.y+sin(PI*u)*(toy==='ball'?1.16:.4),f.z+.21);
    o.scale.setScalar(toy==='net'?1.41-u*.89:1);
    o.rotation.set(0,toy==='ring'?.89:u*6,u*PI*2);
    if(toy==='net'){
     f.m.scale.setScalar(f.size*(1-u*u));
     let r=Math.max(0,(u-.39)/.61);
     f.m.position.lerp(new T.Vector3(p.x,p.y,1),r);
     if(r>0)o.position.copy(f.m.position);
     line.visible=true;const attr=lineGeometry.attributes.position;
     attr.setXYZ(0,p.x,p.y,1);attr.setXYZ(1,...o.position.toArray());attr.needsUpdate=true;
    }
    else{
     f.m.position.y+=.42*sin(TAU*u*2);f.m.position.x+=.86*sin(TAU*u);
     f.m.rotation.z+=.18*cos(TAU*u*2);f.m.position.z+=sin(u*TAU)*.55;
    }
    if(u>=1){
     o.visible=false;if(toy==='net'){f.caught=true;f.m.visible=false}
     action=null;onDone();
    }
   }
  }
  const unblocked=sights.filter(f=>f.cy>h*.138&&f.cy<h*.872&&f.cx>w*.07&&f.cx<w*.947);
  const score=f=>Math.hypot(f.cx-w*.584,f.cy-h*.48)+(f.scanned?40:0);
  nearest=unblocked.sort((a,b)=>score(a)-score(b))[0]||sights[0];
  landmark=null;let best=Infinity;
  for(let l of places){
   const opened=l.type==='chest'&&state.chests[l.id];
   if(l.type==='chest')l.obj.userData.lid.rotation.x=opened?-1.38:0;
   if(opened)continue;
   const dist=Math.hypot(p.x-l.x,p.y-(l.type==='wreck'?2.52:2));
   if(dist<best&&dist<(l.type==='chest'?3.48:4.15)){landmark=l;best=dist}
  }
  renderer.render(scene,cam);
 }
 function pick(x,y){
  let best=Infinity,entry;
  for(let f of sights){
   let d=Math.hypot((x-f.cx)/Math.max(22,f.w*.59),(y-f.cy)/Math.max(22,f.h*.69));
   if(d<1.14&&d<best){entry=f;best=d}
  }
  return entry;
 }
 function jump(x,y,cave=false){
  Object.assign(p,{x,y,cave,diving:false,dir:x>=limit-5?-1:1});populate();
 }
 populate();
 function sonar(){
  return places.filter(l=>l.type==='chest'&&!state.chests[l.id]).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 }
 function nearbyFish(){
  return swimmers.filter(f=>f.s.shape==='catch'&&!f.caught).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
 }
 return {tick,pick,dive,trigger,jump,populate,sonar,nearbyFish,get busy(){return !!action},get sights(){return sights},get target(){return nearest},get landmark(){return landmark}};
}
