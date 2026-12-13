import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './road.js';
import {point,byId,routePoint,patrol,placeAt} from './city.js';
import {angle,clearCar,ensureCar,sensors,paved} from './vehicle.js';
import {driver,driveNPC,followCar} from './drivers.js';
import {newGame,load} from './progress.js';
import {controls,finishDrive} from './drive-test-helper.mjs';

function driving(road='coast',d=22,yaw=0,lane=1.65){
 const t=R.startTrip();
 Object.assign(t,{mode:'drive',street:road,d,dir:1,lane,parkYaw:null,car:null,grace:10000,nearby:[],speed:5});
 ensureCar(t);t.car.yaw=yaw;R.setRoute(t,byId.marina);return t;
}
test('Manual left and right steering turn onto either side of Bay Street without jumping',()=>{
 for(const sign of [-1,1]){
  const t=driving();
  for(let i=0;i<250&&Math.abs(t.car.yaw)<1.51;i++){
   const before={...t.car};R.drive(t,.02,sign,.6,10);
   assert.ok(Math.hypot(t.car.x-before.x,t.car.z-before.z)<.16);
   assert.ok(clearCar(t.car));
  }
  assert.equal(t.street,'bay');
  assert.ok(Math.abs(t.car.yaw)>1.5,'A and D turn the actual heading');
  assert.ok(sign<0?t.car.x<0:t.car.x>5);
  const pose={...t.car};
  R.drive(t,.1,sign,0,10);
  assert.deepEqual(t.car,pose,'No movement or rotation after releasing the pedal');
  const before={...t.car};R.drive(t,.1,0,-1,10);
  assert.ok(Math.hypot(t.car.x-before.x,t.car.z-before.z)>0,'Reverse moves the car backwards');
 }
});
test('A GPS destination never steers the car or teleports it at an intersection',()=>{
 const a=driving(),b=driving();
 R.setRoute(a,byId.fresh);R.setRoute(b,byId.garden);
 for(let i=0;i<80;i++){R.drive(a,.03,0,.45,10);R.drive(b,.03,0,.45,10)}
 assert.deepEqual(a.car,b.car);
 assert.equal(a.street,'coast');assert.ok(a.d>35);
});
test('A short driving trail keeps following cars behind the first recorded position',()=>{
 const t=driving();t.car={x:0,z:-3,y:0,yaw:0,pitch:0};
 t.trail=[{x:0,z:0,y:0,yaw:0,pitch:0},{...t.car}];
 const follower=routePoint(t,-7);
 assert.equal(follower.z,4);
 assert.equal(Math.hypot(follower.x-t.car.x,follower.z-t.car.z),7);
 t.car={x:-4,z:-10,y:0,yaw:Math.PI/2,pitch:0};
 t.trail=[{x:0,z:0,yaw:0},{x:0,z:-10,yaw:0},{...t.car}];
 const corner=routePoint(t,-7);assert.equal(corner.x,0);assert.equal(corner.z,-7);
});
test('Bridge boundaries and car bumpers remain solid even at 200 mph',()=>{
 const t=driving('harbor',250,0,0);
 t.limited=false;t.speed=89.408;
 R.drive(t,.18,0,1,10);
 assert.ok(clearCar(t.car));assert.equal(t.speed,0);
 assert.ok(Math.abs(t.lane)<4);
 const u=driving('palm',50,0,1.7);
 u.nearby=[{...point('palm',57,1.7),yaw:0,w:1.12,l:2.44}];u.speed=89.408;u.limited=false;
 R.drive(u,.18,0,1,10);
 assert.ok(clearCar(u.car,u.nearby));assert.equal(u.speed,0);assert.ok(u.d<53);
});
test('Parking sensors show front, rear and side gaps and warn more closely near objects',()=>{
 const t=driving('palm',50,0,1.7);
 t.nearby=[{...point('palm',57,1.7),yaw:0,w:1.12,l:2.44}];
 const far=sensors(t);assert.ok(far.warning&&far.front<3);
 t.nearby[0].z+=1.3;
 const close=sensors(t);assert.ok(close.front<far.front&&close.close<far.close);
 t.nearby=[{...point('palm',43,1.7),yaw:0,w:1.12,l:2.44}];t.speed=-2;
 assert.ok(sensors(t).warning&&sensors(t).rear<3);
 t.nearby=[{...point('palm',50,6),w:.8,l:.3}];t.car.x=point('palm',50,3.6).x;
 assert.ok(sensors(t).right<.8);
});
test('House Lane and Garden Road connect to the marina through physical driving',()=>{
 const t=R.startTrip();
 for(const id of ['courtyard','garden','marina','house']){
  R.walkTo(t,'car');for(let i=0;t.walk&&i<200;i++)R.walk(t,.05,0,0);
  assert.ok(R.setRoute(t,byId[id]));assert.ok(R.sitInCar(t,10));
  assert.ok(finishDrive(t),id);assert.equal(placeAt(t).id,id);
 }
});
test('NPC traffic turns smoothly, stops for red lights and keeps visible positions on roads',()=>{
 for(let i=0;i<6;i++){
  const a=driver(i);let changes=0,prior=routePoint(a),street=a.street;
  for(let n=0;n<2400;n++){
   const p=driveNPC(a,.05,n*.05,[]);
   assert.ok(paved(p.x,p.z));
   assert.ok(Math.hypot(p.x-prior.x,p.z-prior.z)<.6);
   assert.ok(Math.abs(angle(p.yaw-prior.yaw))<.13);
   if(a.street!==street){changes++;street=a.street}
   prior=p;
  }
  assert.ok(changes>=2);
 }
 const a=driver(0);a.k=0;a.d=90.4;a.speed=0;
 for(let i=0;i<20;i++)driveNPC(a,.05,6,[]);
 assert.equal(a.d,90.4);
});
test('Companion cars leave their own bays with collision checks and follow the player',()=>{
 const t=R.startTrip();R.setRoute(t,byId.fresh);R.sitInCar(t,10);
 const cars=[-5.86,5.86].map(d=>({mode:'drive',street:'coast',d,lane:-5.88,dir:1,parkYaw:-Math.PI/2,speed:0}));
 cars.forEach(ensureCar);
 for(let i=0;i<1300&&t.mode==='drive';i++){
  const c=controls(t);t.grace=1000;R.drive(t,.04,c.steer,c.gas,10);
  if(t.mode!=='drive')break;
  for(let j=0;j<2;j++){
   const p=followCar(cars[j],t,.04,7+j*7,[t.car,cars[1-j].car]);
   assert.ok(clearCar(p),'Companions stay on the paved roads');
  }
 }
 for(const a of cars)assert.ok(Math.hypot(a.car.x+5.88,a.car.z)>5);
});
test('Arrests keep money, fish, gear, world and custody timer through reload, then release once',()=>{
 const s=newGame(2);s.money=341;s.sack=[{id:'queen',weight:140}];
 s.trip=driving();s.trip.police={reason:'Speeding',age:23.9,stopped:0};
 const belongings=JSON.stringify([s.money,s.sack,s.gear,s.world]);
 const result=patrol(s,.15);assert.equal(result.type,'arrest');R.detain(s.trip);
 assert.equal(s.arrests,1);assert.equal(placeAt(s.trip).id,'police');
 // World profiles preserve the world separately; load validates the saved trip.
 const restored=load({getItem:()=>JSON.stringify(s)});restored.world=s.world;
 patrol(restored,3);const copy=load({getItem:()=>JSON.stringify(restored)});copy.world=s.world;
 for(let i=0;i<60;i++)patrol(copy,.1);
 assert.equal(copy.trip.mode,'foot');assert.equal(copy.trip.custody,null);assert.equal(copy.arrests,1);
 assert.equal(JSON.stringify([copy.money,copy.sack,copy.gear,copy.world]),belongings);
});
