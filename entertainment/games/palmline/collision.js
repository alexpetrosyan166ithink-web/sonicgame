import { angle, clamp, blocked,wallsNear } from './plan.js'
import { models, offset, relative, crash } from './traffic.js'
import {breakParts} from './wreckage.js'
import {damageEngine} from './engine.js'

const dot=(a,b)=>a.x*b.x+a.z*b.z
const axes=b=>[{x:Math.cos(b.yaw),z:Math.sin(b.yaw)},{x:Math.sin(b.yaw),z:-Math.cos(b.yaw)}]
const box=c=>({...c,w:1.035,d:models[c.type].length/2+.045})
const mass=c=>[1.42,1.58,2.22,1.66,2.85,1.3,2.46,1.85,1.36,1.59,.4][c.type]
export function velocity(c) {
  const a=c.yaw-(c.slip||0)
  return {x:Math.sin(a)*c.speed+(c.kickX||0),z:-Math.cos(a)*c.speed+(c.kickZ||0)}
}
function setVelocity(c,v) {
  const a=c.yaw-(c.slip||0), forward={x:Math.sin(a),z:-Math.cos(a)}
  c.speed=dot(v,forward)
  c.kickX=v.x-forward.x*c.speed
  c.kickZ=v.z-forward.z*c.speed
}

// SAT gives the surface normal. Clip the contacting edge along its tangent
// to find the overlap midpoint, rather than using either car's centre.
export function contact(a,b) {
  const aa=axes(a),bb=axes(b),delta={x:a.x-b.x,z:a.z-b.z}
  let overlap=Infinity,n
  for(const axis of [...aa,...bb]) {
    const ra=a.w*Math.abs(dot(aa[0],axis))+a.d*Math.abs(dot(aa[1],axis))
    const rb=b.w*Math.abs(dot(bb[0],axis))+b.d*Math.abs(dot(bb[1],axis))
    const d=ra+rb-Math.abs(dot(delta,axis))
    if(d<=0) return null
    if(d<overlap) {overlap=d;const sign=dot(delta,axis)<0?-1:1;n={x:axis.x*sign,z:axis.z*sign}}
  }
  const tangent={x:-n.z,z:n.x}
  const face=(o,ax,sign)=>{
    const corners=[]
    for(const i of [-1,1])for(const j of [-1,1])corners.push({
      x:o.x+ax[0].x*o.w*i+ax[1].x*o.d*j,z:o.z+ax[0].z*o.w*i+ax[1].z*o.d*j})
    const edge=Math.max(...corners.map(p=>dot(p,n)*sign))
    const points=corners.filter(p=>edge-dot(p,n)*sign<.21)
    return {normal:edge*sign,min:Math.min(...points.map(p=>dot(p,tangent))),max:Math.max(...points.map(p=>dot(p,tangent)))}
  }
  const fa=face(a,aa,-1),fb=face(b,bb,1)
  const lo=Math.max(fa.min,fb.min),hi=Math.min(fa.max,fb.max)
  const along=lo<=hi?(lo+hi)/2:clamp((fa.min+fa.max)/2,fb.min,fb.max)
  const across=(fa.normal+fb.normal)/2
  return {n,overlap,point:{x:n.x*across+tangent.x*along,z:n.z*across+tangent.z*along},
    width:clamp(hi-lo,.24,2.15)}
}

function at(s,c,p) {
  const shape=box(p)
  for(const other of [...s.cars,...s.patrols]) {
    if(other===c || other.flooded>6 || Math.abs(other.x-p.x)>7 || Math.abs(other.z-p.z)>7) continue
    const hit=contact(shape,box(other))
    if(hit) return {...hit,other}
  }
  const solid={...shape,w:.94,d:models[c.type].length/2+.08}
  for(const wall of wallsNear(s.plan,p.x,p.z,4)) {
    if(wall.open||Math.abs(p.x-wall.x)>wall.w+4||Math.abs(p.z-wall.z)>wall.d+4) continue
    const hit=contact(solid,{...wall,yaw:0})
    if(hit) return {...hit,wall}
  }
  // The shoreline safety boundary also has a local normal and contact point.
  for(const side of [-.9,0,.9]) for(const end of [-solid.d,0,solid.d]) {
    const q=offset(p,side,-end)
    if(!blocked({...s.plan,walls:[]},q.x,q.z,.02,true)) continue
    let nx=Number(!blocked({...s.plan,walls:[]},q.x+.16,q.z,.02,true))-Number(!blocked({...s.plan,walls:[]},q.x-.16,q.z,.02,true))
    let nz=Number(!blocked({...s.plan,walls:[]},q.x,q.z+.16,.02,true))-Number(!blocked({...s.plan,walls:[]},q.x,q.z-.16,.02,true))
    const len=Math.hypot(nx,nz)
    if(!len) {const v=velocity(c);nx=-v.x;nz=-v.z}
    const size=Math.hypot(nx,nz)||1
    return {point:q,n:{x:nx/size,z:nz/size},overlap:.025,width:.35}
  }
  return null
}

export function sweep(s,c,to) {
  const dx=to.x-c.x,dz=to.z-c.z,turn=angle(to.yaw-c.yaw)
  const steps=Math.max(1,Math.ceil((Math.hypot(dx,dz)+3.3*Math.abs(turn))/.12))
  let low=0
  for(let i=1;i<=steps;i++) {
    let high=i/steps
    const pose=t=>({...c,x:c.x+dx*t,z:c.z+dz*t,yaw:c.yaw+turn*t})
    let hit=at(s,c,pose(high))
    if(!hit) {low=high;continue}
    for(let j=0;j<7;j++) {
      const mid=(low+high)/2,check=at(s,c,pose(mid))
      if(check) {high=mid;hit=check}else low=mid
    }
    return {...hit,t:low,pose:pose(Math.max(0,low-.002))}
  }
  return null
}

function impulse(s,c,hit) {
  const other=hit.other,n=hit.n,va=velocity(c),vb=other?velocity(other):{x:0,z:0}
  const closing=-dot({x:va.x-vb.x,z:va.z-vb.z},n)
  if(closing<=.025) return
  const invA=1/mass(c),invB=other?1/mass(other):0
  const j=closing/(invA+invB)
  // Inelastic response preserves sideways motion. Concrete takes the normal
  // momentum while another car receives it according to its mass.
  va.x+=n.x*j*invA;va.z+=n.z*j*invA
  const tangent={x:-n.z,z:n.x},shear=dot({x:va.x-vb.x,z:va.z-vb.z},tangent)
  const friction=clamp(shear/(invA+invB),-j*.14,j*.14)
  va.x-=tangent.x*friction*invA;va.z-=tangent.z*friction*invA
  if(other) {
    vb.x-=n.x*j*invB;vb.z-=n.z*j*invB
    vb.x+=tangent.x*friction*invB;vb.z+=tangent.z*friction*invB
  }
  const impact=crash(c,other,hit,closing)
  if(impact) {
    breakParts(s,c,hit,closing,velocity(c),models[c.type].length)
    damageEngine(c,hit.point,n,closing,hit.width,models[c.type].length)
    if(other)breakParts(s,other,{...hit,n:{x:-n.x,z:-n.z}},closing,velocity(other),models[other.type].length)
    if(other)damageEngine(other,hit.point,n,closing,hit.width,models[other.type].length)
  }
  setVelocity(c,va)
  if(other) {
    setVelocity(other,vb)
    if(other.path) {other.rejoin={path:other.path,time:0};other.path=null}
    other.pushTime=.8
  }
  if(impact) {
    const kick=(car,normal)=>{
      const local=relative(hit.point,car),side=normal.x*Math.cos(car.yaw)+normal.z*Math.sin(car.yaw)
      car.jolt={time:s.time,force:clamp(closing/34,.035,1),side,front:-normal.x*Math.sin(car.yaw)+normal.z*Math.cos(car.yaw)}
      car.spin=clamp((car.spin||0)+(local.side*(-normal.x*Math.sin(car.yaw)+normal.z*Math.cos(car.yaw))-local.ahead*side)*closing*.006,-.36,.36)
    }
    kick(c,n)
    if(other)kick(other,{x:-n.x,z:-n.z})
    s.impacts.push({point:hit.point,n,force:clamp(closing/32,.08,1),time:s.time,paint:c.paint})
    if(s.impacts.length>12)s.impacts.shift()
    if(s.car===c||s.car===other)s.shake=Math.min(.3,.045+closing*.006)
  }
}

// Use the remaining time to slide along a wall or follow the car being pushed.
export function moveVehicle(s,c,to,dt) {
  let hit=sweep(s,c,to)
  if(!hit) {Object.assign(c,{x:to.x,z:to.z,yaw:to.yaw});return}
  Object.assign(c,{x:hit.pose.x,z:hit.pose.z,yaw:hit.pose.yaw})
  impulse(s,c,hit)
  // A very small separation prevents repeated contacts from parking the car.
  const gap={...c,x:c.x+hit.n.x*.008,z:c.z+hit.n.z*.008}
  if(!at(s,c,gap)) {c.x=gap.x;c.z=gap.z}
  let remaining=dt*(1-hit.t)
  for(let i=0;i<2 && remaining>.0001;i++) {
    const v=velocity(c),goal={...c,x:c.x+v.x*remaining,z:c.z+v.z*remaining}
    hit=sweep(s,c,goal)
    if(!hit){c.x=goal.x;c.z=goal.z;break}
    c.x=hit.pose.x;c.z=hit.pose.z
    impulse(s,c,hit)
    remaining*=1-hit.t
  }
}

export function pushedTraffic(s,dt) {
  for(const c of [...s.cars,...s.patrols]) {
    if(c===s.car || (!c.pushTime&&!c.rejoin)) continue
    c.pushTime=Math.max(0,(c.pushTime||0)-dt)
    if(c.pushTime) {
      const v=velocity(c),turn=(c.spin||0)*dt
      moveVehicle(s,c,{...c,x:c.x+v.x*dt,z:c.z+v.z*dt,yaw:c.yaw+turn},dt)
      c.speed*=Math.exp(-2.5*dt);c.kickX*=Math.exp(-3*dt);c.kickZ*=Math.exp(-3*dt)
      c.spin=(c.spin||0)*Math.exp(-5*dt)
      c.wheel+=c.speed*dt
    } else if(c.rejoin) {
      c.rejoin.time+=dt
      const path=c.rejoin.path
      let progress=0,near=Infinity
      for(let i=0;i<path.length;i+=.3) {
        const q=path.point(i),d=Math.hypot(q.x-c.x,q.z-c.z)
        if(d<near){progress=i;near=d}
      }
      const target=path.point(progress+3)
      const yaw=Math.atan2(target.x-c.x,c.z-target.z)
      const turn=clamp(angle(yaw-c.yaw),-dt*1.3,dt*1.3)
      c.kickX=c.kickZ=0
      c.speed=near<.6?3:Math.min(5,c.speed+3*dt)
      const q=offset({...c,yaw:c.yaw+turn},0,c.speed*dt)
      moveVehicle(s,c,{...c,...q,yaw:c.yaw+turn},dt)
      if(near<.24&&Math.abs(angle(path.point(progress).yaw-c.yaw))<.15) {
        c.path=path;c.progress=progress;c.rejoin=null
      }else if(c.rejoin.time>9){c.rejoin=null;c.speed=0}
    } else {c.speed=0;c.kickX=c.kickZ=0}
  }
}

// Resolve existing penetration too: a sweep alone cannot escape a contact
// already present at t=0 (for example after a pile-up or route rejoin).
export function separateCars(s) {
  const focus=[s.player,...(s.remotePlayers||[])]
  const fleet=[...s.cars,...s.patrols].filter(c=>!(c.flooded>6)&&(focus.some(p=>Math.abs(c.x-p.x)<110&&Math.abs(c.z-p.z)<110)||c.pushTime||c===s.car))
  const worldClear=c=>{
    const shape={...box(c),w:.94}
    for(const wall of wallsNear(s.plan,c.x,c.z,4))if(!wall.open&&contact(shape,{...wall,yaw:0}))return false
    return !blocked({...s.plan,walls:[]},c.x,c.z,.95,true)
  }
  const shift=(c,n,d)=>{const p={...c,x:c.x+n.x*d,z:c.z+n.z*d};if(!worldClear(p))return false;c.x=p.x;c.z=p.z;return true}
  for(let pass=0;pass<8;pass++) {
    const cells=new Map();let changed=false
    for(const a of fleet) {
      const x=Math.floor(a.x/7),z=Math.floor(a.z/7)
      for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++)for(const b of cells.get(i+','+j)||[]) {
        const hit=contact(box(a),box(b))
        if(!hit||hit.overlap<.00001)continue
        const gap=hit.overlap+.012,weight=mass(b)/(mass(a)+mass(b)),n=hit.n
        const ap={...a,x:a.x+n.x*gap*weight,z:a.z+n.z*gap*weight}
        const bp={...b,x:b.x-n.x*gap*(1-weight),z:b.z-n.z*gap*(1-weight)}
        let moved=false
        if(worldClear(ap)&&worldClear(bp)){a.x=ap.x;a.z=ap.z;b.x=bp.x;b.z=bp.z;moved=true}
        else moved=shift(a,n,gap)||shift(b,n,-gap)
        if(!moved)continue
        changed=true
        for(const [car,normal] of [[a,n],[b,{x:-n.x,z:-n.z}]]) {
          if(car.path){car.rejoin={path:car.path,time:0};car.path=null}
          if(car!==s.car)car.pushTime=Math.max(car.pushTime||0,.18)
          const v=velocity(car),inward=dot(v,normal)
          if(inward<0)setVelocity(car,{x:v.x-normal.x*inward,z:v.z-normal.z*inward})
        }
      }
      const key=x+','+z
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push(a)
    }
    if(!changed)break
  }
  if(s.car)Object.assign(s.player,{x:s.car.x,z:s.car.z})
}
