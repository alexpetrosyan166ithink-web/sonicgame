export function jump(s) {
  if(s.car||s.takeover||s.ending||s.swimming||s.sleeping||s.stumble||s.store||s.jumpHeight||s.landing)return false
  s.jumpSpeed=4.6
  s.jumpHeight=.001
  return true
}
export function updateJump(s,dt) {
  s.landing=Math.max(0,s.landing-dt)
  if(s.car||s.swimming||s.ending){s.jumpHeight=s.jumpSpeed=0;return}
  if(!s.jumpHeight)return
  s.jumpHeight+=s.jumpSpeed*dt-7.5*dt*dt
  s.jumpSpeed-=15*dt
  if(s.jumpHeight<=0){s.jumpHeight=s.jumpSpeed=0;s.landing=.2}
}
