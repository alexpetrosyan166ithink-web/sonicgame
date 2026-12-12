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
        window.test = { state, reset, get paused(){return paused}, advance(seconds = 0) {
          if (!paused) advance(seconds)
          hud(state, view.draw(state, .16, 0))
          sound(state)
        }, get frames(){return view.renderer.info.render.frame} }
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
    assert.ok(walk.z < -5 && walk.pace > 1.8 && walk.pace < 2)
    await p.keyboard.up('w')
    assert.match(await p.locator('#action').textContent(), /Drive/)
    await press('e')
    assert.ok((await step(.01)).car)
    await p.keyboard.down('w')
    await p.keyboard.down('d')
    const driving = await step(.64)
    assert.ok(driving.yaw > .85 && driving.speed > 5)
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
      return start && Math.hypot(start.x - v.x, start.z - v.z) > 10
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
      Object.assign(s.car, { x: 36, z: -243, speed: 44, yaw: 0 })
    })
    const crash = await step(.2)
    assert.ok(!crash.ending && crash.health === 1 && crash.speed < 0)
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
    assert.ok(wallet.money > paid.money && wallet.stars)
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
      Object.assign(s.car,{x:36,z:-243,speed:42,yaw:0,slip:0,steer:0})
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
    await p.mouse.click(chart.x+chart.width*.114,chart.y+chart.height*.5)
    const goal = await p.evaluate(()=>test.state.target)
    assert.ok(Math.abs(goal.x+428)<3 && goal.z===-18)
    await press('t')
    await step(.1)
    await snapshot('loop')
    console.log('PASS  Harbor Bridge to Mirage Isle, touchable map, western waypoint and night skyline')
    await fresh()
    await step(0)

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
    await touch([await center('#stick', 40), await center('#throttle')])
    const mobile = await step(.65)
    assert.ok(mobile.speed > 5 && mobile.yaw > .85)
    await touch([])
    await snapshot('mobile')
    assert.deepEqual(errors, [])
    console.log('PASS  landscape touch movement, enter, simultaneous steering and gas, no browser errors')
  } finally {
    await browser.close()
  }
}
smoke().catch(error => { console.error(error); process.exitCode = 1 })
