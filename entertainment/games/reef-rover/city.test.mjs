import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,eat,load} from './progress.js';
import * as R from './road.js';
import {destinations,byId,signal,patrol,junctions,mph,routePoint,traffic,point,placeAt,routeTo,hazards} from './city.js';
import {pinAt} from './navigation.js';
import {enterStore,leaveStore,produce,storeWalk,cookGroceries,buyFood,cookbook,priceAt} from './groceries.js';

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
 for(let i=0;t.mode==='drive'&&i<3700;i++){
  R.drive(t,.082,0,1,11);
  patrol(s,.082);
  const p=routePoint(t);assert.ok(Number.isFinite(p.x+p.z+p.yaw));
 }
 patrol(s,2);
 assert.equal(t.mode,'foot');assert.equal(placeAt(t)?.id,id);
}
test('GPS reaches every point of interest from every other venue and leaves a walkable entrance',()=>{
 const s=newGame();s.trip=R.startTrip();
 for(const a of destinations){
  if(placeAt(s.trip)!==a)driveTo(s,a.id);
  const here={...s.trip};
  for(const b of destinations){
   if(a===b)continue;
   s.trip={...here};driveTo(s,b.id);
   walk(s.trip,b.id==='marina'?'sub':'venue');
   assert.ok(b.id==='marina'?R.nearSub(s.trip):R.nearDoor(s.trip),a.name+' → '+b.name);
  }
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
    for(let i=0;i<16;i++)patrol(saved,.1);
    assert.equal(saved.warnings,1);assert.equal(saved.trip.police,null);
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
 for(let n=0;n<1350&&t.mode==='drive';n++){
  const hazard=hazards.find(h=>h.d>t.d);
  const steer=t.street==='harbor'&&t.d>300&&hazard?R.clamp(-hazard.side*1.8-t.lane,-1,1):0;
  R.drive(t,.1,steer,1,9);
  const p=point(t.street,t.d);
  if(t.bump)bump=true;
  high=Math.max(high,p.pitch||0);low=Math.min(low,p.pitch||0);
  top=Math.max(top,mph(t.speed));
 }
 assert.ok(high>.1&&low<-.1);assert.ok(hazards.length>=6&&bump);assert.equal(top,200);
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
