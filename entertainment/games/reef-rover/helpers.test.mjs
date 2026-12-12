import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,eat,load} from './progress.js';
import {floorPlan,stairPoint} from './house.js';
import {askToCook,advanceHelpers} from './helpers.js';

const floors=[floorPlan(0),floorPlan(1)];
test('Nia walks both flights and cooks one selected fish upstairs, including after a reload',()=>{
 let s=newGame();s.sack=[{id:'yellow',weight:160},{id:'queen',weight:280}];s.room='Kitchen';
 assert.ok(askToCook(s,1,0));assert.equal(s.meal.fish,'queen');
 assert.equal(s.sack.length,1);assert.ok(!askToCook(s,0,0));assert.ok(!eat(s));
 let onStairs=false,upstairs=false,maxJump=0,previous;
 for(let i=0;i<600&&s.houseJob;i++){
  advanceHelpers(s,.06,floors,stairPoint);
  const n=s.housemates[0];onStairs||=!!n.stair;upstairs||=n.floor===1;
  if(previous)maxJump=Math.max(maxJump,Math.hypot(n.x-previous.x,n.y-previous.y,n.z-previous.z));
  previous={...n};
  if(i===120)s=load({getItem:()=>JSON.stringify(s)});
 }
 assert.ok(onStairs&&upstairs);assert.ok(maxJump<.7);
 assert.equal(s.houseJob,null);assert.ok(s.meal.ready);assert.ok(eat(s));assert.equal(s.meals,1);
 assert.equal(s.sack[0].id,'yellow');
 for(let i=0;i<450;i++)advanceHelpers(s,.06,floors,stairPoint);
 assert.equal(s.housemates[0].active,false);
});
test('Kai walks to the BBQ, grills once and both friends can visit upstairs without using fish',()=>{
 const s=newGame();s.room='Dock';s.sack=[{id:'yellow',weight:130},{id:'reef',weight:450}];
 assert.ok(!askToCook(s,1,1));assert.ok(askToCook(s,0,1));assert.ok(!eat(s));
 for(let i=0;i<500&&s.houseJob;i++)advanceHelpers(s,.06,floors,stairPoint);
 assert.equal(s.houseJob,null);assert.equal(s.meal.chef,1);assert.equal(s.meal.recipe,3);assert.ok(eat(s));
 s.kitchenVisitUntil=8.65;
 for(let i=0;i<700;i++)advanceHelpers(s,.06,floors,stairPoint);
 for(const n of s.housemates){assert.equal(n.floor,1);assert.ok(n.arrived)}
 assert.equal(s.sack.length,1);assert.equal(s.meals,1);
 s.hours=19;assert.ok(!askToCook(s,0,0));
});
