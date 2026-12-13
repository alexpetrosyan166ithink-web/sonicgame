import {streets,point} from './city.js';

const areas=[[-208,-2,-252,120],[-5,8.5,-250,120],[0,95,-111.5,31.5]];
export function openGround(x,z){
 return areas.some(([left,right,back,front])=>x>=left&&x<=right&&z>=back&&z<=front);
}
export function landDistance(x,z){
 return Math.min(...areas.map(([left,right,back,front])=>Math.hypot(Math.max(left-x,0,x-right),Math.max(back-z,0,z-front))));
}
export function onLand(x,z){
 if(openGround(x,z))return true;
 for(const [road,r] of Object.entries(streets)){
  const d=r.axis==='west'?-x:-z,p=point(road,d);
  const lane=Math.abs(r.axis==='west'?p.z-z:x-p.x);
  const width=road==='harbor'&&d>195?4.98:7.95;
  if(d>=r.min-4.8&&d<=r.max+4.8&&lane<=width)return true;
 }
 return false;
}

const cells=new Map();
const size=12;
// Collect solid geometry at car height before any vehicles or people move.
// Batched walls keep their actual footprints, including gaps and doorways.
export function setDriveScenery(roots){
 cells.clear();
 const unique=new Set();
 for(const root of roots){
  if(root.userData.movingVehicle)continue;
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
   if(!o.isMesh||o.material?.isShaderMaterial)return;
   const pos=o.geometry.attributes.position,index=o.geometry.index,e=o.matrixWorld.elements;
   if(!pos)return;
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   const bounds=o.geometry.boundingBox;
   const corners=[];
   for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    corners.push([e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]);
   }
   if(Math.max(...corners.map(p=>p[0]))< -211||Math.min(...corners.map(p=>p[0]))>98||
    Math.max(...corners.map(p=>p[1]))<.24||Math.min(...corners.map(p=>p[1]))>1.7) return;
   const vertex=i=>{
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]];
   };
   for(let i=0,n=index?index.count:pos.count;i<n;i+=3){
    const v=[0,1,2].map(k=>vertex(index?index.getX(i+k):i+k));
    const low=Math.min(...v.map(p=>p[1])),high=Math.max(...v.map(p=>p[1]));
    if(high<.24||low>1.7)continue;
    const left=Math.min(...v.map(p=>p[0])),right=Math.max(...v.map(p=>p[0]));
    const back=Math.min(...v.map(p=>p[2])),front=Math.max(...v.map(p=>p[2]));
    if(right< -211||left>98||front< -254||back>122)continue;
    const key=[left,right,back,front].map(n=>n.toFixed(3)).join(',');
    if(unique.has(key))continue;
    unique.add(key);
    const solid={x:(left+right)/2,z:(back+front)/2,w:Math.max(.035,(right-left)/2),l:Math.max(.035,(front-back)/2),yaw:0,id:'scenery'};
    for(let x=Math.floor(left/size);x<=Math.floor(right/size);x++)for(let z=Math.floor(back/size);z<=Math.floor(front/size);z++){
     const key=x+','+z;
     if(!cells.has(key))cells.set(key,[]);
     cells.get(key).push(solid);
    }
   }
  });
 }
 return unique.size;
}
export function sceneryAt(p,reach=5){
 const found=new Set();
 for(let x=Math.floor((p.x-reach)/size);x<=Math.floor((p.x+reach)/size);x++)for(let z=Math.floor((p.z-reach)/size);z<=Math.floor((p.z+reach)/size);z++){
  for(const o of cells.get(x+','+z)||[])if(Math.abs(o.x-p.x)<=o.w+reach&&Math.abs(o.z-p.z)<=o.l+reach)found.add(o);
 }
 return [...found];
}
