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
// A small bump used to trap every sample forever. Test both flow directions
// and both ways of drawing the stroke, plus a separate short obstacle.
const flowing={sources:[200],gates:[],rocks:[],cup:{x:595,y:650,width:170},target:55,total:P.TOTAL,timeLimit:2400};
for(const mirror of [false,true])for(const reverse of [false,true]){
 const mx=x=>mirror?900-x:x,level={...flowing,sources:[mx(200)],cup:{...flowing.cup,x:mx(595)}};
 const ramp=[[160,130],[360,260],[380,273],[392,261],[404,289],[550,385]].map(([x,y])=>[mx(x),y]);
 if(reverse)ramp.reverse();
 const s=run(level,[ramp]);
 assert.ok(s.filled/P.TOTAL>.9,"Small bumps must overflow in either direction");
 assert.ok(s.t<900,"A settled puddle must not delay a completed level until timeout");
 assert.equal(s.spawned,s.filled+s.lost+s.active);
}
const post=run(flowing,[[[160,130],[550,385]],[[390,260],[390,300]]]);
assert.ok(post.filled/P.TOTAL>.9,"Water must spill over a short separate stroke");
const basin={...flowing,sources:[450],cup:{...flowing.cup,x:450}};
const pooled=P.create(basin,[[[350,210],[350,310],[550,310],[550,210]]]);
for(let i=0;i<600;i++)P.step(pooled);
assert.equal(pooled.filled,0,"Pressure must not push water through a solid bowl");
assert.equal(pooled.lost,0);assert.equal(pooled.active,P.TOTAL);
const wet=pooled.particles.filter(p=>!p.done),xs=wet.map(p=>p.x),ys=wet.map(p=>p.y);
const spread=Math.max(...xs)-Math.min(...xs),depth=Math.max(...ys)-Math.min(...ys);
assert.ok(spread>100&&depth<spread/2,"Backed-up water spreads into a shallow pool, not a ball");
assert.ok(wet.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.y<=305),"Particles stay above the bowl floor");
console.log(indices.length+" solvable puzzles; "+roughPasses+" imperfect drawings passed; 10,000 distinct layouts, 13 route types, easy budgets and branch exclusion passed.");
console.log("Small bumps, reversed strokes, separate obstacles, shallow pooling, solid walls and settled victories passed.");
