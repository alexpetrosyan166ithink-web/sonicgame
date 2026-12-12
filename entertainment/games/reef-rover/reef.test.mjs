import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry} from './vendor/three.module.min.js';
import {coral} from './fish.js';
import {list} from './catalog.js';
import {reefBounds,reefLevel,movePilot,clearReef} from './reef.js';

const pilot=(diving=false)=>({x:0,y:1.66,z:0,heading:0,diving});
const rock=reefBounds(new BoxGeometry(4,2,1),0,0,0,1,1.4,Math.PI/4);
function safe(p,blocks){
 assert.ok(p.y>=reefLevel(blocks,p.diving,p.x,p.z,p.heading)-1e-8);
}
for(const diving of [false,true]){
 const mode=diving?'diver':'sub';
 test(mode+' stops at all coral shapes even when reversing or moving a long way in one frame',()=>{
  for(const s of list.filter(s=>s.kind==='Coral')){
   const reef=reefBounds(coral(s).geometry,0,.55,0,1.8,1.8,0,'coral');
   for(const sign of [-1,1])for(let j=0;j<8;j++){
    const p=pilot(diving);
    p.heading=j*Math.PI/4;
    p.x=-9*sign*Math.cos(p.heading);p.z=-9*sign*Math.sin(p.heading);
    // Aim directly for the center. A glancing hit may slide along the edge.
    movePilot(p,1.5,0,sign,0,6,[reef]);
    safe(p,[reef]);
    assert.ok(sign*(p.x*Math.cos(p.heading)+p.z*Math.sin(p.heading))<0,s.id);
    movePilot(p,1,0,0,1,6,[reef]);
    movePilot(p,2,0,sign,0,6,[reef]);
    assert.ok(sign*(p.x*Math.cos(p.heading)+p.z*Math.sin(p.heading))>0,s.id);
   }
  }
 });
 test(mode+' stops on top of a rotated rock and can slide along it',()=>{
  const p=pilot(diving);p.y=6;
  movePilot(p,2,0,0,-1,6,[rock]);safe(p,[rock]);assert.ok(p.y>2.4);
  const edge=reefBounds(new BoxGeometry(.5,5,12),0,0,0);
  Object.assign(p,{x:-4,y:2,z:-4,heading:Math.PI/4});
  movePilot(p,1,0,1,0,7,[edge]);
  assert.ok(p.x<-1&&p.z>.8);safe(p,[edge]);
 });
 test(mode+' cannot swing the tail into a rock and can automatically rise past it',()=>{
  const p=pilot(diving);
  const wall=reefBounds(new BoxGeometry(8,5,.3),0,0,-1.32);
  movePilot(p,1,1,0,0,6,[wall]);
  assert.ok(p.heading<1);safe(p,[wall]);
  const barrier=reefBounds(new BoxGeometry(1,5,6),4,0,0);
  p.heading=0;
  for(let i=0;i<60;i++){
   movePilot(p,.05,0,1,-.7,6,[barrier],true);
   safe(p,[barrier]);
  }
  assert.ok(p.x>6);
 });
}
test('recovery lifts a submerged save or newly boarded sub clear without moving it sideways',()=>{
 const p=pilot(true);clearReef(p,[rock]);safe(p,[rock]);
 const before=p.y;p.diving=false;clearReef(p,[rock]);safe(p,[rock]);
 assert.ok(p.y>before);assert.equal(p.x,0);assert.equal(p.z,0);
});
