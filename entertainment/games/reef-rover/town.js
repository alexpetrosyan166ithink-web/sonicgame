import * as T from './vendor/three.module.min.js';
import {group,put,mesh,PI,clock,sin,cos} from './models.js';
import {human} from './house.js';
import {paints} from './catalog.js';
import {coupe} from './coupe.js';
import {neighborhood} from './neighborhood.js';
import {roadX,slope,length,atPier,nearCar,nearHouse,nearSub,vehicleX,subX,walk,drive,clearFoot} from './road.js';
import {companions} from './friends.js';
import {convoy,atMarket,market} from './road.js';

export function town(renderer,s,footstep){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,1,.11,305);
 const sky=put(scene,new T.HemisphereLight(0xe5f5ff,0xffc69c,1.72));
 const sun=put(scene,new T.DirectionalLight(0xffeed3,2.17));
 scene.add(sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:72});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00026;sun.shadow.normalBias=.027;
 const street=neighborhood(scene);
 const car=put(scene,coupe()),avatar=put(scene,human(0xffaa19,0x513125,0xe39a67));
 avatar.scale.setScalar(.77);
 const otherCars=companions.map((_,i)=>put(scene,car.neighbor(i)));
 const friends=companions.map(({shirt,hair,skin})=>{
  const friend=put(scene,human(shirt,hair,skin));friend.scale.setScalar(.73);
  return friend;
 });
 const headlamps=put(car,new T.SpotLight(0xfff6d8,0,28,.48,.72,1.35),0,.74,-2.41);
 headlamps.target=group(car,0,0,-9);
 const marker=new T.Vector3();
 let stamp,t=0,orientation=0;
 function tick(dt,mx=0,my=0){
  t+=dt;clock.value=t;
  const trip=s.trip;
  const day=1-T.MathUtils.smoothstep(s.hours,17.35,19);
  const lastX=trip.x,lastZ=trip.z;
  let event;
  if(trip.mode==='drive'){
   if(dt)event=drive(trip,dt,mx,my,s.hours);
  }else if(trip.mode==='foot'){
   const offset=atPier(trip)?-.12:.606;
   event=walk(trip,dt,cos(offset)*mx-sin(offset)*my,-sin(offset)*mx-cos(offset)*my);
  }else if(trip.mode==='board'){
   trip.timer+=dt;
   if(trip.timer>1.24)event='sail';
  }
  const driving=trip.mode==='drive',pier=atPier(trip);
  const x=vehicleX(trip),z=-trip.d,angle=-Math.atan(slope(trip.d));
  const desired=angle+((driving?trip.dir:-trip.dir)<0?PI:0);
  if(stamp!==trip)orientation=desired;
  else orientation+=Math.atan2(sin(desired-orientation),cos(desired-orientation))*(1-Math.exp(-dt*6.5));
  stamp=trip;
  car.position.set(x,.016,z);car.rotation.y=orientation-(driving?trip.steer*trip.speed*.012:0);
  car.drive(dt,trip.speed,trip.steer,driving,day<.5,s.crew.filter(i=>s.riding.includes(i)));
  otherCars.forEach((model,i)=>{
   const other=convoy(trip,i,s.crew,s.riding);
   model.visible=Math.abs(other.d-trip.d)<57;
   if(!model.visible)return;
   model.position.set(roadX(other.d)+other.lane,.023,-other.d);
   model.rotation.y=(other.dir===1?0:PI)-Math.atan(slope(other.d));
   model.roll(dt,other.driving?trip.speed:0,other.driving);
  });
  friends.forEach((friend,i)=>{
   friend.visible=!driving&&s.crew.includes(i)&&!(trip.mode==='board'&&trip.timer>.98);
   if(!friend.visible)return;
   const side=i?1:-1;
   const slot=[[0,side*1.38],[-1.36,side*.69],[1.36,side*.69],[0,-side*1.51]]
    .find(([dx,dz])=>clearFoot(trip,trip.x+dx,trip.z+dz))||[0,0];
   const x=trip.x+slot[0],fZ=z+trip.z+slot[1];
   const board=trip.mode==='board'?Math.min(1,trip.timer):0;
   friend.walk(x-friend.position.x,fZ-friend.position.z,dt,board>.72);
   friend.position.set(x,.03,fZ);
   if(board){
    friend.position.lerp(new T.Vector3(subX,1,z+(s.ownSubs.includes(i)?-side*7.9:0)),board);
    friend.position.y+=sin(board*PI);
   }
  });
  headlamps.intensity=driving?145*(1-day):0;
  avatar.visible=!driving;
  if(avatar.visible){
   const sit=trip.mode==='board',u=sit?Math.min(1,trip.timer/.64):0;
   if(avatar.walk(event?0:trip.x-lastX,event?0:trip.z-lastZ,dt,u>.65))footstep();
   avatar.position.set(trip.x,.031,z+trip.z);
   if(sit){
    avatar.position.lerp(new T.Vector3(subX-.21,1.247,z+.53),u);
    avatar.position.y+=sin(u*PI)*1.04;
    avatar.rotation.y=.11;
   }else if(!trip.walk&&!mx&&!my)avatar.rotation.y=pier?-.43:.33;
  }
  street(t,day,paints[s.paint][1]);
  sky.intensity=.63+day*.94;
  sky.color.set(0x92aeff).lerp(new T.Color(0xe6f7ff),day);
  sun.intensity=.36+day*1.97;
  const targetX=driving?x:trip.x;
  sun.position.set(targetX+11,21,z+8);sun.target.position.set(targetX,0,z);
  cam.aspect=innerWidth/innerHeight;
  if(driving){
   const bend=-Math.atan(slope(trip.d+trip.dir*4))+(trip.dir<0?PI:0);
   const follow=7.85,vel=Math.abs(trip.speed)/17;
   cam.position.set(x+follow*sin(bend),3.176+vel*.37,z+follow*cos(bend));
   cam.lookAt(x-2.57*sin(bend),1.04,z-2.57*cos(bend));cam.fov=48+3.8*vel;
  }else if(pier){
   const center=7.16+trip.x*.48,zoom=Math.max(1,1.68/cam.aspect);
   cam.position.set(center-2.17,8.64*zoom,z+13.88*zoom);cam.lookAt(center,.51,z);
   cam.fov=53;
  }else if(atMarket(trip)){
   const center=roadX(market)-1.356;
   cam.position.set(center+7.49,3.32,z+6.22);cam.lookAt(center,1.27,z-.63);cam.fov=55;
  }else{
   const center=.61*x+.39*trip.x;
   cam.position.set(center+4.71,2.94,z+6.33);cam.lookAt(center,1.01,z-.35);
   cam.fov=49;
  }
  cam.updateProjectionMatrix();renderer.render(scene,cam);
  return event;
 }
 function project(which){
  const trip=s.trip;
  const obj=which==='shopDoor'?[roadX(market)-8.6,3.03,-market]:which.startsWith('berth')?[subX+1.5,2.69,-length+(which==='berth0'?7.9:-7.9)]:
   which==='sub'?[subX,3.13,-length]:which==='car'?[vehicleX(trip),1.81,-trip.d]:[-8.5,2.53,0];
  marker.set(...obj).project(cam);
  return [(1+marker.x)*50,(1-marker.y)*50];
 }
 function pick(cx,cy){
  const ray=new T.Raycaster();
  ray.setFromCamera({x:cx/innerWidth*2-1,y:1-cy/innerHeight*2},cam);
  if(ray.intersectObject(car,true).length)return 'car';
  if(atMarket(s.trip))return 'shopDoor';
  if(atPier(s.trip)&&ray.ray.intersectsSphere(new T.Sphere(new T.Vector3(subX,.6,-length),2.43)))return 'sub';
  if(!atPier(s.trip)&&ray.ray.intersectsBox(new T.Box3(new T.Vector3(-18,0,-4.8),new T.Vector3(-8,8,4.8))))return 'enter';
 }
 return {tick,project,pick};
}

// The map uses the same road coordinates as the car, including its lane.
export function drawGps(canvas,t){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.clearRect(0,0,w,h);
 const px=d=>22+d/length*(w-44),py=d=>h/2+roadX(d)*3;
 function path(col,width,stop){
  c.beginPath();c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';
  const direction=t.dir;
  for(let d=direction>0?0:length;direction>0?d<=stop:d>=stop;d+=direction)c.lineTo(px(d),py(d));
  c.stroke();
 }
 path('#081c37',20,t.dir>0?length:0);
 path('#51f0ca',12,t.dir>0?length:0);
 path('#3c7993',12,t.d);
 for(const d of [0,market,length]){
  c.beginPath();c.arc(px(d),py(d),d===market&&!t.shopStop?7:11,0,PI*2);c.fillStyle=d===(t.shopStop?market:t.dir>0?length:0)?'#ffcf38':'#f6ffff';c.fill();
 }
 c.save();c.translate(px(t.d),py(t.d)+t.lane*1.5);
 c.rotate(Math.atan(slope(t.d))+(t.dir<0?PI:0));
 c.beginPath();c.moveTo(17,0);c.lineTo(-12,-12);c.lineTo(-7,0);c.lineTo(-12,12);c.closePath();
 c.fillStyle='#ff423a';c.fill();c.lineWidth=4;c.strokeStyle='#fff';c.stroke();c.restore();
}
export function roadActions(t,night){
 if(t.mode==='drive')return ['turnCar',night?'Go home':'Turn around'];
 if(t.mode==='board')return ['boarding','Boarding…'];
 if(t.walk)return ['cancelWalk','Walking…'];
 const car=nearCar(t)?'Sit in car':'Walk to car';
 if(atMarket(t))return night?['car',car]:['shopDoor','Buy groceries','car',car];
 if(atPier(t)){
  const sub=nearSub(t)?'Sit in sub':'Walk to sub';
  return night?['car',car]:t.returning?['car',car,'sub',sub]:['sub',sub,'car',car];
 }
 return night?['enter','Enter house']:t.returning?['enter','Enter house','car',car]:['car',car,'enter',nearHouse(t)?'Enter house':'Go inside'];
}
