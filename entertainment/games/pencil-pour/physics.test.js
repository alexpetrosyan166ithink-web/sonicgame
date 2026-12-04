const assert=require("node:assert/strict");
const P=require("./physics").PourPhysics;
for(let i=0;i<400;i++){
 const l=P.getLevel(i);
 assert.equal(Boolean(l.tricky),(i+1)%20===0);
 const length=l.guide.slice(1).reduce((sum,b,j)=>sum+Math.hypot(b[0]-l.guide[j][0],b[1]-l.guide[j][1]),0);
 assert.ok(length<=l.ink,"Guide exceeds ink budget at "+(i+1));
 const s=P.create(l,[l.guide]);
 for(let t=0;t<900;t++)P.step(s);
 assert.ok(s.filled>=P.target,"Unsolvable level "+(i+1));
}
const empty=P.create(P.getLevel(0),[]);
for(let t=0;t<900;t++)P.step(empty);
assert.equal(empty.filled,0);
console.log("400 puzzles, tricky-level cadence, ink budgets and no-line failure passed.");
