import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './road.js';
import {ensureCar} from './vehicle.js';

const trip=()=>{
 const t=R.startTrip();
 Object.assign(t,{mode:'drive',street:'harbor',d:250,lane:1.65,dir:1,parkYaw:null,car:null,speed:0,grace:1000});
 ensureCar(t);return t;
};
test('Reverse takes priority over Drive, W and the up arrow; brake still stops the car',()=>{
 assert.equal(R.pedalInput(1,true,true),-1);
 assert.equal(R.pedalInput(0,false,true),-1);
 assert.equal(R.pedalInput(-.6,true,false),-.6);
 assert.equal(R.pedalInput(0,true,false),1);
 const t=trip(),start={...t.car};
 R.drive(t,.1,0,R.pedalInput(1,true,true),10,true);
 assert.deepEqual(t.car,start);
});
test('The reverse pedal moves backwards in daylight and after sunset, and stops on release',()=>{
 for(const hours of [8,18.99,19]){
  const t=trip(),start={...t.car};
  for(let i=0;i<12;i++)R.drive(t,.05,0,R.pedalInput(1,true,true),hours);
  const backwards=(t.car.x-start.x)*Math.sin(start.yaw)+(t.car.z-start.z)*Math.cos(start.yaw);
  assert.ok(backwards>1.5,'Reverse must move backwards at '+hours);
  const stop={...t.car};R.drive(t,.1,0,R.pedalInput(0,false,false),hours);
  assert.deepEqual(t.car,stop);assert.equal(t.speed,0);
 }
});
