import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGame,purchase,rods,reach,load,rodLevel} from './progress.js';
import {challenge} from './reel.js';
import {pilotName} from './friends.js';
import {reefSection,peakAt,peakNames} from './ocean.js';
import {mountain,gardenModels} from './gardens.js';
import {movePilot,reefBounds,reefLevel,shelfHit} from './reef.js';
import {stairPoint} from './house.js';
import {menuCodes} from './shortcuts.js';

test('Both staircase flights join the balconies continuously with a level turn',()=>{
 const a=stairPoint(0),b=stairPoint(1);
 assert.deepEqual(a,{x:-11.52,y:0,z:2.66});
 assert.deepEqual(b,{...a,y:3.5});
 let last=a;
 for(let i=1;i<=500;i++){
  const p=stairPoint(i/500);
  assert.ok(p.y>=last.y&&Math.hypot(p.x-last.x,p.z-last.z,p.y-last.y)<.1);
  last=p;
 }
 assert.equal(stairPoint(.5).y,1.75);
});
test('Names support multiple languages and cannot add markup',()=>{
 assert.equal(pilotName(''),'Alex');
 assert.equal(pilotName('  Անի   7  '),'Անի 7');
 assert.equal(pilotName('<b>Ada</b>').includes('<'),false);
});
test('Seven upgrades recycle the old rod, increase reach and improve reeling up to MAX',()=>{
 const s=newGame(2);s.money=10000;
 assert.equal(rods.length,8);
 for(let i=1;i<rods.length;i++){
  const [id,,meters,cost]=rods[i],before=s.money;
  const width=challenge(s,{rare:true}).width;
  assert.ok(cost>rods[i-1][3]&&meters>reach(s));
  if(rods[i+1])assert.equal(purchase(s,rods[i+1][0]),false);
  assert.ok(purchase(s,id));assert.equal(s.money,before-cost);
  assert.ok(challenge(s,{rare:true}).width>width);
  assert.equal(reach(s),meters);assert.equal(rodLevel(s),i);
  assert.equal(rods.filter(([key])=>s.gear[key]).length,1);
  const restored=load({getItem:()=>JSON.stringify(s)});
  assert.equal(reach(restored),meters);
 }
 const balance=s.money;
 for(const [id] of rods)assert.equal(purchase(s,id),false);
 assert.equal(s.money,balance);assert.equal(reach(s),29);
 s.pos.diving=true;assert.equal(challenge(s,{rare:true}).width,.24);
});
test('Menu shortcuts work for one button, a full sack, the World 2 index and a full aquarium',()=>{
 for(const n of [1,3,24,26,27,50,270,277,555]){
  const codes=menuCodes(Array.from({length:n},(_,i)=>({action:i?'take':'close',name:i?'Take':'Close'})));
  assert.equal(codes.length,n);assert.equal(codes[0],'X');
  const seen=new Set(codes);
  assert.equal(seen.size,n);
  for(const code of codes){
   assert.match(code,/^[A-Z]{1,2}$/);
   if(code.length===2)assert.ok(!seen.has(code[0]));
  }
 }
 assert.deepEqual(menuCodes(['close','toy','catch'].map(action=>({action,name:action}))),['X','F','C']);
});
test('Each named peak has a solid base, a reachable summit and a clear circuit in both worlds',()=>{
 for(const world of [1,2])for(const zone of Object.keys(peakNames)){
  const s=newGame(world);s.zone=zone;s.reefSeed=8271;
  const {peak,gardens}=reefSection(s,0);
  assert.deepEqual(peak,peakAt(s));assert.ok(gardens.length>=20);
  const blocks=mountain(zone,world===2).map(m=>reefBounds(m.geometry,peak.x,0,peak.z,1,1,peak.angle));
  const p={x:peak.x-10,y:5.5,z:peak.z,heading:0};
  const through={...p,x:peak.x+10};
  assert.ok(blocks.some(r=>shelfHit(p,through,r)!==undefined));
  for(const diving of [true,false]){
   const test={...p,diving};
   movePilot(test,3,0,1,0,7,blocks);
   assert.ok(test.x<peak.x-1.7);
   movePilot(test,2,0,0,1,7,blocks);
   movePilot(test,3,0,1,0,7,blocks);
   assert.ok(test.x>peak.x+5);
   for(let j=0;j<120;j++){
    const a=j*Math.PI/60;
    assert.ok(reefLevel(blocks,diving,peak.x+9.4*Math.cos(a),peak.z+9.4*Math.sin(a),a+Math.PI)<4.3);
   }
  }
 }
});
test('Decorations are shared across sections with finite geometry, and do not bury chests',()=>{
 for(const g of gardenModels()){
  g.geometry.computeBoundingSphere();
  assert.ok(Number.isFinite(g.geometry.boundingSphere.radius));
 }
 const state=newGame();state.reefSeed=29;
 for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){
  const draw=()=>reefSection(state,x,z);
  const {gardens,places,peak}=draw();
  assert.deepEqual(draw().gardens,gardens);
  for(const item of places.filter(l=>l.type==='chest')){
   assert.ok(Math.abs(peak.x-item.x)>7);
   assert.ok(gardens.every(g=>Math.hypot(g.x-item.x,g.z-item.z)>=2.55));
  }
 }
});
