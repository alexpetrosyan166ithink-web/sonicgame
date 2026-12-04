const assert=require("node:assert/strict");
const P=require("./physics").PourPhysics;
const indices=[...Array.from({length:64},(_,i)=>i),79,99,199,399,999,4099,9999];
const layouts=new Set();
for(const i of indices){
 const l=P.getLevel(i),plan=P.referencePlan(l);
 assert.deepEqual(P.getLevel(i),l,"Levels must be deterministic");
 assert.equal(l.tricky,(i+1)%20===0);
 assert.ok(l.target>=92);
 assert.ok(P.length(plan)<=l.ink);
 assert.equal(plan.length,l.strokes);
 assert.ok(plan.every(line=>P.allowedSegment(l,...line)),"Blocked reference route: "+(i+1));
 assert.ok(l.rocks.every(r=>r[2]>0&&r[3]>0));
 const s=P.create(l,plan);while(!s.done)P.step(s);
 assert.ok(s.filled/P.TOTAL*100>=l.target,"Unsolvable level "+(i+1)+" got "+s.filled);
 assert.equal(s.spawned,s.filled+s.lost+s.active);
 if(i<8)layouts.add(l.kind);
}
assert.equal(layouts.size,8);
for(let i=0;i<8;i++){
 const l=P.getLevel(i),s=P.create(l,[]);
 while(!s.done)P.step(s);
 assert.ok(s.filled/P.TOTAL*100<l.target,"Empty route should fail");
 const direct=P.create(l,[[[l.tap-30,110],[l.cup.x,620]]]);
 while(!direct.done)P.step(direct);
 assert.ok(direct.filled/P.TOTAL*100<l.target,"One simple slope must not bypass the puzzle");
}
assert.equal(P.allowedSegment(P.getLevel(0),[150,200],[150,330]),false);
console.log(indices.length+" procedural puzzles solvable; eight layouts, mandatory passages, tight targets and barrier checks passed.");
