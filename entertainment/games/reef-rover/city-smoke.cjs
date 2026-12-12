// Run after serving the repository on port 8203. All saves belong to an isolated browser.
const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.REEF_URL||'http://127.0.0.1:8203/entertainment/games/reef-rover/';
(async()=>{
 const browser=await webkit.launch();
 const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
 p.setDefaultTimeout(65000);
 await p.route('**/game.js',async route=>{
  const r=await route.fetch();
  await route.fulfill({contentType:'text/javascript',body:await r.text()+'\nwindow.test={s,R};'});
 });
 const go=async k=>p.locator('button[data-go="'+k+'"]:visible').first().tap();
 const run=async(...seq)=>{for(const k of seq)await go(k)};
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('reef-rover-v1')));
 const drive=async()=>{
  await p.evaluate(async()=>{
   const {finishDrive}=await import('./drive-test-helper.mjs');
   test.s.trip.nearby=[];
   if(!finishDrive(test.s.trip,test.s.hours))throw Error('Could not steer to the destination');
  });
  await p.waitForSelector('#pedal',{state:'hidden'});
  await p.waitForFunction(()=>!document.querySelector('#roadAction').disabled);
 };
 try{
  await p.addInitScript(()=>{
   const key='reef-rover-v1';
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
    zone:'A',gear:{rod:1,air:1,bottle:0},money:500,hours:8,room:'Lounge',floor:0,
    pos:{x:0,y:5.09,z:.75,heading:0},tankFish:{yellow:160,queen:230,reef:550}
   }));
  });
  await p.goto(base);await p.waitForSelector('[data-ready]');
  await run('visit:Aquarium','tankView');
  await p.waitForSelector('.tankView');
  assert.match(await p.locator('#use').textContent(),/Back to room/);
  await go('use');await p.waitForSelector('.tankView',{state:'hidden'});
  await go('launch');await p.waitForSelector('#roadAction:visible');
  await run('cityGPS','preview:fresh','navigate','car');
  await p.waitForSelector('#pedal:visible');await drive();
  await go('shopDoor');await p.waitForSelector('[data-go=browse]:visible');
  await run('browse','grocery:apple','grocery:baguette','grocery:garlic','grocery:butter');
  await p.reload();await p.waitForSelector('[data-ready]');
  assert.equal((await read()).food.butter,1);
  await run('exitShop','cityGPS','preview:house','navigate','car');
  await p.getByRole('button',{name:/Sit in car/}).first().tap();
  await p.waitForSelector('#pedal:visible');await drive();
  await p.locator('[data-go=enter]:visible').first().tap();
  await p.waitForFunction(()=>document.querySelector('#location').textContent.includes('Lounge')&&!document.querySelector('#use').hidden);
  await run('visit:Kitchen','makeDish:17','goDining','eat','close');
  const saved=await read();
  assert.equal(saved.meals,1);assert.equal(saved.food.apple,1);assert.ok(!saved.food.butter);
  assert.deepEqual(errors,[]);
  console.log('PASS tablet aquarium view, connected parking, city map, grocery store, purchases, save, return walkway, cooking and shared meal');
 }catch(e){
  if(process.env.REEF_DEBUG)await p.screenshot({path:process.env.REEF_DEBUG}).catch(()=>{});
  throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
