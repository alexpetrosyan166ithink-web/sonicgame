import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as P from './progress.js';
import {list,localSpecies,seas,species} from './catalog.js';
import {credits} from './credits.js';

test('Every site supports fishing and exploration. No rare Atlantic spawns',()=>{
 assert.equal(list.length,50);
 for(let o of list){
  assert.ok(credits[o.id]);
  assert.ok(fs.statSync(new URL('./photos/'+o.id+'.jpg',import.meta.url)).size>1000);
  assert.ok(o.grams>0&&o.life&&o.fact);
  if(o.rare)assert.ok(!o.zones.includes('A'));
 }
 for(let z of seas){
  const pool=localSpecies(z.id);
  for(let id of z.first)assert.ok(pool.includes(species[id])&&!species[id].rare);
  for(let shape of ['shark','catch','coral'])assert.ok(pool.some(o=>o.shape===shape));
  if(z.id!=='A')assert.ok(pool.some(o=>o.rare));
 }
});
test('Daily quests change at local midnight and pay once',()=>{
 const s=P.newGame(),d=P.day(),q=P.tasks(s);
 assert.equal(new Set(q.map(q=>q.key)).size,3);
 assert.ok(!P.claim(s,q[0].key));
 P.count(s,q[0].key,q[0].total);P.claim(s,q[0].key);P.claim(s,q[0].key);
 assert.equal(s.money,q[0].cash);assert.equal(s.gems,q[0].gems);
 for(let n of P.tasks(s,d+1)){assert.ok(q.every(old=>n.key!==old.key));assert.equal(n.done,0)}
});
test('House start, upgrades recycle, cap at max, refill then return to house',()=>{
 const s=P.newGame();
 assert.equal(s.room,'Lounge');assert.equal(s.home,true);assert.equal(s.zone,'A');
 assert.equal(P.reach(s),5);assert.equal(P.maxAir(s),60);
 s.money=2500;
 for(let [a,b,c] of P.paths){
  assert.ok(!P.purchase(s,c));assert.ok(P.purchase(s,b));assert.ok(!s.gear[a]);assert.ok(P.purchase(s,c));
  assert.ok(!s.gear[b]);assert.ok(!P.purchase(s,c));assert.ok(!P.purchase(s,a));
 }
 assert.equal(P.reach(s),16);assert.equal(P.maxAir(s),90);
 for(let i=0;i<5;i++)assert.ok(P.purchase(s,'bottle'));
 let bal=s.money;assert.ok(!P.purchase(s,'bottle'));assert.equal(s.money,bal);
 s.home=false;s.pos.diving=true;
 for(let i=0;i<5;i++)assert.equal(P.breathe(s,s.air+.01),'bottle');
 assert.equal(P.breathe(s,s.air+.01),'home');assert.equal(s.home,true);assert.equal(s.air,90);
});
test('All fish and sharks fit in the sack and aquarium, and sharks stay out of recipes',()=>{
 for(const animal of list){
  const s=P.newGame(),f={s:animal,weight:animal.grams};
  assert.equal(P.catchFish(s,f),animal.kind!=='Coral',animal.id);
  if(animal.kind==='Coral')continue;
  assert.equal(P.keep(s,0),true,animal.id);
  assert.equal(s.tankFish[animal.id],animal.grams);
  assert.ok(P.catchFish(s,f));
  assert.equal(P.cook(s,0,1),animal.kind==='Fish');
 }
});
test('Sighting pays once, fish can be kept or cooked, sea closes at night',()=>{
 const s=P.newGame(),f={s:species.yellow,weight:719};
 assert.ok(P.discover(s,f)>0);assert.equal(P.discover(s,f),0);
 assert.ok(!P.catchFish(s,{s:species.brain}));
 assert.ok(P.catchFish(s,f));assert.ok(P.keep(s,0));assert.equal(s.sack.length,0);
 assert.ok(P.catchFish(s,f));assert.ok(!P.keep(s,0));assert.ok(P.cook(s,0,2));
 assert.ok(P.eat(s));assert.ok(!P.eat(s));assert.equal(s.meals,1);assert.equal(s.tankFish.yellow,719);
 s.hours=19;s.money=5000;
 for(let z of seas)assert.ok(!P.unlock(s,z.id));
 P.sleep(s);assert.equal(s.hours,7);assert.ok(P.unlock(s,'C'));assert.equal(s.money,4870);
 assert.ok(P.unlock(s,'C'));assert.equal(s.money,4870);
});
