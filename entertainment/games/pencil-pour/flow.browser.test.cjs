// Run with the game served locally and Playwright installed (or PLAYWRIGHT_MODULE set).
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const assert=require("node:assert/strict"),path=require("node:path"),os=require("node:os");
const P=require("./physics").PourPhysics;
const base=process.env.POUR_URL||"http://127.0.0.1:8127/";
function sketch(plan){
 return plan.map(([a,b],line)=>{
  const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8);
  return Array.from({length:steps+1},(_,i)=>{
   const t=i/steps;
   return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+Math.sin(i*1.7+line)*Math.sin(Math.PI*t)*4];
  });
 });
}
async function draw(page,plan,touch){
 const canvas=page.locator("#game");await canvas.scrollIntoViewIfNeeded();
 const box=await canvas.boundingBox(),scale=Math.min(box.width/900,box.height/930);
 const point=([x,y])=>({x:box.x+(box.width-900*scale)/2+x*scale,y:box.y+(box.height-930*scale)/2+(y+60)*scale});
 const cdp=touch?await page.context().newCDPSession(page):null;
 try{
  for(const line of plan){
   const start=point(line[0]);
   if(cdp)await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[start]});
   else{await page.mouse.move(start.x,start.y);await page.mouse.down();}
   for(const p of line.slice(1)){
    const next=point(p);
    if(cdp)await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[next]});
    else await page.mouse.move(next.x,next.y);
   }
   if(cdp)await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   else await page.mouse.up();
  }
 }finally{await cdp?.detach();}
}
(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true}),errors=[];
 try{
  for(const touch of [false,true]){
   const context=await browser.newContext(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1400,height:1000}});
   await context.addInitScript(()=>{
    if(!localStorage.getItem("pencil-pour-save-v3"))localStorage.setItem("pencil-pour-save-v3",JSON.stringify({version:3,current:1,progress:{scores:{0:3}}}));
    localStorage.setItem("pencil-pour-music","off");localStorage.setItem("pencil-pour-water-sound","off");
   });
   const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));
   await page.goto(base);await page.waitForSelector('canvas[data-ready="true"]');
   await page.evaluate(()=>{
    const create=PourPhysics.create;
    PourPhysics.create=(...args)=>window.flowSmokeSim=create(...args);
   });
   assert.equal(await page.locator("#game").getAttribute("data-level"),"2");
   const level=P.getLevel(1),reference=P.referencePlan(level);
   await draw(page,sketch(reference),touch);
   const pour=page.locator(touch?"#focusPour":"#pour");
   if(touch)await pour.tap();else await pour.click();
   await page.waitForFunction(()=>window.flowSmokeSim?.filled>0);
   await page.screenshot({path:path.join(os.tmpdir(),"pencil-pour-level2-"+(touch?"touch":"mouse")+".png"),fullPage:true});
   await page.getByText("Flow mastered.",{exact:true}).waitFor({timeout:30000});
   const result=await page.evaluate(()=>({filled:flowSmokeSim.filled,lost:flowSmokeSim.lost,t:flowSmokeSim.t,bySource:[0,1].map(source=>flowSmokeSim.particles.filter(p=>p.source===source&&p.done).length)}));
   assert.ok(result.filled>=456,JSON.stringify(result));assert.equal(result.lost,0);
   assert.ok(result.bySource.every(count=>count>=228),"Both streams reach the mouth");
   console.log((touch?"Touch":"Mouse")+" level 2 freehand route: "+result.filled+"/480 delivered.");
   if(touch){
    await page.locator("#resultButton").tap();
    assert.equal(await page.locator("#game").getAttribute("data-level"),"3");
    await draw(page,P.referencePlan(P.getLevel(2)),true);await pour.tap();
    await page.getByText("Flow mastered.",{exact:true}).waitFor({timeout:20000});
    assert.equal(await page.locator("#collected").textContent(),"100");
   }else{
    await page.locator("#reset").click();
    await draw(page,[[[145,110],[145,190],[260,190],[260,110]],reference[1],reference[2]],false);
    await pour.click();await page.getByText("Refine your route.",{exact:true}).waitFor({timeout:15000});
    assert.equal(await page.locator("#collected").textContent(),"50");
    assert.match(await page.locator("#resultText").textContent(),/Water is trapped/);
    assert.equal(await page.locator("#app").getAttribute("data-phase"),"done");
    assert.ok(await page.evaluate(()=>flowSmokeSim.stalled&&flowSmokeSim.t<900));
    await page.locator("#resultButton").click();
    assert.match(await page.locator("#strokes").textContent(),/^3 of /,"Edit retains the drawn route");
    await page.locator("#reset").click();await draw(page,reference,false);await pour.click();
    await page.getByText("Flow mastered.",{exact:true}).waitFor({timeout:20000});
    assert.equal(await page.locator("#collected").textContent(),"100");
   }
   await context.close();
  }
  assert.deepEqual(errors,[]);
  console.log("Level 2 desktop/touch flow, stalled half-pour recovery, reset/retry and mobile level 3 passed without page errors.");
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
