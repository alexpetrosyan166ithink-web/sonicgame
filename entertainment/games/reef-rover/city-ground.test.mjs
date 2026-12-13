import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './vendor/three.module.min.js';
import * as R from './road.js';
import {point} from './city.js';
import {ensureCar,clearCar} from './vehicle.js';
import {onLand,setDriveScenery,sceneryAt} from './city-ground.js';

function driving(d=40,lane=1.75){
 const t=R.startTrip();
 Object.assign(t,{mode:'drive',street:'garden',d,lane,dir:1,parkYaw:null,car:null,speed:0,grace:1000});
 ensureCar(t);return t;
}
test('Cars cross sidewalks and open grass, reverse, stop and keep off-road positions after save',()=>{
 const t=driving();t.car.yaw=-Math.PI/2;
 for(let i=0;i<90;i++)R.drive(t,.04,0,1,10);
 assert.ok(t.car.x>82&&t.car.x<94,'The car drives beyond the sidewalk onto grass');
 assert.ok(clearCar(t.car));assert.ok(Math.abs(t.lane)>8);
 const saved=JSON.parse(JSON.stringify(t)),before={...t.car};
 for(let i=0;i<50;i++)R.drive(saved,.04,0,0,10);
 assert.deepEqual(saved.car,before,'An off-road save is not snapped onto the road');
 for(let i=0;i<40;i++)R.drive(t,.04,0,-1,10);
 assert.ok(t.car.x<before.x-4,'Reverse works on grass');
 assert.ok(!onLand(110,-40)&&!onLand(35,-135),'The ocean stays outside drivable land');
});
test('Collision collection keeps walls, trees and low objects solid while ignoring road surfaces and overhead roofs',()=>{
 const root=new T.Group(),material=new T.MeshBasicMaterial();
 const add=(x,y,z,w,h,l)=>{
  const m=new T.Mesh(new T.BoxGeometry(w,h,l),material);m.position.set(x,y,z);root.add(m);return m;
 };
 add(84,2,-40,.4,4,12);
 add(77,.02,-40,8,.04,20);
 add(77,4,-40,8,.3,20);
 add(78,.6,-30,1,1.2,1);
 assert.ok(setDriveScenery([root])>0);
 try{
  const t=driving();t.car.yaw=-Math.PI/2;
  for(let i=0;i<45;i++)R.drive(t,.04,0,1,10);
  assert.ok(t.car.x<81.5,'The wall blocks the full car footprint');
  assert.ok(clearCar(t.car));
  assert.ok(!clearCar({...point('garden',30,6),yaw:0}),'The low obstacle blocks the car');
  assert.ok(sceneryAt({x:84,z:-40}).length>0);
 }finally{setDriveScenery([])}
});
