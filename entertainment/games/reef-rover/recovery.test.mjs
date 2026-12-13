import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './road.js';
import {point,byId,junctions,streets} from './city.js';
import {ensureCar,clearCar,overlapDepth,allObstacles,sweptClear} from './vehicle.js';
import {newGame,load} from './progress.js';
import {driveNPC,driver} from './drivers.js';
function car(road='palm',d=50,yaw=0){
 const t=R.startTrip();
 Object.assign(t,{mode:'drive',street:road,d,lane:1.75,dir:1,parkYaw:null,car:null,speed:0,grace:1000});
 ensureCar(t);t.car.yaw=yaw;R.setRoute(t,byId.marina);return t;
}
test('Reverse escapes an existing overlap instead of being blocked by every collision check',()=>{
 const t=car(),obstacle={...point('palm',54.6,1.75),yaw:0,w:1.12,l:2.44};
 t.nearby=[obstacle];const before=overlapDepth(t.car,obstacle);
 assert.ok(before>0);
 for(let i=0;i<8;i++)R.drive(t,.05,0,-1,19);
 assert.ok(t.d<49);assert.equal(overlapDepth(t.car,obstacle),0);
 assert.ok(clearCar(t.car,t.nearby));
});
test('Holding a pedal against a solid barrier automatically frees the car',()=>{
 const t=car('palm',50,Math.PI/2);let rescued=false;
 t.nearby=[{...point('palm',50,-9),w:.3,l:9}];
 for(let i=0;i<150;i++)if(R.drive(t,.05,0,1,12)==='recovered'){rescued=true;break}
 assert.ok(rescued);assert.equal(t.speed,0);assert.ok(clearCar(t.car,allObstacles(t)));
 assert.equal(t.destination.id,'marina');
});
test('Get out works in every junction and from speed by pulling over into clear space',()=>{
 for(const j of junctions)for(const road of [j.n,j.w]){
  const t=car(road,j.at[road],point(road,j.at[road]).yaw);t.speed=35;
  assert.ok(R.canPark(t));assert.ok(R.parkCar(t));assert.equal(t.mode,'foot');
  assert.equal(t.speed,0);assert.ok(R.clearFoot(t,t.x,t.z));
  assert.ok(!junctions.some(k=>Math.abs(k.at[t.street]-t.d)<10));
  assert.ok(R.sitInCar(t,10));assert.ok(clearCar(t.car));
 }
});
test('Free car repairs blocked saved positions on every road and preserves progress and police state',()=>{
 const s=newGame(2);s.money=438;s.sack=[{id:'queen',weight:140}];
 for(const [road,r] of Object.entries(streets)){
  const t=s.trip=car(road,(r.min+r.max)/2,0);
  t.car.x+=12;t.police={reason:'Speeding',age:3,stopped:0};
  const copy=load({getItem:()=>JSON.stringify(s)});
  assert.ok(R.recoverCar(copy.trip));assert.ok(clearCar(copy.trip.car,allObstacles(copy.trip)));
  assert.equal(copy.money,438);assert.deepEqual(copy.sack,s.sack);
  assert.equal(copy.trip.police.reason,'Speeding');assert.equal(copy.trip.destination.id,'marina');
 }
});
test('Traffic cannot sweep through the player and turn a harmless contact into a trap',()=>{
 const a=driver(0),p=point('coast',a.d+5,2.15);
 const player={...p,w:1.09,l:2.42};
 for(let i=0;i<60;i++){const next=driveNPC(a,.05,i*.05,[player]);assert.equal(overlapDepth(next,player),0)}
 assert.equal(sweptClear({x:0,z:0,yaw:0},{x:0,z:-20,yaw:0},[{x:0,z:-10,yaw:0}]),false);
});

test('Free car leaves driving room when traffic has boxed in a collision-free car',()=>{
 const t=car(),before={...t.car};
 t.nearby=[-5.3,5.3].map(offset=>({...point('palm',50+offset,1.75),w:1.12,l:2.44}));
 assert.ok(clearCar(t.car,t.nearby));
 assert.ok(R.recoverCar(t));
 assert.ok(Math.hypot(t.car.x-before.x,t.car.z-before.z)>4);
 for(const step of [-1.5,1.5]){
  const p={...t.car,x:t.car.x-Math.sin(t.car.yaw)*step,z:t.car.z-Math.cos(t.car.yaw)*step};
  assert.ok(clearCar(p,allObstacles(t)),'There is space to drive or reverse after recovery');
 }
});
