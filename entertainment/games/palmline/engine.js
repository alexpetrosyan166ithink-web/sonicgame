const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const enginePower=car=>car.engine===0?0:.2+.8*clamp((car.engine??100)/75,0,1)
export function damageEngine(car,point,normal,closing,width,length) {
 if(closing<13)return
 const dx=point.x-car.x,dz=point.z-car.z,sin=Math.sin(car.yaw),cos=Math.cos(car.yaw)
 const ahead=dx*sin-dz*cos
 if(ahead<length*.27)return
 const frontal=Math.abs(normal.x*sin-normal.z*cos)>.68
 const amount=(closing-12)*(frontal?2:1.4)*clamp(width/.95,.4,1)
 car.engine=Math.max(0,(car.engine??100)-amount)
}
export function shootEngine(car,point,height,length) {
 const ahead=(point.x-car.x)*Math.sin(car.yaw)-(point.z-car.z)*Math.cos(car.yaw)
 if(ahead>length*.27&&height>.25&&height<1.2)car.engine=Math.max(0,(car.engine??100)-9)
}
