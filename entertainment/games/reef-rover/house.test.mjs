import test from 'node:test';
import assert from 'node:assert/strict';
import {floorPlan,rooms} from './house.js';
import {Box3} from './vendor/three.module.min.js';

const floors=[floorPlan(0),floorPlan(1)];

test('the balcony is reachable through the side doors and the lounge wall stays solid',()=>{
 for(const [i,floor] of floors.entries()){
  const [x,z]=floor.move(0,2.8,-11.52,0);
  assert.ok(x<-11.5);
  const end=floor.move(x,z,0,-12);
  assert.ok(end[1]>1.6&&end[1]<1.8);
  assert.deepEqual(floor.move(...end,0,-1),end);
  assert.ok(floor.move(...floor.spawn(rooms[i][4]),0,-12)[1]>.6);
 }
 assert.ok(floors[0].move(0,2.8,12,0)[0]>11.5);
});

test('walls stop the whole player and allow sliding even on large movements',()=>{
 const floor=floors[0];
 assert.equal(floor.clear(3.45,1),false);
 const [x,z]=floor.move(-2.4,3.6,-4,1);
 assert.ok(x>-3&&x<-2.7);
 assert.ok(Math.abs(z-4.6)<1e-6);
 assert.ok(floor.move(...floor.spawn('Lounge'),0,10)[1]<=5.06);
 assert.equal(floor.clear(0,NaN),false);
 assert.equal(floor.clear(undefined,undefined),false);
});

test('room changes, restored positions and collisions use the same furniture footprints',()=>{
 const furniture=[
  [[-.2,2.37],[2.2,2.37],[-2,1.55],[1.95,1.16],[-9.34,1.2],[-7,-4.71],[7,-3.5],[7,4.51],[8.93,.77]],
  [[-1.65,-4.24],[1.65,-4.24],[-7,-2.7],[7,-4.81],[-8,1],[-7.5,4.12],[8.88,1.23],[5,1.54]]
 ];
 floors.forEach((floor,i)=>{
  for(const point of furniture[i])assert.ok(!floor.clear(...point),'blocked '+point);
  for(const name of rooms[i])assert.ok(floor.clear(...floor.spawn(name)),name);
 });
 const floor=floors[0];
 const [,table]=floor.move(-2,2.8,0,-4);
 const [,sofa]=floor.move(2,2.8,0,-4);
 assert.ok(table>2.2&&table<2.4);
 assert.ok(sofa>2.37&&sofa<2.65);
});

test('every rendered wall blocks approaches from either side, including its ends',()=>{
 for(const floor of floors){
  let walls=0;
  floor.root.traverse(o=>{
   if(o.geometry?.type!=='BoxGeometry')return;
   const {min,max}=new Box3().setFromObject(o);
   const alongX=max.x-min.x>max.z-min.z;
   const a=alongX?'x':'z',b=alongX?'z':'x';
   if(max.y-min.y<.85||max[a]-min[a]<1.25||max[b]-min[b]>.21)return;
   walls++;
   // Sample each wall every 10 cm and slightly beyond the visible jambs.
   for(let u=min[a]-.38;u<=max[a]+.38;u+=.1){
    for(const sign of [-1,1]){
     const face=sign<0?min[b]:max[b];
     const point=v=>alongX?[u,v]:[v,u];
     assert.ok(!floor.clear(...point(face+sign*.5)));
     const start=point(face+sign*1.14);
     if(!floor.clear(...start))continue;
     for(const slide of [-.37,0,.37]){
      const delta=alongX?[slide,-sign*2]:[-sign*2,slide];
      const end=floor.move(...start,...delta);
      assert.ok(floor.clear(...end));
      const lateral=end[alongX?0:1];
      const outside=lateral<min[a]-.53||lateral>max[a]+.53;
      assert.ok(outside||sign*(end[alongX?1:0]-face)>=.53,JSON.stringify({min,max,start,delta,end}));
     }
    }
   }
  });
  assert.ok(walls>=20);
 }
});

test('walk to dock follows open doors and the balcony stairs from every room',()=>{
 for(const [i,floor] of floors.entries()){
  const target=i?'Stairs down':'Dock';
  for(const room of rooms[i]){
   let [x,z]=floor.spawn(room);
   const path=floor.route(x,z,target);
   for(const node of path){
    [x,z]=floor.move(x,z,node.x-x,node.z-z);
    assert.ok(Math.hypot(x-node.x,z-node.z)<.001,room);
   }
   const [tx,tz]=floor.spawn(target);
   assert.ok(Math.hypot(x-tx,z-tz)<.15,room);
  }
 }
});

test('every room can be reached on foot from its floor entrance',()=>{
 // Walk the actual mesh-derived plan on a grid. This also checks door widths.
 floors.forEach((floor,i)=>{
  const visited=new Set(),queue=[[0,28]];
  for(const [x,z] of queue){
   const key=x+','+z;
   if(visited.has(key)||!floor.clear(x/10,z/10))continue;
   visited.add(key);
   for(const [dx,dz] of [[0,1],[1,0],[-1,0],[0,-1]]){
    const [nx,nz]=floor.move(x/10,z/10,dx/10,dz/10);
    if(Math.abs(nx*10-x-dx)<1e-6&&Math.abs(nz*10-z-dz)<1e-6)queue.push([x+dx,z+dz]);
   }
  }
  for(const name of rooms[i]){
   const [x,z]=floor.spawn(name).map(v=>Math.round(v*10));
   assert.ok(visited.has(x+','+z),'No path to '+name);
  }
 });
});
