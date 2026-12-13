export const floorboard={x:-2.5,z:2.6,name:'Hidden floor stash',id:'stash'}
export const atStash=s=>!s.car&&!s.ending&&!s.sleeping&&Math.hypot(s.player.x-floorboard.x,s.player.z-floorboard.z)<1.6
export const stashItems=[
  {id:'deposit100',name:'Hide $100',transfer:100,price:0},
  {id:'deposit500',name:'Hide $500',transfer:500,price:0},
  {id:'depositAll',name:'Hide all cash',transfer:'all',price:0},
  {id:'withdraw100',name:'Take $100',transfer:-100,price:0},
  {id:'withdrawAll',name:'Take all hidden cash',transfer:'all',price:0}
]
export function stashAction(s) {
  if(!atStash(s))return null
  return {kind:'stash',label:s.stashOpen?'Floor stash  /  Put in or take out cash':'Lift loose floorboards',button:s.stashOpen?'Stash':'Lift'}
}
export function transferStash(s,id) {
  const item=stashItems.find(i=>i.id===id)
  if(!item||!s.stashOpen||!atStash(s))return false
  const deposit=id.startsWith('deposit'),available=deposit?s.cash:s.stash
  const amount=item.transfer==='all'?available:Math.abs(item.transfer)
  if(!amount||amount>available){s.notice(deposit?'Not enough cash':'Not enough money under the floor');return false}
  s.cash+=deposit?-amount:amount
  s.stash+=deposit?amount:-amount
  s.notice((deposit?'Hidden under the floor  $':'Taken from the floor stash  $')+amount.toLocaleString('en-US'))
  return true
}
