import test from 'node:test'
import assert from 'node:assert/strict'
import {nightAmount,fadeNight} from './clockwork.js'
import {frameBudget} from './performance.js'

test('dusk and dawn change continuously across the sleep threshold and midnight',()=>{
 assert.equal(nightAmount(12),0);assert.equal(nightAmount(0),1)
 assert.equal(nightAmount(18),0);assert.equal(nightAmount(21),1)
 assert.ok(nightAmount(19)>.2&&nightAmount(19)<.4)
 assert.ok(nightAmount(20)>.7&&nightAmount(20)<.8)
 assert.ok(Math.abs(nightAmount(19.5+.0001)-nightAmount(19.5-.0001))<.001)
 assert.ok(Math.abs(nightAmount(6.5+.0001)-nightAmount(6.5-.0001))<.001)
 assert.equal(nightAmount(24),nightAmount(0))
 for(let h=18.01;h<=21;h+=.01)assert.ok(nightAmount(h)>=nightAmount(h-.01))
 for(let h=5.01;h<=7.5;h+=.01)assert.ok(nightAmount(h)<=nightAmount(h-.01))
})
test('manual time changes fade over seconds and do not depend on frame rate',()=>{
 assert.ok(fadeNight(0,1,1/60)<.01)
 assert.ok(fadeNight(0,1,3)>.5&&fadeNight(0,1,3)<.7)
 assert.ok(fadeNight(0,1,12)>.97)
 const simulate=fps=>{let n=0;for(let i=0;i<fps*8;i++)n=fadeNight(n,1,1/fps);return n}
 assert.ok(Math.abs(simulate(30)-simulate(144))<1e-10)
 assert.equal(fadeNight(.5,1,0),.5)
})
test('adaptive resolution keeps fast frames sharp, reduces sustained load and recovers without flickering',()=>{
 const steady=frameBudget()
 for(let i=0;i<1800;i++)assert.equal(steady(1/60),null)
 assert.equal(steady(3),null)
 const adapt=frameBudget(),changes=[]
 for(let i=0;i<400;i++){const q=adapt(.05);if(q!==null)changes.push(q)}
 assert.deepEqual(changes,[.9,.8,.7])
 const recovery=[]
 for(let i=0;i<6000;i++){const q=adapt(1/60);if(q!==null)recovery.push(q)}
 assert.equal(recovery.at(-1),1)
 assert.ok(recovery.every((q,i)=>i===0||q>recovery[i-1]))
})
