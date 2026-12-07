const assert=require("node:assert/strict");
const P=require("./physics").PourPhysics;
const level=P.getLevel(1),reference=P.referencePlan(level);
const run=(l,plan)=>{const s=P.create(l,plan);while(!s.done)P.step(s);return s;};
function handDrawn(amplitude){
 return reference.map(([a,b],line)=>{
  const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8);
  return Array.from({length:steps+1},(_,i)=>{
   const t=i/steps;
   return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+Math.sin(i*1.7+line)*Math.sin(Math.PI*t)*amplitude];
  });
 });
}
for(const reverse of [false,true]){
 const plan=handDrawn(4).map(line=>reverse?line.reverse():line);
 const s=run(level,plan);
 assert.ok(s.filled>=P.TOTAL*.95,"Small freehand bends drain in either drawing direction");
 for(const source of [0,1])assert.ok(s.particles.filter(p=>p.source===source&&p.done).length>=228,"Both monkeys' streams drain");
 assert.equal(s.spawned,s.filled+s.lost+s.active);
}
// This legal level 2 drawing previously delivered 208/480 and timed out with
// 272 overlapping samples in its bends. Backed-up water must overflow them.
const rough=handDrawn(20);
assert.ok(rough.every(line=>line.slice(1).every((b,i)=>P.allowedSegment(level,line[i],b))));
const flowing=run(level,rough);
assert.ok(flowing.filled>=Math.ceil(P.TOTAL*level.target/100),"Rough level 2 route must clear the goal");
assert.ok(flowing.t<level.timeLimit,"The route must finish without timing out");
assert.equal(flowing.spawned,flowing.filled+flowing.lost+flowing.active);

// A deliberately closed pocket holds exactly one stream. It must offer an
// edit promptly instead of displaying WATER FLOWING for the entire timeout.
const trapped=run(level,[[[145,110],[145,190],[260,190],[260,110]],reference[1],reference[2]]);
assert.equal(trapped.filled,P.TOTAL/2);assert.equal(trapped.active,P.TOTAL/2);
assert.equal(trapped.lost,0,"Pressure must preserve solid pencil walls");
assert.equal(trapped.stalled,true);assert.ok(trapped.t<900,"A settled half-pour should offer a retry promptly");

// Reaching the target followed by a delivery gap must not freeze a late
// stream that is still travelling to the mouth.
const open={sources:[450],gates:[],rocks:[],cup:{x:450,y:650,width:132},target:55,timeLimit:2400};
const late=P.create(open,[]);
Object.assign(late,{spawned:P.TOTAL,filled:300,lost:179,t:400,lastFill:200,lastMotion:400,active:1});
late.particles.push({id:479,x:450,y:100,px:450,py:100,source:0,vx:0,vy:1,gate:0,done:false});
P.step(late);assert.equal(late.done,false,"A moving stream must survive a pause in collection");
while(!late.done)P.step(late);
assert.equal(late.filled,301);assert.equal(late.active,0);
assert.equal(late.spawned,late.filled+late.lost+late.active);
console.log("Level 2: both streams, freehand/reversed strokes, jam overflow, trapped-water retry, late delivery and water conservation passed.");
