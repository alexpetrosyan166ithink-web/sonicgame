import * as T from './vendor/three.module.min.js';
import {clock,sway,put,cos,sin,PI,TAU,submarine,diver,treasure} from './models.js';
import {reefBounds,clearReef} from './reef.js';
import {fish,coral} from './fish.js';
import {region,paints} from './catalog.js';
import {sectionAt,sectionDepth,nearbySections,reefSection,distance3,movePilot,turnTo} from './ocean.js';
import {backdrop,arch,wreck,shoal,rocks,crystals,particles,seabed,toyModels} from './scenery.js';

const {clamp,lerp}=T.MathUtils;
const project=new T.Vector3();
export function diving(renderer,state){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.1,65);
 const sun=put(scene,new T.DirectionalLight(0xfff7df,2.06),4,10,5);
 put(scene,new T.DirectionalLight(0xa9eeff,1.66),-2,6,-7);
 scene.add(new T.HemisphereLight(0xe1fbff,0x98cce8,1.69));
 const sub=put(scene,submarine()),person=put(scene,diver());
 sway(sub.userData.yellow);
 const particleStep=particles(scene);
 const rock=rocks(),rock2=rocks(),gems=crystals(),boat=wreck(),gate=arch(),school=shoal();
 const chest=treasure(),toys=toyModels();
 Object.values(toys).forEach(o=>{scene.add(o);o.visible=false});
 const env=new T.Group();scene.add(env);
 const lineGeometry=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]);
 const line=put(scene,new T.Line(lineGeometry,new T.LineBasicMaterial({color:0xffeca9})));line.visible=false;line.frustumCulled=false;
 const p=state.pos;
 let t=0,throttle=0,lift=0,viewAngle=0,blend=0,midX=0,midY=0,w=0,h=0,firstFrame=true;
 let bg,swimmers=[],places=[],schools=[],reefs=[],solids=[],sights=[],action,nearest,landmark;
 const sections=new Map(),floor=seabed(scene),coralShapes=new Map();
 const poseOffset=()=>p.piloting?0:(p.diving?.21:.34);
 let lastCenter,lastRow;
 // Accept saves made before the second horizontal axis was added.
 function loadSection(key,index,row){
  const data=reefSection(state,index,row),group=put(env,new T.Group());
  const blocks=[];
  // Build collision data before visibility culling. Objects behind the camera
  // and those on a neighbouring tile must be solid even before first render.
  for(const f of data.swimmers){
   f.group=group;
   if(!f.plant)continue;
   if(!coralShapes.has(f.s.id))coralShapes.set(f.s.id,coral(f.s).geometry);
   const shape=coralShapes.get(f.s.id);
   blocks.push(reefBounds(shape,f.x,f.y,f.z,f.size,f.size,0,'coral'));
  }
  for(const l of data.places){
   const isBoat=l.type==='wreck',isGate=l.type==='cave';
   l.obj=put(group,(isBoat?boat:isGate?gate:chest).clone(),l.x,l.y,l.z);
   if(isGate)blocks.push(reefBounds(gate.geometry,l.x,l.y,l.z));
   if(isBoat){
    l.obj.scale.setScalar(l.scale);
    if(l.flip)l.obj.scale.x*=-1;
   }else if(!isGate){
    l.obj.rotation.y=-.33;l.obj.userData.lid=l.obj.children[1];
   }
  }
  for(const r of data.rocks){
   r.obj=put(group,(r.crystal?gems:r.variant?rock:rock2).clone(),r.x,-.32,r.z);
   r.obj.scale.y=r.scale;
   if(Math.abs(r.z)>.2)r.obj.rotation.y=sin(r.x+r.z)*1.43;
   blocks.push(reefBounds(r.obj.geometry,r.x,r.obj.position.y,r.z,1,r.scale,r.obj.rotation.y,.11));
  }
  for(const s of data.schools)s.obj=put(group,school.clone(),s.x,s.y,s.z);
  sections.set(key,{...data,group,blocks});
 }
 function stream(){
  const center=sectionAt(p.x),row=sectionAt(p.z,sectionDepth);
  if(center===lastCenter&&row===lastRow)return;
  lastCenter=center;lastRow=row;
  const window=nearbySections(p.x,p.z);
  // Instances share geometry and materials with their templates.
  for(const [key,part] of sections)if(!window.has(key)){
   env.remove(part.group);sections.delete(key);
  }
  for(const [key,coords] of window)if(!sections.has(key))loadSection(key,...coords);
  const active=[...sections.values()];
  swimmers=active.flatMap(v=>v.swimmers);
  places=active.flatMap(v=>v.places);
  schools=active.flatMap(v=>v.schools);
  reefs=active.flatMap(v=>v.rocks);
  solids=active.flatMap(v=>v.blocks);
 }
 function populate(){
  p.z??=.75;p.heading??=p.dir===-1?PI:0;
  p.sz??=.75;p.sh??=p.sd===-1?PI:0;
  state.reefSeed??=Math.floor(Math.random()*0x7fffffff);
  env.clear();sections.clear();lastCenter=undefined;
  sights=[];nearest=action=landmark=null;
  bg?.dispose();bg=backdrop(scene,p.cave?'cave':state.world===2?'sapphire':region(state.zone).art);
  scene.fog=new T.Fog(p.cave?0x007b94:state.world===2?0x096ec6:0x0786c1,14,28);
  stream();
  line.visible=false;firstFrame=true;throttle=lift=0;
  blend=p.piloting?1:0;viewAngle=p.heading;
  clearReef(p,solids,poseOffset());
  if(p.diving){
   const parked={x:p.sx,y:p.sy,z:p.sz,heading:p.sh};
   clearReef(parked,solids);p.sy=parked.y;
  }
  Object.values(toys).forEach(o=>o.visible=false);
 }
 function dive(){
  if(action)return;
  const previousHeading=p.heading+poseOffset();
  p.diving=!p.diving;
  if(p.diving){
   p.sx=p.x;p.sy=p.y;p.sz=p.z;p.sh=previousHeading;
   p.x+=2.4*cos(p.heading);p.z+=2.4*sin(p.heading);
  }
  stream();clearReef(p,solids,poseOffset());
  throttle=lift=0;
 }
 function trigger(toy,f,onDone){
  if(action||!f||f.plant)return false;
  if(!p.diving&&toy!=='net')dive();
  action={f,toy,onDone,elapsed:0,approach:0};
  return true;
 }
 function steer(dt,turn,forward,rise,guided){
  const speed=p.diving?(state.gear.fins?6.53:4.35):6.15;
  // If an animal is behind an impassable arch, always give control back.
  if(action&&!action.elapsed&&action.toy!=='net'&&(turn||forward||rise||(action.approach+=dt)>10))action=null;
  if(action){
   const {f,toy}=action;
   // The diver swims up to the selected animal in all three axes.
   const gap=Math.hypot(f.x-p.x,f.z-p.z);
   if(toy!=='net'&&!action.elapsed&&distance3(p,f)>3){
    turn=clamp(turnTo(p,f)*2,-1,1);
    forward=clamp(gap-1.95,0,1)*Math.max(0,cos(turnTo(p,f)));
    rise=clamp(f.y-p.y,-1,1);
    if(Math.abs(f.z-p.z)>2.5||gap>6)p.piloting=true;
   }else forward=rise=turn=0;
  }else if(Math.abs(turn)+Math.abs(forward)+Math.abs(rise)>.045)p.piloting=true;
  const response=action?1:1-Math.exp(-dt*10);
  // Accelerate smoothly but brake each axis immediately on release.
  throttle=forward?lerp(throttle,forward,response):0;
  lift=rise?lerp(lift,rise,response):0;
  blend=Math.min(1,blend+(p.piloting?dt*1.32:0));
  const {x,y,z}=p;
  if(turn||throttle||lift)movePilot(p,dt,turn,throttle,lift,speed,solids,guided||!!action,poseOffset());
  stream();
  if(x===p.x&&z===p.z)throttle=0;
  if(y===p.y)lift=0;
  particleStep(t,cam,p,throttle*speed,lift*speed);
 }
 function follow(dt){
  const aspect=w/h,view=Math.max(10.4,15.1/aspect);
  const cameraZ=view/(2*Math.tan(41*PI/360));
  // Start with the broadside view for the first scan, then swing behind the
  // pilot. Interpolate an angle instead of passing through the submarine.
  const k=blend*blend*(3-2*blend);
  const delta=p.heading-viewAngle;
  viewAngle+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*11));
  const yaw=lerp(-PI/2,viewAngle-.32,k);
  const len=lerp(cameraZ-p.z,p.diving?5.8:7.6,k);
  const offset=lerp(Math.min(4,view*aspect*.197),0,k);
  const cx=p.x+offset-cos(yaw)*len,cz=p.z-sin(yaw)*len;
  midX=lerp(midX,p.x+offset,firstFrame?1:1-Math.exp(-dt*4.7));
  midY=lerp(midY,5.18+(p.y-5.09)*.57,firstFrame?1:1-Math.exp(-dt*4.71));
  cam.position.set(cx+midX-p.x-offset,lerp(midY,p.y+(p.diving?1.65:2.34),k),cz);
  cam.lookAt(midX+k*5*cos(viewAngle),lerp(midY,p.y+.04,k),p.z+k*5*sin(viewAngle));
  cam.aspect=aspect;cam.fov=lerp(41,Math.max(60,74/aspect),k);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  scene.fog.near=lerp(cameraZ-.3,11,k);scene.fog.far=lerp(cameraZ+10.4,28,k);
  firstFrame=false;
  bg.repeat.set(.962,.938);
  bg.offset.set(.019+lerp((midX-3.62)*.013,viewAngle/PI+(p.x+p.z)*.006,k),clamp(.028+(p.y-5.09)*.008,0,.062));
  floor(t,p,k,solids);
 }
 function tick(dt,mx,my,rise=0,guided=false){
  t+=dt;clock.value=t;
  w=innerWidth;h=innerHeight;
  steer(dt,mx,my,rise,guided);follow(dt);
  sub.position.set(p.diving?p.sx:p.x,p.diving?p.sy:p.y,p.diving?p.sz:p.z);
  sub.rotation.set(0,-(p.diving?p.sh:p.heading+poseOffset()),p.diving?0:lift*.21,'YXZ');
  sub.scale.setScalar(p.diving?.86:1.1);
  sub.visible=!p.diving||sub.position.distanceTo(cam.position)>4.7;
  const motion=Math.min(1,Math.hypot(throttle,lift));
  if(!p.diving)sub.userData.prop.rotation.x+=dt*motion*19;
  sub.userData.yellow.color.set(paints[state.paint][1]);
  person.visible=p.diving;person.position.set(p.x,p.y,p.z);
  person.rotation.set(0,-p.heading-poseOffset(),lift*.46,'YXZ');
  person.userData.legs.forEach((leg,i)=>leg.rotation.z=.24*motion*sin(t*6+i*PI));
  for(let {obj,x} of schools){
   obj.position.x=x+sin(t*.27+x)*4;obj.visible=obj.position.distanceTo(cam.position)<23;
  }
  for(const {obj,z} of reefs){
   obj.visible=blend?obj.position.distanceTo(cam.position)<26:Math.abs(z)<4;
  }
  const scale=h*.5/Math.tan(cam.fov*PI/360);
  let fade=clamp((state.hours-17)/2,0,1);
  sun.color.setRGB(1,.936-.53*fade,.76-.64*fade);
  scene.backgroundIntensity=1-fade*.49;
  sights=[];
  for(let f of swimmers){
   if(f.caught)continue;
   const {s,phase,homeX,homeY,range}=f;
   const playing=action?.f===f;
   if((Math.abs(homeX-p.x)>30+range||Math.abs(f.homeZ-p.z)>31)&&!playing){if(f.m)f.m.visible=false;continue}
   if(!f.plant&&!playing){
    if(f.anchor){
     f.x=homeX+sin(t*.54+phase)*range;
    }else{
     f.x+=dt*f.pace*f.dir;
     if(Math.abs(f.x-homeX)>range)f.dir=f.x>homeX?-1:1;
    }
    if(!f.anchor)f.z=f.homeZ+sin(t*.48+phase)*1.37;
    f.y=homeY+sin(t*.94+phase)*(f.anchor?.154:.37);
   }
   const height=f.plant?f.size*(s.id==='brain'||s.id==='mush'?.52:1.1):f.size*({shark:.436,disk:.64,butterfly:.64,box:.47,angel:.66,small:.44}[s.shape]||.39);
   project.set(f.x,f.y+(f.plant?height*.5:0),f.z).applyMatrix4(cam.matrixWorldInverse);
   const depth=-project.z;
   const px=scale/Math.max(.1,depth);
   project.applyMatrix4(cam.projectionMatrix);
   const near=blend===0?cam.position.z-4:Math.max(2.6,f.size*1.45);
   if(!playing&&((!blend&&f.z< -4)||depth<near||depth>scene.fog.far-1||Math.abs(project.x)>1+px*f.size/w*2||Math.abs(project.y)>1+px*height/h*2)){
    if(f.m)f.m.visible=false;continue;
   }
   if(!f.m){
    f.m=put(f.group,f.plant?coral(s):fish(s));f.m.scale.setScalar(f.size);
   }
   let m=f.m;m.visible=true;
   m.position.set(f.x,f.y,f.z);
   if(!f.plant){
    const direction=(f.dir>0?0:PI)-(f.anchor?0:f.dir*Math.atan(.66*cos(t*.48+phase)/f.pace));
    f.turn=lerp(f.turn,direction,1-Math.exp(-dt*4.7));
    m.rotation.set(.036*sin(phase+t*3),f.turn+.185*cos(phase+t*2.51),.075*cos(t*1.06+phase),'YXZ');
    m.userData.swim(t,phase,playing?1.33:1);
   }
   f.cx=(1+project.x)*w*.5;f.cy=(1-project.y)*h*.5;
   const facing=Math.abs(sin(f.turn+(blend?viewAngle:-PI/2)));
   f.w=Math.min(w*.55,px*f.size*(f.plant?1.44:.36+.64*facing));f.h=Math.min(h*.57,px*height);
   if(depth>near&&depth<scene.fog.far-2&&f.cx>10&&f.cx<w-10&&f.cy>10&&f.cy<h-10)sights.push(f);
  }
  line.visible=false;
  if(action){
   const {f,toy,onDone}=action,o=toys[toy];
   const dist=distance3(f,p);
   if(toy==='net'||dist<3.01||action.elapsed>0){
    action.elapsed+=dt;let u=Math.min(1,action.elapsed/(toy==='net'?1:2.5));
    o.visible=true;o.position.set(lerp(p.x,f.x,Math.min(1,u*3)),lerp(p.y,f.y,Math.min(1,u*3))+sin(PI*u)*(toy==='ball'?1.16:.4),lerp(p.z,f.z,Math.min(1,u*3))+.21);
    o.scale.setScalar(toy==='net'?1.41-u*.89:1);
    o.rotation.set(0,toy==='ring'?.89:u*6,u*PI*2);
    if(toy==='net'){
     f.m.scale.setScalar(f.size*(1-u*u));
     let r=Math.max(0,(u-.39)/.61);
     f.m.position.lerp(new T.Vector3(p.x,p.y,p.z),r);
     if(r>0)o.position.copy(f.m.position);
     line.visible=true;const attr=lineGeometry.attributes.position;
     attr.setXYZ(0,p.x,p.y,p.z);attr.setXYZ(1,...o.position.toArray());attr.needsUpdate=true;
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
   const wreck=l.type==='wreck';
   const camDistance=cam.position.distanceTo(l.obj.position);
   l.obj.visible=camDistance>(wreck?6.7:l.type==='cave'?3.6:1.5)&&camDistance<27&&(blend>0||Math.abs(l.z)<6);
   const opened=l.type==='chest'&&state.chests[l.id];
   if(l.type==='chest')l.obj.userData.lid.rotation.x=opened?-1.38:0;
   if(opened)continue;
   const dist=Math.hypot(p.x-l.x,p.y-(wreck?2.52:2),p.z-l.z);
   if(dist<best&&dist<(l.type==='chest'?3.48:wreck?6.38:4.9)){landmark=l;best=dist}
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
 function jump(x,y,cave=false,z=.75,heading=0,piloting=false){
  Object.assign(p,{x,y,z,heading,cave,diving:false,piloting});populate();
 }
 if(!state.home)populate();
 function sonar(){
  return places.filter(l=>l.type==='chest'&&!state.chests[l.id]).sort((a,b)=>distance3(a,p)-distance3(b,p))[0];
 }
 function nearbyFish(){
  return swimmers.filter(f=>f.s.kind==='Fish'&&!f.caught).sort((a,b)=>distance3(a,p)-distance3(b,p))[0];
 }
 return {tick,pick,dive,trigger,jump,populate,sonar,nearbyFish,active:f=>swimmers.includes(f),get busy(){return !!action},get sights(){return sights},get target(){return nearest},get landmark(){return landmark}};
}
