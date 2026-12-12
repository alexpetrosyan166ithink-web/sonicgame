import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,eat,load} from './progress.js';
import * as R from './road.js';
import {destinations,byId,signal,patrol,junctions,mph,routePoint,traffic,point,placeAt,routeTo,hazards} from './city.js';
import {pinAt} from './navigation.js';
import {enterStore,leaveStore,produce,storeWalk,cookGroceries,buyFood,cookbook,priceAt} from './groceries.js';
import {controls,finishDrive} from './drive-test-helper.mjs';

const walk=(t,goal)=>{
 R.walkTo(t,goal);
 for(let i=0;t.walk&&i<130;i++)R.walk(t,.08,0,0);
 assert.equal(t.walk,null);
};
function driveTo(s,id){
 const t=s.trip;
 walk(t,'car');
 assert.ok(R.nearCar(t));
 assert.ok(R.setRoute(t,byId[id]));
 assert.ok(R.sitInCar(t,11));
 assert.ok(finishDrive(t),id+' is reachable with steering and pedals');
 assert.equal(t.mode,'foot');assert.equal(placeAt(t)?.id,id);
}
test('Every pair of venues has a connected route and every venue supports a physical round trip',()=>{
 const s=newGame();s.trip=R.startTrip();
 for(const a of destinations){
  for(const b of destinations){
   if(a===b)continue;
   const path=routeTo(a.road,a.d,b);
   assert.equal(path[0].from,a.d);assert.equal(path.at(-1).to,b.d);
   for(let i=1;i<path.length;i++){
    const p=point(path[i-1].road,path[i-1].to),q=point(path[i].road,path[i].from);
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.001);
   }
  }
  if(a.id==='house')continue;
  s.trip=R.startTrip();driveTo(s,a.id);
  walk(s.trip,a.id==='marina'?'sub':'venue');
  assert.ok(a.id==='marina'?R.nearSub(s.trip):R.nearDoor(s.trip),a.name);
  driveTo(s,'house');
 }
});
test('Road taps snap to a reachable curb, with route guidance and no parking in intersections',()=>{
 for(let u=0;u<240;u+=7)for(let v=0;v<246;v+=7){
  const dest=pinAt(u,v);
  for(const j of junctions)if(j.at[dest.road]!==undefined)assert.ok(Math.abs(j.at[dest.road]-dest.d)>8);
  if(dest.id!=='house')assert.ok(routeTo('coast',0,dest).length);
 }
});
test('Red and green, stop signs, speeding, fast crossings, pulling over and save persistence',()=>{
 for(const dir of [-1,1]){
  const j=junctions[0],line=j.at.coast-dir*9;
  for(const [clock,color] of [[1,'green'],[9,'red']]){
   assert.equal(signal(j,'coast',clock),color);
   const t={d:line+dir*6,dir,clock,street:'coast',speed:14};
   traffic(t,.18,line-dir*3,t.speed);
   assert.equal(!!t.police,color==='red');
   if(t.police){
    const s=newGame();s.trip=t;
    const saved=load({getItem:()=>JSON.stringify(s)});
    assert.ok(saved.trip.police);saved.trip.speed=0;
    for(let i=0;i<14;i++)patrol(saved,.1);
    assert.equal(saved.arrests,1);assert.equal(saved.trip.police,null);
    R.detain(saved.trip);
    assert.equal(saved.trip.mode,'custody');assert.equal(placeAt(saved.trip).id,'police');
    const again=load({getItem:()=>JSON.stringify(saved)});
    assert.equal(again.trip.custody.reason,'Red light');
    for(let i=0;i<75;i++)patrol(again,.1);
    assert.equal(again.trip.mode,'foot');assert.equal(again.arrests,1);
   }
  }
  for(const wait of [0,1]){
   const t={d:30-dir*13,dir,street:'palm',speed:0};
   traffic(t,wait,t.d,0);t.d=30-dir*8;
   traffic(t,.1,30-dir*13,15);
   assert.equal(!!t.police,wait===0);
  }
 }
 const t={d:4,dir:1,street:'coast',speed:34};traffic(t,1,1,34);assert.equal(t.police.reason,'Speeding');
});
test('Sunset Point passes hills and hazards, reaches 200 mph but never exceeds it',()=>{
 const t=R.startTrip();R.setRoute(t,byId.beach);R.sitInCar(t,9);
 let high=0,low=0,top=0,bump=false;
 for(let n=0;n<16000&&t.mode==='drive';n++){
  const {steer,gas}=controls(t);t.grace=1000;
  R.drive(t,.05,steer,gas,9);
  const p=point(t.street,t.d);
  if(t.bump)bump=true;
  high=Math.max(high,p.pitch||0);low=Math.min(low,p.pitch||0);
  top=Math.max(top,mph(t.speed));
 }
 assert.ok(high>.1&&low<-.1);assert.ok(hazards.length>=6);assert.equal(top,200);
 assert.equal(placeAt(t).id,'beach');
});
test('All supermarkets allow entering, moving, shopping and cooking, with money and ingredients used once',()=>{
 const s=newGame();s.trip=R.startTrip();s.money=10000;
 for(const market of ['fresh','sun','coral']){
  driveTo(s,market);walk(s.trip,'shopDoor');
  assert.ok(!buyFood(s,'apple'));assert.ok(enterStore(s.trip));
  storeWalk(s.trip,.35,1,0);storeWalk(s.trip,1,0,-1);
  assert.ok(s.trip.shopZ>2.5);
  for(const id in produce){
   const before=s.money;
   assert.ok(buyFood(s,id));assert.equal(before-s.money,priceAt(s.trip,id));
  }
  leaveStore(s.trip);
 }
 driveTo(s,'house');s.trip=null;s.room='Kitchen';
 assert.equal(Object.keys(produce).length,70);assert.equal(cookbook.length,94);
 for(const [index,dish] of cookbook.entries()){
  s.food=Object.fromEntries(dish.items.map(id=>[id,1]));
  assert.ok(cookGroceries(s,index),dish.name);
  assert.deepEqual(s.food,{});assert.equal(s.meal.name,dish.name);
  assert.ok(!cookGroceries(s,index));assert.ok(eat(s));assert.ok(!cookGroceries(s,index));
 }
 assert.deepEqual(s.bonds,[94,94]);
});
