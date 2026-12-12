import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {seas,list,worldSpecies,species,region} from './catalog.js';
import {credits} from './credits.js';
import {profiles,complete,completed} from './worlds.js';
import {challenge} from './reel.js';
import {reefSection} from './ocean.js';
import * as P from './progress.js';
import {floorPlan} from './house.js';

function memory(){
 const records=new Map();
 return {getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)};
}
function fill(s,n=list.length){
 for(const f of list.slice(0,n))s.seen[f.id]={site:f.zones[0],weight:f.grams,visits:1};
}

test('The 50 original discoveries unlock World 2, even on legacy saves. Extra keys never count.',()=>{
 const storage=memory(),old=P.newGame();
 delete old.world;old.money=569;fill(old,49);
 old.seen.beauty={weight:540};old.seen.unknown={};
 storage.setItem(P.saveKey,JSON.stringify(old));
 storage.setItem(P.saveKey+'-active','2');
 const saves=profiles(storage),{s}=saves;
 assert.equal(s.world,1);assert.equal(completed(s),49);
 assert.equal(saves.change(2),false);
 assert.equal(saves.change('2'),false);
 P.discover(s,{s:list.at(-1),weight:7});
 assert.ok(complete(s));saves.save();
 assert.ok(saves.change(2));assert.equal(s.world,2);assert.equal(s.money,0);
 assert.equal(s.zone,'A');assert.equal(s.room,'Lounge');
});

test('Switching back and forth keeps live position references, independent inventories and current world on reload',()=>{
 const storage=memory(),save=profiles(storage),{s}=save,p=s.pos;
 fill(s);s.money=600;s.gear.bottle=4;s.bonds=[7,2];p.x=-256;p.cave=true;s.home=false;
 save.save();assert.ok(save.change(2));
 assert.equal(s.pos,p);assert.equal(p.x,0);assert.ok(!p.cave);assert.deepEqual(s.seen,{});
 s.sack.push({id:'beauty',weight:40});p.x=435;s.home=false;
 save.save();
 const copy=profiles(storage);
 assert.equal(copy.s.world,2);assert.equal(copy.s.pos.x,435);assert.equal(copy.s.sack[0].id,'beauty');
 assert.ok(copy.change(1));assert.equal(copy.s.money,600);
 assert.deepEqual(copy.s.bonds,[7,2]);assert.equal(copy.s.gear.bottle,4);assert.equal(copy.s.sack.length,0);
 assert.ok(copy.s.pos.cave);assert.equal(copy.s.pos.x,-256);
 copy.save();assert.equal(profiles(storage).s.world,1);
 assert.ok(copy.change(2));assert.equal(copy.s.pos.x,435);
 assert.equal(copy.s.sack[0].weight,40);
});

test('World 2 has 220 added species with distinct identities, positive stats, credited local photos and color palettes',()=>{
 const full=worldSpecies(2);
 assert.equal(list.length,50);assert.equal(full.length,270);
 assert.equal(full.filter(f=>f.kind==='Fish').length,254);
 assert.equal(full.filter(f=>f.rare).length,35);
 for(const name of [f=>f.name,f=>f.id,f=>credits[f.id][0],f=>credits[f.id][4]])assert.equal(new Set(full.map(name)).size,full.length);
 for(const f of full){
  const [name,by,license,obs,photo]=credits[f.id];
  assert.ok(name&&by&&obs>0&&photo>0&&['cc-by','cc0'].includes(license));
  const bytes=readFileSync(new URL('photos/'+f.id+'.jpg',import.meta.url));
  assert.equal(bytes.readUInt16BE(),0xffd8);assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9);
  assert.ok(f.grams>0&&parseFloat(f.life)>0&&f.value>0);
  assert.ok(f.colors.every(color=>/^#[0-9a-f]{6}$/i.test(color)));
  if(f.rare)assert.ok(!f.zones.includes('A'));
  if(f.kind!=='Coral'){
   const s=P.newGame(2);assert.ok(P.catchFish(s,{s:f,weight:100}));assert.equal(s.sack[0].id,f.id);
  }
 }
});

test('Every index species appears in real tiles of its world, in the right waters, with no Atlantic rares',()=>{
 for(const world of [1,2]){
  const s=P.newGame(world),found=new Set(),chests=new Set();
  s.reefSeed=53372;
  for(const z of seas)for(const cave of [true,false]){
   s.zone=z.id;s.pos.cave=cave;
   for(let i=-110;i<=110;i++){
    const data=reefSection(s,i);
    for(const f of data.swimmers){
     assert.ok(f.s.zones.includes(s.zone)&&f.size>0&&f.weight>0);
     if(f.s.rare){
      assert.equal(cave,f.s.rare==='cave');
      assert.notEqual(z.id,'A');
      if(!cave)assert.ok(Math.abs(f.homeX)>42);
     }
     found.add(f.s.id);
    }
    const loot=data.places.filter(l=>l.type==='chest');
    assert.ok(loot.length>=(world===2?3:1));
    for(const {id} of loot){assert.ok(!chests.has(id));chests.add(id)}
   }
  }
  assert.deepEqual(found,new Set(worldSpecies(world).map(f=>f.id)));
 }
});

test('Sapphire quests, unlock costs, treasure, air refill cap and a fresh supply after sleep',()=>{
 const a=P.newGame(),b=P.newGame(2);
 for(let d=0;d<40;d++){
  const normal=P.tasks(a,d);
  P.tasks(b,d).forEach((quest,k)=>{
   assert.equal(quest.total,normal[k].total*3);
   assert.equal(quest.cash,normal[k].cash*3);
   assert.equal(quest.gems,normal[k].gems*3);
  });
 }
 for(const z of seas)assert.equal(P.siteCost(b,z),z.cost*3);
 b.money=region('C').cost;assert.equal(P.unlock(b,'C'),false);
 b.money*=3;assert.ok(P.unlock(b,'C'));assert.equal(b.money,0);
 for(let i=0;i<3;i++){
  b.pos.y=5;P.depth(b);b.pos.y=2;P.depth(b);P.depth(b);
 }
 assert.equal(b.daily.counts.depth,3);
 assert.deepEqual(P.treasure(b,'1'),{money:135,gems:6,refill:true});
 assert.equal(P.treasure(b,'1'),undefined);
 for(let i=2;i<9;i++)P.treasure(b,String(i));
 assert.equal(b.gear.bottle,5);assert.equal(b.gems,48);
 P.sleep(b);assert.equal(P.treasure(b,'1').refill,false);
});

test('Three timed pulls win, three misses let the fish go, rarer fish have a tighter target and better rods help',()=>{
 const s=P.newGame(2),first=challenge(s,species.beauty),rare=challenge(s,species.royal);
 assert.ok(rare.width<first.width);
 assert.equal(first.pull(.5),null);assert.equal(first.pull(.73),null);
 assert.equal(first.pull(.32),'won');
 const before=JSON.stringify(s);
 for(let i=0;i<3;i++)assert.equal(rare.pull(0),i===2?'lost':null);
 assert.equal(JSON.stringify(s),before);
 s.gear.metal=1;assert.ok(challenge(s,species.royal).width>rare.width);
});

test('Dock grill is solid, reachable and shares exactly one fish with Nia and Kai in both worlds',()=>{
 const plan=floorPlan(0);
 assert.ok(!plan.clear(11.52,.48));assert.ok(plan.clear(...plan.spawn('Dock')));
 for(const world of [1,2]){
  const s=P.newGame(world);s.sack=[{id:'reef',weight:850},{id:world===2?'beauty':'queen',weight:312}];
  assert.equal(P.cook(s,1,3),false);s.room='Dock';
  assert.equal(P.cook(s,0,3),false);assert.ok(P.cook(s,1,3));
  assert.equal(s.meal.recipe,3);assert.equal(s.sack.length,1);assert.equal(s.sack[0].id,'reef');
  assert.equal(P.cook(s,0,3),false);
  assert.ok(P.eat(s));assert.equal(P.eat(s),false);assert.deepEqual(s.bonds,[1,1]);
 }
});
