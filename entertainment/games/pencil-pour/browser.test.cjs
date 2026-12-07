// Run with Playwright installed, or set PLAYWRIGHT_MODULE to an existing install.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert=require("node:assert/strict"),path=require("node:path"),os=require("node:os");
const base=process.env.POUR_URL||"http://127.0.0.1:8127/";
const shot=name=>path.join(os.tmpdir(),"pencil-pour-"+name+".png");
(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1400,height:1000}});
  await context.addInitScript(()=>{
   // Observe real output, not just the toggle label: the first two gains are
   // the music and pouring buses. Analysers add no audible output of their own.
   window.audioMeters=[];window.audioContexts=[];
   const Audio=window.AudioContext;
   window.AudioContext=class extends Audio{
    constructor(...args){super(...args);window.audioContexts.push(this);}
    createGain(){const gain=super.createGain();if(window.audioMeters.length<2){const meter=this.createAnalyser();meter.fftSize=2048;gain.connect(meter);window.audioMeters.push(meter);}return gain;}
   };
   window.soundEnergy=i=>{const meter=window.audioMeters[i];if(!meter)return 0;const data=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(data);return data.reduce((sum,x)=>sum+x*x,0)/data.length;};
  });
  const page=await context.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
  await page.goto(base);await page.waitForSelector('canvas[data-ready="true"]');
  assert.equal(await page.locator("#game").getAttribute("data-level"),"1");
  assert.equal(await page.locator("#game").getAttribute("data-art-ready"),"true");
  assert.match(await page.locator("#game").getAttribute("aria-label"),/cheetah/);
  assert.equal(await page.locator("#shopOpen").isVisible(),true);
  assert.equal(await page.locator("#jump").count(),0);
  assert.equal(await page.locator("#perspective").count(),0);
  assert.equal(await page.locator("#musicToggle").getAttribute("data-state"),"waiting");
  assert.equal(await page.evaluate(()=>audioContexts.length),0,"No sound before interaction");
  await page.screenshot({path:shot("jungle-desktop"),fullPage:true});
  await page.locator("#levelsOpen").click();
  await page.waitForFunction(()=>document.getElementById("musicToggle").dataset.state==="playing"&&soundEnergy(0)>1e-6);
  assert.equal(await page.locator('.level-tile[data-level="2"]').isDisabled(),true);
  await page.locator('.level-tile[data-level="2"]').evaluate(b=>{b.disabled=false;b.click();});
  assert.equal(await page.locator("#game").getAttribute("data-level"),"1");
  await page.screenshot({path:shot("level-map")});
  await page.locator("#levelsClose").click();
  await page.locator("#musicToggle").click();await page.waitForTimeout(350);
  assert.equal(await page.locator("#musicToggle").getAttribute("aria-pressed"),"false");
  assert.ok(await page.evaluate(()=>soundEnergy(0)<1e-8),"Music mute silences the audio bus");
  await page.locator("#musicToggle").click();
  async function draw(plan){
   const box=await page.locator("#game").boundingBox(),scale=Math.min(box.width/900,box.height/930);
   const pos=([x,y])=>[box.x+(box.width-900*scale)/2+x*scale,box.y+(box.height-930*scale)/2+(y+60)*scale];
   for(const line of plan){await page.mouse.move(...pos(line[0]));await page.mouse.down();for(const p of line.slice(1))await page.mouse.move(...pos(p),{steps:18});await page.mouse.up();}
  }
  const {plan,maxStrokes,branch}=await page.evaluate(()=>{
   const l=PourPhysics.getLevel(0),r=l.rocks[0];return {plan:PourPhysics.referencePlan(l),maxStrokes:l.strokes,branch:[r[0]+r[2]/2,r[1]+r[3]/2]};
  });
  assert.match(await page.locator("#difficulty").textContent(),/EASY/);
  assert.equal(await page.locator("#goal").textContent(),"GOAL 55%");
  await draw([[branch,[branch[0]+20,branch[1]]]]);
  assert.equal(await page.locator("#strokes").textContent(),"0 of "+maxStrokes+" strokes used","Cannot begin inside a branch");
  await draw([[[70,800],[130,830]]]);
  assert.equal(await page.locator("#strokes").textContent(),"1 of "+maxStrokes+" strokes used","Can begin anywhere in open space");
  await page.locator("#undo").click();
  await page.locator("#focus").click();
  await page.waitForFunction(()=>!!document.fullscreenElement);
  const focusTools=await page.locator(".focus-controls").boundingBox(),focusCanvas=await page.locator("#game").boundingBox();
  assert.ok(focusTools.y+focusTools.height<=focusCanvas.y+1,"Fullscreen tools sit above the canvas");
  await draw([plan[0]]);
  assert.equal(await page.locator("#focusPour").isEnabled(),true);
  await page.locator("#focusUndo").click();
  assert.equal(await page.locator("#strokes").textContent(),"0 of "+maxStrokes+" strokes used");
  await page.locator("#focus").click();
  await page.waitForFunction(()=>!document.fullscreenElement);
  await draw(plan);assert.equal(await page.locator("#strokes").textContent(),plan.length+" of "+maxStrokes+" strokes used");
  await page.locator("#pour").click();
  await page.waitForFunction(()=>document.getElementById("waterSound").dataset.state==="pouring"&&soundEnergy(1)>1e-6);
  assert.equal(await page.locator("#waterSound").getAttribute("data-sample"),"recording","Pouring uses the downloaded water recording");
  await page.waitForFunction(()=>document.getElementById("game").dataset.drinking==="true");
  await page.screenshot({path:shot("jungle-water"),fullPage:true});
  await page.locator("#levelsOpen").click();
  const waterBefore=await page.locator("#collected").textContent();await page.waitForTimeout(250);
  assert.equal(await page.locator("#collected").textContent(),waterBefore);
  await page.waitForFunction(()=>document.getElementById("waterSound").dataset.state==="quiet"&&soundEnergy(1)<1e-8,{},{timeout:3000});
  await page.locator("#levelsClose").click();
  await page.getByText("Flow mastered.",{exact:true}).waitFor({timeout:30000});
  assert.equal(await page.locator("#balance").textContent(),"$20");
  await page.locator("#resultLevels").click();
  assert.equal(await page.locator('.level-tile[data-level="2"]').isDisabled(),false);
  assert.equal(await page.locator('.level-tile[data-level="3"]').isDisabled(),true);
  await page.locator("#levelsClose").click();await page.locator("#resultButton").click();
  assert.equal(await page.locator("#game").getAttribute("data-level"),"2");
  await page.reload();await page.waitForSelector('canvas[data-ready="true"]');
  assert.equal(await page.locator("#game").getAttribute("data-level"),"2");
  await draw([[[100,100],[120,145]]]);await page.locator("#pour").click();
  await page.getByText("Refine your route.",{exact:true}).waitFor({timeout:10000});
  assert.equal(await page.locator("#balance").textContent(),"$20");
  await page.locator("#resultButton").click();assert.match(await page.locator("#strokes").textContent(),/^1 of /);
  await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem("pencil-pour-save-v3"));s.shop.money=12500;localStorage.setItem("pencil-pour-save-v3",JSON.stringify(s));});
  await page.reload();await page.waitForSelector('canvas[data-ready="true"]');
  await page.locator("#shopOpen").click();await page.getByRole("button",{name:"$2,067",exact:true}).click();
  assert.equal(await page.locator("#shopBalance").textContent(),"$10,433");
  await page.locator("#buyInk").click();await page.locator("#buyBundle").click();
  assert.equal(await page.locator("#upgradeLevel").textContent(),"Ink level 67 / 67");
  assert.equal(await page.locator("#shopBalance").textContent(),"$333");
  await page.locator("#shopClose").click();await page.reload();await page.waitForSelector('canvas[data-ready="true"]');
  assert.equal(await page.locator("#skinName").textContent(),"The 67 Pencil");assert.equal(await page.locator("#balance").textContent(),"$333");
  await page.locator("#levelsOpen").click();assert.equal(await page.locator('.level-tile[data-level="3"]').isDisabled(),true);await page.locator("#levelsClose").click();
  await page.locator("#musicToggle").click();await page.locator("#waterSound").click();await page.reload();await page.waitForSelector('canvas[data-ready="true"]');
  assert.equal(await page.locator("#musicToggle").getAttribute("aria-pressed"),"false");
  assert.equal(await page.locator("#waterSound").getAttribute("aria-pressed"),"false");
  await page.locator("#helpOpen").click();
  assert.equal(await page.evaluate(()=>audioContexts.length),0,"Muted preferences survive reload and interactions");
  await page.locator("#helpClose").click();await page.locator("#musicToggle").click();
  await page.waitForFunction(()=>soundEnergy(0)>1e-6);
  await page.evaluate(()=>{Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));});
  await page.waitForFunction(()=>audioContexts[0].state==="suspended");
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event("visibilitychange"));});
  await page.waitForFunction(()=>audioContexts[0].state==="running");
  const mobileContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const mobile=await mobileContext.newPage();mobile.on("pageerror",e=>errors.push(e.message));
  await mobile.goto(base);await mobile.waitForSelector('canvas[data-ready="true"]');
  assert.equal(await mobile.locator("#undo").isVisible(),false);
  for(const id of ["focusUndo","focusReset","focusPour"]){const b=await mobile.locator("#"+id).boundingBox(),c=await mobile.locator("#game").boundingBox();assert.ok(b.y+b.height<=c.y+1&&b.height>=44,"Mobile tools above drawing with usable touch targets");}
  const box=await mobile.locator("#game").boundingBox(),scale=Math.min(box.width/900,box.height/930);
  const cdp=await mobile.context().newCDPSession(mobile);
  const [a,b]=plan[0];const touch=(p)=>({x:box.x+(box.width-900*scale)/2+p[0]*scale,y:box.y+(box.height-930*scale)/2+(p[1]+60)*scale});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[touch(a)]});
  for(let k=1;k<=20;k++)await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[touch([a[0]+(b[0]-a[0])*k/20,a[1]+(b[1]-a[1])*k/20])]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  assert.equal(await mobile.locator("#strokes").textContent(),"1 of "+maxStrokes+" strokes used");
  await mobile.waitForFunction(()=>document.getElementById("musicToggle").dataset.state==="playing");
  await mobile.screenshot({path:shot("jungle-mobile"),fullPage:true});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[touch(a)]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[touch(b)]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  assert.equal(await mobile.locator("#strokes").textContent(),"2 of "+maxStrokes+" strokes used");
  await mobile.locator("#focusUndo").tap();await mobile.waitForTimeout(350);
  assert.equal(await mobile.locator("#strokes").textContent(),"1 of "+maxStrokes+" strokes used","A touch must undo exactly one stroke");
  await mobile.locator("#focusUndo").tap();await mobile.waitForFunction(()=>document.getElementById("strokes").textContent.startsWith("0 of "),null,{timeout:3000});
  assert.equal(await mobile.locator("#strokes").textContent(),"0 of "+maxStrokes+" strokes used");
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[touch(a)]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[touch(b)]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  assert.equal(await mobile.locator("#strokes").textContent(),"1 of "+maxStrokes+" strokes used");
  await mobile.locator("#focusReset").tap();await mobile.waitForFunction(()=>document.getElementById("strokes").textContent.startsWith("0 of "),null,{timeout:3000});
  assert.equal(await mobile.locator("#strokes").textContent(),"0 of "+maxStrokes+" strokes used");
  await mobile.locator("#shopOpen").click();
  assert.equal(await mobile.locator("#shopDialog").isVisible(),true);
  await mobile.screenshot({path:shot("jungle-shop-mobile"),fullPage:true});
  await mobile.locator("#shopClose").click();
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await mobile.locator("#levelsOpen").click();await mobile.screenshot({path:shot("menu-mobile")});
  assert.equal(await mobile.locator('.level-tile[data-level="2"]').isDisabled(),true);
  await mobile.locator("#levelsClose").click();
  for(const viewport of [{width:320,height:740},{width:844,height:390}]){
   await mobile.setViewportSize(viewport);
   await mobile.locator(".focus-controls").waitFor({state:"visible",timeout:3000});
   assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   const tools=await mobile.locator(".focus-controls").boundingBox(),canvas=await mobile.locator("#game").boundingBox();
   assert.ok(tools&&tools.y+tools.height<=canvas.y+1,"Touch tools stay above the canvas in portrait and landscape");
  }
  const animation=await page.evaluate(async()=>{
   const {WorkshopView}=await import("./graphics2d.js?v=6"),canvas=document.createElement("canvas");canvas.style="width:900px;height:930px";document.body.append(canvas);
   const view=new WorkshopView(canvas);await view.ready;const results=[];
   for(const x of [200,700]){
    const l=PourPhysics.getLevel(0);l.cup.x=x;view.setLevel(l);const sim={filled:0,particles:[]};
    view.render(sim,0);const idle=canvas.dataset.drinking;
    sim.filled=1;view.render(sim,1);view.render(sim,1.08);const first=canvas.toDataURL();
    view.render(sim,1.15);const second=canvas.toDataURL();view.render(sim,1.15);const paused=canvas.toDataURL();
    view.render(sim,1.8);results.push({idle,moves:first!==second,paused:second===paused,stopped:canvas.dataset.drinking});
   }
   view.dispose();canvas.remove();return results;
  });
  for(const a of animation)assert.deepEqual(a,{idle:"false",moves:true,paused:true,stopped:"false"});
  await page.emulateMedia({reducedMotion:"reduce"});
  assert.equal(await page.evaluate(async()=>{
   const {WorkshopView}=await import("./graphics2d.js?v=6"),canvas=document.createElement("canvas");canvas.style="width:900px;height:930px";document.body.append(canvas);
   const view=new WorkshopView(canvas);await view.ready;view.setLevel(PourPhysics.getLevel(0));const sim={filled:1,particles:[]};
   view.render(sim,1);view.render(sim,1.08);const still=canvas.toDataURL();view.render(sim,1.15);
   const equal=still===canvas.toDataURL();view.dispose();canvas.remove();return equal;
  }),true,"Reduced motion uses a still drinking pose");
  assert.deepEqual(errors,[]);
  console.log("Browser: easy levels, free starting positions, branch drawing exclusion, jungle artwork, mouse/touch drawing, winning, failure/edit, strict level locks, map, menu pause, persistence, shop and mobile layout passed.");
  console.log("Tongue animation, mirrored mouths, real audio output, music/pouring mute, saved preferences, background pause and top mobile/fullscreen controls passed.");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
