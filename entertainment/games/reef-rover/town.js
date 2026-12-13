import * as T from './vendor/three.module.min.js';
import {group,put,mesh,PI,clock,sin,cos} from './models.js';
import {human} from './house.js';
import {paints} from './catalog.js';
import {coupe} from './coupe.js';
import {neighborhood} from './neighborhood.js';
import {atPier,atHouse,atMarket,baseX,nearDoor,nearCar,nearHouse,nearSub,subX,walk,drive,clearFoot,canPark} from './road.js';
import {sensors,nearest} from './vehicle.js';
import {companions} from './friends.js';
import {point,currentRoad,routePoint,placeAt,clamp} from './city.js';
import {district} from './district.js';
import {followCar} from './drivers.js';
import {nearShelf,sections} from './groceries.js';
import {skyLighting,renderDaylight} from './visuals.js';
import {setDriveScenery} from './city-ground.js';

export function town(renderer,s,footstep){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,1,.11,305);
 const sky=put(scene,new T.HemisphereLight(0xe5f5ff,0xffc69c,1.72));
 const sun=put(scene,new T.DirectionalLight(0xffeed3,2.17));
 scene.add(sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=2;
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:72});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00026;sun.shadow.normalBias=.027;
 const street=neighborhood(scene);
 const lighting=skyLighting(scene);
 const scenery=[...scene.children];
 const car=put(scene,coupe()),avatar=put(scene,human(0xffaa19,0x513125,0xe39a67));
 avatar.scale.setScalar(.77);
 const otherCars=companions.map((_,i)=>put(scene,car.neighbor(i)));
 const friends=companions.map(({shirt,hair,skin})=>{
  const friend=put(scene,human(shirt,hair,skin));friend.scale.setScalar(.73);
  return friend;
 });
 const headlamps=put(car,new T.SpotLight(0xfff6d8,0,28,.48,.72,1.35),0,.74,-2.41);
 headlamps.target=group(car,0,0,-9);
 const existing=new Set(scene.children);
 const activity=district(scene,car);
 setDriveScenery([...scenery,...scene.children.filter(o=>!existing.has(o))]);
 const officer=put(scene,human(0x1e3656,0x282c32,0xba8a68));officer.scale.setScalar(.78);
 const marker=new T.Vector3();
 let t=0,orientation,previous;
 function frame(trip,x,z,y=0){
  const p=point(currentRoad(trip),trip.d),side=x-baseX(trip);
  return new T.Vector3(p.x+side*cos(p.yaw)+z*sin(p.yaw),(p.y||0)+y,p.z-side*sin(p.yaw)+z*cos(p.yaw));
 }
 function tick(dt,mx=0,my=0,brake=false){
  t+=dt;clock.value=t;
  const trip=s.trip,day=1-T.MathUtils.smoothstep(s.hours,17.35,19);
  const lastX=trip.x,lastZ=trip.z;
  let event;
  if(trip.mode==='drive'){
   if(dt)event=drive(trip,dt,mx,my,s.hours,brake);
  }else if(trip.mode==='foot'){
   const offset=atPier(trip)?-.12:.606;
   event=walk(trip,dt,cos(offset)*mx-sin(offset)*my,-sin(offset)*mx-cos(offset)*my);
  }else if(trip.mode==='board'){
   trip.timer+=dt;if(trip.timer>1.24)event='sail';
  }
  const driving=trip.mode==='drive',pier=atPier(trip);
  if(!trip.escorts)trip.escorts=companions.map((_,i)=>{
   if(i===0)return {mode:'foot',street:'coast',d:-5.86,lane:-5.88,dir:1,parkYaw:-PI/2,speed:0};
   if(driving&&!atHouse(trip)){
    const car=routePoint(trip,-7*(i+1)),r=nearest(car.x,car.z,currentRoad(trip),car.yaw);
    return {mode:'drive',street:r.road,d:r.d,lane:r.lane,dir:trip.dir||1,car,speed:0,trail:[]};
   }
   const house=atHouse(trip),d=house?(i?5.86:-5.86):trip.d+(pier?-1:1)*7*(i+1);
   return {mode:'drive',street:currentRoad(trip),d,lane:house?-5.88:-3.3,dir:trip.dir||1,parkYaw:house?-PI/2:null,speed:0};
  });
  const pose=routePoint(trip),{x,z,yaw}=pose,h=pose.y||0;
  const desired=yaw;
  if(previous!==trip||orientation===undefined)orientation=desired;
  else orientation+=Math.atan2(sin(desired-orientation),cos(desired-orientation))*(1-Math.exp(-dt*12));
  previous=trip;
  car.position.set(x,h+.063+(trip.bump>0?.074*sin(t*21):0),z);
  car.rotation.set(pose.pitch||0,orientation,0,'YXZ');
  car.drive(dt,trip.speed,trip.steer,driving,day<.5||trip.lights,s.crew.filter(i=>s.riding.includes(i)));
  otherCars.forEach((model,i)=>{
   if(i===0){
    const p=point('coast',-5.86,-5.88);
    model.visible=Math.hypot(p.x-x,p.z-z)<120;
    model.position.set(p.x,(p.y||0)+.071,p.z);model.rotation.set(0,-PI/2,0);
    model.roll(dt,0,false,0);trip.escorts[i].speed=0;
    return;
   }
   const joins=s.hours<19&&!(s.crew.includes(i)&&s.riding.includes(i));
   model.visible=joins||atHouse(trip);if(!model.visible)return;
   const behind=trip.police?14:7;
   const p=driving&&joins?followCar(trip.escorts[i],trip,dt,behind+i*7,
    [pose,...(trip.nearby||[]).filter(o=>o.id!=='friend'),...otherCars.filter((m,j)=>j!==i&&m.visible).map(m=>({x:m.position.x,z:m.position.z,yaw:m.rotation.y}))]):
    atHouse(trip)?point('coast',i?5.86:-5.86,-5.88):point(currentRoad(trip),trip.d+(pier?-1:1)*7*(i+1),-3.3);
   model.position.set(p.x,(p.y||0)+.071,p.z);
   model.rotation.set(p.pitch||0,atHouse(trip)&&!driving?-PI/2:p.yaw+(!driving&&trip.dir<0?PI:0),0,'YXZ');
   model.roll(dt,driving?trip.escorts[i].speed:0,driving&&joins,trip.escorts[i].wheel||0);
  });
  friends.forEach((friend,i)=>{
   friend.visible=!driving&&s.crew.includes(i)&&!(trip.mode==='board'&&trip.timer>.98);
   if(!friend.visible)return;
   const side=i?1:-1;
   const slot=[[0,side*1.38],[-1.36,side*.69],[1.36,side*.69],[0,-side*1.51]]
    .find(([dx,dz])=>clearFoot(trip,trip.x+dx,trip.z+dz))||[0,0];
   const next=frame(trip,trip.x+slot[0],trip.z+slot[1],.075);
   const board=trip.mode==='board'?Math.min(1,trip.timer):0;
   friend.walk(next.x-friend.position.x,next.z-friend.position.z,dt,board>.72);friend.position.copy(next);
   if(board){
    friend.position.lerp(new T.Vector3(subX,1,z+(s.ownSubs.includes(i)?-side*7.9:0)),board);
    friend.position.y+=sin(board*PI);
   }
  });
  headlamps.intensity=driving?(trip.lights?250:145*(1-day)):0;
  avatar.visible=!driving;
  if(avatar.visible){
   const sit=trip.mode==='board',u=sit?Math.min(1,trip.timer/.64):0;
   const next=frame(trip,trip.x,trip.z,.075);
   if(avatar.walk(event?0:next.x-avatar.position.x,event?0:next.z-avatar.position.z,dt,u>.65))footstep();
   avatar.position.copy(next);
   if(sit){
    avatar.position.lerp(new T.Vector3(subX-.21,1.247,z+.53),u);
    avatar.position.y+=sin(u*PI)*1.04;avatar.rotation.y=.11;
   }else if(!trip.walk&&!mx&&!my)avatar.rotation.y=pier?-.43:point(currentRoad(trip),trip.d).yaw+.33;
  }
  street(t,day,paints[s.paint][1],x< -190);
  trip.nearby=[...activity(trip,t,dt,pose),...otherCars.filter(m=>m.visible).map(m=>({x:m.position.x,z:m.position.z,yaw:m.rotation.y,w:1.12,l:2.44,id:'friend'}))];
  if(driving)trip.sensor=sensors(trip);
  officer.visible=trip.mode==='custody';
  if(officer.visible){officer.position.copy(frame(trip,trip.x-.9,trip.z+1.2,.075));officer.rotation.y=PI}
  lighting(day);
  sky.intensity=.23+day*.5;
  sky.color.set(0x92aeff).lerp(new T.Color(0xe6f7ff),day);sun.intensity=.23+day*2.65;
  sun.position.set(x+11,h+21,z+8);sun.target.position.set(x,h,z);
  cam.aspect=innerWidth/innerHeight;
  if(driving){
   const rear=trip.camera===1,wide=trip.camera===2||!!trip.police;
   const vel=Math.abs(trip.speed)/89.408;
   const follow=rear?-6.6:wide?15:8.16;
   const height=rear?3.74:wide?7.01:3.33+vel*1.27;
   const a=wide&&!rear?yaw+.18:yaw;
   cam.position.set(x+follow*sin(a),h+height-follow*Math.sin(pose.pitch),z+follow*cos(a));
   if(currentRoad(trip)==='coast'&&trip.d<10&&x<1.5){
    const u=clamp((1.5-x)/4,0,1);
    cam.position.lerp(new T.Vector3(x+8,h+7,z+10),u);
   }
   const focus=rear?-4.4:wide?-1.17:3.26;
   cam.lookAt(x-focus*sin(yaw),h+1.11+focus*Math.sin(pose.pitch),z-focus*cos(yaw));
   cam.fov=rear?59:wide?57:49+vel*11;
  }else if(trip.watch){
   cam.position.set(-151,11.57,-116);cam.lookAt(-164,7.04,-131);cam.fov=52;
  }else if(pier){
   const center=7.16+trip.x*.48,zoom=Math.max(1,1.68/cam.aspect);
   cam.position.set(center-2.17,8.64*zoom,z+13.88*zoom);cam.lookAt(center,.51,z);cam.fov=53;
  }else{
   const center=atHouse(trip)?.61*trip.lane+.39*trip.x:-2.18,base=baseX(trip);
   cam.position.copy(frame(trip,base+center+(atHouse(trip)?10.58:7.82),7.17,atHouse(trip)?6.44:4.26));
   cam.lookAt(frame(trip,base+center,1,1.45));cam.fov=56;
  }
  cam.updateProjectionMatrix();renderDaylight(renderer,scene,cam);
  return event;
 }
 function project(which){
  const trip=s.trip;
  const obj=which==='shopDoor'||which==='venue'?frame(trip,baseX(trip)-8.34,0,3.03):
   which.startsWith('berth')?frame(trip,subX+1.5,which==='berth0'?7.9:-7.9,2.69):
   which==='sub'?frame(trip,subX,0,3.13):which==='car'?frame(trip,baseX(trip)+trip.lane,0,1.81):frame(trip,-8.5,0,2.53);
  marker.copy(obj).project(cam);return [(1+marker.x)*50,(1-marker.y)*50];
 }
 function pick(cx,cy){
  const ray=new T.Raycaster();
  ray.setFromCamera({x:cx/innerWidth*2-1,y:1-cy/innerHeight*2},cam);
  if(ray.intersectObject(car,true).length)return 'car';
  if(atMarket(s.trip))return 'shopDoor';
  if(atPier(s.trip)&&ray.ray.intersectsSphere(new T.Sphere(frame(s.trip,subX,0,.6),2.43)))return 'sub';
  if(atHouse(s.trip))return 'enter';
  if(placeAt(s.trip))return 'venue';
 }
 return {tick,project,pick};
}

export function roadActions(t,night){
 if(t.mode==='store'){
  const shelf=nearShelf(t);
  return ['browse',shelf<0?'All groceries':sections[shelf],'exitShop','Leave store'];
 }
 if(t.mode==='custody')return ['boarding','At the police station'];
 if(t.mode==='drive')return [canPark(t)?'parkCar':'slowPark',canPark(t)?Math.abs(t.speed)>4?'Stop & get out':'Park / Get out':'Pull over'];
 if(t.mode==='board')return ['boarding','Boarding…'];
 if(t.police)return ['boarding','Traffic stop…'];
 if(t.walk)return ['cancelWalk','Walking…'];
 const car=nearCar(t)?'Sit in car':'Walk to car';
 if(atMarket(t))return night?['car',car]:['shopDoor','Enter store','car',car];
 if(atPier(t)){
  const sub=nearSub(t)?'Sit in sub':'Walk to sub';
  return night?['car',car]:t.returning?['car',car,'sub',sub]:['sub',sub,'car',car];
 }
 if(atHouse(t))return night?['enter','Enter house']:t.returning?['enter','Enter house','car',car]:['car',car,'enter',nearHouse(t)?'Enter house':'Go inside'];
 if(!night&&placeAt(t))return ['venue',nearDoor(t)?'Visit':'Walk to entrance','car',car];
 return ['car',car];
}
