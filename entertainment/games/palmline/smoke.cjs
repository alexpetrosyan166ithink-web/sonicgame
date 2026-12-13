// Browser test hooks are only attached to the intercepted module in this isolated page.
// Advance the same simulation loop with a controlled clock so key timings do not depend on GPU speed.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert = require('node:assert/strict')
const base = process.env.PALMLINE_URL || 'http://127.0.0.1:8624/entertainment/games/palmline/'
const out = process.env.PALMLINE_SHOTS

async function smoke() {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  try {
    const p = await browser.newPage({ viewport: { width: 1040, height: 608 } })
    p.setDefaultTimeout(60000)
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    p.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
    p.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    await p.route('**/palmline/main.js', async r => {
      const res = await r.fetch()
      await r.fulfill({ response: res, body: (await res.text()).replaceAll('requestAnimationFrame(frame)', 'if (view.renderer.info.render.frame < 3) requestAnimationFrame(frame)') + `
        window.test = { state, reset, drawMap(large){map(state,large)}, get orbit(){return orbit}, get paused(){return paused}, advance(seconds = 0) {
          if (!paused) advance(seconds)
          hud(state, view.draw(state, .16, 0))
          sound(state)
        }, render(seconds){hud(state,view.draw(state,seconds,0))},get darkness(){return view.darkness}, get frames(){return view.renderer.info.render.frame} }
      ` })
    })
    await p.goto(base)
    await p.waitForFunction(() => window.test?.frames >= 3)
    const snapshot = async name => { if (out) await p.screenshot({ path: out + '/' + name + '.jpg', quality: 94, animations: 'disabled' }) }
    const step = seconds => p.evaluate(d => {
      test.advance(d)
      const s = test.state
      return { x: s.player.x, z: s.player.z, yaw: s.player.yaw, night: s.night, health: s.health,
        car: !!s.car, speed: s.car?.speed, stars: s.stars, police: s.police.length, cause: s.cause,
        air: s.air, swimming: s.swimming, diving: s.diving, pace: s.pace, model: s.car?.type,
        running: s.sprinting, dents:s.car?.dents, fuel:s.car?.fuel, slide:s.car?.slip, tracks:s.skids.length,
        bruised: s.people.some(h => h.bruise > 0), bleeding: s.people.some(h => h.bleed > 0),
        officers: s.police.filter(c => c.officer).length, ending: s.ending, fallen: s.people.some(h => h.fall > 0),
        paused: test.paused, target: s.target?.name, money: s.cash, hood: s.hood,
        third: s.thirdPerson, pistol: s.pistol, swing: s.swing, shotEffect: s.shots.length, stumble: s.stumble }
    }, seconds)
    const press = key => p.keyboard.press(key)
    const fresh = () => p.evaluate(() => test.reset(test.state))
    assert.ok(await p.locator('#loading').isHidden())
    assert.equal(await p.locator('#stars svg').count(), 5)
    assert.match(await p.locator('#district').textContent(), /Home/)
    await snapshot('home')
    assert.ok((await step(0)).third)
    await p.keyboard.down('w')
    await step(.65)
    for (const dt of [.05,.1,.0333,.05,.1]) assert.ok((await step(dt)).pace > 1.82)
    await p.click('#run')
    assert.ok((await step(.48)).running)
    assert.equal(await p.locator('#run span').textContent(), 'Walk')
    await press('r')
    assert.ok(!(await step(.41)).running)
    await p.keyboard.up('w')
    await fresh()
    await step(0)
    console.log('PASS  continuous walking across uneven frames and run toggle')
    const pole = await p.evaluate(() => {
      const s=test.state
      const pole=s.plan.walls.find(w=>w.type==='trafficLight'&&Math.abs(w.x-42.68)<.01&&Math.abs(w.z+11.32)<.01)
      s.cars=[];s.patrols=[];s.people=[]
      Object.assign(s.player,{x:pole.x,z:pole.z+2,yaw:0})
      return pole
    })
    await p.keyboard.down('w')
    await p.keyboard.down('Shift')
    const stoppedAtPole=await step(1)
    await p.keyboard.up('Shift')
    await p.keyboard.up('w')
    assert.ok(stoppedAtPole.z>=pole.z+.39&&stoppedAtPole.z<pole.z+.5)
    await snapshot('signal-pole')
    await p.evaluate(pole=>{
      const s=test.state
      s.car=s.own;s.cars=[s.car]
      Object.assign(s.car,{x:pole.x-9,z:pole.z,yaw:Math.PI/2,speed:32})
    },pole)
    await p.keyboard.down('w')
    const poleCrash=await step(.7)
    await p.keyboard.up('w')
    assert.ok(Math.abs(poleCrash.speed)<.1&&poleCrash.dents.front&&poleCrash.health===100&&!poleCrash.stars)
    await fresh()
    await p.evaluate(()=>{
      const s=test.state,v=s.own
      Object.assign(v,{x:36,z:-40,yaw:0,speed:0,path:null})
      const path={length:100,point:t=>({x:36,z:-33-t,yaw:0})}
      const npc={...path.point(0),path,progress:0,speed:2,phase:0,fall:0,alert:0,style:6}
      s.cars=[v];s.patrols=[];s.people=[npc]
      Object.assign(s.player,{x:40,z:-33,yaw:0})
    })
    await step(4)
    const waiting=await p.evaluate(()=>({z:test.state.people[0].z,idle:test.state.people[0].idle,progress:test.state.people[0].progress}))
    assert.ok(waiting.idle&&waiting.z>-37.4&&waiting.z<-37)
    await snapshot('npc-waits-for-car')
    await p.evaluate(()=>{test.state.own.x=52})
    await step(1.5)
    assert.ok(await p.evaluate(progress=>test.state.people[0].progress>progress+2.9,waiting.progress))
    await fresh()
    await step(0)
    console.log('PASS  solid traffic lights, car impact against a pole and pedestrians waiting for cars')
    await p.mouse.click(620,280)
    await p.waitForFunction(()=>document.pointerLockElement?.id==='view')
    const aimBefore=await p.evaluate(()=>({yaw:test.state.player.yaw,pitch:test.state.pitch}))
    await p.mouse.move(740,230,{steps:3})
    await step(0)
    const aimAfter=await p.evaluate(()=>({yaw:test.state.player.yaw,pitch:test.state.pitch}))
    assert.ok(Math.abs(aimAfter.yaw-aimBefore.yaw)>.1&&Math.abs(aimAfter.pitch-aimBefore.pitch)>.05)
    await press('Escape')
    await p.waitForFunction(()=>!document.pointerLockElement)
    assert.ok((await step(0)).paused)
    await p.click('#resume')
    await p.waitForTimeout(1500)
    await p.mouse.click(620,280)
    await p.waitForFunction(()=>document.pointerLockElement?.id==='view')
    await p.evaluate(()=>{test.state.car=test.state.own})
    const orbitBefore=await p.evaluate(()=>test.orbit)
    await p.mouse.move(800,250,{steps:3})
    assert.ok(Math.abs(await p.evaluate(()=>test.orbit)-orbitBefore)>.1)
    await press('m')
    await p.waitForFunction(()=>!document.pointerLockElement)
    assert.ok((await step(0)).paused)
    await p.click('#resume')
    await fresh()
    await step(0)
    console.log('PASS  mouse movement looks around on foot and in cars, Escape and map release the cursor')
    const headings=await p.evaluate(()=>{
      const s=test.state,result=[],previousScale=s.mapScale
      s.mapScale=1.2
      for(const large of [false,true])for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]) {
        s.player.yaw=yaw
        const el=document.querySelector(large?'#atlas canvas':'#map'),ctx=el.getContext('2d'),original=ctx.moveTo
        let tip
        ctx.moveTo=function(x,y){if(x===0&&y===-21)tip=new DOMPoint(x,y).matrixTransform(this.getTransform());return original.call(this,x,y)}
        test.drawMap(large);ctx.moveTo=original
        result.push({large,yaw,x:tip.x-el.width/2,y:tip.y-el.height/2})
      }
      s.mapScale=previousScale
      return result
    })
    for(const h of headings) {
      assert.ok(Math.abs(h.x-(h.large?21*Math.sin(h.yaw):0))<.01)
      assert.ok(Math.abs(h.y+(h.large?21*Math.cos(h.yaw):21))<.01)
    }
    await fresh()
    await p.evaluate(()=>{
      const s=test.state
      s.cars=[];s.patrols=[]
      Object.assign(s.player,{x:36,z:-18,yaw:0})
      Object.assign(s.people[0],{x:36,z:-22,yaw:Math.PI,style:3,path:null,speed:1.4,life:60})
      s.people=[s.people[0]];s.thirdPerson=false;s.pitch=-.095
    })
    await press('g')
    await step(.9)
    assert.ok(await p.evaluate(()=>test.state.people[0].handsUp>.95&&test.state.people[0].idle&&!test.state.stars))
    await snapshot('hands-up')
    await press('g')
    await step(1.1)
    assert.ok(await p.evaluate(()=>test.state.people[0].handsUp===0))
    await p.evaluate(()=>{test.state.thirdPerson=true})
    await fresh()
    await step(0)
    console.log('PASS  forward minimap arrow, all full-map headings and visible hands-up reaction')
    await p.click('#camera')
    assert.ok(!(await step(0)).third)
    await press('v')
    await p.click('#strike')
    assert.ok((await step(.05)).swing > 0)
    await step(.45)
    await p.click('#mode')
    assert.ok((await step(.4)).pistol)
    assert.equal(await p.locator('#strike span').textContent(),'Fire')
    await p.click('#strike')
    assert.ok((await step(.06)).shotEffect > 0)
    await snapshot('pistol')
    await press('g')
    assert.ok(!(await step(0)).pistol)
    assert.equal(await p.locator('#mode span').textContent(),'Pistol')
    console.log('PASS  on-foot camera toggle, punch and pistol')
    await fresh()
    await p.evaluate(() => {
      const s = test.state
      Object.assign(s.player, {x: 20, z: -10, yaw: Math.PI/2})
      Object.assign(s.people[0], {x: 21.06, z: -10, yaw: -Math.PI/2, style: 6, path: null, life: 60, speed: 0})
    })
    await press('v')
    await press('Space')
    assert.ok(!(await step(.15)).bruised)
    const punch = await step(.09)
    assert.ok(punch.bruised && !punch.bleeding && punch.stars === 1)
    await snapshot('punch')
    await step(.36)
    await p.keyboard.down('s')
    await step(.34)
    await p.keyboard.up('s')
    await press('g')
    await step(.4)
    await press('Space')
    const shot = await step(.07)
    assert.ok(shot.bleeding && shot.fallen)
    await snapshot('impact')
    const location = await p.evaluate(() => {
      const s = test.state
      const {x,z,dead} = s.people[0]
      const from = {player:{...s.player}, x,z,dead}
      s.player.x = -115
      return from
    })
    assert.ok(location.dead)
    await step(5)
    await p.evaluate(from => Object.assign(test.state.player,from.player),location)
    await step(.1)
    assert.deepEqual(await p.evaluate(() => {
      const person = test.state.people[0]
      return [person.dead,person.idle,person.fall,person.x,person.z]
    }),[true,true,1.7,location.x,location.z])
    await snapshot('return')
    await press('v')
    console.log('PASS  punch contact, cheek bruise and fatal hit after leaving and returning')
    for (const type of [8, 9]) {
      await fresh()
      await p.evaluate(t => {
        const s = test.state, v = s.cars.find(c => c.type === t && c.owned)
        Object.assign(s.player, {x:v.x, z:v.z+1.8, yaw:v.yaw})
      }, type)
      await press('e')
      assert.equal((await step(.03)).model, type)
      await p.keyboard.down('w')
      const fast = await step(.58)
      await p.keyboard.up('w')
      assert.ok(fast.speed > 9 && !fast.stars)
      await snapshot('supercar-' + type)
    }
    console.log('PASS  both supercars enter and accelerate without a pursuit')
    await fresh()
    await p.keyboard.down('w')
    const walk = await step(3.95)
    // The centered car stops the player at its rear bumper on this approach.
    assert.ok(walk.z < -5 && walk.pace < 2)
    await p.keyboard.up('w')
    assert.match(await p.locator('#action').textContent(), /Drive/)
    await press('e')
    assert.ok((await step(.01)).car)
    const drivingHeading=await p.evaluate(()=>test.state.player.yaw)
    await p.keyboard.down('w')
    await p.keyboard.down('d')
    const driving = await step(.64)
    assert.ok(driving.yaw > drivingHeading+.27 && driving.speed > 5)
    await p.keyboard.up('w')
    await p.keyboard.up('d')
    await p.keyboard.down('Space')
    assert.equal((await step(.7)).speed, 0)
    await p.keyboard.up('Space')
    await press('v')
    assert.ok((await step(.1)).hood)
    await press('v')
    await p.click('#light')
    assert.ok((await step(.02)).night)
    await p.click('#sound')
    assert.ok(await p.locator('#sound.muted').count())
    await p.click('#sound')
    await press('e')
    assert.equal((await step(0)).car, false)
    await press('m')
    assert.ok(await p.locator('#atlas').isVisible())
    await snapshot('atlas')
    await p.click('#job')
    assert.equal((await step(.1)).target, 'Palm Court')
    await press('p')
    assert.ok((await step(.1)).paused)
    await p.click('#resume')
    await press('t')
    console.log('PASS  home, walking, driving, camera, lights, sound, map, courier job and pause')

    await fresh()
    await p.evaluate(() => {
      const s = test.state
      const c = s.cars.find(c => c.driver && Math.hypot(c.x, c.z) < 22)
      Object.assign(s.player, { x: c.x + 3.55, z: c.z })
      c.speed = 11
    })
    const struck = await step(.16)
    assert.ok(struck.stumble > 0 && struck.health < 100 && struck.stars === 0)
    await fresh()
    await p.evaluate(() => {
      const s = test.state
      const c = s.cars.find(c => c.driver && Math.hypot(c.x, c.z) < 22)
      Object.assign(s.player, { x: c.x, z: c.z - 1.6, yaw: Math.PI })
      test.beat = new Map(s.patrols.map(v => [v, { x: v.x, z: v.z }]))
    })
    await press('e')
    await step(2.5)
    assert.ok(await p.evaluate(() => {
      const v = test.state.police[0], start = test.beat.get(v)
      return start && Math.hypot(start.x - v.x, start.z - v.z) > 3 && Math.hypot(v.x-test.state.player.x,v.z-test.state.player.z)<16
    }))
    await press('e')
    const foot = await step(1.02)
    assert.ok(!foot.car && foot.health < 100 && foot.stars === 2)
    await snapshot('officer')
    console.log('PASS  traffic impact, approaching patrol and police fire after exit')

    await fresh()
    await p.evaluate(() => {
      const s = test.state
      const c = s.cars.find(c => c.driver && Math.hypot(c.x, c.z) < 22)
      Object.assign(s.player, { x: c.x, z: c.z - 1.6, yaw: Math.PI })
    })
    await step(0)
    assert.match(await p.locator('#action').textContent(), /Pull driver/)
    await press('e')
    const pull = await step(.69)
    assert.ok(pull.fallen && pull.stars === 2 && pull.police === 1)
    await snapshot('pull')
    const chase = await step(2.45)
    assert.ok(chase.car && chase.police === 2 && chase.officers > 0)
    assert.equal(await p.locator('#stars .on').count(), 2)
    await snapshot('chase')
    assert.equal((await step(3.65)).ending, 'BUSTED')
    assert.equal(await p.locator('#ending strong').textContent(), 'BUSTED')
    await snapshot('busted')
    assert.equal((await step(4)).police, 0)
    console.log('PASS  driver removal, wanted stars, dispatch, officers, arrest and release')

    await p.evaluate(() => {
      const s = test.state, p = s.people[0]
      s.car = s.own
      Object.assign(s.car, { x: p.x, z: p.z, yaw: p.yaw, speed: 6 })
    })
    const collision = await step(.06)
    assert.ok(collision.fallen && collision.stars === 2)
    await p.evaluate(() => {
      const s = test.state
      s.health = 1
      Object.assign(s.car, { x: 36, z: -1107, speed: 44, yaw: 0 })
    })
    const crash = await step(.2)
    assert.ok(!crash.ending && crash.health === 1 && Math.abs(crash.speed) < 1)
    await fresh()
    await p.evaluate(() => {
      const s = test.state
      const c = s.cars.find(c => c.driver && Math.hypot(c.x, c.z) < 22)
      Object.assign(s.player, { x: c.x, z: c.z - 1.6, yaw: Math.PI })
      s.health = 10
    })
    await press('e')
    await step(2.5)
    await press('e')
    const dead = await step(1.5)
    assert.equal(dead.ending, 'WASTED')
    assert.equal(dead.cause, 'Police fire')
    assert.ok(await p.locator('#ending').isVisible())
    assert.equal(await p.locator('#ending strong').textContent(), 'WASTED')
    assert.match(await p.locator('#ending small').textContent(), /Police fire/)
    await snapshot('wasted')
    const respawn = await step(4)
    assert.ok(!respawn.car && respawn.stars === 0 && respawn.health === 100 && respawn.money === 850)
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('palmline-v1')).cash), 850)
    console.log('PASS  pedestrian collision, nonlethal crash, fatal police fire, WASTED, respawn and cash save')
    await fresh()
    await p.evaluate(() => {
      Object.assign(test.state.player, {x:202,z:-27})
      test.state.health = 5
    })
    assert.equal((await step(.12)).cause, 'Beach fire')
    await fresh()
    await p.evaluate(() => Object.assign(test.state.player, {x:205, z:-31, yaw:Math.PI/2}))
    await p.keyboard.down('w')
    assert.ok((await step(6)).swimming)
    await p.keyboard.up('w')
    await press('e')
    const dive = await step(2)
    assert.ok(dive.diving && dive.air < 90)
    assert.match(await p.locator('#message').textContent(), /Air/)
    await snapshot('dive')
    await press('e')
    assert.equal((await step(2)).air, 100)
    await press('e')
    await p.evaluate(() => { test.state.air = 1; test.state.health = 5 })
    assert.equal((await step(.64)).cause, 'Drowned')
    await fresh()
    await step(0)
    console.log('PASS  beach fires, swimming, air supply, surfacing and drowning')

    await p.evaluate(() => {
      const s = test.state
      s.night = false
      Object.assign(s.player, {x:16, z:-6.65, yaw:Math.PI})
    })
    const start = await step(0)
    assert.match(await p.locator('#action').textContent(), /Break into/)
    await press('e')
    await p.keyboard.down('w')
    await step(3.96)
    await p.keyboard.up('w')
    assert.match(await p.locator('#action').textContent(), /Take \$/)
    await snapshot('inside')
    await press('e')
    const paid = await step(.01)
    assert.ok(paid.money > start.money && paid.stars)
    await press('e')
    assert.equal((await step(.01)).money,paid.money)
    await fresh()
    await p.evaluate(() => {
      const s = test.state
      Object.assign(s.people[0], {x:0,z:.15,fall:2})
    })
    await step(0)
    await press('e')
    const wallet = await step(.05)
    assert.ok(wallet.money > paid.money && !wallet.stars)
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('palmline-v1')).cash),wallet.money)
    await fresh()
    await p.evaluate(() => {
      const s = test.state
      s.car=s.own
      s.started = true
      Object.assign(s.car,{x:-211,z:126,yaw:-Math.PI/2,speed:21})
    })
    await step(.1)
    assert.match(await p.locator('#district').textContent(),/Luna Key/)
    await snapshot('causeway')
    await p.keyboard.down('d')
    await p.keyboard.down('Space')
    const slide = await step(.44)
    assert.ok(slide.tracks && slide.slide>.25 && slide.speed>14)
    await snapshot('drift')
    await p.keyboard.up('d')
    await p.keyboard.up('Space')
    await p.evaluate(() => {
      const s=test.state
      Object.assign(s.car,{x:36,z:-1107,speed:42,yaw:0,slip:0,steer:0})
    })
    const damaged = await step(.22)
    assert.ok(damaged.dents.front && damaged.health===100 && !damaged.stars)
    assert.match(await p.locator('#condition').textContent(),/front damage/)
    await p.evaluate(() => {
      const s=test.state
      Object.assign(s.car,{x:0,z:-43,speed:0,yaw:0,fuel:40})
    })
    await step(.05)
    assert.match(await p.locator('#action').textContent(),/Repair/)
    await snapshot('station')
    await press('e')
    const serviced=await step(.05)
    assert.ok(serviced.fuel===100 && !serviced.dents && serviced.money<wallet.money)
    console.log('PASS  house entry, cash, wallet, island road, handbrake drift, dents and gas station service')
    await fresh()
    await p.evaluate(() => {
      const s=test.state
      s.car=s.own
      s.started=true
      Object.assign(s.car,{x:-315,z:-164.3,speed:23,yaw:-Math.PI/2})
    })
    await step(.1)
    await snapshot('harbor')
    await p.keyboard.down('w')
    const isle = await step(2.31)
    await p.keyboard.up('w')
    assert.ok(isle.x < -362 && !isle.stars)
    assert.match(await p.locator('#district').textContent(),/Mirage Isle/)
    await press('m')
    const chart = await p.locator('#atlas canvas').boundingBox()
    await p.mouse.click(chart.x+chart.width*(.5+(-428+182)*.269/720),chart.y+chart.height*.5)
    const goal = await p.evaluate(()=>test.state.target)
    assert.ok(Math.abs(goal.x+428)<7 && goal.z===-18,JSON.stringify(goal))
    await press('t')
    await step(.1)
    await snapshot('loop')
    console.log('PASS  Harbor Bridge to Mirage Isle, touchable map, western waypoint and night skyline')
    await fresh()
    await step(0)

    for(const id of ['bank','arms','barber','market']) {
      await fresh()
      await p.evaluate(id=>{
        const s=test.state,b=s.plan.businesses.find(b=>b.id===id)
        s.cars=[];s.patrols=[];s.people=[]
        s.cash=4000;s.health=40
        s.thirdPerson=true
        Object.assign(s.player,{x:b.door.x,z:b.door.z+1.25,yaw:0})
      },id)
      await step(0)
      assert.match(await p.locator('#action').textContent(),/Enter/)
      await press('e')
      await p.keyboard.down('w')
      await step(1.8)
      await p.keyboard.up('w')
      assert.ok(await p.evaluate(id=>{
        const b=test.state.plan.businesses.find(b=>b.id===id)
        return b.door.open&&test.state.player.z<b.door.z
      },id))
      await snapshot(id+'-entry')
      await p.evaluate(id=>{
        const s=test.state,b=s.plan.businesses.find(b=>b.id===id)
        Object.assign(s.player,b.counter)
      },id)
      await step(0)
      await press('e')
      if(id==='bank') {
        const alarm=await step(.1)
        assert.equal(alarm.stars,3)
        assert.equal((await step(5)).money,6400)
        await press('e')
        assert.equal((await step(.1)).money,6400)
      } else {
        await p.waitForSelector('#shop:visible')
        await snapshot(id+'-shop')
        if(id==='arms') {
          await p.getByRole('button',{name:'48 pistol rounds'}).click()
          await p.getByRole('button',{name:'Body armor'}).click()
          assert.ok(await p.evaluate(()=>test.state.ammo>=48&&test.state.armor===100))
        }
        if(id==='barber') {
          await p.getByRole('button',{name:'Buzz cut'}).click()
          assert.equal(await p.evaluate(()=>test.state.hair),'buzz')
        }
        if(id==='market') {
          await p.getByRole('button',{name:'First aid'}).click()
          assert.equal(await p.evaluate(()=>test.state.health),100)
        }
        await p.click('#shop-close')
        assert.ok(await p.locator('#shop').isHidden())
        await step(.1)
        await snapshot(id+'-purchase')
      }
    }
    await fresh()
    await p.evaluate(()=>{
      const s=test.state
      s.cars=[];s.patrols=[];s.people=[]
      Object.assign(s.player,{x:6.35,z:-37.9})
    })
    const beforeTill=(await step(0)).money
    await press('e')
    const till=await step(.02)
    assert.equal(till.money,beforeTill+420)
    assert.equal(till.stars,2)
    await press('e')
    assert.equal((await step(.02)).money,till.money)
    console.log('PASS  four enterable businesses, bank alarm, single payout, supplies, haircut, healing and gas robbery')

    await fresh()
    await p.evaluate(()=>{
      const s=test.state
      s.car=s.own;s.started=true
      s.cars=[s.own];s.patrols=[];s.people=[]
      Object.assign(s.car,{x:-566,z:-430,yaw:0,speed:32})
    })
    await p.keyboard.down('w')
    const express=await step(2)
    await p.keyboard.up('w')
    assert.ok(express.speed>40&&express.z<-495&&!express.dents)
    await snapshot('expressway')
    await press('m')
    await p.click('#zoom-in')
    assert.ok(await p.evaluate(()=>test.state.mapScale>.269))
    await snapshot('map-zoom')
    await press('m')
    await fresh()
    await p.evaluate(()=>{
      const s=test.state
      s.car=s.own
      s.cars=[s.own];s.patrols=[];s.people=[]
      s.plan.walls=[{x:36.76,z:-5.4,w:.19,d:.2,type:'post'}]
      Object.assign(s.car,{x:36,z:0,yaw:0,speed:24})
    })
    await step(.3)
    const panel=await p.evaluate(()=>test.state.own.dents)
    assert.ok(panel.front.marks[0].center>.4)
    await p.evaluate(()=>{
      const s=test.state
      s.car=null
      s.plan.walls=[]
      s.thirdPerson=false;s.pitch=-.22
      Object.assign(s.player,{x:36,z:s.own.z+6,yaw:0})
    })
    await press('g')
    await step(.4)
    await press('Space')
    await step(.02)
    assert.ok(await p.evaluate(()=>test.state.own.dents.rear.marks.some(m=>m.bullet)))
    await snapshot('car-shot')
    console.log('PASS  open highway drive, map zoom, corner crumpling and bullet damage to a different panel')
    await p.evaluate(()=>{test.state.plan.walls=test.state.plan.wallSource})
    await fresh()
    await step(0)

    await p.evaluate(()=>{
      const s=test.state,b=s.plan.businesses.find(b=>b.id==='dealer')
      s.cash=5000;s.bank=0;s.garage=[]
      Object.assign(s.player,{x:b.door.x,z:b.door.z+1.25,yaw:0})
    })
    await step(0)
    await press('e')
    await p.keyboard.down('w');await step(1.8);await p.keyboard.up('w')
    assert.ok(await p.evaluate(()=>test.state.player.z<test.state.plan.businesses.find(b=>b.id==='dealer').door.z))
    await snapshot('dealership')
    await p.evaluate(()=>Object.assign(test.state.player,test.state.plan.businesses.find(b=>b.id==='dealer').counter))
    await press('e')
    await p.waitForSelector('#shop:visible')
    await p.getByRole('button',{name:'Mercedes C-Class'}).click()
    assert.ok(await p.evaluate(()=>test.state.cash===3800&&test.state.garage.length===1))
    assert.ok(await p.getByRole('button',{name:'Ferrari 812'}).isDisabled())
    await snapshot('buy-car')
    await p.click('#shop-close')
    await p.evaluate(()=>{
      const s=test.state,c=s.cars.find(c=>c.garageId)
      Object.assign(s.player,{x:c.x,z:c.z-1.9,yaw:Math.PI})
    })
    await press('e')
    assert.ok(await p.evaluate(()=>test.state.car?.garageId&&!test.state.stars))
    await p.keyboard.down('w');const boughtDrive=await step(.6);await p.keyboard.up('w')
    assert.ok(boughtDrive.speed>3)
    await fresh()
    await p.evaluate(()=>Object.assign(test.state.player,test.state.plan.businesses.find(b=>b.id==='bank').atm))
    await step(0)
    assert.match(await p.locator('#action').textContent(),/ATM/)
    await press('e')
    await p.getByRole('button',{name:'Deposit $500',exact:false}).click()
    assert.ok(await p.evaluate(()=>test.state.cash===3300&&test.state.bank===500&&!test.state.stars))
    await p.getByRole('button',{name:'Withdraw $100',exact:false}).click()
    assert.ok(await p.evaluate(()=>test.state.cash===3400&&test.state.bank===400))
    assert.match(await p.locator('#shop-balance').textContent(),/Savings \$400/)
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('palmline-v1')))
    assert.equal(saved.bank,400);assert.equal(saved.garage.length,1)
    await snapshot('bank-savings')
    await p.click('#shop-close')
    await fresh()
    assert.ok(await p.evaluate(()=>test.state.bank===400&&test.state.cars.some(c=>c.garageId&&c.owned)))
    await p.evaluate(()=>{const s=test.state;s.night=true;s.health=36;Object.assign(s.player,{x:1.8,z:1.95,yaw:Math.PI})})
    await step(.05)
    assert.match(await p.locator('#action').textContent(),/Sleep until morning/)
    await press('e');await step(.5)
    assert.ok(await p.locator('#sleep-curtain').isVisible())
    await snapshot('sleeping')
    await step(2)
    assert.ok(await p.evaluate(()=>!test.state.sleeping&&!test.state.night&&test.state.health===100&&test.state.bank===400))
    assert.ok(await p.locator('#sleep-curtain').isHidden())
    await snapshot('morning')
    console.log('PASS  dealership entry, car purchase, owned-car driving, ATM deposits, withdrawals, saved collection and sleeping')
    await fresh()
    await p.evaluate(()=>{
      const s=test.state,b=s.plan.businesses.find(b=>b.id==='bank')
      s.robbed.delete('bank');s.cars=[];s.people=[];s.health=1000;b.door.open=true
      Object.assign(s.player,b.counter)
      window.responseStart={air:{...s.aircraft},swat:s.patrols.filter(c=>c.swat).map(c=>({x:c.x,z:c.z,unit:c.unit}))}
    })
    await press('e');await step(.05)
    assert.ok(await p.evaluate(()=>{
      const s=test.state,a=responseStart.air
      return s.bankAlert&&s.stars===3&&s.police.some(c=>c.swat)&&s.aircraft.active&&Math.hypot(s.aircraft.x-a.x,s.aircraft.z-a.z)<2
    }))
    await step(31)
    assert.ok(await p.evaluate(()=>test.state.police.filter(c=>c.swat&&c.officer?.style===14).length===2))
    assert.ok(await p.evaluate(()=>Math.hypot(test.state.aircraft.x-test.state.player.x,test.state.aircraft.z-test.state.player.z)<70))
    await snapshot('swat-response')
    await fresh();await step(0)
    console.log('PASS  bank alarm, SWAT road arrival, tactical officers and helicopter flight from its base')
    for(const speed of [7,40]) {
      await fresh()
      await p.evaluate(speed=>{
        const s=test.state;s.car=s.own;s.cars=[s.car];s.patrols=[];s.people=[]
        Object.assign(s.car,{x:36,z:0,yaw:0,speed})
        s.plan.walls=[{x:36,z:-5.4,w:8,d:.2,type:'wall'}]
      },speed)
      await step(speed===7?.7:.1)
      const parts=await p.evaluate(()=>Object.keys(test.state.car.detached||{}))
      if(speed===7)assert.deepEqual(parts,[])
      else {
        assert.deepEqual(parts.sort(),['frontBumper','hood'])
        await step(.25);await snapshot('panels-airborne')
        await step(2.2);await snapshot('panels-landed')
        await p.evaluate(()=>{const s=test.state;Object.assign(s.car,{x:0,z:-43,speed:0});Object.assign(s.player,{x:0,z:-43})})
        await press('e');await step(.1)
        assert.ok(await p.evaluate(()=>!test.state.car.detached&&!test.state.car.dents))
      }
      await p.evaluate(()=>{test.state.plan.walls=test.state.plan.wallSource})
    }
    await fresh();await step(0)
    console.log('PASS  light bump leaves panels attached, hard crash tears off bumper and hood, service restores parts')

    await p.evaluate(()=>{test.state.thirdPerson=true;Object.assign(test.state.player,{x:43,z:0,yaw:0})});await step(0)
    await p.click('#jump');await step(.25)
    assert.ok(await p.evaluate(()=>test.state.jumpHeight>.6))
    await snapshot('jump');await step(.7)
    assert.equal(await p.evaluate(()=>test.state.jumpHeight),0)
    await press('x');await step(.2)
    assert.ok(await p.evaluate(()=>test.state.jumpHeight>.5))
    await step(.7)
    console.log('PASS  Jump button and X key, airborne animation and landing')

    await p.evaluate(()=>{const s=test.state;s.cash=1500;s.stash=0;Object.assign(s.player,{x:-2.5,z:1.3,yaw:Math.PI});s.pitch=-.85;s.thirdPerson=false})
    await press('e');await step(.5)
    assert.ok(await p.evaluate(()=>test.state.stashOpen))
    await snapshot('floorboard-open')
    await press('e')
    assert.equal(await p.locator('#shop-title').textContent(),'Hidden floor stash')
    await p.getByRole('button',{name:'Hide $500'}).click()
    assert.ok(await p.evaluate(()=>test.state.stash===500&&test.state.cash===1000&&JSON.parse(localStorage.getItem('palmline-v1')).stash===500))
    await p.getByRole('button',{name:'Take $100'}).click()
    await p.click('#shop-close');await step(.5)
    assert.ok(await p.evaluate(()=>!test.state.stashOpen&&test.state.stash===400&&test.state.cash===1100))
    await fresh();assert.equal(await p.evaluate(()=>test.state.stash),400)
    console.log('PASS  removable floorboards, cash deposits, withdrawals, closing and saved hidden money')

    await p.evaluate(async()=>{
      const {vehicle}=await import('./traffic.js'),s=test.state
      s.garage=[];s.car=vehicle(0,-8.1,0,6,3);s.cars=[s.car];s.patrols=[];s.people=[]
      s.car.engine=65;Object.assign(s.player,s.car)
    })
    await press('e');await step(.05)
    assert.ok(await p.evaluate(()=>test.state.garage.length===1&&JSON.parse(localStorage.getItem('palmline-v1')).garage[0].type===6))
    await fresh();await step(0)
    assert.ok(await p.evaluate(()=>test.state.own.type===6&&test.state.own.engine===65))
    await p.evaluate(async()=>{const {garageSign}=await import('./garage.js');Object.assign(test.state.player,garageSign)})
    await press('e');await p.getByRole('button',{name:'Ford F-150'}).click();await p.click('#shop-close')
    await p.evaluate(()=>{Object.assign(test.state.player,{x:0,z:-13,yaw:Math.PI});test.state.pitch=-.08});await step(0)
    await snapshot('home-garage')
    await p.evaluate(()=>test.state.garage=[]);await fresh();await step(0)
    console.log('PASS  stolen car saved in home garage, reload restores model and engine, garage collection')

    await p.evaluate(()=>{const s=test.state;s.cash=2000;s.pistol=true;s.robbed.delete('dealer');s.patrols=[];Object.assign(s.player,s.plan.businesses.find(b=>b.id==='dealer').counter)})
    await press('e');await step(3.2)
    assert.ok(await p.evaluate(()=>test.state.cash===3650&&test.state.robbed.has('dealer')&&test.state.stars>=2))
    await snapshot('dealer-robbery');await fresh();await step(0)
    await p.evaluate(()=>{const s=test.state;s.patrols=[];s.people=[];Object.assign(s.player,{x:202,z:-64,yaw:Math.PI/2})})
    const rentMoney=await p.evaluate(()=>test.state.cash)
    await press('e');await step(.1)
    assert.ok(await p.evaluate(()=>test.state.car?.type===10))
    assert.equal(await p.evaluate(()=>test.state.cash),rentMoney-150)
    await p.keyboard.down('w');await step(5);await p.keyboard.up('w')
    assert.ok(await p.evaluate(()=>test.state.player.x>280&&test.state.car.engine===100))
    await snapshot('jet-ski-ocean')
    await p.evaluate(()=>{Object.assign(test.state.car,{x:5000,z:3000});Object.assign(test.state.player,{x:5000,z:3000})})
    await step(.2);await snapshot('open-ocean')
    await p.evaluate(()=>{Object.assign(test.state.car,{x:213,z:-64,speed:0});Object.assign(test.state.player,{x:213,z:-64})})
    await press('e');await step(.1);assert.ok(!(await step(0)).car)
    await fresh()
    await p.evaluate(()=>{const s=test.state;s.car=s.own;s.cars=[s.car];s.patrols=[];s.people=[];Object.assign(s.car,{x:207,z:-64,yaw:Math.PI/2,speed:22});Object.assign(s.player,s.car)})
    await p.keyboard.down('w');await step(1);await p.keyboard.up('w')
    assert.ok(await p.evaluate(()=>test.state.car.flooded>0&&test.state.car.engine===0))
    await step(2);await snapshot('flooded-car');await press('e');await step(.1)
    assert.ok((await step(0)).swimming)
    await fresh();await step(0)
    console.log('PASS  dealership robbery, paid jet-ski rental, open ocean, return, flooded engine and escape')

    await p.evaluate(()=>{const s=test.state;s.car=s.own;s.cars=[s.car];s.patrols=[];s.people=[];Object.assign(s.car,{x:36,z:0,engine:25});Object.assign(s.player,s.car)})
    await step(.5);await snapshot('engine-smoke')
    await p.evaluate(()=>test.state.car.engine=0)
    await p.keyboard.down('w');await step(.5);await p.keyboard.up('w')
    assert.equal(await p.evaluate(()=>test.state.car.speed),0)
    await fresh();await step(0)
    await p.evaluate(async()=>{const {setTime}=await import('./clockwork.js');Object.assign(test.state.player,{x:36,z:0,yaw:1.3});setTime(test.state,8);test.render(30);setTime(test.state,21.5);test.render(.016)})
    assert.ok(await p.evaluate(()=>test.darkness<.01))
    await p.evaluate(()=>test.render(1.6))
    assert.ok(await p.evaluate(()=>test.darkness>.2&&test.darkness<.5))
    await snapshot('gradual-dusk')
    await p.evaluate(()=>test.render(12))
    assert.ok(await p.evaluate(()=>test.darkness>.98))
    await p.evaluate(async()=>{const {setTime}=await import('./clockwork.js');setTime(test.state,17.7);test.render(30)})
    await fresh();await step(0)
    console.log('PASS  engine smoke and stalled acceleration, dusk lighting eases gradually')

    const session = await p.context().newCDPSession(p)
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
    await p.setViewportSize({ width: 844, height: 390 })
    const touch = points => session.send('Input.dispatchTouchEvent', {
      type: points.length ? 'touchStart' : 'touchEnd',
      touchPoints: points.map(([x, y], id) => ({ x, y, id }))
    })
    const center = async (id, dx = 0, dy = 0) => {
      const r = await p.locator(id).boundingBox()
      assert.ok(r, id + ' is visible')
      return [r.x + r.width / 2 + dx, r.y + r.height / 2 + dy]
    }
    await touch([await center('#jump')]);await touch([]);await step(.25)
    assert.ok(await p.evaluate(()=>test.state.jumpHeight>.6));await step(.7)
    await touch([await center('#run')])
    await touch([])
    await p.waitForFunction(() => test.state.runMode)
    await step(0)
    await snapshot('touch-run')
    await touch([await center('#stick', 0, -39)])
    assert.ok((await step(.52)).running)
    await touch([])
    await fresh()
    await step(0)
    await touch([await center('#mode')])
    await touch([])
    await p.waitForFunction(() => test.state.pistol)
    await step(.4)
    await touch([await center('#strike')])
    await touch([])
    await p.waitForFunction(() => test.state.shots.length > 0)
    await fresh()
    await step(0)
    await touch([await center('#stick', 0, -39)])
    assert.ok((await step(3.95)).z < -5)
    await touch([])
    await touch([await center('#interact')])
    await touch([])
    await p.waitForFunction(() => !!test.state.car)
    await step(0)
    const mobileHeading=await p.evaluate(()=>test.state.player.yaw)
    await touch([await center('#stick', 40), await center('#throttle')])
    const mobile = await step(.65)
    assert.ok(mobile.speed > 5 && mobile.yaw > mobileHeading+.25)
    await touch([])
    await snapshot('mobile')
    assert.deepEqual(errors, [])
    console.log('PASS  landscape touch movement, enter, simultaneous steering and gas, no browser errors')
  } finally {
    await browser.close()
  }
}
smoke().catch(error => { console.error(error); process.exitCode = 1 })
