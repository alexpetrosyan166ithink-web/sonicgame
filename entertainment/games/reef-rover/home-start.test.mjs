import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,startAtHouse} from './progress.js';
import {floorPlan} from './house.js';

test('Reopening either world starts in the house without losing any collected progress',()=>{
 for(const world of [1,2]){
  const s=newGame(world);
  Object.assign(s,{home:false,floor:1,room:'Library',hx:37,hz:-88,trip:{mode:'drive',car:{x:89,z:-53,yaw:1.5}},stairs:{time:.5},grilling:{time:3},
   money:918,gems:41,days:12,sack:[{id:'queen',weight:142}],tankFish:{yellow:84},food:{apple:3},meal:{fish:'queen',recipe:2},
   seen:{queen:{weight:142,visits:2}},daily:{date:2,counts:{fish:19},claimed:[],kinds:[]},arrests:2});
  s.gear={masterRod:1,tank:1,bottle:4};s.pos.diving=true;s.air=8;
  const kept=['world','money','gems','days','sack','tankFish','food','meal','seen','daily','arrests','gear'];
  const before=JSON.stringify(kept.map(k=>s[k]));
  startAtHouse(s);
  assert.equal(s.home,true);assert.equal(s.floor,0);assert.equal(s.room,'Lounge');
  assert.equal(s.trip,null);assert.equal(s.stairs,null);assert.equal(s.grilling,null);
  assert.equal(s.pos.diving,false);assert.equal(s.air,90);
  assert.equal(s.hx,undefined);assert.ok(floorPlan(0).clear(...floorPlan(0).spawn('Lounge')));
  assert.equal(JSON.stringify(kept.map(k=>s[k])),before);
 }
});
