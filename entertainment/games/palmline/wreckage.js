// Small contacts and bullets cannot detach a panel. These thresholds use the
// closing speed into the contact surface, not the car's total road speed.
export function breakParts(s,car,hit,closing,motion,length) {
  if(closing<23)return
  const sin=Math.sin(car.yaw),cos=Math.cos(car.yaw)
  const x=hit.point.x-car.x,z=hit.point.z-car.z
  const side=x*cos+z*sin,ahead=x*sin-z*cos
  const frontal=Math.abs(hit.n.x*sin-hit.n.z*cos)>.68
  const parts=[]
  if(frontal) {
    const front=ahead>0
    parts.push(front?'frontBumper':'rearBumper')
    if(closing>=33&&hit.width>.65&&Math.abs(side)<.78)parts.push(front?'hood':'trunk')
  } else if(closing>=29&&Math.abs(ahead)<length*.26)parts.push(side>0?'rightDoor':'leftDoor')
  for(const part of parts) {
    if(car.detached?.[part])continue
    const inward=Math.min(0,motion.x*hit.n.x+motion.z*hit.n.z)
    const rebound=2.6+closing*.055
    const e={car,part,time:s.time,x:car.x,z:car.z,yaw:car.yaw,
      vx:(motion.x-hit.n.x*inward)*.28+hit.n.x*rebound,
      vz:(motion.z-hit.n.z*inward)*.28+hit.n.z*rebound,
      lift:part==='hood'||part==='trunk'?5.8:3.1,
      spin:part.includes('Door')?2.4:part==='hood'?-3.2:2.1}
    car.detached={...car.detached,[part]:e}
    s.wreckage.push(e)
    if(s.wreckage.length>40)s.wreckage.shift()
  }
}

// Partition the original curved body, including its trim and glazing. Removing
// a part leaves its actual opening rather than placing a second panel on top.
export function panelAt(x,y,z,length,height) {
  if(y<.12)return null
  if(z<-length/2+.38&&y<.69)return 'frontBumper'
  if(z>length/2-.34&&y<.67)return 'rearBumper'
  if(Math.abs(x)<.79&&z<-1.02&&y>.48&&y<Math.min(1.16,height*.79))return 'hood'
  if(Math.abs(x)<.8&&z>length/2-.83&&y>.66&&y<Math.min(1.2,height*.85))return 'trunk'
  if(Math.abs(x)>.72&&z>-.72&&z<.64&&y>.32&&y<height-.06)return x<0?'leftDoor':'rightDoor'
  return null
}

export function fragmentPose(e,center,age,floor) {
  const c=Math.cos(e.yaw),s=Math.sin(e.yaw)
  const slide=(1-Math.exp(-age*.85))/.85
  const x=e.x+center.x*c-center.z*s+e.vx*slide
  const z=e.z+center.x*s+center.z*c+e.vz*slide
  const landing=(e.lift+Math.sqrt(e.lift*e.lift+19.6*Math.max(.1,center.y)))/9.8
  const flight=Math.min(age,landing),bounceAge=Math.max(0,age-landing)
  const bounce=age>landing?Math.max(0,.25*Math.sin(bounceAge*13))*Math.exp(-bounceAge*4):0
  const settle=Math.min(1,bounceAge/.7),rx=e.spin*flight,rz=e.spin*.47*flight
  const door=e.part.includes('Door'),bumper=e.part.includes('Bumper')
  const flat=(a,offset)=>Math.round((a-offset)/Math.PI)*Math.PI+offset
  return {x,z,y:floor+Math.max(.12,center.y+e.lift*flight-4.9*flight*flight)+bounce,
    rx:rx+(flat(rx,bumper?Math.PI/2:0)-rx)*settle,ry:-e.yaw+flight*.6,
    rz:rz+(flat(rz,door?Math.PI/2:0)-rz)*settle,settled:settle===1}
}
