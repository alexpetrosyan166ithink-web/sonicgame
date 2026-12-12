import test from 'node:test';
import assert from 'node:assert/strict';
import {movePilot,turnTo,distance3,nearbySections,reefSection,sonarTarget,sectionAt,sectionDepth} from './ocean.js';
import {newGame} from './progress.js';
import {seas} from './catalog.js';

test('Steering changes heading, swimming can travel all axes, depth stays in the water',()=>{
 const p=newGame().pos;
 const start={...p};
 movePilot(p,1,0,1,0,6);
 assert.equal(p.x,6);assert.equal(p.z,start.z);
 movePilot(p,Math.PI/2/1.77,1,0,0,6);
 movePilot(p,1,0,1,0,6);
 assert.ok(Math.abs(p.x-6)<1e-6);assert.equal(p.z,start.z+6);
 assert.ok(turnTo(p,start)>0);
 movePilot(p,1,0,-1,0,6);assert.ok(Math.abs(p.z-start.z)<1e-6);
 assert.equal(distance3(p,{...p,z:p.z+5}),5);
 movePilot(p,4,0,0,1,6);assert.equal(p.y,11.4);
 p.cave=true;movePilot(p,1,0,0,1,6);assert.equal(p.y,8.8);
 movePilot(p,4,0,0,-1,6);assert.equal(p.y,1.66);
});

test('Ocean and cave tiles regenerate at long distances with stable, distinct loot and local wildlife',()=>{
 for(const site of seas)for(const cave of [false,true]){
  const s=newGame();s.zone=site.id;s.pos.cave=cave;s.reefSeed=43565;
  const keys=new Set(),chests=new Set();
  for(const [x,z] of [[0,0],[25,12],[-25,-12],[34619,86427],[-83822,-66817]]){
   const tiles=nearbySections(x,z);
   assert.equal(tiles.size,9);
   for(const [key,coords] of tiles){
    if(keys.has(key))continue;
    keys.add(key);
    const data=reefSection(s,...coords);
    assert.deepEqual(reefSection(s,...coords).places,data.places);
    assert.ok(data.swimmers.length>20);
    for(const f of data.swimmers){
     assert.ok(f.s.zones.includes(s.zone));
     if(f.s.rare)assert.notEqual(s.zone,'A');
     assert.ok(Number.isFinite(distance3(s.pos,f)));
    }
    const loot=data.places.filter(l=>l.type==='chest');
    assert.ok(loot.length<=1);
    for(const l of loot){
     assert.ok(!chests.has(l.id),l.id);chests.add(l.id);
     assert.ok(Number.isFinite(distance3(s.pos,l)));
    }
   }
  }
 }
});
test('Each cave entrance has a separate treasure inventory',()=>{
 const s=newGame();s.pos.cave=true;
 const chest=()=>sonarTarget(s).id;
 const start=chest();
 s.pos.entrance='arch/4:3';assert.notEqual(chest(),start);
 s.pos.entrance='c0';assert.equal(chest(),start);
});

test('Treasure is sparse, sonar reaches unloaded areas and looted chests are skipped',()=>{
 for(const world of [1,2])for(const cave of [false,true]){
  const s=newGame(world);s.reefSeed=7829;s.pos.cave=cave;
  let total=0;
  for(let x=-12;x<12;x++)for(let z=-6;z<6;z++)
   total+=reefSection(s,x,z).places.filter(p=>p.type==='chest').length;
  assert.equal(total,24*12/((world===1?4:3)*(cave?2:3)));
  for(let i=0;i<12;i++){
   const target=sonarTarget(s);
   assert.ok(!s.chests[target.id]);s.chests[target.id]=true;
   const section=reefSection(s,sectionAt(target.x),sectionAt(target.z,sectionDepth));
   assert.deepEqual(section.places.find(l=>l.id===target.id),target);
  }
 }
});
