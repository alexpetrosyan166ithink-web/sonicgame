// Serve the repository, then run with Playwright installed. See README.md.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const url = process.env.SONIC_URL || 'http://127.0.0.1:8000/entertainment/games/sonic/';
const errors = [];
const output = process.env.SONIC_ARTIFACTS;
if (output) fs.mkdirSync(output,{recursive:true});

const inspect = `
window.sonicTest = {
    camera() { return view.inspectCamera(run); },
    state() {
        return {paused,skin,shot,coins,run:run && {
            time:run.time,zone:run.zone,distance:run.distance,status:run.status,
            rings:run.rings,lives:run.lives,boss:run.boss,player:run.player,shots:run.shots.length,
            ground:run.ground,loops:run.route.loops
        }};
    },
    zone(n) { start(n); },
    at(distance) {
        for(let i=0;i<18000&&run.distance<distance&&playing();i++) {
            const o=run.objects.find(o=>['spikes','barrier','bug'].includes(o.kind)&&o.d>0);
            if(o&&o.d<5&&!run.player.jumps)act(run,'jump');
            tick(run);
        }
        this.step(0);
    },
    step(seconds,auto=false) {
        for (let i=0;i<Math.round(seconds/STEP)&&playing();i++) {
            if (auto) {
                if (run.boss) {
                    act(run,'shoot');
                    if (run.incoming.some(o=>o.d<4&&o.d>0)) act(run,'spin');
                } else {
                    const o=run.objects.find(o=>['spikes','barrier','bug'].includes(o.kind)&&o.d>0);
                    if(o&&o.d<3.2&&!run.player.jumps) act(run,'jump');
                }
            }
            tick(run);
        }
        updateHUD();
        if (run.status!=='playing') result();
        view.draw(run.time,run,skin,run.events);
        run.events.length=0;
        resetInput();
    }
};`;

async function open(browser, mobile, storage) {
    const page = await browser.newPage({
        viewport:mobile ? {width:390,height:844} : {width:1120,height:640},
        hasTouch:mobile, isMobile:mobile
    });
    page.setDefaultTimeout(20000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text())});
    page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())});
    await page.route('**/sonic/game.js*',async route=>{
        const res=await route.fetch();
        await route.fulfill({response:res,body:await res.text()+inspect});
    });
    await page.route('**/sonic/render.js*',async route=>{
        const res=await route.fetch();
        const body=(await res.text()).replace('return {draw};', `return {draw,
            inspectCamera(s) {
                const project=(x,y,z)=>new T.Vector3(x,y,z).project(camera).toArray();
                const point=routePoint(s,s.player.x,s.player.y+(s.ground.loop||s.player.roll>0?.756:1.2));
                const centre=new T.Vector3(point.x,point.y,point.z);
                const ray=centre.clone().sub(camera.position);
                const track=scene.getObjectByName('curved-track');
                const blocked=track&&track.visible&&new T.Raycaster(camera.position,ray.clone().normalize())
                    .intersectObject(track,true).some(hit=>hit.distance<ray.length()-.2);
                const machine=s.boss&&scene.getObjectByName('boss-'+ZONES[s.zone].machine);
                const bossBounds=[];
                if(machine){
                    const b=new T.Box3().setFromObject(machine);
                    for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])bossBounds.push(project(x,y,z));
                }
                const ahead=routePoint(s,s.player.x,1,12);
                return {aspect:camera.aspect,direction:camera.getWorldDirection(new T.Vector3()).toArray(),
                    player:project(point.x,point.y,point.z),ahead:project(ahead.x,ahead.y,ahead.z),
                    boss:project(0,s.boss?.y||2.5,-17),bossBounds,terrainClear:!blocked,focus:s.ground.focus,
                    scenery:scene.getObjectByName('moving-scenery').children.map(o=>o.position.z)};
            }
        };`);
        await route.fulfill({response:res,body});
    });
    await page.route('**/sonic/hero.js*',async route=>{
        const res=await route.fetch();
        const body=(await res.text()).replace('return { root, update };',
            'window.sonicAnimation={roll,dash,runner}; return { root, update };');
        await route.fulfill({response:res,body});
    });
    await page.addInitScript(()=>{
        const Base=window.AudioContext;
        window.audioMeters=[];
        if (Base) window.AudioContext=class extends Base{
            createGain() {
                const gain=super.createGain();
                if(!window.audioMeters.length) {
                    const analyser=this.createAnalyser();
                    gain.connect(analyser);
                    window.audioMeters.push(analyser);
                }
                return gain;
            }
        };
        window.soundLevel=()=>{
            const meter=window.audioMeters[0];
            if(!meter) return 0;
            const values=new Float32Array(meter.fftSize);
            meter.getFloatTimeDomainData(values);
            return values.reduce((sum,v)=>sum+v*v,0)/values.length;
        };
    });
    if (storage) {
        await page.addInitScript(values=>{
            if(sessionStorage.getItem('smoke-seeded')) return;
            sessionStorage.setItem('smoke-seeded','1');
            for(const [k,v] of Object.entries(values)) localStorage.setItem(k,v);
        },storage);
    }
    await page.goto(url);
    await page.locator('#loading').waitFor({state:'hidden',timeout:60000});
    await page.waitForFunction(()=>window.sonicTest);
    assert.ok(await page.evaluate(()=>!!document.querySelector('canvas').getContext('webgl2')));
    return page;
}
const state = page=>page.evaluate(()=>sonicTest.state());
const snapshot = async(page,name)=>{
    if(output) await page.screenshot({path:path.join(output,name+'.png')});
};
async function waitUntil(page,condition) {
    await page.waitForFunction(condition,null,{timeout:15000});
}
async function checkSideCamera(page,boss=false) {
    const view=await page.evaluate(()=>sonicTest.camera());
    assert.ok(view.direction[0]<-.9&&Math.abs(view.direction[2])<.01,'Camera faces across the track');
    assert.ok(view.player[0]>-.85&&view.player[0]<(view.focus>.2?.85:-.1),'Sonic stays framed as the camera follows the track');
    assert.ok(Math.abs(view.player[1])<.75,'Sonic stays visible vertically');
    assert.ok(view.terrainClear,'The curved road does not hide Sonic');
    if(view.focus<.2)assert.ok(view.ahead[0]>view.player[0]&&view.ahead[0]<.95,'Approaching obstacles are visible to the right');
    if(boss){
        assert.ok(Math.abs(view.boss[0])<.9&&Math.abs(view.boss[1])<.9,'Boss stays in view');
        assert.ok(view.bossBounds.length===8&&view.bossBounds.every(p=>Math.abs(p[0])<.99&&Math.abs(p[1])<.95),'The entire Sonic boss model fits the camera');
    }
}
async function desktop(browser) {
    const p=await open(browser,false);
    assert.equal((await state(p)).coins,0);
    assert.equal(await p.evaluate(()=>audioMeters.length),0,'No sound before interaction');
    await snapshot(p,'desktop-menu');
    await p.locator('#help-btn').click();
    assert.equal(await p.locator('#panel-title').innerText(),'Controls');
    await p.locator('#ok-btn').click();
    await p.locator('#start-btn').click();
    await waitUntil(p,()=>sonicTest.state().run.time>.25);
    await checkSideCamera(p);
    await waitUntil(p,()=>soundLevel()>1e-7);
    await p.keyboard.press('ArrowLeft');
    await waitUntil(p,()=>sonicTest.state().run.player.x===-2.55);
    await p.keyboard.press('ArrowRight');
    await waitUntil(p,()=>sonicTest.state().run.player.x===0);
    await p.keyboard.press('Space');
    await waitUntil(p,()=>sonicTest.state().run.player.y>.6);
    await snapshot(p,'desktop-jump');
    await waitUntil(p,()=>sonicTest.state().run.player.jumps===0);
    await p.keyboard.press('s');
    await waitUntil(p,()=>sonicTest.state().run.player.roll>0);
    const dash=await p.evaluate(()=>{
        const before=sonicAnimation.roll.rotation.x;
        const distance=sonicTest.state().run.distance;
        sonicTest.step(.2);
        return {turn:sonicAnimation.roll.rotation.x-before,
            distance:sonicTest.state().run.distance-distance,
            visible:sonicAnimation.roll.visible&&sonicAnimation.dash.visible&&!sonicAnimation.runner.visible};
    });
    assert.ok(dash.visible&&dash.turn>10&&dash.distance>3.5,'Spin animates rapidly with speed trails and a real dash');
    await snapshot(p,'desktop-spin');
    await waitUntil(p,()=>sonicTest.state().run.player.roll===0);
    assert.ok(await p.evaluate(()=>!sonicAnimation.dash.visible&&sonicAnimation.runner.visible),'Dash effects stop with the spin');
    await p.keyboard.down('a');
    await waitUntil(p,()=>sonicTest.state().run.shots>0);
    await p.keyboard.up('a');
    await p.keyboard.press('p');
    assert.equal(await p.locator('#panel-title').innerText(),'Paused');
    const paused=await state(p);
    const pausedScenery=(await p.evaluate(()=>sonicTest.camera())).scenery;
    await p.waitForTimeout(250);
    assert.equal((await state(p)).run.time,paused.run.time,'Pause stops the simulation');
    assert.deepEqual((await p.evaluate(()=>sonicTest.camera())).scenery,pausedScenery,'Pause stops parallax');
    await p.locator('#retry-btn').click();
    await waitUntil(p,()=>!sonicTest.state().paused);
    await p.locator('#sound-btn').click();
    await p.waitForTimeout(250);
    assert.equal(await p.evaluate(()=>soundLevel()),0,'Mute silences the audio bus');
    assert.equal(await p.evaluate(()=>localStorage.getItem('sonicMuted')),'true');
    await p.evaluate(()=>sonicTest.zone(0));
    await p.evaluate(()=>sonicTest.step(2));
    assert.equal((await state(p)).run.rings,3,'Opening rings are a short, sparse trail');
    const sceneryMotion=await p.evaluate(()=>{
        const before=sonicTest.camera().scenery;
        sonicTest.step(.25);
        return sonicTest.camera().scenery.map((z,i)=>z-before[i]);
    });
    assert.ok(sceneryMotion[0]>sceneryMotion[3]&&sceneryMotion[3]>0,'Near islands scroll faster than distant islands');
    const loop=(await state(p)).run.loops[0];
    for(const part of [.05,.25,.5,.75,.95]){
        await p.evaluate(d=>sonicTest.at(d),loop.start+loop.length*part);
        assert.equal((await state(p)).run.ground.loop,true);
        await checkSideCamera(p);
        if(part===.5)await snapshot(p,'loop-top');
    }
    await p.evaluate(()=>sonicTest.zone(2));
    await p.evaluate(()=>sonicTest.step(0));
    await checkSideCamera(p,true);
    await snapshot(p,'boss');
    await p.evaluate(()=>sonicTest.step(22));
    assert.equal(await p.locator('#panel-title').innerText(),'Game over');
    await p.locator('#retry-btn').click();
    let s=await state(p);
    assert.equal(s.run.zone,2);
    assert.equal(s.run.lives,3);
    assert.ok(s.run.time<.5,'Retry does not accumulate animation loops');
    await p.evaluate(()=>sonicTest.step(12,true));
    assert.ok((await state(p)).run.zone>=3,'Boss can be beaten');
    for(const zone of [5,9,14]){
        await p.evaluate(n=>{sonicTest.zone(n);sonicTest.step(0)},zone);
        await checkSideCamera(p,true);
        await snapshot(p,'sonic-boss-'+zone);
    }
    await p.evaluate(()=>sonicTest.zone(0));
    await p.evaluate(()=>sonicTest.step(360,true));
    assert.equal((await state(p)).run.status,'won');
    assert.equal(await p.locator('#panel-title').innerText(),'All 15 zones clear!');
    await snapshot(p,'victory');
    await p.locator('#menu-btn').click();
    const bank=(await state(p)).coins;
    assert.ok(bank>100);
    await p.reload();
    await p.locator('#loading').waitFor({state:'hidden',timeout:60000});
    assert.equal((await state(p)).coins,bank);
    console.log('Desktop passed: play, controls, audio, pause, retry, 15 zones, save/reload');
    await p.close();
}

async function shop(browser) {
    const p=await open(browser,false,{
        sonicCoins:'750',sonicOwnedSkins:'["classic","jumper"]',
        sonicEquippedSkin:'jumper',sonicEquippedWeapon:'laser'
    });
    assert.equal((await state(p)).skin,'jumper','Existing skin survives');
    assert.equal((await state(p)).shot,'laser','Existing weapon survives');
    await p.locator('#shop-btn').click();
    await p.getByRole('button',{name:'Buy · 200 Tank',exact:true}).click();
    let s=await state(p);
    assert.equal(s.coins,550);
    assert.equal(s.skin,'tank');
    await p.locator('[data-tab="shots"]').click();
    await p.getByRole('button',{name:'Equip Ice',exact:true}).click();
    await p.locator('#close-btn').click();
    await p.locator('#start-btn').click();
    assert.equal((await state(p)).run.lives,4);
    await p.keyboard.press('p');
    await p.locator('#menu-btn').click();
    await p.reload();
    await p.locator('#loading').waitFor({state:'hidden',timeout:60000});
    s=await state(p);
    assert.equal(s.coins,550);
    assert.equal(s.skin,'tank');
    assert.equal(s.shot,'ice');
    console.log('Shop passed: old saves, purchases, equipped perks and reload');
    await p.close();
}

async function mobile(browser) {
    const p=await open(browser,true);
    await snapshot(p,'phone-menu');
    await p.locator('#start-btn').tap();
    await p.locator('[data-input="left"]').tap();
    await waitUntil(p,()=>sonicTest.state().run.player.x===-2.55);
    await checkSideCamera(p);
    await p.locator('[data-input="right"]').tap();
    assert.equal((await state(p)).run.player.lane,0,'One tap moves exactly one lane');
    await p.locator('[data-input="jump"]').tap();
    await waitUntil(p,()=>sonicTest.state().run.player.y>.2);
    await p.locator('[data-input="spin"]').tap();
    await waitUntil(p,()=>sonicTest.state().run.player.roll>0);
    await p.locator('[data-input="shoot"]').tap();
    await waitUntil(p,()=>sonicTest.state().run.shots>0);
    await snapshot(p,'phone-play');
    await p.setViewportSize({width:844,height:390});
    await waitUntil(p,()=>Math.abs(sonicTest.camera().aspect-innerWidth/innerHeight)<1e-5);
    await checkSideCamera(p);
    await snapshot(p,'phone-landscape');
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    for(const action of ['left','right','jump','spin','shoot']) {
        const bounds=await p.locator('[data-input="'+action+'"]').boundingBox();
        assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=844&&bounds.y+bounds.height<=390);
    }
    await p.locator('#pause-btn').tap();
    assert.equal((await state(p)).paused,true);
    await p.locator('#retry-btn').tap();
    assert.equal((await state(p)).paused,false);
    await p.setViewportSize({width:390,height:844});
    await waitUntil(p,()=>Math.abs(sonicTest.camera().aspect-innerWidth/innerHeight)<1e-5);
    await p.evaluate(()=>{
        sonicTest.zone(0);
        const loop=sonicTest.state().run.loops[0];
        sonicTest.at(loop.start+loop.length/2);
    });
    await checkSideCamera(p);
    await snapshot(p,'phone-loop');
    await p.evaluate(()=>{sonicTest.zone(14);sonicTest.step(0)});
    await checkSideCamera(p,true);
    await snapshot(p,'phone-boss');
    console.log('Mobile passed: single input, jumps, spin, shooting, rotation, pause, side camera and boss framing');
    await p.close();
}
(async()=>{
    const options={headless:true,args:['--enable-unsafe-swiftshader']};
    if(process.env.CHROME_EXECUTABLE) options.executablePath=process.env.CHROME_EXECUTABLE;
    const browser=await chromium.launch(options);
    try {
        await desktop(browser);
        await shop(browser);
        await mobile(browser);
        assert.deepEqual(errors,[],'No page errors, failed assets or shader errors');
        console.log('All browser smoke checks passed.');
    } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
