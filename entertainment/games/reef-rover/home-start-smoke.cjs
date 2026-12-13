const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.REEF_URL||'http://127.0.0.1:8203/entertainment/games/reef-rover/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
 p.setDefaultTimeout(60000);const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/game.js',async route=>{
  const r=await route.fetch();await route.fulfill({contentType:'text/javascript',body:await r.text()+'\nwindow.test={s,R,save};'});
 });
 try{
  await p.goto(base);await p.waitForFunction(()=>window.test);
  for(const world of [1,2]){
   const fixture=await p.evaluate(async world=>{
    const {newGame,day}=await import('./progress.js'),{list}=await import('./catalog.js');
    const done=newGame();done.seen=Object.fromEntries(list.map(f=>[f.id,{weight:100,visits:1}]));
    const s=newGame(world);
    Object.assign(s,{home:false,floor:1,room:'Library',money:700+world,gems:38,days:14,food:{apple:2},sack:[{id:'queen',weight:142}],
     seen:{queen:{weight:142,visits:2}},daily:{date:day(),counts:{fish:17},claimed:[],kinds:[]},trip:world===1?test.R.startTrip():null});
    if(s.trip){s.trip.mode='drive';s.trip.d=60;s.trip.car={x:2,z:-60,yaw:0};}
    s.pos.diving=true;s.gear={masterRod:1,tank:1,bottle:3};
    const storage={'reef-rover-v1':JSON.stringify(world===1?s:done),'reef-rover-v1-active':String(world)};
    if(world===2)storage['reef-rover-v1-sapphire']=JSON.stringify(s);
    return {storage,expected:{money:s.money,gems:s.gems,days:s.days,sack:s.sack,gear:s.gear,food:s.food,seen:s.seen,daily:s.daily}};
   },world);
   await p.route('**/leave-game',route=>route.fulfill({contentType:'text/html',body:'<title>Left game</title>'}));
   await p.goto(base+'leave-game');
   await p.evaluate(values=>{for(const [key,value] of Object.entries(values))localStorage.setItem(key,value)},fixture.storage);
   await p.goto(base);await p.waitForFunction(()=>window.test);
   const actual=await p.evaluate(()=>({world:test.s.world,home:test.s.home,floor:test.s.floor,room:test.s.room,trip:test.s.trip,
    money:test.s.money,gems:test.s.gems,days:test.s.days,sack:test.s.sack,gear:test.s.gear,food:test.s.food,seen:test.s.seen,daily:test.s.daily}));
   assert.deepEqual(actual,{world,home:true,floor:0,room:'Lounge',trip:null,...fixture.expected});
   assert.equal(await p.locator('#pedal').isVisible(),false);
   assert.ok(await p.locator('#location').textContent().then(t=>t.includes('Lounge')));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS leaving and reopening both worlds starts in the lounge and preserves fish, food, money, diamonds, gear and days');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
