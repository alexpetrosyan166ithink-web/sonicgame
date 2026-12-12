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
  p.setDefaultTimeout(16000);
  p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
  // Inspect real scene coordinates and accelerate edge cases without test hooks in the shipped game.
  await p.route('**/game.js',async route=>{
   const r=await route.fetch();
   await route.fulfill({contentType:'text/javascript',body:await r.text()+'\nwindow.test={s,sea,home,save,scan,soundFiles,get aim(){return aim}};'});
  });
  await p.addInitScript(()=>{
   window.audioLog=[];document.addEventListener('play',e=>window.audioLog.push(e.target.src),true);
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){window.audioLog.push(this.src);return play.call(this)};
  });
  const wait=fn=>p.waitForFunction(fn);
  const state=()=>p.evaluate(()=>window.test.s);
  const tap=async key=>{
   const el=p.locator('button[data-go="'+key+'"]:visible').first();
   await el.scrollIntoViewIfNeeded();await el.tap({force:true});
  };
  const close=()=>tap('close');
  const run=async (...keys)=>{for(const k of keys)await tap(k)};
  await p.goto(base);await wait(()=>!!window.test);
  assert.equal((await state()).room,'Lounge');
  await run('visit:Stairs up','visit:Bedroom','sleep','visit:Stairs down','launch');
  await wait(()=>!test.s.home&&test.aim);
  assert.equal((await state()).zone,'A');
  await tap('scan');assert.match(await p.locator('#heading').textContent(),/Queen Angelfish/);
  await p.waitForFunction(()=>document.querySelector('.photo')?.naturalWidth>0);
  assert.equal((await state()).money,26);
  await run('close','scan','close','index','record:queen','close');
  assert.equal((await state()).money,26);assert.equal(await p.evaluate(()=>audioLog.length),0);
  console.log('PASS first dive, both floors, photo, rewards, duplicate checks');
  await tap('dive');await wait(()=>test.s.pos.diving&&test.s.air<60);
  assert.ok(await p.evaluate(()=>audioLog.some(u=>u.endsWith('dive.mp3'))));
  await p.evaluate(()=>{test.s.pos.x=3;test.s.pos.y=5.2});
  await wait(()=>test.sea.sights.some(x=>x.s.id==='queen'));
  const touchSpecies=async id=>{
   let [x,y]=await p.evaluate(id=>{let f=test.sea.sights.find(v=>v.s.id===id);return [f.cx,f.cy]},id);
   await p.touchscreen.tap(x,y);await p.waitForSelector('.photo',{timeout:4500});
  };
  await touchSpecies('queen');assert.ok(await p.evaluate(()=>audioLog.some(u=>u.endsWith('fish.mp3'))));
  await tap('toy');await wait(()=>test.sea.busy);await wait(()=>!test.sea.busy);await tap('dive');
  await p.evaluate(()=>{test.s.pos.x=0;test.s.pos.y=5.1;test.sea.jump(0,5.1)});
  await wait(()=>test.sea.sights.some(f=>f.s.id==='elk'));
  await touchSpecies('elk');await close();assert.ok((await state()).seen.elk);
  console.log('PASS oxygen, proximity sound, toy, coral scan');
  // Put the diver within range of a real moving snapper.
  async function catchOne(){
   await p.evaluate(()=>{test.sea.jump(-3,6.92)});
   await wait(()=>test.sea.sights.some(f=>f.s.id==='yellow'&&f.cx>60&&f.cx<880));
   await touchSpecies('yellow');await tap('catch');await wait(()=>!test.sea.busy&&test.s.sack.length===1);
  }
  await catchOne();await run('home','visit:Aquarium','keep:0','close','launch');
  assert.ok((await state()).tankFish.yellow);
  await catchOne();await run('home','visit:Kitchen','recipe:0','cook:0,1','goDining','eat','close');
  assert.equal((await state()).meals,1);
  console.log('PASS catching, sack, aquarium, cooking and dinner');
  await run('launch','oceans','warp:cave');
  await wait(()=>test.sea.landmark?.type==='cave');await tap('place');
  await wait(()=>test.s.pos.cave);await p.evaluate(()=>test.s.pos.x=-18);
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
  await run('bag:Toys','equip:ball','close');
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
  await run('home','oceans','travel:A');assert.equal((await state()).home,true);
  await run('close','launch','sleep');assert.ok((await state()).hours<8);
  await tap('launch');await wait(()=>!test.s.home);
  await p.reload();await wait(()=>window.test&&test.aim);
  const restored=await state();assert.equal(restored.zone,'R');assert.equal(restored.paint,1);assert.equal(restored.toy,'ball');assert.equal(restored.meals,1);
  assert.ok(restored.tankFish.yellow&&restored.gear.pro&&restored.seen.queen);
  console.log('PASS five sites, oxygen respawn, night lock, sleep and reload');
  await p.setViewportSize({width:390,height:844});await p.waitForSelector('#rotate:visible');
  await p.setViewportSize({width:844,height:390});await p.waitForSelector('#rotate',{state:'hidden'});
  let box=await p.locator('#pad').boundingBox();
  const cdp=await p.context().newCDPSession(p);
  const start=restored.pos.x;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width*.83,y:box.y+box.height/2}]});
  await p.waitForFunction(x=>test.s.pos.x>x+.4,start);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  console.log('PASS phone rotation and touch steering');
  assert.deepEqual(errors,[]);
 }catch(e){console.error(e);process.exitCode=1}finally{await browser.close()}
})();
