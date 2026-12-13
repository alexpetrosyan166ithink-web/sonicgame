export const highway={x:-570,north:-882,south:846,halfWidth:17}
export const north=-1098,south=1062
export const cityRows=[...Array.from({length:6},(_,i)=>i),...Array.from({length:12},(_,i)=>i-12),...Array.from({length:12},(_,i)=>i+6)]
export function onHighway(x,z,padding=0) {
  if(x>=highway.x-highway.halfWidth+padding&&x<=highway.x+highway.halfWidth-padding&&
    z>=highway.north-17+padding&&z<=highway.south+17-padding)return true
  if(x>=highway.x&&x<=-180&&[highway.north,highway.south].some(a=>Math.abs(z-a)<=17-padding))return true
  return x>=highway.x&&x<=-476&&Math.abs(z+18)<=8-padding
}
