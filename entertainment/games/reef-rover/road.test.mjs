import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './road.js';
import * as P from './progress.js';
import {outing,chatter,conversation} from './friends.js';
import {floorPlan} from './house.js';
import {grilling} from './barbecue.js';
import {profiles} from './worlds.js';
import {finishDrive} from './drive-test-helper.mjs';
import {clearCar} from './vehicle.js';

function walkTo(t,key){
 R.walkTo(t,key);
 for(let k=0;k<140&&t.walk;k++){
  R.walk(t,.06,0,0);
  assert.ok(R.clearFoot(t,t.x,t.z));
 }
 assert.equal(t.walk,null);
}
test('The trip is reversible and parked cars, curbs and the water stay solid',()=>{
 const t=R.startTrip();
 assert.ok(R.nearCar(t));assert.equal(R.sitInCar(t,8),true);
 assert.match(R.navigation(t).destination,/sub/);
 for(let i=0;i<20;i++)R.drive(t,.05,-.5,1,8);
 assert.ok(clearCar(t.car));
 const parked=[t.lane,t.d];R.drive(t,.1,0,0,8);
 assert.deepEqual([t.lane,t.d],parked);
 assert.equal(t.speed,0);
 const pose={...t.car};R.turnCar(t,8);assert.match(R.navigation(t).destination,/House/);
 assert.deepEqual(t.car,pose,'Changing GPS must never rotate or teleport the car');
 R.turnCar(t,8);assert.ok(finishDrive(t,8));
 assert.ok(R.atPier(t)&&R.nearCar(t)&&!R.nearSub(t));
 assert.ok(!R.clearFoot(t,R.vehicleX(t),0));
 walkTo(t,'sub');assert.ok(R.nearSub(t));
 for(let i=0;i<9;i++)R.walk(t,.15,1,0);
 assert.ok(t.x<=18.52);
 walkTo(t,'car');assert.ok(R.sitInCar(t,19));
 assert.ok(finishDrive(t,19));
 walkTo(t,'house');assert.ok(R.nearHouse(t));
 walkTo(t,'car');assert.ok(R.nearCar(t));assert.equal(R.sitInCar(t,19),false);
});
test('Walkers can reach every destination from both sides of a parked car',()=>{
 for(const pier of [false,true])for(const lane of [-3.13,0,3.13]){
  const t=R.startTrip(pier);t.lane=lane;
  for(const target of ['car',pier?'sub':'house']){
   for(let x=-7.5;x<(pier?18.5:7.5);x+=1.2)for(let z=-3.5;z<3.6;z+=.5){
    if(!R.clearFoot(t,x,z))continue;
    t.x=x;t.z=z;walkTo(t,target);
    assert.ok((target==='car'?R.nearCar:pier?R.nearSub:R.nearHouse)(t));
   }
  }
 }
});
test('A drive from the sea survives a reload without skipping the way home',()=>{
 const slots=new Map(),store={getItem:k=>slots.get(k),setItem:(k,v)=>slots.set(k,v)};
 const data=profiles(store),s=data.s;
 s.trip=R.startTrip(true,{inside:'prep:0'});walkTo(s.trip,'car');
 R.sitInCar(s.trip,10);R.drive(s.trip,.18,0,1,10);data.save();
 const copy=profiles(store).s;
 assert.deepEqual(copy.trip,s.trip);
 assert.match(R.navigation(copy.trip).destination,/House/);
});
test('Friends take turns chatting, walk clear of furniture, and sleep in private bedrooms at 7 PM',()=>{
 const s=P.newGame(),floor=floorPlan(0),upper=floorPlan(1);
 assert.equal(outing(7,1).progress,0);
 const lines=new Set();
 for(let i=0;i<16;i++){
  const {opening,choices}=conversation(s,i%2);
  lines.add(opening);assert.match(opening,/Alex/);
  assert.equal(choices.length,2);assert.notEqual(choices[0][1],choices[1][1]);
  for(const [,answer] of choices)assert.match(answer,/, Alex[.!?]/);
 }
 assert.equal(lines.size,16);assert.deepEqual(s.bonds,[8,8]);
 assert.notEqual(chatter(outing(8+19/60,1)),chatter(outing(8+24/60,1)));
 for(let h=8;h<19;h+=.007){
  const {shift,night}=outing(h,1);
  assert.ok(!night&&floor.clear(-.2+shift,2.81)&&floor.clear(2.2+shift,2.81));
 }
 assert.ok(outing(19,1).night);
 for(const room of ['Bedroom','Nia’s room','Kai’s room']){
  assert.ok(upper.clear(...upper.spawn(room)));assert.ok(upper.route(0,2.8,room).length);
 }
 assert.equal(upper.clear(0,-2.69),false);
});
test('BBQ lifts and turns the fillet once and saves its cooking progress',()=>{
 assert.equal(grilling(0).u,0);assert.ok(grilling(2.96).lift>.99);
 assert.equal(grilling(4).u,1);assert.ok(!grilling(5.999).done);assert.ok(grilling(6).done);
 const s=P.newGame();s.grilling={time:2.7};s.room='Dock';s.meal={fish:'queen',recipe:3};
 assert.equal(P.load({getItem:()=>JSON.stringify(s)}).grilling.time,2.7);
});
