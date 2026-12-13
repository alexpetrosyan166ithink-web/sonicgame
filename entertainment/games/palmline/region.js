export const highway={x:-570,north:-882,south:846,halfWidth:17}
export const highwayBends=[
  {x:highway.x+60,z:highway.north+60,radius:60,sign:-1},
  {x:highway.x+60,z:highway.south-60,radius:60,sign:1}
]
export const bendPoint=(b,t,radius=b.radius)=>({x:b.x-radius*Math.cos(t*Math.PI/2),z:b.z+b.sign*radius*Math.sin(t*Math.PI/2)})
// Highway traffic follows the paved bends, merges across each bridge, and
// returns through the western city avenue. Every segment joins continuously.
export function expressRoute(side,lane) {
  const parts=[],r=60-side*lane,west=highway.x+side*lane
  const n=highway.north,s=highway.south
  let cursor={x:west,z:side>0?s-60:n+60},length=0
  function line(x,z) {
    const start=cursor,dx=x-start.x,dz=z-start.z,len=Math.hypot(dx,dz)
    parts.push({length:len,point:t=>({x:start.x+dx*t,z:start.z+dz*t,yaw:Math.atan2(dx,-dz)})})
    cursor={x,z};length+=len
  }
  function arc(x,z,radius,a,b) {
    const len=Math.abs(b-a)*radius,direction=Math.sign(b-a)
    parts.push({length:len,point:t=>{
      const angle=a+(b-a)*t
      return {x:x+radius*Math.cos(angle),z:z+radius*Math.sin(angle),yaw:Math.atan2(-Math.sin(angle)*direction,-Math.cos(angle)*direction)}
    }})
    cursor={x:x+radius*Math.cos(b),z:z+radius*Math.sin(b)};length+=len
  }
  if(side>0) {
    line(west,n+60);arc(-510,n+60,r,Math.PI,1.5*Math.PI)
    line(-230,n+2.32);line(-186.62,n+2.32)
    arc(-186.62,n+6.62,4.3,-Math.PI/2,0)
    line(-182.32,s-6.62);arc(-186.62,s-6.62,4.3,0,Math.PI/2)
    line(-230,s-2.32);line(-510,s-lane)
    arc(-510,s-60,r,Math.PI/2,Math.PI)
  } else {
    line(west,s-60);arc(-510,s-60,r,Math.PI,Math.PI/2)
    line(-230,s+2.32);line(-186.58,s+2.32)
    arc(-186.58,s-6.58,8.9,Math.PI/2,0)
    line(-177.68,n+6.58);arc(-186.58,n+6.58,8.9,0,-Math.PI/2)
    line(-230,n-2.32);line(-510,n-lane)
    arc(-510,n+60,r,-Math.PI/2,-Math.PI)
  }
  return {length,point(distance) {
    let at=((distance%length)+length)%length
    for(const part of parts) {
      if(at<=part.length)return part.point(at/part.length)
      at-=part.length
    }
    return parts[0].point(0)
  }}
}
// Shared by the rendered road and its barriers, including the three junctions.
export const highwaySections=[
  [highway.north+60,-36,false],[-36,0,true],[0,highway.south-60,false]
]
export const north=-1098,south=1062
export const cityRows=[...Array.from({length:6},(_,i)=>i),...Array.from({length:12},(_,i)=>i-12),...Array.from({length:12},(_,i)=>i+6)]
export function onHighway(x,z,padding=0) {
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),width=highway.halfWidth-padding
  if(Math.hypot(x-highway.x,z-clamp(z,highway.north+60,highway.south-60))<=width)return true
  if(Math.hypot(x-clamp(x,highway.x,-476),z+18)<=width)return true
  for(const b of highwayBends) {
    const end=bendPoint(b,1)
    if(Math.hypot(x-clamp(x,b.x,-180),z-end.z)<=width)return true
    if(x<=b.x&&b.sign*(z-b.z)>=0&&Math.abs(Math.hypot(x-b.x,z-b.z)-b.radius)<=width)return true
  }
  return false
}
