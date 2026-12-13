const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const base=process.env.PALMLINE_URL||'http://127.0.0.1:8624/entertainment/games/palmline/'
async function smoke(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try {
  const errors=[]
  const contexts=await Promise.all([browser.newContext({viewport:{width:800,height:500}}),browser.newContext({viewport:{width:800,height:500}})])
  const pages=[]
  for(const context of contexts){
   const p=await context.newPage();p.setDefaultTimeout(90000);pages.push(p)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('net::ERR'))errors.push(e.text())})
   await p.route('**/palmline/main.js',async r=>{
    const response=await r.fetch()
    await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','if(view.renderer.info.render.frame<3)requestAnimationFrame(frame)')+`
      window.partyTest={state,network,advance(dt=.1){advance(dt)},draw(){hud(state,view.draw(state,.1,0))}}
    `})
   })
  }
  const [host,guest]=pages
  await host.goto(base);await host.waitForFunction(()=>window.partyTest&&document.querySelector('#loading').hidden)
  await host.click('#friends');await host.fill('#player-name','Timmy');await host.click('#host-room')
  await host.waitForFunction(()=>partyTest.network.active)
  console.log('PASS  host creates a room through public signaling')
  const link=await host.inputValue('#invite-link');assert.ok(link.includes('?room=palmline-'))
  await host.click('#party-close')
  await guest.goto(link);await guest.waitForFunction(()=>window.partyTest&&document.querySelector('#loading').hidden)
  await guest.fill('#player-name','Kevin');await guest.click('#join-room')
  await guest.waitForFunction(()=>partyTest.network.guest)
  console.log('PASS  invite joins a second independent browser session')
  assert.equal(await host.evaluate(()=>partyTest.network.world.players.size),2)
  assert.equal(await guest.evaluate(()=>partyTest.state.remotePlayers[0].name),'Timmy')
  const guestId=await guest.evaluate(()=>partyTest.state.playerId)
  const pump=async(count=1)=>{
   for(let i=0;i<count;i++){
    await guest.evaluate(()=>partyTest.advance(.1));await host.evaluate(()=>partyTest.advance(.1))
    await guest.waitForTimeout(35)
   }
  }
  await host.evaluate(async id=>{
   const {vehicle}=await import('./traffic.js'),s=partyTest.state,w=partyTest.network.world,g=w.players.get(id).s
   s.cars=[vehicle(36,-5,0,1,2)];s.cars[0].owned=true;s.patrols=[];s.people=[]
   Object.assign(s.player,{x:36,z:2,yaw:0});Object.assign(g.player,{x:33.8,z:-5,yaw:0})
  },guestId)
  await pump(2);await guest.keyboard.press('e');await pump(2)
  assert.ok(await guest.evaluate(()=>!!partyTest.state.car))
  assert.equal(await host.evaluate(()=>partyTest.state.cars[0].netOwner),guestId)
  const initial=await host.evaluate(()=>partyTest.state.cars[0].z)
  await guest.keyboard.down('w');await pump(7);await guest.keyboard.up('w')
  assert.ok(await host.evaluate(z=>partyTest.state.cars[0].z<z-.7,initial))
  const positions=await Promise.all(pages.map(p=>p.evaluate(()=>({x:partyTest.state.cars[0].x,z:partyTest.state.cars[0].z}))))
  assert.ok(Math.hypot(positions[0].x-positions[1].x,positions[0].z-positions[1].z)<2)
  await Promise.all(pages.map(p=>p.evaluate(()=>partyTest.draw())))
  console.log('PASS  real PeerJS invite connection, two named players, shared car ownership and guest driving')
  await host.evaluate(id=>{
   const s=partyTest.state,g=partyTest.network.world.players.get(id).s
   if(g.car){delete g.car.netOwner;g.car.speed=0;g.car=null}
   g.pistol=false;g.stars=0;g.forwardSpeed=g.sideSpeed=0
   Object.assign(g.player,s.plan.businesses.find(b=>b.id==='dealer').counter)
   s.robbed.delete('dealer')
  },guestId)
  await pump(2);await guest.keyboard.press('g');await pump(1);await guest.keyboard.press('e');await pump(36)
  assert.ok(await host.evaluate(()=>partyTest.state.robbed.has('dealer')))
  assert.ok(await guest.evaluate(()=>partyTest.state.robbed.has('dealer')&&partyTest.state.cash===2900&&partyTest.state.stars>=2))
  assert.equal(await host.evaluate(()=>partyTest.state.cash),1250)
  await Promise.all(pages.map(p=>p.evaluate(()=>partyTest.draw())))
  console.log('PASS  guest robbery changes shared register and pays only that player')
  await host.click('#friends');await host.click('#leave-room')
  await guest.waitForFunction(()=>!partyTest.network.active&&!partyTest.state.multiplayer)
  assert.equal(await guest.evaluate(()=>partyTest.state.cash),2900)
  assert.match(await guest.locator('#room-status').textContent(),/host left/i)
  assert.deepEqual(errors,[])
  console.log('PASS  host departure returns guest safely to solo play with earnings; no browser errors')
 }finally{await browser.close()}
}
smoke().catch(e=>{console.error(e);process.exitCode=1})
