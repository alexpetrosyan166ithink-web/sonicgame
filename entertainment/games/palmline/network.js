import {SharedWorld,applySnapshot} from './shared-world.js'
import {newGame,predict} from './game.js'
const saved=s=>Object.fromEntries(['cash','jobs','hair','ammo','armor','bank','stash','garage','clock'].map(k=>[k,s[k]]))
let library
function peerLibrary() {
 return library||=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src=new URL('./vendor/peerjs.min.js',import.meta.url).href
   script.onload=()=>resolve(globalThis.Peer);script.onerror=()=>{library=null;reject(new Error('Could not load multiplayer.'))}
   document.head.append(script)
 })
}
export function multiplayer(s,ui) {
 let peer,world,host,role='',joined=false,room='',name='Player',timer=0,inputTimer=0,lastPacket=0,timeout,closing=false
 const connections=new Map()
 const api={get active(){return !!world||joined},get guest(){return role==='guest'&&joined},get room(){return room},get world(){return world}}
 const send=(c,data)=>{if(c?.open&&c.bufferSize<8)c.send(data)}
 function roster(){ui.status(world?'Room open / '+world.players.size+' of 4 players':joined?'Connected / '+(1+(s.remotePlayers?.length||0))+' of 4 players':'Connecting...')}
 function leave(message='Solo play') {
   closing=true;clearTimeout(timeout)
   for(const c of connections.values())c.close()
   connections.clear();host?.close();peer?.destroy()
   if(joined)Object.assign(s,newGame(saved(s)))
   else if(world) {
     for(const id of [...world.players.keys()])if(id!==s.playerId)world.remove(id)
     for(const c of s.cars)delete c.netOwner
     s.multiplayer=false;delete s.playerId;s.remotePlayers=[];s.peerShots=[];s.displayAircraft=null
   }
   s.multiplayer=false;delete s.playerId;delete s.peerCrime;s.remotePlayers=[];s.peerShots=[];s.displayAircraft=null
   world=null;host=null;peer=null;joined=false;role='';room='';closing=false
   ui.status(message);ui.link('');ui.changed();return true
 }
 function failure(message){if(!closing){leave(message);s.notice(message,6)}}
 async function connect(mode,target,playerName) {
   if(api.active||role)leave()
   role=mode;name=String(playerName||'Player').trim().slice(0,18)||'Player'
   ui.status('Connecting...')
   try {
     const Peer=await peerLibrary()
     const id='palmline-'+crypto.randomUUID()
     peer=new Peer(id,{debug:0})
     timeout=setTimeout(()=>failure('Connection timed out. Please try again.'),25000)
     peer.on('error',error=>{
       if(api.active){ui.status('Connection issue: '+error.type);return}
       failure(error.type==='peer-unavailable'?'Room unavailable. Ask the host for a new invite.':'Could not connect: '+error.type)
     })
     peer.on('open',()=>{
       if(mode==='host') {
         clearTimeout(timeout);room=id;world=new SharedWorld(s,id,name)
         if(s.car)s.car.netOwner=id
         const link=new URL(location.href);link.searchParams.set('room',room);link.hash=''
         ui.link(link.href);roster();ui.changed()
       }else {
         room=target;host=peer.connect(target,{reliable:true,serialization:'binary'})
         host.on('open',()=>send(host,{kind:'hello',version:1,name,save:saved(s)}))
         host.on('data',data=>{
           if(data?.kind==='reject')return failure(data.message)
           if(data?.kind!=='world')return
           if(!applySnapshot(s,data))return
           const first=!joined;joined=true;lastPacket=performance.now();clearTimeout(timeout)
           roster();ui.changed();if(first)ui.ready()
         })
         host.on('close',()=>{if(!closing)failure('The host left. Returned to solo play.')})
         host.on('error',()=>failure('Room connection lost. Returned to solo play.'))
       }
     })
     peer.on('connection',c=>{
       if(mode!=='host'){c.on('open',()=>c.close());return}
       let welcomed=false,lastCommand=0
       const expiry=setTimeout(()=>{if(!welcomed)c.close()},12000)
       c.on('data',data=>{
         if(!data||typeof data!=='object')return
         if(data.kind==='hello'&&!welcomed) {
           if(data.version!==1||!world?.add(c.peer,data.name,data.save||{})){
             send(c,{kind:'reject',message:'Room full. Up to four players can play together.'});setTimeout(()=>c.close(),250);return
           }
           clearTimeout(expiry);welcomed=true;connections.set(c.peer,c)
           send(c,world.snapshot(c.peer,true));roster();s.notice(String(data.name||'Player').slice(0,18)+' joined your city',4)
         }else if(welcomed&&data.kind==='input')world.input(c.peer,data.input)
         else if(welcomed&&data.kind==='action'&&performance.now()-lastCommand>35) {
           lastCommand=performance.now();world.action(c.peer,data.action,data.value)
           send(c,world.snapshot(c.peer))
         }
       })
       c.on('close',()=>{clearTimeout(expiry);connections.delete(c.peer);world?.remove(c.peer);if(!closing)roster()})
       c.on('error',()=>c.close())
     })
   }catch(e){failure(e.message||'Multiplayer unavailable. Please try again.')}
 }
 api.host=name=>connect('host',null,name)
 api.join=(value,name)=>{
   let id=String(value||'').trim()
   try{id=new URL(id).searchParams.get('room')||''}catch{}
   if(!/^palmline-[a-zA-Z0-9-]{20,60}$/.test(id)){ui.status('Paste a Palmline invite link or room code.');return}
   return connect('guest',id,name)
 }
 api.leave=leave
 api.action=(action,value)=>{if(!api.guest)return false;send(host,{kind:'action',action,value});return true}
 api.advance=(input,dt)=>{
   if(world) {
     world.step(input,dt);timer+=dt
     if(timer>=.1){timer=0;for(const [id,c]of connections)send(c,world.snapshot(id))}
   }else if(joined) {
     const count=Math.ceil(dt*60)
     for(let i=0;i<count;i++)predict(s,input,dt/count)
     inputTimer+=dt
     if(inputTimer>=1/30){inputTimer=0;send(host,{kind:'input',input:{...input,yaw:s.player.yaw,pitch:s.pitch,thirdPerson:s.thirdPerson}})}
     if(performance.now()-lastPacket>15000)failure('Connection lost. Returned to solo play.')
   }
 }
 return api
}
