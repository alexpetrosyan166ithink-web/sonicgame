import {carOffers,purchaseCar} from './garage.js'
export const businesses=[
  {id:'bank',name:'Union Bay Bank',symbol:'B',color:'#ffd37b',x:-16,z:-41,w:16,d:19},
  {id:'arms',name:'Coastline Arms',symbol:'A',color:'#ff9c85',x:17,z:-42,w:15,d:18},
  {id:'barber',name:'Vice & Vine Barber',symbol:'C',color:'#d4afff',x:131.5,z:-41.5,w:20,d:22},
  {id:'market',name:'Palm Mart',symbol:'M',color:'#82e6ae',x:156.5,z:-41.5,w:20,d:22},
  {id:'dealer',name:'Coastline Motors',symbol:'D',color:'#8abfff',x:-84.5,z:-41.5,w:20,d:22}
]
export const items={
  bank:[{id:'deposit100',name:'Deposit $100',price:0,transfer:100},{id:'deposit500',name:'Deposit $500',price:0,transfer:500},
    {id:'depositAll',name:'Deposit all cash',price:0,transfer:'all'},{id:'withdraw100',name:'Withdraw $100',price:0,transfer:-100},
    {id:'withdraw500',name:'Withdraw $500',price:0,transfer:-500},{id:'withdrawAll',name:'Withdraw all savings',price:0,transfer:'withdrawAll'}],
  dealer:carOffers,
  arms:[{id:'pistol',name:'Pistol + 24 rounds',price:200},{id:'ammo',name:'48 pistol rounds',price:90},{id:'armor',name:'Body armor',price:180}],
  barber:[{id:'cap',name:'Palmline cap',price:0},{id:'crop',name:'Textured crop',price:45},{id:'buzz',name:'Buzz cut',price:30},{id:'swept',name:'Swept back',price:55}],
  market:[{id:'water',name:'Bottled water',price:5,heal:10},{id:'fruit',name:'Fresh fruit',price:12,heal:18},{id:'snack',name:'Food + drink',price:30,heal:35},{id:'groceries',name:'Grocery bag',price:55,heal:65},{id:'medkit',name:'First aid',price:80,heal:100}]
}
export const registerCash={arms:680,market:360,barber:220,dealer:1650}
const near=(a,b,d)=>Math.hypot(a.x-b.x,a.z-b.z)<d
export function businessAt(s) {
  return s.plan.businesses.find(b=>Math.abs(s.player.x-b.x)<b.w/2&&Math.abs(s.player.z-b.z)<b.d/2)
}
export function shopAction(s) {
  if(s.car)return null
  for(const b of s.plan.businesses) {
    if(b.id==='bank'&&near(s.player,b.atm,1.8))return {kind:'shop',business:b,label:'Bank ATM  ·  Deposit or withdraw',button:'ATM'}
    if(near(s.player,b.door,2))return {kind:'businessDoor',business:b,label:b.door.open?'Close '+b.name:'Enter '+b.name,button:b.door.open?'Close':'Enter'}
    if(b.id==='bank'&&near(s.player,b.counter,2.8))return {kind:'bank',business:b,label:s.robbed.has(b.id)?'Bank vault emptied':s.heist?'Taking cash  '+Math.ceil(s.heist.left)+'s':'Rob bank vault  ·  $2,400',button:'Rob'}
    if(b.id!=='bank'&&near(s.player,b.counter,3))return s.pistol?
      {kind:'register',business:b,label:s.robbed.has(b.id)?'Register empty':s.heist?'Taking cash  '+Math.ceil(s.heist.left)+'s':'Rob '+b.name+'  /  $'+registerCash[b.id],button:'Rob'}:
      {kind:'shop',business:b,label:b.name+'  ·  Browse',button:'Browse'}
  }
  return null
}
export function buy(s,id) {
  const b=businessAt(s),item=items[b?.id]?.find(a=>a.id===id)
  if(!item || !near(s.player,b.id==='bank'?b.atm:b.counter,b.id==='bank'?1.8:3) || s.car || s.ending || s.sleeping) return false
  if(b.id==='bank') {
    const deposit=id.startsWith('deposit'),available=deposit?s.cash:s.bank
    const amount=typeof item.transfer==='string'?available:Math.abs(item.transfer)
    if(!amount||amount>available){s.notice(deposit?'Not enough cash to deposit':'Not enough savings to withdraw');return false}
    s.cash+=deposit?-amount:amount;s.bank+=deposit?amount:-amount
    s.notice((deposit?'Deposited $':'Withdrew $')+amount.toLocaleString('en-US'))
    return true
  }
  if(s.cash<item.price){s.notice('Need $'+item.price+' for '+item.name);return false}
  if(b.id==='dealer')return purchaseCar(s,item)
  if(id==='armor'&&s.armor>=100||id==='ammo'&&s.ammo>=120||item.heal&&s.health>=100) {
    s.notice(id==='ammo'?'Ammo is full':'Already full');return false
  }
  if(b.id==='barber')s.hair=id
  if(id==='pistol'){s.pistol=true;s.ammo=Math.min(120,s.ammo+24);s.draw=.34}
  if(id==='ammo')s.ammo=Math.min(120,s.ammo+48)
  if(id==='armor')s.armor=100
  if(item.heal)s.health=Math.min(100,s.health+item.heal)
  s.cash-=item.price
  s.notice(item.name+(item.price?'  −$'+item.price:''))
  return true
}
export function updateHeist(s,dt) {
  if(!s.heist)return
  const b=s.plan.businesses.find(b=>b.id===s.heist.id)
  if(!b||s.robbed.has(b.id)||s.car||s.ending||!near(s.player,b.counter,3.5)) {
    s.heist=null;s.notice('Robbery interrupted. Return to the counter.');return
  }
  s.heist.left-=dt
  s.crimeDelay=Math.max(s.crimeDelay,.1)
  if(s.heist.left<=0) {
    s.robbed.add(b.id)
    s.heist=null
    const amount=b.id==='bank'?2400:registerCash[b.id]
    s.cash+=amount
    s.crime(b.id==='bank'?'Bank robbery':'Store robbery',b.id==='bank'?3:2)
    s.notice('Cash taken  +$'+amount.toLocaleString('en-US')+'  /  Get out of the search area',5)
  }
}
