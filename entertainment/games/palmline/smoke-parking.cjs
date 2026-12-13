const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const base=process.env.PALMLINE_URL||'http://127.0.0.1:8624/entertainment/games/palmline/'
async function smoke(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try {
  for(let pass=1;pass<=2;pass++) {
   const context=await browser.newContext({viewport:{width:1040,height:660}}),p=await context.newPage(),errors=[]
   p.setDefaultTimeout(90000)
   p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
   p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   await p.route('**/palmline/main.js',async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','if(view.renderer.info.render.frame<3)requestAnimationFrame(frame)')+`
      window.parkingTest={state,reset,step(dt=0){advance(dt);hud(state,view.draw(state,.1,0))},get ready(){return view.renderer.info.render.frame>=3}}
    `})
   })
   const load=()=>p.waitForFunction(()=>window.parkingTest?.ready&&document.querySelector('#loading').hidden)
   const step=dt=>p.evaluate(dt=>parkingTest.step(dt),dt)
   const shot=async name=>{if(pass===1&&process.env.PALMLINE_SHOTS)await p.screenshot({path:process.env.PALMLINE_SHOTS+'/'+name+'.jpg',quality:90})}
   await p.goto(base);await load()
   const bays=await p.evaluate(async()=>{const {homeBays}=await import('./parking.js');return homeBays})
   await p.evaluate(()=>{const s=parkingTest.state;s.car=s.own;s.started=true;Object.assign(s.car,{x:8.35,z:-14,yaw:Math.PI});Object.assign(s.player,{x:8.35,z:-14,yaw:Math.PI})})
   await p.keyboard.down('w');await step(2.1);await p.keyboard.up('w')
   assert.ok(await p.evaluate(()=>parkingTest.state.car.z>8&&Math.abs(parkingTest.state.car.x-8.35)<.05))
   await p.evaluate(()=>{const s=parkingTest.state;s.cars=s.cars.filter(c=>c!==s.car);s.car=null;s.garage=[]})
   for(const bay of bays) {
    await p.evaluate(async bay=>{
     const {vehicle}=await import('./traffic.js'),s=parkingTest.state,types=[0,1,2,3,4,5,6,9]
     s.car=vehicle(bay.x,bay.z,bay.yaw,types[bay.id],bay.id+1);s.car.engine=70+bay.id;s.car.fuel=45+bay.id
     s.cars.push(s.car);if(bay.id===0)s.own=s.car
     Object.assign(s.player,{x:bay.x,z:bay.z,yaw:bay.yaw})
    },bay)
    await step(0);await p.keyboard.press('e');await step(.02)
    assert.equal(await p.evaluate(()=>parkingTest.state.garage.length),bay.id+1)
    await p.keyboard.press('e');await step(.02)
    assert.ok(await p.evaluate(()=>!parkingTest.state.car))
   }
   const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('palmline-v1')).garage)
   assert.equal(before.length,8)
   await p.evaluate(()=>{const s=parkingTest.state;s.thirdPerson=false;s.pitch=-.03;Object.assign(s.player,{x:0,z:13,yaw:Math.PI})})
   await step(0);await shot('eight-bay-rear-lot')
   await p.evaluate(()=>{Object.assign(parkingTest.state.player,{x:0,z:-15,yaw:Math.PI});parkingTest.state.pitch=-.08})
   await step(0);await shot('three-front-parking-bays')
   await p.reload();await load()
   const restored=await p.evaluate(async()=>{
    const {parkingBay}=await import('./garage.js'),s=parkingTest.state
    return s.cars.filter(c=>s.garage.some(r=>r.key===c.garageKey)).map(c=>({key:c.garageKey,bay:parkingBay(c)?.id,type:c.type,paint:c.paint,engine:c.engine,fuel:c.fuel}))
   })
   assert.equal(restored.length,8);assert.equal(new Set(restored.map(c=>c.bay)).size,8)
   for(const record of before){const c=restored.find(c=>c.key===record.key);assert.ok(c);assert.equal(c.bay,record.bay);assert.equal(c.paint,record.paint);assert.equal(c.engine,record.condition.engine);assert.equal(c.fuel,record.condition.fuel)}
   await p.evaluate(async()=>{const {garageSigns}=await import('./parking.js');Object.assign(parkingTest.state.player,garageSigns[1])})
   await p.keyboard.press('e');assert.equal(await p.locator('#shop-items button').count(),8)
   await p.getByRole('button',{name:'Ford F-150'}).click()
   assert.equal(await p.evaluate(()=>parkingTest.state.cars.filter(c=>c.garageKey).length),8)
   await p.evaluate(async()=>{
    const {vehicle}=await import('./traffic.js'),{homeBays}=await import('./parking.js'),s=parkingTest.state
    window.missingKey=s.garage.find(r=>r.bay===0).key;s.cars=s.cars.filter(c=>c.garageKey!==window.missingKey)
    const bay=homeBays[0];window.parkingBlocker=vehicle(bay.x,bay.z,0,4,4);s.cars.push(window.parkingBlocker)
   })
   await p.getByRole('button',{name:'Ford Mustang GT'}).click()
   assert.ok(await p.evaluate(()=>parkingTest.state.cars.includes(window.parkingBlocker)&&!parkingTest.state.cars.some(c=>c.garageKey===window.missingKey)&&parkingTest.state.message.includes('occupied')))
   await p.evaluate(()=>Object.assign(window.parkingBlocker,{x:36,z:-5}))
   await p.getByRole('button',{name:'Ford Mustang GT'}).click()
   await p.getByRole('button',{name:'Ford Mustang GT'}).click()
   assert.equal(await p.evaluate(()=>parkingTest.state.cars.filter(c=>c.garageKey).length),8)
   assert.ok(await p.evaluate(()=>parkingTest.state.cars.includes(window.parkingBlocker)))
   await p.click('#shop-close');await step(0)
   const session=await context.newCDPSession(p)
   await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
   await p.setViewportSize({width:844,height:390})
   const rect=await p.locator('#interact').boundingBox()
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:1}]})
   await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await p.waitForFunction(()=>!document.querySelector('#shop').hidden)
   assert.equal(await p.locator('#shop-items button').count(),8)
   assert.deepEqual(errors,[])
   console.log('PASS '+pass+'/2: drive to rear lot, save eight cars, reload all bays, preserve blocked spaces, collect without duplicates, touch controls, no browser errors')
   await context.close()
  }
 }finally{await browser.close()}
}
smoke().catch(e=>{console.error(e);process.exitCode=1})
