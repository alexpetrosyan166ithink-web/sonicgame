import * as T from './vendor/three.module.min.js';
import {clock,sway,put,cos,sin,PI,TAU,submarine,diver,treasure} from './models.js';
import {reefBounds,clearReef,shelfHit} from './reef.js';
import {gardenModels,mountain} from './gardens.js';
import {fish,coral} from './fish.js';
import {region,paints} from './catalog.js';
import {companions} from './friends.js';
import {sectionAt,sectionDepth,nearbySections,sonarTarget,reefSection,distance3,movePilot,turnTo} from './ocean.js';
import {backdrop,arch,wreck,shoal,rocks,crystals,particles,seabed,toyModels} from './scenery.js';
import {underwaterSurface} from './water.js';

const {clamp,lerp}=T.MathUtils;
const project=new T.Vector3();
export function diving(renderer,state){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.1,65);
 const surface=underwaterSurface(scene);
 const sun=put(scene,new T.DirectionalLight(0xfff7df,2.06),4,10,5);
 put(scene,new T.DirectionalLight(0xa9eeff,1.66),-2,6,-7);
 scene.add(new T.HemisphereLight(0xe1fbff,0x98cce8,1.69));
 const sub=put(scene,submarine()),person=put(scene,diver());
 const crew=companions.map(({color,skin,shirt})=>({color,skin,shirt,boat:null,swimmer:null}));
 function crewView(motion,dtFrame){
  const a=p.heading,along=cos(a),across=sin(a);
  for(const [i,friend] of crew.entries()){
   const takingPart=state.crew.includes(i),side=i?1:-1;
   const own=takingPart&&state.ownSubs.includes(i),swim=takingPart&&state.swimming.includes(i);
   if(own&&!friend.boat){
    friend.boat=put(scene,submarine());friend.boat.scale.setScalar(.895);
    friend.boat.userData.yellow.color.set(friend.color);
   }
   if(swim&&!friend.swimmer){
    friend.swimmer=put(scene,diver(friend.skin,friend.color,friend.shirt));
    friend.swimmer.scale.setScalar(.862);
   }
   if(friend.boat)friend.boat.visible=own;
   if(friend.swimmer)friend.swimmer.visible=swim;
   if(!takingPart)continue;
   // In the side view, stack the companions above and below the player.
   // As the camera turns they fan out to port and starboard.
   function position(model,isDiver){
    const span=isDiver?2.31:3.69;
    const stagger=isDiver?1.87:side<0?2.78:-1.34;
    const forward=lerp(stagger,isDiver?1.75:.48,blend);
    const offset=lerp(isDiver?-.71:-2.18,side*span,blend);
    const point={x:p.x+along*forward-across*offset,z:p.z+across*forward+along*offset,
     y:clamp(p.y+side*(isDiver?1.6:2.45)*(1-blend*.88)+(isDiver?.13*sin(t*2+i):0),1.6,p.cave?8.8:11.32),heading:a,diving:isDiver};
    clearReef(point,solids);
    model.position.set(point.x,point.y,point.z);model.rotation.y=-a-poseOffset();
   }
   if(own){
    position(friend.boat,false);
    friend.boat.userData.prop.rotation.x+=dtFrame*motion*18;
   }
   if(swim){
    position(friend.swimmer,true);
    friend.swimmer.userData.legs.forEach((leg,j)=>leg.rotation.z=.23*sin(t*6+j*PI+i));
   }
  }
 }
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
 let lastCenter,lastRow,sonarPos,gardens=[],peaks=[],shelves=[],orbit,nearPeak;
 const plants=gardenModels(),mountains=new Map();
 // Accept saves made before the second horizontal axis was added.
 function loadSection(key,index,row){
  const data=reefSection(state,index,row),group=put(env,new T.Group());
  const blocks=[];
  if(data.peak){
   const {x,z,angle,scale}=data.peak;
   const style=state.zone+state.world;
   if(!mountains.has(style))mountains.set(style,mountain(state.zone,state.world===2));
   const body=put(group,new T.Group(),x,0,z);
   body.rotation.y=angle;body.scale.setScalar(scale);
   data.peak.obj=body;
   for(const part of mountains.get(style)){
    body.add(part.clone());
    const block=reefBounds(part.geometry,x,0,z,scale,scale,angle);
    block.peak=true;blocks.push(block);
   }
  }
  for(const garden of data.gardens){
   const {variant,x,z,angle,size}=garden;
   const o=garden.obj=put(group,plants[variant].clone(),x,0,z);
   o.rotation.y=angle;o.scale.setScalar(size);
   // Kelp bends around the hull. The stone vents and tube sponges are solid.
   if(variant===1||variant===3)blocks.push(reefBounds(o.geometry,x,0,z,size,size,angle));
  }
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
  peaks=active.map(v=>v.peak).filter(Boolean);
  gardens=active.flatMap(v=>v.gardens);
  solids=active.flatMap(v=>v.blocks);
  shelves=solids.filter(r=>r.peak);
 }
 function populate(){
  p.z??=.75;p.heading??=p.dir===-1?PI:0;
  p.sz??=.75;p.sh??=p.sd===-1?PI:0;
  state.reefSeed??=Math.floor(Math.random()*0x7fffffff);
  env.clear();sections.clear();lastCenter=sonarPos=undefined;
  sights=[];nearest=action=landmark=orbit=nearPeak=null;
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
  orbit=null;
  const previousHeading=p.heading+poseOffset();
  p.diving=!p.diving;
  state.swimming=p.diving?[...state.crew]:[];
  if(p.diving){
   // Keep the diver on the pilot's exact spot. Park the sub off the
   // line of sight without adding any travel to the player's position.
   const berth=p.heading+(p.piloting?PI/2:PI);
   p.sx=p.x+3.25*cos(berth);p.sz=p.z+3.25*sin(berth);p.sh=previousHeading;
   const parked={x:p.sx,y:p.y,z:p.sz,heading:p.sh};
   clearReef(parked,solids);p.sy=parked.y;
  }
  stream();clearReef(p,solids,poseOffset());
  throttle=lift=0;
 }
 function trigger(toy,f,onDone){
  if(action||!f||f.plant)return false;
  orbit=null;
  if(!p.diving&&toy!=='net')dive();
  action={f,toy,onDone,elapsed:0,approach:0};
  return true;
 }
 function circle(){
  if(orbit){orbit=null;return}
  if(!nearPeak||action)return;
  const dx=p.x-nearPeak.x,dz=p.z-nearPeak.z;
  orbit={peak:nearPeak,angle:Math.atan2(dz,dx),radius:Math.hypot(dx,dz),time:0};
  p.piloting=true;
 }
 function steer(dt,turn,forward,rise,guided){
  const speed=p.diving?(state.gear.fins?6.53:4.35):6.15;
  if(turn||forward||rise||guided)orbit=null;
  if(orbit){
   const o=orbit;
   o.time=Math.min(16,o.time+dt);
   const a=o.angle+TAU*o.time/16;
   o.radius=lerp(o.radius,9.4,1-Math.exp(-dt*2.2));
   p.x=o.peak.x+cos(a)*o.radius;p.z=o.peak.z+sin(a)*o.radius;
   p.heading=Math.atan2(-sin(a),-cos(a));
   p.y=lerp(p.y,5.45+sin(o.time*PI/8)*1.12,1-Math.exp(-dt*2.1));
   stream();clearReef(p,solids);
   blend=Math.min(1,blend+dt*1.32);throttle=.55;lift=0;
   if(o.time===16)orbit=null;
   return;
  }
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
  }else if(Math.abs(turn)+Math.abs(forward)>.045)p.piloting=true;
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
 }
 function follow(dt){
  const aspect=w/h,view=Math.max(10.4,15.1/aspect);
  const cameraZ=view/(2*Math.tan(41*PI/360));
  // Start with the broadside view for the first scan, then swing behind the
  // pilot. Interpolate an angle instead of passing through the submarine.
  const k=blend*blend*(3-2*blend);
  const delta=p.heading-viewAngle;
  viewAngle+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*11));
  const yaw=lerp(-PI/2,viewAngle,k);
  const len=lerp(cameraZ-p.z,p.diving?5.8:7.6,k);
  const offset=lerp(Math.min(4,view*aspect*.197),0,k);
  const cx=p.x+offset-cos(yaw)*len,cz=p.z-sin(yaw)*len;
  midX=lerp(midX,p.x+offset,firstFrame?1:1-(1-k)*Math.exp(-dt*4.7));
  midY=lerp(midY,5.18+(p.y-5.09)*.57,firstFrame?1:1-Math.exp(-dt*4.71));
  cam.position.set(cx+midX-p.x-offset,lerp(midY,p.y+(p.diving?1.95:3.08),k),cz);
  if(k===1){
   // Pan to the side for the middle of a lap, leaving the summit and
   // the seabed visible beside the pilot. Normal steering stays centered.
   const panorama=orbit?T.MathUtils.smoothstep(Math.min(orbit.time,16-orbit.time),0,1.8):0;
   cam.position.x-=panorama*6.8*sin(viewAngle);
   cam.position.z+=panorama*6.8*cos(viewAngle);
   cam.position.y+=panorama*1.45;
   // Keep the camera on the player's side of a ridge when turning back.
   let length=1;
   for(const r of shelves){
    const hit=shelfHit(p,cam.position,r);
    if(hit!==undefined)length=Math.min(length,Math.max(.18,hit-.08));
   }
   cam.position.x=lerp(p.x,cam.position.x,length);
   cam.position.z=lerp(p.z,cam.position.z,length);
   cam.position.y+=4*(1-length);
   const look=(5+panorama*1.6)*length;
   if(!p.cave)cam.position.y=Math.min(cam.position.y,12.86);
   cam.lookAt(p.x+look*cos(viewAngle),p.y+.32-panorama*.82,p.z+look*sin(viewAngle));
  }else{
   if(!p.cave)cam.position.y=Math.min(cam.position.y,12.86);
   cam.lookAt(midX+k*5*cos(viewAngle),lerp(midY,p.y+.32,k),p.z+k*5*sin(viewAngle));
  }
  cam.aspect=aspect;cam.fov=lerp(41,Math.max(60,74/aspect),k);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  scene.fog.near=lerp(cameraZ-.3,13,k);scene.fog.far=lerp(cameraZ+10.4,p.cave?28:37,k);
  firstFrame=false;
  // In chase view only the distant water and surface light remain on
  // the backdrop. All visible ridges are part of the navigable reef.
  const crop=p.cave?0:k*.49;
  bg.repeat.set(.962,.938-crop);
  bg.offset.set(.019+lerp((midX-3.62)*.013,viewAngle/PI+(p.x+p.z)*.006,k),crop+clamp(.028+(p.y-5.09)*.008,0,.062));
  floor(t,p,k,solids);
 }
 function tick(dt,mx,my,rise=0,guided=false){
  t+=dt;clock.value=t;
  w=innerWidth;h=innerHeight;
  steer(dt,mx,my,rise,guided);follow(dt);
  surface(t,p,state.hours);
  sub.position.set(p.diving?p.sx:p.x,p.diving?p.sy:p.y,p.diving?p.sz:p.z);
  sub.rotation.set(0,-(p.diving?p.sh:p.heading+poseOffset()),p.diving?0:lift*.21,'YXZ');
  sub.scale.setScalar(p.diving?.86:1.1);
  sub.visible=!p.diving||sub.position.distanceTo(cam.position)>4.7;
  const motion=Math.min(1,Math.hypot(throttle,lift));
  crewView(motion,dt);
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
  nearPeak=null;
  for(const peak of peaks){
   peak.obj.visible=blend>0&&peak.obj.position.distanceTo(cam.position)<42;
   if(peak.obj.visible&&Math.hypot(p.x-peak.x,p.z-peak.z)<12)nearPeak=peak;
  }
  for(const g of gardens)g.obj.visible=blend>0&&g.obj.position.distanceTo(cam.position)<22;
  particleStep(t,cam,p,throttle*(p.diving?4.35:6.15),lift*6.15,gardens);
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
   if(depth>near&&depth<scene.fog.far-2&&f.cx>10&&f.cx<w-10&&f.cy>10&&f.cy<h-10&&
    (!blend||!shelves.some(r=>shelfHit(cam.position,f,r)!==undefined)))sights.push(f);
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
  state.swimming=[];
  Object.assign(p,{x,y,z,heading,cave,diving:false,piloting});populate();
 }
 if(!state.home)populate();
 function sonar(){
  if(!sonarPos||state.chests[sonarPos.target.id]||distance3(p,sonarPos)>3)sonarPos={x:p.x,y:p.y,z:p.z,target:sonarTarget(state)};
  return sonarPos.target;
 }
 function nearbyFish(){
  return swimmers.filter(f=>f.s.kind==='Fish'&&!f.caught).sort((a,b)=>distance3(a,p)-distance3(b,p))[0];
 }
 return {tick,pick,dive,trigger,jump,populate,sonar,nearbyFish,circle,active:f=>swimmers.includes(f),get orbiting(){return !!orbit},get nearPeak(){return nearPeak},get busy(){return !!action},get sights(){return sights},get target(){return nearest},get landmark(){return landmark}};
}
