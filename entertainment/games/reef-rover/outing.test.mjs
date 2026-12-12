import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from './progress.js';
import * as R from './road.js';
import {buyFood,useFood,enterStore,leaveStore} from './groceries.js';
import {invite,inviteToBBQ,crewAction} from './friends.js';
import {finishDrive} from './drive-test-helper.mjs';

test('A fish or shark can go back from the aquarium to the sack with its original scan and weight',()=>{
 for(const [world,id] of [[1,'reef'],[1,'queen'],[2,'beauty']]){
  const s=P.newGame(world);s.room='Aquarium';
  const record={visits:2,weight:533,site:'A'};
  s.seen[id]=record;s.tankFish[id]=389;
  const cash=s.money;
  assert.ok(P.takeFromTank(s,id));assert.equal(s.tankFish[id],undefined);
  assert.deepEqual(s.sack,[{id,weight:389}]);assert.equal(s.seen[id],record);
  assert.equal(s.money,cash);assert.ok(!P.takeFromTank(s,id));
  assert.ok(P.keep(s,0));
  s.sack=Array(8).fill({id:'yellow',weight:234});
  assert.ok(!P.takeFromTank(s,id));assert.equal(s.tankFish[id],389);
 }
});
test('Invite both friends in either world, choose cars and subs individually, swim or board, then meet at the BBQ',()=>{
 for(const w of [1,2]){
  const s=P.newGame(w);
  assert.ok(invite(s,0));assert.ok(invite(s,1));
  crewAction(s,0,'own');crewAction(s,1,'ride');
  const t=R.startTrip();R.sitInCar(t,8);
  assert.equal(R.convoy(t,0,s.crew,s.riding).driving,true);
  assert.equal(R.convoy(t,1,s.crew,s.riding).driving,false);
  s.home=false;
  crewAction(s,0,'swim');assert.deepEqual(s.swimming,[0]);assert.deepEqual(s.ownSubs,[0]);
  crewAction(s,0,'swim');assert.deepEqual(s.swimming,[]);
  s.home=true;
  assert.ok(inviteToBBQ(s,2));assert.deepEqual(s.guests,[0,1]);assert.equal(inviteToBBQ(s,2),'');
  s.room='Dock';s.sack=[{id:'yellow',weight:169}];
  assert.ok(P.cook(s,0,3));s.grilling={time:2.4};assert.ok(!P.eat(s));
  s.grilling=null;assert.ok(P.eat(s));assert.deepEqual(s.bonds,[1,1]);
  s.hours=19;assert.equal(inviteToBBQ(s,2),'');assert.equal(invite(s,0),undefined);
  P.sleep(s);assert.equal(s.days,2);assert.deepEqual(s.guests,[]);assert.deepEqual(s.crew,[]);
 }
});
test('Market stop works in each direction, purchases persist and groceries can be shared once',()=>{
 for(const pier of [true,false]){
  const s=P.newGame();s.money=10;
  const t=s.trip=R.startTrip(pier,{market:true});
  assert.ok(!buyFood(s,'apple'));
  R.walkTo(t,'car');
  for(let i=0;i<60;i++)R.walk(t,.1,0,0);
  assert.ok(R.sitInCar(t,9));
  assert.equal(R.navigation(t).destination,'Coral Market');
  assert.ok(finishDrive(t,9));
  assert.ok(R.atMarket(t));assert.ok(!R.nearHouse(t));assert.ok(!buyFood(s,'apple'));
  R.walkTo(t,'shopDoor');
  for(let i=0;i<50;i++)R.walk(t,.1,0,0);
  assert.ok(R.nearMarket(t));assert.ok(enterStore(t));assert.ok(buyFood(s,'apple'));assert.ok(buyFood(s,'corn'));
  assert.ok(!buyFood(s,'pineapple'));assert.equal(s.money,4);
  const copy=P.load({getItem:()=>JSON.stringify(s)});
  assert.deepEqual(copy.food,{apple:1,corn:1});
  leaveStore(t);
  R.walkTo(t,'car');for(let i=0;i<50;i++)R.walk(t,.1,0,0);
  assert.ok(R.sitInCar(t,9));assert.equal(t.dir,pier?-1:1);
  assert.ok(finishDrive(t,9));
  assert.equal(t.d,pier?0:R.length);
  s.trip=null;assert.ok(useFood(s,'apple',true));assert.ok(!useFood(s,'apple',true));
  assert.deepEqual(s.bonds,[1,1]);assert.equal(s.food.corn,1);
 }
});
