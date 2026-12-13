import {use,startJob} from './game.js'
import {switchMode,attack} from './action.js'
import {jump} from './jump.js'
import {buy} from './business.js'
import {transferStash} from './stash.js'
import {collectCar} from './garage.js'
export const sharedKeys=new Set(['KeyE','KeyG','KeyX','KeyR','KeyH','KeyJ','Space'])
export function playerCommand(s,key) {
 if(s.ending||s.sleeping)return
 if(key==='close'){if(s.store==='stash')s.stashOpen=false;s.store=null;return}
 if(s.store)return
 if(key==='KeyE')use(s)
 if(key==='KeyG')switchMode(s)
 if(key==='KeyX')jump(s)
 if(key==='Space')attack(s)
 if(key==='KeyR'&&!s.car&&!s.takeover&&!s.swimming)s.runMode=!s.runMode
 if(key==='KeyH')s.horn=.52
 if(key==='KeyJ')startJob(s)
}
export function playerPurchase(s,id) {
 if(typeof id!=='string'||id.length>40)return false
 return s.store==='stash'?transferStash(s,id):s.store==='garage'?collectCar(s,id):buy(s,id)
}
