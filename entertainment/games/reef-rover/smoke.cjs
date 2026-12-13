// Run against a local static server, from the game folder. Uses isolated browser storage.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.REEF_URL||'http://127.0.0.1:8203/entertainment/games/reef-rover/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:960,height:600},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+': '+r.status())});
  p.setDefaultTimeout(40000);
  p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
  // Inspect real scene coordinates and accelerate edge cases without test hooks in the shipped game.
  await p.route('**/game.js',async route=>{
   const r=await route.fetch();
   await route.fulfill({contentType:'text/javascript',body:await r.text()+'\nwindow.test={s,sea,home,save,scan,soundFiles,R,get aim(){return aim}};'});
  });
  await p.addInitScript(()=>{
   window.audioLog=[];document.addEventListener('play',e=>window.audioLog.push(e.target.src),true);
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){window.audioLog.push(this.src);return play.call(this)};
  });
  const wait=fn=>p.waitForFunction(fn);
  const state=()=>p.evaluate(()=>window.test.s);
  const stopped=async()=>{
   const xyz=async()=>{let s=await state();return s.home?[s.hx,s.hz]:[s.pos.x,s.pos.y,s.pos.z,s.pos.heading]};
   const start=await xyz();
   await p.waitForTimeout(550);
   assert.deepEqual(await xyz(),start,'Movement continued after release');
  };
  async function road(text){
   const button=p.locator('#roadAction').filter({hasText:text});
   await button.tap();
  }
  async function travelByCar(outbound){
   if(!outbound)await road('Walk to car');
   await road('Sit in car');await p.waitForSelector('#pedal:visible');
   assert.match(await p.locator('#routeName').textContent(),outbound?/Marina/:/Island House/);
   // Speed up the middle of repeat journeys while keeping the real steering,
   // stopping, vehicle entry, parking and player actions at both ends.
   await p.evaluate(async()=>{
    const {s}=test,{finishDrive}=await import('./drive-test-helper.mjs');
    s.trip.nearby=[];
    if(!finishDrive(s.trip,s.hours))throw Error('Could not steer to the car destination');
   });
   await wait(()=>test.s.trip.mode==='foot');
   if(outbound){
    await road('Walk to sub');await road('Sit in sub');await wait(()=>!test.s.home);
   }else{
    await road('Enter house');await wait(()=>test.s.home&&!test.s.trip);
   }
  }
  const tap=async key=>{
   const el=p.locator('button[data-go="'+key+'"]:visible').first();
   await el.tap();
   if(key==='visit:Stairs up'||key==='visit:Stairs down'){
    const target=key.endsWith('up')?1:0;
    await p.waitForFunction(floor=>test.s.floor===floor&&!test.s.stairs,target);
   }
   if(key==='launch'||key==='home'||key.startsWith('tank:')){
    if(key==='launch'&&(await state()).hours<19)await wait(()=>!!test.s.trip||!test.s.home);
    const s=await state();
    if(s.trip)await travelByCar(!s.trip.returning);
   }
  };
  const close=()=>tap('close');
  const run=async (...keys)=>{for(const k of keys)await tap(k)};
  await p.goto(base);await wait(()=>!!window.test);
  assert.equal((await state()).room,'Lounge');
  await tap('worlds');
  assert.ok(await p.locator('[data-go="world:2"]').isDisabled());
  await close();
  assert.equal(await p.locator('#launch').innerText(),'Go to car');
  await tap('sit');await wait(()=>test.s.seated);await p.reload();await wait(()=>window.test?.s.seated);
  await p.keyboard.down('ArrowUp');await wait(()=>!test.s.seated&&test.s.hz<2.6);
  await p.keyboard.up('ArrowUp');await stopped();assert.ok((await state()).hz>2.35);
  await run('visit:Lounge','close');
  await p.keyboard.down('ArrowUp');await wait(()=>test.s.hz<2.63);
  await p.keyboard.up('ArrowUp');assert.ok((await state()).hz>=2.6);
  await p.evaluate(()=>{test.s.hx=0;test.s.hz=2.8});
  await p.keyboard.down('ArrowLeft');await wait(()=>test.s.room==='Stairs up');await p.keyboard.up('ArrowLeft');
  await p.keyboard.press('e');await wait(()=>test.s.stairs?.time>.1);assert.equal((await state()).floor,0);
  await wait(()=>test.s.room==='Stairs down');
  await p.keyboard.press('e');await wait(()=>test.s.stairs?.time>.2);assert.equal((await state()).floor,1);
  await p.evaluate(()=>test.save());await p.reload();
  await wait(()=>window.test?.s.floor===0&&document.querySelector('#location').innerText.includes('Stairs up'));
  console.log('PASS sitting, safe standing, seated friends, balcony and stairs');
  await run('visit:Stairs up','visit:Bedroom','sleep','visit:Stairs down','launch');
  await wait(()=>!test.s.home&&test.aim);
  assert.equal((await state()).zone,'A');
  await tap('scan');assert.match(await p.locator('#heading').textContent(),/Queen Angelfish/);
  await p.waitForFunction(()=>document.querySelector('.photo')?.naturalWidth>0);
  assert.equal((await state()).money,26);
  assert.equal(await p.locator('[data-go=catch]:visible').count(),1);
  await run('close','scan','close','index','record:queen','close');
  assert.equal((await state()).money,26);
  assert.ok(await p.evaluate(()=>audioLog.every(url=>url.endsWith('step.mp3'))),'Only footsteps may play before diving');
  console.log('PASS first dive, both floors, photo, rewards, duplicate checks');
  const startDive=(await state()).pos;
  await tap('dive');await wait(()=>test.s.pos.diving&&test.s.air<60);
  const swimming=(await state()).pos;
  for(const axis of ['x','z','heading'])assert.equal(swimming[axis],startDive[axis]);
  await stopped();
  assert.ok(await p.evaluate(()=>audioLog.some(u=>u.endsWith('dive.mp3'))));
  await p.evaluate(()=>{test.s.pos.x=3;test.s.pos.y=5.2;test.sea.tick(0,0,0)});
  await wait(()=>test.sea.sights.some(x=>x.s.id==='queen'));
  const touchSpecies=async id=>{
   // A camera move can shift projected fish positions between frames.
   // Wait for a stable, unobstructed target before the real touch event.
   await p.waitForFunction(id=>{
    const f=test.sea.sights.find(v=>v.s.id===id);if(!f)return false;
    const previous=window.fishTouchTarget;
    const stable=previous?.id===id&&Math.hypot(previous.x-f.cx,previous.y-f.cy)<4;
    window.fishTouchTarget={id,x:f.cx,y:f.cy,frames:stable?previous.frames+1:0};
    return window.fishTouchTarget.frames>=3&&test.sea.pick(f.cx,f.cy)?.s.id===id;
   },id);
   let [x,y]=await p.evaluate(id=>{let f=test.sea.sights.find(v=>v.s.id===id);return [f.cx,f.cy]},id);
   await p.touchscreen.tap(x,y);
   try{await p.waitForSelector('.photo',{timeout:11000})}
   catch(error){
    console.log(id,x,y,await p.evaluate(([x,y])=>[document.elementFromPoint(x,y)?.id,test.s.pos,test.sea.pick(x,y)?.s.id],[x,y]));
    if(process.env.REEF_DEBUG)await p.screenshot({path:process.env.REEF_DEBUG});
    throw error;
   }
  };
  await touchSpecies('queen');assert.ok(await p.evaluate(()=>audioLog.some(u=>u.endsWith('fish.mp3'))));
  await tap('toy');await wait(()=>test.sea.busy);await wait(()=>!test.sea.busy);await tap('dive');
  await p.evaluate(()=>{test.sea.jump(0,5.1)});
  await wait(()=>test.sea.sights.some(f=>f.s.id==='elk'));
  await touchSpecies('elk');await close();assert.ok((await state()).seen.elk);
  console.log('PASS oxygen, proximity sound, toy, coral scan');
  // Catch a more distant shark with the starter rod, then check the sack options.
  await touchSpecies('reef');
  assert.match(await p.locator('#heading').textContent(),/Shark/);
  await tap('catch');
  await wait(()=>test.s.pos.piloting&&test.s.sack[0]?.id==='reef'&&!test.sea.busy);
  await run('bag','bag:Sack','takeFish:0');
  assert.equal(await p.locator('[data-go^="prep:"]').count(),0);
  await run('release:0','close');
  console.log('PASS distant shark approach, catch and safe release');
  // Put the sub within range of a real moving snapper.
  async function catchOne(){
   await p.evaluate(()=>{test.sea.jump(-3,6.92)});
   await wait(()=>test.sea.sights.some(f=>f.s.id==='yellow'&&f.cx>60&&f.cx<880));
   await touchSpecies('yellow');await tap('catch');await wait(()=>!test.sea.busy&&test.s.sack.length===1);
  }
  await catchOne();await run('bag','take:sack','takeFish:0','tank:0','close','launch');
  assert.ok((await state()).tankFish.yellow);
  await catchOne();await run('home','visit:Kitchen','recipe:0','cook:0,1','goDining','eat','close');
  assert.equal((await state()).meals,1);
  console.log('PASS catching, sack, aquarium, cooking and dinner');
  await run('launch','oceans','warp:cave');
  await wait(()=>test.sea.landmark?.type==='cave');await tap('place');
  await wait(()=>test.s.pos.cave);await p.evaluate(()=>{
   const chest=test.sea.sonar();test.sea.jump(chest.x,2.67,true,chest.z,0,true);
  });
  await wait(()=>test.sea.landmark?.type==='chest');await tap('place');
  assert.ok((await state()).gems>=2);
  await wait(()=>!test.sea.landmark);await tap('place');await wait(()=>!test.s.pos.cave);
  await run('oceans','warp:wreck');await wait(()=>test.sea.landmark?.type==='wreck');await tap('place');
  assert.ok(Object.keys((await state()).wrecks).length);
  await p.evaluate(()=>{test.s.money=3400;test.s.gems=9;for(const k of ['cave','fish','coral','shark','distance','swim','depth','wreck','play','meal','catch','sharkPlay','species'])test.s.daily.counts[k]=99;});
  await tap('quests');assert.equal(await p.locator('[data-go^="claim:"]').count(),3);
  await p.locator('[data-go^="claim:"]').first().tap();await close();assert.equal((await state()).daily.claimed.length,1);
  await run('shop','buy:metal','buy:pro','buy:steel','buy:tank','buy:bottle','paint','color:1','close','bag');
  let text=await p.locator('#overlay .scroll').textContent();assert.match(text,/Carbon rod/);assert.doesNotMatch(text,/Wooden rod/);
  assert.ok(await p.locator('.row').evaluateAll(rows=>rows.every(r=>[...r.querySelectorAll('button')].some(b=>b.textContent==='Take'))));
  await run('bag:Toys','equip:ball');
  console.log('PASS caves, treasure, wreck, quests and inventory upgrades');
  for(let id of ['C','P','I','R']){
   await run('oceans','travel:'+id);await p.waitForFunction(id=>test.s.zone===id,id);
   await wait(()=>test.sea.sights.length&&test.sea.sights.every(f=>f.s.zones.includes(test.s.zone)));
  }
  await tap('dive');await wait(()=>test.s.pos.diving);await p.evaluate(()=>{test.s.air=.01});
  await wait(()=>test.s.gear.bottle===0);assert.ok((await state()).air>40);
  await p.evaluate(()=>test.s.air=.01);await wait(()=>test.s.home);
  assert.equal((await state()).room,'Lounge');
  await p.evaluate(()=>test.s.hours=18.999);await wait(()=>test.s.hours===19);
  await tap('visit:Stairs up');
  await tap('visit:Nia’s room');assert.match(await p.locator('#heading').textContent(),/Nia is asleep/);
  await close();await tap('visit:Kai’s room');assert.match(await p.locator('#heading').textContent(),/Kai is asleep/);
  await run('close','visit:Stairs down');
  await tap('visit:Lounge');assert.match(await p.locator('#heading').textContent(),/asleep/);
  await run('close','home','oceans','travel:A');assert.equal((await state()).home,true);
  await run('close','launch','sleep');assert.ok((await state()).hours<8);
  await run('visit:Stairs down','visit:Lounge','talk:0');
  assert.match(await p.locator('.message').innerText(),/Alex/);
  const reply=await p.locator('[data-go="reply:1"]').textContent();
  await tap('reply:1');assert.equal(await p.locator('.message').count(),3);
  assert.ok((await p.locator('.message.me').innerText()).includes(reply));
  await tap('talk:1');assert.match(await p.locator('#heading').innerText(),/Kai/);await tap('reply:0');
  await close();
  await tap('launch');await wait(()=>!test.s.home);
  await p.reload();await wait(()=>window.test&&test.aim);
  const restored=await state();assert.equal(restored.zone,'R');assert.equal(restored.paint,1);assert.equal(restored.toy,'ball');assert.equal(restored.meals,1);
  assert.ok(restored.tankFish.yellow&&restored.gear.pro&&restored.seen.queen);
  console.log('PASS five sites, oxygen respawn, night lock, sleep and reload');
  await p.setViewportSize({width:390,height:844});await p.waitForSelector('#rotate:visible');
  await p.setViewportSize({width:844,height:390});await p.waitForSelector('#rotate',{state:'hidden'});
  let box=await p.locator('#pad').boundingBox();
  const cdp=await p.context().newCDPSession(p);
  const center=async id=>{const r=await p.locator(id).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2,id:1}};
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const up={x:box.x+box.width*.5,y:box.y+box.height*.13,id:0};
  const right={x:box.x+box.width*.88,y:box.y+box.height*.5,id:0};
  await touch('touchStart',right);
  await wait(()=>test.s.pos.heading>1.03);
  await touch('touchEnd');
  await touch('touchStart',up,await center('#sink'));
  await wait(()=>test.s.pos.z>2&&test.s.pos.y<4.55);
  await touch('touchEnd');
  await stopped();
  await touch('touchStart',await center('#rise'));
  await wait(()=>test.s.pos.y>7.4);
  await touch('touchEnd');
  await p.keyboard.down('w');await wait(()=>test.s.pos.z>15);await p.keyboard.up('w');
  await stopped();
  await p.keyboard.down('Shift');await wait(()=>test.s.pos.y<6.5);await p.keyboard.up('Shift');
  await p.keyboard.down('Space');await wait(()=>test.s.pos.y>7.2);await p.keyboard.up('Space');
  await stopped();
  await p.reload();await wait(()=>window.test?.s.pos.z>15&&test.sea.sights.length);
  console.log('PASS phone rotation, simultaneous touch controls, full 3D swimming and reload');
  await p.evaluate(()=>{test.s.zone='A';test.sea.jump(0,5.09)});
  await p.keyboard.down('Shift');await wait(()=>test.s.pos.y<4.2);
  await p.waitForTimeout(550);await p.keyboard.up('Shift');
  assert.ok((await state()).pos.y>=3.8);
  await tap('dive');await wait(()=>test.s.pos.diving);
  await p.keyboard.down('s');await p.waitForTimeout(520);await p.keyboard.up('s');await stopped();
  await p.keyboard.down('Shift');await p.waitForTimeout(650);await p.keyboard.up('Shift');
  await tap('dive');await wait(()=>!test.s.pos.diving);
  await p.evaluate(()=>test.sea.jump(0,1.66));
  assert.ok((await state()).pos.y>=3.8);
  console.log('PASS coral descent stop, diving, boarding and old positions below coral');
  await p.evaluate(()=>test.sea.jump(-6381,4,true,9642,1.23,true));
  await wait(()=>test.s.pos.cave&&test.sea.sights.length);
  await p.evaluate(()=>test.sea.jump(0,5.09));
  await wait(()=>test.sea.sights.length&&!test.s.pos.cave);
  await run('bag','take:pro','track');await wait(()=>test.s.sack.length===1&&!test.sea.busy);
  await run('bag','bag:Sack','takeFish:0','release:0','close');
  assert.equal((await state()).sack.length,0);
  console.log('PASS distant cave, Take rod, guided catch and release');
  await p.evaluate(()=>{test.s.money=500});
  await run('shop','buy:bottle','buy:fins','buy:sonar','close','bag','take:net');
  await wait(()=>test.s.pos.diving);
  await p.evaluate(()=>test.s.air=18);
  await run('bag','take:bottle');
  assert.equal((await state()).gear.bottle,0);
  assert.ok((await state()).air>54);
  await run('bag','take:sonar');await wait(()=>document.querySelector('#tip').innerText.includes('Treasure'));
  await run('bag','takePaint:0','bag','take:pro');
  await wait(()=>!test.s.pos.diving);
  assert.equal((await state()).paint,0);
  console.log('PASS gear actions for a net, spare air, sonar, paints and rod');
  // Supply the first 49 records in this isolated test save. The final
  // species, completion message, world switch and catch all use the live UI.
  await p.evaluate(async()=>{
   const {list}=await import('./catalog.js');
   test.s.seen=Object.fromEntries(list.filter(o=>o.id!=='queen').map(o=>[o.id,{weight:o.grams,site:o.zones[0],visits:1}]));
   test.s.zone='A';test.sea.jump(0,5.09);
  });
  await run('worlds');assert.ok(await p.locator('[data-go="world:2"]').isDisabled());await close();
  await touchSpecies('queen');await close();
  await wait(()=>document.querySelector('#heading')?.textContent==='you can go to world 2');
  const first=await state();
  assert.equal(Object.keys(first.seen).length,50);
  await tap('world:2');
  assert.equal((await state()).room,'Lounge');assert.equal((await state()).world,2);
  await tap('index');assert.equal(await p.locator('.entry').count(),270);await close();
  await run('visit:Lounge','invite:0','invite:1','crew','own:0','own:1','ride:1','close');
  assert.deepEqual((await state()).crew,[0,1]);assert.deepEqual((await state()).riding,[1]);
  await tap('launch');await wait(()=>test.sea.sights.some(f=>f.s.id==='beauty'));
  assert.deepEqual((await state()).ownSubs,[0,1]);
  await run('crew','swim:1');assert.deepEqual((await state()).swimming,[1]);
  await run('dive');assert.deepEqual((await state()).swimming,[0,1]);
  await run('dive');assert.deepEqual((await state()).swimming,[]);
  await p.evaluate(()=>test.sea.jump(0,5.09));await wait(()=>test.sea.sights.some(f=>f.s.id==='beauty'));
  await touchSpecies('beauty');await p.waitForFunction(()=>document.querySelector('.photo')?.naturalWidth>0);
  await tap('catch');await p.waitForSelector('#pull');
  for(let i=0;i<3;i++){
   await wait(()=>{
    const marker=document.querySelector('#needle').getBoundingClientRect();
    const band=document.querySelector('#sweet').getBoundingClientRect();
    return marker.left>band.left+10&&marker.right<band.right-10;
   });
   await p.keyboard.press('Space');
  }
  await wait(()=>test.s.sack[0]?.id==='beauty'&&!test.sea.busy);
  await p.reload();await wait(()=>window.test?.s.world===2&&test.sea.sights.length);
  assert.equal((await state()).sack[0].id,'beauty');
  await run('home','home','bbq');await wait(()=>test.home.atDock()&&!test.home.walking);
  await close();
  assert.equal(await p.locator('#use').textContent(),'Dock BBQ');
  await run('use','bbqInvite:2','cook:0,3');
  assert.deepEqual((await state()).guests,[0,1]);
  assert.equal((await state()).meal.recipe,3);assert.equal((await state()).sack.length,0);
  await p.reload();await wait(()=>window.test?.s.meal?.recipe===3);
  await p.waitForSelector('#serve:visible');await run('serve','eat','close');
  assert.deepEqual((await state()).bonds,[1,1]);
  await run('worlds','world:1');assert.equal((await state()).money,first.money);
  assert.equal((await state()).world,1);assert.deepEqual((await state()).gear,first.gear);
  await run('worlds','world:2');assert.equal((await state()).meals,1);
  await run('home','bbq');await wait(()=>document.querySelector('#heading')?.textContent==='Dock BBQ');
  assert.ok(await p.locator('[data-go=hunt]').isVisible());
  console.log('PASS locked world, 50th scan, Sapphire Reefs, reel, BBQ, friends, reload and world saves');
  assert.deepEqual(errors,[]);
 }catch(e){console.error(e);process.exitCode=1}finally{await browser.close()}
})();
