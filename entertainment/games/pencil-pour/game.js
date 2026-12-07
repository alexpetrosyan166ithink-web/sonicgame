import { WorkshopView } from "./graphics2d.js?v=6";
import { JungleAudio } from "./audio.js?v=2";

const P=globalThis.PourPhysics,S=globalThis.PourShop,G=globalThis.PourProgress;
const $=id=>document.getElementById(id),canvas=$("game");
$("app").classList.toggle("touch-device",navigator.maxTouchPoints>0);
const audio=new JungleAudio($("musicToggle"),$("waterSound"));
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const oldScores=read("pencil-pour-stars",{});
const saved=read("pencil-pour-save-v3",null);
const progress=G.restore(saved?.progress,oldScores);
const legacyCleared=Object.keys(oldScores&&typeof oldScores==="object"?oldScores:{}).map(Number).filter(n=>Number.isSafeInteger(n)&&n>=0);
const shop=S.restore(saved?.shop??read("pencil-pour-shop",null),legacyCleared);
const legacyCurrent=read("pencil-pour-level",0);
let index=0,level,lines=[],active=null,used=0,phase="draw",sim=null,view;
let mapPage=0,time=0,last=performance.now(),acc=0,hudTime=0;
const dialogs=[$("levelDialog"),$("shopDialog"),$("helpDialog")];
const money=n=>"$"+n.toLocaleString("en-US");
const equipped=()=>S.skins.find(s=>s.id===shop.equipped)||S.skins[0];
const limit=()=>S.capacity(level.ink,shop);
let saveError=false;
function persist(){
 try{localStorage.setItem("pencil-pour-save-v3",JSON.stringify({version:3,current:index,progress,shop}));saveError=false;}
 catch{saveError=true;$("status").textContent="Your browser could not save progress. Keep this page open to keep playing.";}
}
function message(text){$("status").textContent=text;}
function update(){
 if(phase!=="pour"||dialogs.some(d=>d.open))audio.setFlow(0);
 const pct=Math.max(0,Math.round(100*(1-used/limit())));
 const recovered=sim?Math.floor(sim.filled/P.TOTAL*100):0;
 $("ink").style.width=pct+"%";$("inkLabel").textContent=pct+"% LEFT";
 $("water").style.width=Math.min(100,recovered)+"%";$("collected").textContent=recovered;
 $("fill").textContent=Math.round((sim?.filled||0)/P.TOTAL*500)+" / 500 ml";
 $("spill").textContent=Math.floor((sim?.lost||0)/P.TOTAL*100)+"% lost";
 $("strokes").textContent=lines.filter(l=>l.length>1).length+" of "+level.strokes+" strokes used";
 $("undo").disabled=phase!=="draw"||!lines.length||!!active;
 $("pour").disabled=phase!=="draw"||!lines.some(l=>l.length>1)||!!active;
 $("focusUndo").disabled=$("undo").disabled;$("focusPour").disabled=$("pour").disabled;
 $("reset").disabled=false;
 $("app").dataset.phase=phase;
 $("sceneState").textContent=phase==="pour"?(dialogs.some(d=>d.open)?"WATER PAUSED":"WATER FLOWING"):phase==="done"?(sim.filled/P.TOTAL*100>=level.target?"CHEETAH REFRESHED":"TRY ANOTHER ROUTE"):"PENCIL READY";
 canvas.dataset.phase=phase;
 canvas.dataset.level=String(index+1);
}
function load(next){
 if(!G.canPlay(progress,next)){message("Finish the current level to unlock that trail.");return false;}
 index=next;level=P.getLevel(index);lines=[];used=0;active=null;sim=null;phase="draw";acc=0;
 $("result").hidden=true;$("currentLevel").textContent=String(index+1).padStart(2,"0");
 $("chamber").textContent=String(index+1).padStart(3,"0");
 $("difficulty").textContent="LEVEL "+String(index+1).padStart(3,"0")+" / "+(level.tricky?"SPECIAL CHALLENGE":"EASY");
 $("levelName").textContent=level.name;$("brief").textContent=level.brief;$("goal").textContent="GOAL "+level.target+"%";
 view.setLevel(level);view.setSkin(equipped());view.setLines(lines);
 message(level.brief+" Use up to "+level.strokes+" strokes.");persist();update();return true;
}
function endStroke(){
 if(!active)return;
 if(active.line.length<2)lines.pop();
 else{
  // Remove nearly straight intermediate samples, keeping curved strokes intact.
  active.line.splice(0,active.line.length,...simplify(active.line,.9));
 }
 active=null;used=P.length(lines);view.setTip(null);view.setLines(lines);update();
}
function simplify(points,tolerance){
 if(points.length<3)return points.slice();
 const a=points[0],b=points.at(-1),dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;
 let max=0,cut=0;
 for(let i=1;i<points.length-1;i++){const p=points[i],t=len?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/len)):0;
 const distance=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(distance>max){max=distance;cut=i;}}
 if(max>tolerance)return [...simplify(points.slice(0,cut+1),tolerance).slice(0,-1),...simplify(points.slice(cut),tolerance)];
 // Simplification must never cut a corner through branches.
 return P.allowedSegment(level,a,b)?[a,b]:points.slice();
}
canvas.addEventListener("pointerdown",e=>{
 if(phase!=="draw"||active||dialogs.some(d=>d.open)||e.button!==0||!view)return;
 if(lines.length>=level.strokes){message("Stroke limit reached. Undo a stroke or reset your route.");return;}
 if(used>=limit()){message("Your pencil is out of ink. Undo, reset, or upgrade ink in the shop.");return;}
 const point=view.point(e.clientX,e.clientY);if(!P.allowedPoint(level,...point)){message("Start inside the clearing, away from the branches.");return;}
 e.preventDefault();canvas.setPointerCapture(e.pointerId);
 active={id:e.pointerId,line:[point]};lines.push(active.line);view.setTip(point);update();
});
canvas.addEventListener("pointermove",e=>{
 if(!active||active.id!==e.pointerId)return;
 const events=typeof e.getCoalescedEvents==="function"?e.getCoalescedEvents():[e];
 for(const event of events.length?events:[e]){
  const a=active.line.at(-1),b=view.point(event.clientX,event.clientY),d=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(d<2)continue;
  const available=Math.min(d,limit()-used);if(available<=0){message("No ink left. Release your pencil, then test or undo.");break;}
  const end=[a[0]+(b[0]-a[0])*available/d,a[1]+(b[1]-a[1])*available/d];
  if(!P.allowedSegment(level,a,end)){message("The branches block your pencil. Lift and start another stroke.");continue;}
  active.line.push(end);used+=available;view.setTip(end);view.setLines(lines);
 }
 update();
});
for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,e=>{if(active?.id===e.pointerId)endStroke();});
$("undo").onclick=()=>{if(phase!=="draw"||active)return;lines.pop();used=P.length(lines);view.setLines(lines);update();message("Last stroke removed. Refine your route.");};
$("reset").onclick=()=>load(index);
function editRoute(){
 sim=null;phase="draw";acc=0;$("result").hidden=true;view.setTip(null);update();message("Your route is saved. Undo a stroke or reset, then try again.");
}
function finish(){
 if(phase!=="pour"||!sim)return;
 phase="done";
 const won=sim.filled/P.TOTAL*100>=level.target;
 let stars=0,earned=0;
 if(won&&G.canPlay(progress,index)){
  stars=used/limit()<=.8?3:used/limit()<=.95?2:1;
  G.complete(progress,index,stars);earned=S.reward(shop,index);persist();renderShop();
 }
 $("resultStars").textContent=won?"★".repeat(stars):"";
 $("resultTitle").textContent=won?"Flow mastered.":"Refine your route.";
 const captured=Math.floor(sim.filled/P.TOTAL*100);
 $("resultText").textContent=won?captured+"% delivered to the cheetah. "+(earned?"+$20 earned. ":"")+"Level "+(index+2)+" is now unlocked.":captured+"% delivered to the cheetah. You need "+level.target+"%. "+(sim.stalled||sim.t>=level.timeLimit?"Water is trapped. Open a gap in closed pockets or slope your ramps toward the next opening.":"Catch the stream earlier or adjust the end of a ramp.");
 $("resultButton").textContent=won?"Next level →":"Edit route";
 $("resultButton").onclick=()=>won?load(index+1):editRoute();
 $("result").hidden=false;update();$("resultButton").focus({preventScroll:true});
 message(won?"Level complete. Open the level map to see your progress.":"Try again: your pencil route is kept for editing.");
}
$("pour").onclick=()=>{
 endStroke();if(phase!=="draw"||!lines.some(l=>l.length>1))return;
 if(lines.length>level.strokes||used>limit()+.1||lines.some(line=>line.slice(1).some((p,i)=>!P.allowedSegment(level,line[i],p))))return;
 sim=P.create(level,lines);phase="pour";acc=0;last=performance.now();message("Coconut water released. Guide it through every passage into the cheetah's mouth.");update();
};
function renderMap(){
 const start=mapPage*20,grid=$("levelGrid");grid.replaceChildren();
 $("progressSummary").textContent=progress.unlocked+" levels completed · Next challenge: level "+(progress.unlocked+1);
 $("playingLevel").textContent="Level "+(index+1)+" · "+level.name;
 $("resumeLevel").textContent=index===progress.unlocked?"Continue level "+(index+1):"Continue level "+(progress.unlocked+1);
 $("mapRange").textContent="Levels "+(start+1)+"–"+(start+20);
 $("mapPrevious").disabled=mapPage===0;
 for(let i=start;i<start+20;i++){
  const b=document.createElement("button"),locked=!G.canPlay(progress,i),completed=!!progress.scores[i];
  b.className="level-tile"+(locked?" locked":completed?" completed":"")+(i===index?" current":"")+((i+1)%20===0?" boss":"");
  b.disabled=locked;b.dataset.level=String(i+1);b.setAttribute("aria-label","Level "+(i+1)+(locked?" locked":i===index?" current":completed?" completed":" unlocked"));
  if(i===index)b.setAttribute("aria-current","step");
  const num=document.createElement("b");num.textContent=String(i+1).padStart(2,"0");
  const label=document.createElement("small");label.textContent=locked?"🔒 Locked":i===index?"● Playing":completed?"✓ Complete":"Next level";
  const stars=document.createElement("em");stars.textContent=completed?"★".repeat(progress.scores[i]):(i+1)%20===0?"Challenge":"";
  b.append(num,label,stars);b.onclick=()=>{if(load(i))$("levelDialog").close();};grid.append(b);
 }
}
function openMap(){endStroke();mapPage=Math.floor(index/20);renderMap();$("levelDialog").showModal();update();}
$("levelsOpen").onclick=openMap;$("menuFoot").onclick=openMap;$("resultLevels").onclick=openMap;
$("levelsClose").onclick=()=>$("levelDialog").close();
$("mapPrevious").onclick=()=>{mapPage=Math.max(0,mapPage-1);renderMap();};
$("mapNext").onclick=()=>{mapPage=Math.min(49999999,mapPage+1);renderMap();};
$("resumeLevel").onclick=()=>{if(index!==progress.unlocked)load(progress.unlocked);$("levelDialog").close();};
function renderShop(){
 $("balance").textContent=money(shop.money);$("shopBalance").textContent=money(shop.money);
 $("upgradeLevel").textContent="Ink level "+shop.ink+" / "+S.MAX_INK;
 $("buyInk").textContent=shop.ink===S.MAX_INK?"Maximum ink":"Upgrade · $100";
 $("buyInk").disabled=shop.ink===S.MAX_INK||shop.money<S.INK_PRICE;
 const all=shop.ink===S.MAX_INK&&shop.owned.length===S.skins.length;
 $("buyBundle").disabled=all||shop.money<S.BUNDLE_PRICE;$("buyBundle").textContent=all?"Bundle owned":"Bundle · $10,000";
 $("skinName").textContent=equipped().name;$("pencilSwatch").style.background=equipped().color;
 const list=$("skins");list.replaceChildren();
 for(const skin of S.skins){
  const card=document.createElement("article");card.className="skin-card"+(shop.equipped===skin.id?" selected":"");
  const preview=document.createElement("div");preview.className="pencil-preview"+(skin.id==="rainbow"?" rainbow":"");preview.style.setProperty("--skin",skin.color);if(skin.id==="67")preview.textContent="67";
  const name=document.createElement("strong");name.textContent=skin.name;
  const b=document.createElement("button"),owned=shop.owned.includes(skin.id),selected=shop.equipped===skin.id;
  b.textContent=selected?"Equipped":owned?"Equip":money(skin.price);b.disabled=selected||(!owned&&shop.money<skin.price);
  b.onclick=()=>{if(S.buySkin(shop,skin.id)){persist();view.setSkin(equipped());renderShop();$("shopMessage").textContent=skin.name+" equipped.";}};card.append(preview,name,b);list.append(card);
 }
}
$("shopOpen").onclick=()=>{endStroke();renderShop();$("shopMessage").textContent="";$("shopDialog").showModal();update();};
$("shopClose").onclick=()=>$("shopDialog").close();
$("buyInk").onclick=()=>{if(S.buyInk(shop)){persist();renderShop();update();$("shopMessage").textContent="Ink upgraded. Your stroke limit stays the same.";}};
$("buyBundle").onclick=()=>{if(S.buyBundle(shop)){persist();renderShop();update();$("shopMessage").textContent="All skins unlocked and ink upgraded to level 67.";}};
$("helpOpen").onclick=()=>{endStroke();$("helpDialog").showModal();update();};
$("helpClose").onclick=()=>$("helpDialog").close();$("helpStart").onclick=()=>$("helpDialog").close();
for(const dialog of dialogs)dialog.addEventListener("close",()=>{last=performance.now();acc=0;update();});
$("focus").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $("playfield").requestFullscreen();}catch{message("Fullscreen is unavailable in this browser. Rotate your device for more drawing space.");}};
for(const [id,action] of [["focusUndo","undo"],["focusReset","reset"],["focusPour","pour"]]){
 const button=$(id);let press=null,lastTouch=-Infinity;
 button.addEventListener("pointerdown",e=>{press=e.pointerType==="touch"&&e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;});
 button.addEventListener("pointercancel",()=>{press=null;});
 button.addEventListener("pointerup",e=>{
  const start=press;press=null;
  if(!start||start.id!==e.pointerId||button.disabled||Math.hypot(e.clientX-start.x,e.clientY-start.y)>14)return;
  const rect=button.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)return;
  // A fast canvas gesture can suppress the browser's next synthesized click.
  // Act on the tap itself and ignore its follow-up click to avoid double undo.
  e.preventDefault();lastTouch=performance.now();$(action).click();
 });
 button.onclick=e=>{if(e.detail&&performance.now()-lastTouch<600)return;$(action).click();};
}
document.addEventListener("fullscreenchange",()=>{$("focus").textContent=document.fullscreenElement?"⛶ Exit focus":"⛶ Focus";});
document.addEventListener("keydown",e=>{
 if(dialogs.some(d=>d.open)||/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName))return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();$("undo").click();}
 if(!e.ctrlKey&&!e.metaKey&&e.key.toLowerCase()==="r")$("reset").click();
});
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if(!document.hidden){
  if(!dialogs.some(d=>d.open)){
   time+=dt;
   if(phase==="pour"){
    acc+=dt;
    while(acc>=1/60&&phase==="pour"){P.step(sim);acc-=1/60;
     if(sim.done||sim.lost>P.TOTAL-Math.ceil(P.TOTAL*level.target/100))finish();
    }
   }
  }
  if(now-hudTime>80){
   update();hudTime=now;
   const flowing=phase==="pour"&&!dialogs.some(d=>d.open);
   audio.setFlow(flowing?(sim.spawned<P.TOTAL?1:sim.particles.some(p=>!p.done&&Math.hypot(p.vx,p.vy)>.65)?.22:0):0);
  }
  view.render(sim,time);
 }
 requestAnimationFrame(frame);
}
try{
 view=new WorkshopView(canvas);
 await view.ready;
 const initial=Number.isSafeInteger(saved?.current)?saved.current:Number(legacyCurrent);
 load(G.canPlay(progress,initial)?initial:progress.unlocked);
 renderShop();$("loading").hidden=true;canvas.dataset.ready="true";
 requestAnimationFrame(frame);
}catch(error){
 console.error(error);$("loading").hidden=false;$("loading").querySelector("h2").textContent="The jungle could not load";$("loading").querySelector("p").textContent="Please reload the page in a current browser.";
}
