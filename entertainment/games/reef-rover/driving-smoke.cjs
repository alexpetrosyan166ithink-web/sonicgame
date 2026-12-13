const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.REEF_URL||'http://127.0.0.1:8203/entertainment/games/reef-rover/';
const out=process.env.REEF_ARTIFACTS;
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
 p.setDefaultTimeout(60000);
 await p.route('**/game.js',async route=>{
  const r=await route.fetch();
  await route.fulfill({contentType:'text/javascript',body:await r.text()+'\nwindow.test={s,R,save,carKeys,get scene(){return scene()}};'});
 });
 await p.addInitScript(()=>{
  window.audioLog=[];
  const proto=(window.AudioContext||window.webkitAudioContext)?.prototype;
  if(proto){
   const create=proto.createOscillator;
   proto.createOscillator=function(){
    const o=create.call(this),start=o.start;
    o.start=function(...args){window.audioLog.push(o.frequency.value);return start.apply(this,args)};
    return o;
   };
  }
  if(!localStorage.getItem('reef-rover-v1'))localStorage.setItem('reef-rover-v1',JSON.stringify({
   zone:'A',gear:{rod:1,air:1,bottle:2},money:321,hours:8,room:'Lounge',floor:0,
   pos:{x:0,y:5.09,z:.75,heading:0},sack:[{id:'queen',weight:140}]
  }));
 });
 const shot=async name=>{if(out)await p.screenshot({path:out+'/'+name+'.png'})};
 const go=k=>p.locator('button[data-go="'+k+'"]:visible').first().tap();
 const state=()=>p.evaluate(()=>JSON.parse(JSON.stringify(test.s)));
 const fixture=async(road,d,yaw,lane=1.65)=>p.evaluate(async({road,d,yaw,lane})=>{
  const {ensureCar}=await import('./vehicle.js'),{byId}=await import('./city.js');
  const t=test.s.trip=test.R.startTrip();
  Object.assign(t,{mode:'drive',street:road,d,dir:1,lane,parkYaw:null,car:null,speed:4,nearby:[],grace:1000});
  ensureCar(t);t.car.yaw=yaw;test.R.setRoute(t,byId.marina);test.scene.tick(0);
 },{road,d,yaw,lane});
 try{
  await p.goto(base);await p.waitForFunction(()=>window.test&&document.querySelector('[data-ready]'));
  await shot('drive-house-road');
  await go('launch');await p.waitForSelector('#roadAction:visible');
  await go('car');await p.waitForSelector('#pedal:visible');
  await shot('drive-parking');
  const before=(await state()).trip.car;
  await p.keyboard.down('w');await p.waitForTimeout(500);await p.keyboard.up('w');
  assert.ok((await state()).trip.car.x>before.x+.1,'The car pulls out of its house parking bay');
  await fixture('coast',22,0);
  await p.keyboard.down('w');await p.keyboard.down('a');
  await p.waitForFunction(()=>Math.abs(test.s.trip.car?.yaw)>1.48);
  await p.keyboard.up('a');await p.keyboard.up('w');
  assert.equal((await state()).trip.street,'bay');
  await shot('drive-left-turn');
  const stopped=(await state()).trip.car;
  await p.waitForTimeout(350);
  assert.deepEqual((await state()).trip.car,stopped);
  await p.keyboard.down('s');await p.waitForTimeout(350);await p.keyboard.up('s');
  assert.notDeepEqual((await state()).trip.car,stopped,'Reverse works');
  await fixture('coast',22,0);
  const cdp=await p.context().newCDPSession(p);
  const boxes=await Promise.all(['#pedal','#turnRight'].map(id=>p.locator(id).boundingBox()));
  const points=boxes.map((b,i)=>({id:i+1,x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)}));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  await p.waitForFunction(()=>test.s.trip.car?.yaw< -1.48);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal((await state()).trip.street,'bay');
  await p.waitForFunction(()=>test.carKeys.size===0);
  await shot('drive-touch-right');
  await fixture('palm',50,Math.PI/2,-3.5);
  await p.keyboard.press('h');
  await p.waitForFunction(()=>audioLog.some(hz=>hz===349)&&audioLog.some(hz=>hz===440)&&audioLog.some(hz=>hz===880));
  assert.match(await p.locator('#proximity').textContent(),/Parking sensors.*[0-9].*m/);
  assert.ok((await state()).trip.sensor.warning);
  await go('sound');await p.evaluate(()=>audioLog.length=0);await p.waitForTimeout(1000);
  assert.deepEqual(await p.evaluate(()=>audioLog),[],'Muting silences both sensors and horn');
  await go('sound');await shot('drive-sensors');
  await p.evaluate(()=>{test.s.trip.police={reason:'Red light',age:0,stopped:0};test.s.trip.speed=0});
  await p.waitForFunction(()=>test.s.trip.mode==='custody');
  await shot('drive-arrest');
  assert.match(await p.locator('#custody').textContent(),/under arrest for red light/);
  await p.reload();await p.waitForFunction(()=>window.test&&document.querySelector('[data-ready]'));
  assert.equal((await state()).trip.mode,'custody');
  await p.waitForFunction(()=>test.s.trip.mode==='foot');
  let saved=await state();
  assert.equal(saved.arrests,1);assert.equal(saved.money,321);assert.equal(saved.gear.bottle,2);
  assert.deepEqual(saved.sack,[{id:'queen',weight:140}]);
  assert.equal(saved.trip.parked,'police');
  await go('cityGPS');
  assert.ok(await p.locator('[data-go="preview:courtyard"]').isVisible());
  await go('preview:courtyard');await shot('drive-new-map');await go('navigate');
  assert.match((await state()).trip.destination.name,/House Road Loop/);
  await fixture('coast',45,0);
  await shot('drive-traffic');
  await p.setViewportSize({width:844,height:390});
  await p.waitForTimeout(550);
  for(const id of ['pedal','turnLeft','turnRight','reverse','brake']){
   const b=await p.locator('#'+id).boundingBox();
   assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=844&&b.y+b.height<=390,id+' fits the landscape phone');
  }
  await shot('drive-phone');
  assert.deepEqual(errors,[]);
  console.log('PASS house road, parking exit, keyboard turns, idle stop, reverse, simultaneous touch controls, sensors, horn, mute, arrest, reload, release, preserved inventory and new GPS roads');
 }catch(e){
  await shot('drive-error');
  console.error(await p.evaluate(()=>window.test?{mode:test.s.trip?.mode,car:test.s.trip?.car,nearby:test.s.trip?.nearby}:null).catch(()=>null));
  throw e;
 }
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
