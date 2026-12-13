// React to sustained load, and recover detail slowly to avoid oscillation.
export function frameBudget() {
 let quality=1,average=1/60,slow=0,fast=0,cooldown=1.5
 return elapsed=>{
   if(!(elapsed>0)||elapsed>1)return null
   const dt=Math.min(.1,elapsed)
   average+=(dt-average)*.08
   if(cooldown>0){cooldown-=dt;return null}
   slow=average>1/42?slow+dt:0
   fast=average<1/58?fast+dt:0
   let next=quality
   if(slow>1.1)next=Math.max(.7,quality-.1)
   else if(fast>8)next=Math.min(1,quality+.05)
   if(Math.abs(next-quality)<.001)return null
   quality=Math.round(next*100)/100
   slow=fast=0;cooldown=2
   return quality
 }
}
