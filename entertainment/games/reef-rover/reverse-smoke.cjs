const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.REEF_URL||'http://127.0.0.1:8203/entertainment/games/reef-rover/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(60000);
 await p.route('**/game.js',async route=>{
  const r=await route.fetch();
  await route.fulfill({contentType:'text/javascript',body:await r.text()+'\nwindow.test={s,R,save,carKeys,keys,get scene(){return scene()}};'});
 });
 try{
  await p.goto(base);await p.waitForFunction(()=>window.test);
  const fixture=hours=>p.evaluate(async hours=>{
   const {ensureCar}=await import('./vehicle.js');
   test.s.hours=hours;test.s.crew=[0,1];test.s.riding=[0,1];
   const t=test.s.trip=test.R.startTrip();
   Object.assign(t,{mode:'drive',street:'harbor',d:250,lane:1.65,dir:1,parkYaw:null,car:null,speed:0,grace:1000});
   ensureCar(t);test.scene.tick(0);window.startCar={...t.car};
  },hours);
  for(const hours of [8,19]){
   await fixture(hours);await p.waitForSelector('#reverse:visible');
   const cdp=await p.context().newCDPSession(p);
   const boxes=await Promise.all(['#pedal','#reverse'].map(id=>p.locator(id).boundingBox()));
   const points=boxes.map((b,i)=>({id:i+1,x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)}));
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   await p.waitForFunction(()=>test.s.trip.speed< -2);
   await p.waitForFunction(()=>Math.hypot(test.s.trip.car.x-startCar.x,test.s.trip.car.z-startCar.z)>.7);
   const backwards=await p.evaluate(()=>(test.s.trip.car.x-startCar.x)*Math.sin(startCar.yaw)+(test.s.trip.car.z-startCar.z)*Math.cos(startCar.yaw));
   assert.ok(backwards>.5,'Touch Reverse wins over Drive at '+hours);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await p.waitForFunction(()=>test.s.trip.speed===0&&test.carKeys.size===0);
   await cdp.detach();
  }
  await fixture(19);
  await p.keyboard.down('w');await p.keyboard.down('s');
  await p.waitForFunction(()=>test.s.trip.speed< -2);
  await p.keyboard.up('w');await p.keyboard.up('s');
  await p.waitForFunction(()=>test.s.trip.speed===0);
  assert.deepEqual(errors,[]);
  console.log('PASS touch Reverse while Drive is held, daylight, sunset, keyboard reverse priority and stopping on release');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
