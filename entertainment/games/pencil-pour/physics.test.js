const assert=require("node:assert/strict");
const P=require("./physics").PourPhysics;
const indices=[...Array.from({length:120},(_,i)=>i),199,399,999,4099,9999,99999,999999,999999999];
function run(level,plan){const s=P.create(level,plan);while(!s.done)P.step(s);return s;}
function wins(level,s){return s.filled/P.TOTAL*100>=level.target;}
let roughPasses=0;
for(const i of indices){
 const l=P.getLevel(i),plan=P.referencePlan(l);
 assert.deepEqual(P.getLevel(i),l,"Levels must be deterministic");
 assert.equal(l.tricky,(i+1)%20===0);
 assert.equal(l.target,l.tricky?70:55);
 assert.ok(P.length(plan)*10<=l.ink,"Ten routes' worth of ink: "+(i+1));
 assert.ok(l.strokes>=12&&l.strokes>=plan.length*4);
 assert.ok(plan.every(line=>P.allowedSegment(l,...line)),"Blocked reference route: "+(i+1));
 assert.ok(l.rocks.every(r=>r[2]>0&&r[3]>0));
 const s=run(l,plan);
 assert.ok(wins(l,s),"Unsolvable level "+(i+1)+" got "+s.filled);
 assert.equal(s.spawned,s.filled+s.lost+s.active);
 assert.equal(wins(l,run(l,[])),false,"An empty route must still require the player to draw");
 // Imperfect mouse/finger placement must succeed, not just the ideal solution.
 for(const dx of [-18,18]){
  const rough=plan.map(line=>line.map(([x,y],p)=>[x+dx,y+(p?9:-9)]));
  assert.ok(rough.every(line=>P.allowedSegment(l,...line)),"Rough drawing crosses a branch: "+(i+1));
  assert.ok(wins(l,run(l,rough)),"Drawing should be forgiving on level "+(i+1)+" with offset "+dx);
  roughPasses++;
 }
}
const geometry=new Set(),kinds=new Set();let previous;
for(let i=0;i<10000;i++){
 const l=P.getLevel(i);
 const key=JSON.stringify([l.sources,l.gates,l.rocks,l.cup]);
 assert.ok(!geometry.has(key),"Repeated geometry on level "+(i+1));geometry.add(key);
 assert.notEqual(l.kind,previous,"Neighbouring levels must use different route types");previous=l.kind;kinds.add(l.kind);
}
assert.equal(kinds.size,13);
assert.equal(P.referencePlan(P.getLevel(0)).length,1,"Start with one easy ramp");
const l=P.getLevel(0),[x,y,w,h]=l.rocks[0],bx=x+w/2;
assert.equal(P.allowedPoint(l,bx,y+h/2),false,"Cannot start inside a branch");
assert.equal(P.allowedSegment(l,[bx,y-25],[bx,y+h+25]),false,"Cannot jump through a branch");
assert.equal(P.allowedSegment(l,[x-10,y-10],[x+w+10,y+h+10]),false,"Cannot draw diagonally through a branch");
assert.equal(P.allowedPoint(l,x-3,y+2),false,"Pencil width must clear the branch edge");
for(const p of [[10,100],[450,-30],[70,800],[880,630]])assert.ok(P.allowedPoint(l,...p),"Free starting point "+p);
assert.ok(P.allowedSegment(l,[70,800],[130,830]),"Drawing can start anywhere below the puzzle too");
for(const p of [[-1,100],[900,871],[NaN,100],[100,Infinity]])assert.equal(P.allowedPoint(l,...p),false);
console.log(indices.length+" solvable puzzles; "+roughPasses+" imperfect drawings passed; 10,000 distinct layouts, 13 route types, easy budgets and branch exclusion passed.");
