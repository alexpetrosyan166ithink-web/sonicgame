// The rendered batches share geometry. Compute their local bounds once, then
// transform the footprint of each instance, including its sway in the shader.
export function reefBounds(geometry,x,y,z,scale=1,scaleY=scale,rotation=0,sway=0){
 if(!geometry.boundingBox)geometry.computeBoundingBox();
 const {min,max}=geometry.boundingBox,c=Math.cos(rotation),s=-Math.sin(rotation);
 const dx=(min.x+max.x)*.5*scale,dz=(min.z+max.z)*.5*scale;
 const extra=sway==='coral'?.067*max.y**2*scale:sway;
 const halfX=(max.x-min.x)*.5*scale+extra,halfZ=(max.z-min.z)*.5*scale;
 return {x:x+c*dx-s*dz,z:z+s*dx+c*dz,top:y+max.y*scaleY,
  c,s,halfX,halfZ,reach:Math.hypot(halfX,halfZ)+2.5};
}

// Keep the hull, propeller and skids clear at full pitch. The diver's longer
// fins need extra room at the back. The headlamp beam is not solid.
const hull={offset:-.19,halfX:1.93,halfZ:1,below:1.34};
const diver={offset:-.23,halfX:1.54,halfZ:.5,below:1.19};
export function reefLevel(solids,diving,x,z,angle){
 const body=diving?diver:hull,c=Math.cos(angle),s=Math.sin(angle);
 x+=body.offset*c;z+=body.offset*s;
 let level=1.66;
 for(const r of solids){
  if(r.top+body.below<=level)continue;
  const dx=r.x-x,dz=r.z-z;
  if(Math.abs(dx)>r.reach||Math.abs(dz)>r.reach)continue;
  // Test the two axes of each oriented rectangle. The same check works for
  // forward motion, backing up and swinging the tail around a reef.
  const a=Math.abs(c*r.c+s*r.s),b=Math.abs(c*r.s-s*r.c);
  if(Math.abs(dx*c+dz*s)>body.halfX+a*r.halfX+b*r.halfZ||
     Math.abs(dz*c-dx*s)>body.halfZ+b*r.halfX+a*r.halfZ||
     Math.abs(dx*r.c+dz*r.s)>r.halfX+a*body.halfX+b*body.halfZ||
     Math.abs(dz*r.c-dx*r.s)>r.halfZ+b*body.halfX+a*body.halfZ)continue;
  level=r.top+body.below;
 }
 return level;
}

export function clearReef(p,solids,offset=0){
 p.y=Math.max(p.y,reefLevel(solids,p.diving,p.x,p.z,p.heading+offset));
}

// Clip a sight line against the local axes of a solid shelf. Used for
// the chase camera as well as preventing scans through a mountainside.
export function shelfHit(a,b,r){
 if(Math.min(a.y,b.y)>r.top||Math.min(a.x,b.x)>r.x+r.reach||Math.max(a.x,b.x)<r.x-r.reach||
    Math.min(a.z,b.z)>r.z+r.reach||Math.max(a.z,b.z)<r.z-r.reach)return;
 const dx=a.x-r.x,dz=a.z-r.z,vx=b.x-a.x,vz=b.z-a.z;
 let lo=0,hi=1;
 for(const [origin,speed,width] of [[dx*r.c+dz*r.s,vx*r.c+vz*r.s,r.halfX],[dz*r.c-dx*r.s,vz*r.c-vx*r.s,r.halfZ]]){
  if(Math.abs(speed)<1e-8){
   if(Math.abs(origin)>width)return;
  }else{
   const near=(-width-origin)/speed,far=(width-origin)/speed;
   lo=Math.max(lo,Math.min(near,far));hi=Math.min(hi,Math.max(near,far));
   if(lo>hi)return;
  }
 }
 if(a.y+(b.y-a.y)*(b.y>a.y?lo:hi)<=r.top)return lo;
}

// Split long frames into short sweeps. A blocked component stops at the edge
// while the other can slide along it. Guided trips can swim over the reef.
export function movePilot(p,dt,turn,forward,rise,speed,solids=[],guided=false,offset=0){
 const travel=speed*dt/Math.max(1,Math.hypot(forward,rise));
 const yaw=turn*dt*1.77,limit=p.cave?8.8:11.4;
 const nearby=solids.filter(r=>Math.abs(r.x-p.x)<=r.reach+travel+1&&Math.abs(r.z-p.z)<=r.reach+travel+1);
 const steps=nearby.length?Math.max(1,Math.ceil((Math.abs(travel*forward)+Math.abs(yaw)*2.4)/.09)):1;
 const level=(x,z,h=p.heading)=>reefLevel(nearby,p.diving,x,z,h+offset);
 clearReef(p,nearby,offset);
 for(let i=0;i<steps;i++){
  const heading=p.heading+yaw/steps;
  const before=p.y,nextY=Math.min(limit,p.y+travel*rise/steps);
  p.y=Math.max(nextY,level(p.x,p.z));
  let blocked=false;
  if(yaw){
   if(level(p.x,p.z,heading)<=p.y)p.heading=heading;
   else blocked=true;
  }
  if(forward){
   const dx=travel*forward*Math.cos(p.heading)/steps,dz=travel*forward*Math.sin(p.heading)/steps;
   if(level(p.x+dx,p.z)<=p.y)p.x+=dx;
   else if(Math.abs(dx)>1e-7)blocked=true;
   if(level(p.x,p.z+dz)<=p.y)p.z+=dz;
   else if(Math.abs(dz)>1e-7)blocked=true;
  }
  if(blocked&&guided)p.y=Math.min(limit,Math.max(p.y,before)+speed*dt/steps);
 }
 p.heading=Math.atan2(Math.sin(p.heading),Math.cos(p.heading));
}
