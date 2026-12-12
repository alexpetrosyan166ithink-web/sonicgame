import * as T from './vendor/three.module.min.js';
import {icon} from './icons.js';
import {species,region,paints,toys} from './catalog.js';
import * as P from './progress.js';
import {profiles,complete} from './worlds.js';
import {startReel} from './reel.js';
import {panels,btn,funds,money,gems,distance,recipes,weight} from './panels.js';
import {turnTo,peakAt,peakNames} from './ocean.js';
import {keyboard,labelHUD} from './shortcuts.js';
import {diving} from './dive.js';
import {house,activity} from './house.js';
import * as R from './road.js';
import {town,drawGps,roadActions} from './town.js';
import {barbecueView} from './barbecue.js';
import {produce,buyFood,useFood} from './groceries.js';
import {pilotName,conversation,afterDinner,invite,crewAction,companions,inviteToBBQ} from './friends.js';

const $=id=>document.getElementById(id),go=id=>document.querySelector('[data-go="'+id+'"]');
let storage;
try{storage=localStorage}catch{}
const saves=profiles(storage);
const hud=$('hud'),overlay=$('overlay'),canvas=$('sea'),pad=$('pad'),s=saves.s,p=s.pos;
const shortcuts=keyboard(hud,overlay);
labelHUD(hud);
let renderer;
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
}catch(e){
 $('load').querySelector('p').textContent='This game needs WebGL 2. Enable hardware acceleration or try a newer browser.';throw e;
}
const home=house(renderer,s,footstep),sea=diving(renderer,s),ui=panels(s,show);
let dockPlan=null,catchUntil=0,coast,bbq,pedal=false;
let chat;
function scene(){
 if(s.grilling)return bbq??=barbecueView(renderer,s);
 if(s.trip)return coast??=town(renderer,s,footstep);
 return s.home?home:sea;
}
let current=null,selected=null,aim=null,hover=null,hoverStart=0,guide=null,autoCatch=false,stamp='',labelStamp='',tipTimer;
let elapsed=0,lastSave=0,storageWarn=false,questReady=false,lastDay=-1,lastTime=0,prev=performance.now();
const keys=new Set(),depthTouches=new Map(),joy={x:0,y:0,id:null};
const soundFiles={fish:new Audio('art/fish.mp3'),dive:new Audio('art/dive.mp3'),step:new Audio('art/step.mp3')};
let audio;
function enableSound(){
 if(s.muted)return;
 try{
  const AudioCtor=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtor)return;
  audio??=new AudioCtor();
  if(audio.state==='suspended')audio.resume();
  return audio;
 }catch{}
}
function footstep(){
 if(s.muted)return;
 if(!audio){play('step');return}
 if(audio.state!=='running')return;
 const step=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
 step.type='triangle';
 step.frequency.setValueAtTime(184,now);
 step.frequency.exponentialRampToValueAtTime(66,now+.082);
 gain.gain.setValueAtTime(.001,now);
 gain.gain.exponentialRampToValueAtTime(.061,now+.006);
 gain.gain.exponentialRampToValueAtTime(.001,now+.104);
 step.connect(gain).connect(audio.destination);step.start(now);step.stop(now+.11);
}
function tone(notes){
 if(!enableSound())return;
 try{
  notes.forEach((freq,i)=>{
   const o=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime+i*.095;
   o.frequency.value=freq;gain.gain.setValueAtTime(.001,start);
   gain.gain.exponentialRampToValueAtTime(.084,start+.016);gain.gain.exponentialRampToValueAtTime(.001,start+.34);
   o.connect(gain).connect(audio.destination);o.start(start);o.stop(start+.36);
  });
 }catch{}
}
function nearby(f){return !s.home&&p.diving&&f&&!f.plant&&distance(s,f)<=3}
let speaking;
function play(key,f){
 if(s.muted||(key==='fish'&&!nearby(f)))return;
 if(key==='fish')speaking=f;
 let a=soundFiles[key];a.currentTime=0;a.volume=key==='fish'?1:.52;
 a.play().catch(()=>{});
}
function save(){
 try{saves.save()}
 catch{if(!storageWarn){toast('Storage is blocked. This session cannot be saved.',7);storageWarn=true}}
}
function put(el,text){if(el.textContent!==String(text))el.textContent=text}
function toast(html,seconds=2.7){
 clearTimeout(tipTimer);$('toast').innerHTML=html;$('toast').hidden=false;
 tipTimer=setTimeout(()=>$('toast').hidden=true,seconds*1000);
}
function resetPad(){
 keys.clear();depthTouches.clear();resetStick();pedal=false;$('pedal').classList.remove('held');
}
function resetStick(){
 joy.id=null;joy.x=joy.y=0;pad.lastElementChild.style.translate='';
}
function show(title,body,style='',wallet=false){
 resetPad();hover=null;current=title;$('toast').hidden=true;
 overlay.hidden=false;hud.hidden=true;
 overlay.innerHTML='<div class="panel '+style+'"><header><h2 id="heading">'+title+'</h2>'+(wallet?funds(s):'')+btn('close',icon('close'),'round glass')+'</header><div class="scroll">'+body+'</div></div>';
 overlay.querySelector('[data-go=close]').setAttribute('aria-label','Close');
 shortcuts.panel();
 save();
}
function close(){current=null;overlay.hidden=true;overlay.replaceChildren();hud.hidden=false;prev=performance.now();save();stamp=''}
function switchWorld(id){
 if(![1,2].includes(id)||id===s.world)return;
 save();
 if(!saves.change(id)){toast('Complete the World 1 index first.');return}
 resetPad();dockPlan=null;aim=selected=hover=guide=speaking=null;autoCatch=false;
 Object.values(soundFiles).forEach(a=>a.pause());
 labelStamp=stamp='';questReady=false;
 home.restore();
 if(!s.home)sea.populate();
 close();scene().tick(0,0,0);updateHud();status();save();
 tone([392,523,659,784]);
 toast(s.world===2?'World 2 · Sapphire Reefs':'World 1 · Reef Rover');
}
function sleepPanel(){
 show('Upstairs bedroom','<p>Sleep until 7 AM. The tank refills, and new treasure washes in each morning. Daily quests follow your real calendar.</p><div class="actions">'+btn('sleep',icon('sun')+' Sleep until morning','primary')+'</div>','narrow');
}
function help(){
 show('Reef Rover 3D','<div class="line"><b>Playing as '+s.playerName+'</b>'+btn('rename','Change name','mini')+'</div>'+
 '<p>Start in the lounge. Tap a room to visit, or steer with the joystick, WASD or arrows.</p>'+
 '<p>Walk through the aquarium to the left balcony for the stairs. Press E or tap Go upstairs. Tap a couch to sit. Walk to stand up.</p>'+
 '<p>Choose Go to car, then Sit in car. Hold Drive, W or the up arrow to follow your GPS to the marina. Steer with the stick or A and D. Release to stop. Use Turn around to change destinations.</p>'+
 '<p>Tap Groceries to add Coral Market to your route. Park and choose Buy groceries. Take a snack from Bag → Food.</p>'+
 '<p>Invite Nia and Kai from the lounge. In Crew, choose who will ride with you and who will pilot their own sub. At sea, each friend can get out and swim.</p>'+
 '<p>At the marina, walk to your marked sub and sit down to dive. Choose Marina after a dive. Walk to the red car, sit down and drive home. E uses the main action.</p>'+
 '<p>Use Take in the aquarium to put a fish back in your sack. Walk through the workshop to the dock on the right. Open Dock BBQ to invite friends and grill a fish.</p>'+
 '<p>In water, push the stick up or down to go forward or reverse. Steer left and right to turn. Hold Rise or Down to change depth.</p>'+
 '<p>Keyboard · W / S to move, A / D to turn, U or Space to rise and X or Shift to descend. Press the letter on a button to use it. For a two-letter label, type both letters in order.</p>'+
 '<p>Tap a fish or coral, or press E to scan. Each new sighting pays dollars. Use Q to leave or board your sub. Watch the air gauge!</p>'+
 '<p>Tap any fish and choose Catch. Open Bag → Sack to take a fish to the kitchen or aquarium. Buy better gear in the shop.</p>'+
 '<p>Choose the ocean name to travel. Visit wrecks and caves near the seabed. Return by 7 PM, then sleep upstairs.</p>'+
 '<p>Cruise straight out to the mountain, or pick the peak in Oceans &amp; seas. Tap Circle peak for a full turn. Steer to stop.</p>'+
 '<p>Fill all 50 entries in World 1 to unlock Sapphire Reefs. Tap the world number to switch worlds.</p>'+
 '<p class="muted">Progress saves on this browser. Day '+s.days+'</p><div class="actions">'+btn('close','Resume','primary')+btn('full','Fullscreen')+btn('sources','Credits')+'<a class="btn" href="../../">Alex Games</a></div>');
}
function sources(){
 show('Sources & credits','<p>Research-grade wildlife photos from <a href="https://www.inaturalist.org/" target="_blank" rel="noopener">iNaturalist</a>. See each index entry for its photographer, license and original observation.</p>'+
 '<p>Species references include <a href="https://www.fishbase.se/" target="_blank" rel="noopener">FishBase</a>, <a href="https://www.floridamuseum.ufl.edu/discover-fish/" target="_blank" rel="noopener">Florida Museum</a> and <a href="https://www.fisheries.noaa.gov/species/elkhorn-coral" target="_blank" rel="noopener">NOAA Fisheries</a>. Sapphire Reefs uses the <a target="_blank" rel="noopener" href="https://source.coop/cboettig/fishbase">FishBase team’s April 2025 data</a> (<a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a>) for size, depth and game estimates. Dive sites show selected habitats. Weights, lifespans and scale are approximate for gameplay.</p>'+
 '<p>Fish chatter mixes <a target="_blank" rel="noopener" href="https://www.fisheries.noaa.gov/national/science-data/sounds-ocean-fish-and-invertebrates">NOAA Atlantic cod calls</a> and <a target="_blank" rel="noopener" href="https://memesoundboards.org/sound/water-bubbles-sound-effect/">bubbles</a>. The dive mixes CC0 <a target="_blank" rel="noopener" href="https://freesound.org/s/9508/">splash</a> and <a target="_blank" rel="noopener" href="https://freesound.org/s/173439/">underwater</a> sounds.</p>'+
 '<p>Built with <a href="vendor/THREE-LICENSE.txt">Three.js</a> and <a href="vendor/Nunito-LICENSE.txt">Nunito</a>. Original 3D models and generated scenic artwork.</p>');
}
function arrive(room='Lounge'){
 if(!s.home||room==='Lounge'){
  p.diving=false;s.air=P.maxAir(s);
  Object.values(soundFiles).forEach(a=>a.pause());
 }
 s.trip=null;dockPlan=null;s.home=true;autoCatch=false;home.enter(room);home.tick(0,0,0);guide=aim=selected=hover=null;close();labelStamp='';
}
function travel(id,resume=false,boarded=false){
 if(s.hours>=19){toast('It’s nighttime. Sleep upstairs before diving.');return}
 if(!P.unlock(s,id)){toast('Scan more animals or claim quests to earn dollars.');return}
 if(s.home&&!boarded){launch({id,resume});return}
 const continuing=resume&&s.zone===id&&(p.cave||Math.hypot(p.x,p.z)>75);
 s.home=false;autoCatch=false;s.zone=id;aim=selected=hover=guide=null;s.air=P.maxAir(s);
 if(continuing)sea.jump(p.x,p.y,p.cave,p.z,p.heading,p.piloting);
 else sea.jump(0,5.09);
 close();tone([392,523,784]);
 if(!s.pilotHint){
  s.pilotHint=true;
  toast(matchMedia('(pointer:coarse)').matches?'Push up to cruise · Steer sideways to turn · Rise / Down for depth':'W / S to cruise · A / D to turn · Space / Shift for depth',4);
 }
}
function warp(where){
 if(s.home||s.hours>=19)return;
 if(where==='exit'){
  sea.jump(p.from??-17,p.fromY??3.37,false,p.fromZ,p.fromHeading,p.fromPiloting);toast('Back at the reef');
 }else if(where==='enter'){
  p.from=p.x;p.fromY=p.y;p.fromZ=p.z;p.fromHeading=p.heading;p.fromPiloting=p.piloting;p.entrance=sea.landmark.id;
  sea.jump(0,4.37,true);P.count(s,'cave');toast('Crystal cave · Explore in every direction');
 }else if(where==='peak'){
  const peak=peakAt(s);
  sea.jump(peak.x-9.6,5.54,false,peak.z,0,true);
  toast(peakNames[s.zone]+' · Choose Circle peak for a 360° view');
 }else if(where==='cave')sea.jump(-17,3,false,1.86);
 else sea.jump(11.25,3);
 autoCatch=false;guide=aim=selected=hover=null;close();
}
function usePlace(){
 let l=sea.landmark;
 if(sea.orbiting||!l&&sea.nearPeak){
  autoCatch=false;hover=guide=null;sea.circle();
 }else if(l?.type==='chest'){
  if(s.chests[l.id])return;
  const loot=P.treasure(s,l.id);
  toast('Treasure! + '+money(loot.money)+' &nbsp; + '+gems(loot.gems)+(loot.refill?' · +1 air refill':''));tone([523,659,784,1047]);
 }else if(l?.type==='wreck'){
  const id=s.zone+l.id;
  if(!s.wrecks[id]){const cash=s.world===2?84:28;s.wrecks[id]=true;s.money+=cash;toast('Captain’s log found! + '+money(cash));tone([523,784])}
  else toast('Wreck explored. Search the nearby sand for treasure.');
  P.count(s,'wreck');
 }else if(l?.type==='cave')warp('enter');
 else if(p.cave)warp('exit');
 save();
}
function scan(f,quick=false){
 if(s.home||sea.busy||!f||f.caught)return;
 selected=f;const reward=P.discover(s,f);
 if(f.plant||!nearby(f)){if(reward)tone([659,988])}else play('fish',f);
 if(quick){
  toast('<b>'+f.s.name+'</b> · '+weight(f.weight)+' · '+f.s.life+' yr · '+region(s.zone).name+(reward?' · + '+money(reward):''),3);
  save();
 }else ui.record(f.s,f,reward);
}
function dive(){
 if(s.home||sea.busy)return;
 autoCatch=false;sea.dive();s.air=P.maxAir(s);
 if(p.diving){play('dive');toast('Swimming · '+s.air+' s of air · '+s.gear.bottle+' spare refills')}
 else{soundFiles.fish.pause();soundFiles.dive.pause();toast('Aboard · Air refilled')}
 stamp='';save();
}
function interact(catching=false,reeled=false){
 let f=selected;
 if(!f||f.caught||s.home||sea.busy||f.plant)return;
 if(catching){
  if(s.sack.length>=P.capacity(s)){toast('Sack full. Cook or keep a fish at home.');return}
  const max=p.diving?3:P.reach(s);
  if(distance(s,f)>max){
   close();guide=f;autoCatch=true;catchUntil=elapsed+12;toast('Going closer · Steer to cancel',1.6);return;
  }
  if(s.world===2&&!reeled){
   guide=null;autoCatch=false;
   return startReel(s,f.s,show,tone,()=>interact(true,true));
  }
 }else if(!p.diving)dive();
 close();guide=null;autoCatch=false;
 sea.trigger(catching?'net':s.toy,f,()=>{
  if(catching){
   P.catchFish(s,f);toast(f.s.name+' in your sack · '+s.sack.length+' / '+P.capacity(s));
  }else{
   P.count(s,'play');if(f.s.kind==='Shark')P.count(s,'sharkPlay');
   if(nearby(f)){play('fish',f);toast(f.s.name+' · “That was fun! Let’s play again!”')}
  }
  tone([523,784]);aim=null;save();
 });
}
function stairs(then=''){
 close();resetPad();enableSound();dockPlan=null;
 home.walkStairs(then);
}
function visit(room,doIt=true){
 if(s.stairs)return;
 if(room==='Stairs up'||room==='Stairs down')return stairs();
 if(room==='Dock')return grill();
 if(!activity[room])return;
 if(home.onOtherFloor(room))return stairs('visit:'+room);
 arrive(room);if(doIt)useRoom();
}
function useRoom(){
 if(!s.home)return;
 switch(s.room){
 case 'Bedroom':return sleepPanel();
 case 'Nia’s room':case 'Kai’s room':{
  const nia=s.room==='Nia’s room',name=nia?'Nia':'Kai';
  if(s.hours<19)return dispatch(nia?'talk:0':'talk:1');
  return show(name+' is asleep','<p>Time to let '+name+' rest. You can chat together in the morning.</p>'+btn('visit:Bedroom','Go to my bedroom','primary'),'narrow');
 }
 case 'Kitchen':return ui.kitchen();
 case 'Dining room':return ui.friends('meal');
 case 'Lounge':return ui.friends();
 case 'Aquarium':return ui.aquarium();
 case 'Workshop':return ui.shop();
 case 'Library':return ui.index();
 case 'Music room':tone([392,494,587,784,659,587,494,392]);return toast('Playing a seaside tune');
 case 'Sunroom':return ui.oceans();
 case 'Landing':return ui.roomGuide();
 case 'Hall':case 'Upper hall':return ui.quests();
 case 'Stairs up':case 'Stairs down':return stairs();
 case 'Dock':return ui.bbq();
 }
}
function grill(){
 if(!s.home||s.trip)return;
 if(home.atDock())return ui.bbq();
 close();resetPad();enableSound();dockPlan={bbq:true};
 home.walkToDock();
}
function launch(plan=null){
 if(!s.home||s.trip)return;
 if(s.hours>=19)return visit('Bedroom');
 if(s.floor)return stairs({car:true,plan});
 street(false,plan);
}
function street(returning,plan=null){
 dockPlan=null;autoCatch=false;guide=aim=selected=hover=null;
 s.home=true;s.seated=false;p.diving=false;s.air=P.maxAir(s);s.swimming=[];
 Object.values(soundFiles).forEach(a=>a.pause());
 s.trip=R.startTrip(returning,plan);
 resetPad();close();scene().tick(0,0,0);updateHud();save();
}
function enterHouse(){
 const after=s.trip?.plan?.inside;
 if(s.hours>=19)s.crew=[];
 resetPad();arrive();
 if(after)dispatch(after);
}
function onRoad(name){
 const t=s.trip;
 if(t.mode==='board')return;
 if(name==='marketGPS'&&s.hours<19){
  R.shopStop(t);save();return;
 }
 if(name==='turnCar'&&t.mode==='drive'){
  if(s.hours<19){R.turnCar(t,s.hours);resetPad()}
  return;
 }
 if(t.mode!=='foot')return;
 if(name==='cancelWalk'){t.walk=null;return}
 if(name==='car'){
  if(!R.nearCar(t))R.walkTo(t,'car');
  else if(R.sitInCar(t,s.hours)){
   resetPad();tone([523,784]);
  }else toast('Diving opens in the morning.');
 }else if(name==='shopDoor'&&R.atMarket(t)&&s.hours<19){
  if(R.nearMarket(t))ui.market();else R.walkTo(t,'shopDoor');
 }else if(name==='enter'&&t.d===0){
  if(R.nearHouse(t))enterHouse();else R.walkTo(t,'house');
 }else if(name==='sub'&&R.atPier(t)){
  if(s.hours>=19)return toast('The marina is closed. Drive home to sleep.');
  if(!R.nearSub(t))R.walkTo(t,'sub');
  else{resetPad();t.walk=null;t.mode='board';t.timer=0}
 }
 save();
}
function setSail(){
 const {id=s.zone,resume=true,after}=s.trip.plan||{};
 s.trip=null;travel(id,resume,true);
 if(!s.home&&after)dispatch(after);
}
function tripTick(dt,mx,my){
 const event=scene().tick(dt,mx,pedal?1:my);
 if(!event)return;
 resetPad();
 if(event==='sail')setSail();
 else if(event==='shopDoor'&&R.nearMarket(s.trip)&&s.hours<19)ui.market();
 else if(event==='house'&&R.nearHouse(s.trip))enterHouse();
 else if(event==='house'||event==='marina'||event==='market'){
  tone([659,784]);save();
 }
}
function takeGear(id){
 if(id==='sack')return ui.bag('Sack');
 if(id==='bottle'){
  if(!s.gear.bottle)return;
  close();
  if(!p.diving||s.home||s.air>=P.maxAir(s))return toast('Spare ready · Refills automatically when you run out of air.');
  s.gear.bottle--;
  s.air=Math.min(P.maxAir(s),s.air+Math.round(P.maxAir(s)/2));
  return toast('Air refilled · '+Math.ceil(s.air)+' s left');
 }
 if(s.hours>=19)return toast('Sleep upstairs first. Your gear is ready for the morning.');
 if(s.home)return launch({after:'take:'+id});
 close();
 guide=null;autoCatch=false;
 if(P.paths[0].includes(id)){
  if(p.diving)dive();
  guide=sea.nearbyFish();toast(P.gear[id][0]+' ready · Tap Catch on a fish',1.9);
 }else if(id==='sonar')toast('Follow the treasure marker to the closest chest.');
 else{
  if(!p.diving)dive();
  if(id==='net')guide=sea.nearbyFish();
  toast(id==='net'?'Hand net ready · Tap Catch on a fish':id==='mask'?'Swimming · Tap Board to return':P.gear[id][0]+' in use',1.9);
 }
}
function dispatch(key){
 const [name,value]=key.split(':'),i=Number(value);
 if(s.stairs&&!['sound','pause','sources','full','close','rename','saveName'].includes(name))return;
 if(s.home&&!s.trip&&s.floor&&(name==='tank'||name==='prep'))return stairs(key);
 if(s.grilling){
  if((name==='serve'||name==='pack')&&s.grilling.time>=6){
   s.grilling=null;resetPad();arrive('Dock');
   if(name==='serve')ui.friends('meal');else toast('BBQ fish packed in your bag.');
   save();
  }
  return;
 }
 if(s.trip&&!['pause','sound','close','full','sources','grocery','rename','saveName'].includes(name))return onRoad(name);
 if(!s.home&&['tank','prep','goDining','goTank','goKitchen','friends','visit','bbq'].includes(name)){
  street(true,{inside:key});return;
 }
 if(sea.busy&&!s.home&&!['sound','pause','close','sources','full','rename','saveName'].includes(name))return;
 switch(name){
 case 'close':close();break;
 case 'pause':help();break;
 case 'rename':{
  show('Your name','<label>What should Nia and Kai call you?<input id="pilotName" maxlength="16" autocomplete="off" autocapitalize="words"></label><div class="actions">'+btn('saveName','Save name','primary')+'</div>','narrow');
  const field=$('pilotName');field.value=s.playerName;field.focus();field.select();break;
 }
 case 'saveName':
  s.playerName=pilotName($('pilotName').value);
  close();toast('Welcome, '+s.playerName+'!');break;
 case 'worlds':ui.worldMap(saves);break;
 case 'world':switchWorld(i);break;
 case 'bbq':grill();break;
 case 'sources':sources();break;
 case 'sound':
  s.muted=!s.muted;
  if(s.muted){
   Object.values(soundFiles).forEach(a=>a.pause());
  }else tone([523,784]);stamp='';break;
 case 'full':
  if(document.fullscreenElement)document.exitFullscreen?.();
  else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});
  else toast('Use your browser’s Add to Home Screen for more space.');break;
 case 'scan':if(aim)scan(aim);else toast('Look for a fish or coral');break;
 case 'record':if(s.seen[value])ui.record(species[value]);break;
 case 'hint':ui.hint(species[value]);break;
 case 'dive':dive();break;
 case 'play':
  selected=aim&&!aim.plant?aim:sea.sights.find(f=>!f.plant);
  if(selected){scan(selected,true);interact()}else toast('Move closer to a swimmer');break;
 case 'toy':interact();break;
 case 'catch':interact(true);break;
 case 'track':
  if(autoCatch){guide=null;autoCatch=false;break}
  if(guide){scan(guide,true);interact(true)}
  else if(p.cave)toast('Turn toward the marker and follow the depth arrow.');
  else toast('Turn toward the marker. Use Rise or Down to reach the chest.');
  break;
 case 'bag':ui.bag(value);break;
 case 'take':takeGear(value);break;
 case 'takePaint':if(s.paints.includes(i)){s.paint=i;close();toast(paints[i][0]+' paint applied')}break;
 case 'equip':{
  const toy=toys.find(([id])=>id===value);
  if(toy){s.toy=value;close();toast(toy[1]+' ready · Tap a fish and choose Play')}
  break;
 }
 case 'takeFish':if(s.sack[i])ui.takeFish(i);break;
 case 'tank':if(s.sack[i]){arrive('Aquarium');dispatch('keep:'+i)}break;
 case 'prep':if(s.sack[i]){if(s.meal)visit('Dining room');else{arrive('Kitchen');ui.recipe(i)}}break;
 case 'release':
  if(s.sack[i]){
   const [item]=s.sack.splice(i,1);
   ui.bag('Sack');toast(species[item.id].name+' returned to the ocean');
  }
  break;
 case 'index':ui.index(value);break;
 case 'shop':ui.shop();break;
 case 'goMarket':
  if(s.hours<19){
   if(s.home)launch({market:true});
   else street(true,{market:true});
  }
  break;
 case 'grocery':if(buyFood(s,value)){
  const y=overlay.querySelector('.scroll').scrollTop;
  ui.market();overlay.querySelector('.scroll').scrollTop=y;tone([523,784]);
 }break;
 case 'snack':if(s.food[value])ui.snack(value);break;
 case 'eatFood':case 'shareFood':
  if(useFood(s,value,name==='shareFood')){
   ui.bag('Food');tone([440,554,659]);toast(name==='shareFood'?'Nia and Kai enjoyed the snack!':produce[value][1]+' eaten.');
  }break;
 case 'paint':ui.shop(true);break;
 case 'buy':
  if(P.purchase(s,value)){tone([523,659,784]);toast(P.gear[value][0]+' added to your bag');ui.shop()}
  else toast('Earn more dollars by scanning wildlife.');break;
 case 'color':
  if(P.paint(s,i)){ui.shop(true);tone([523,784])}else toast('Find more diamonds in quests and treasure chests.');break;
 case 'quests':ui.quests();break;
 case 'claim':if(P.claim(s,value)){tone([659,784,1047]);ui.quests()}break;
 case 'home':if(s.home)ui.roomGuide();else street(true);break;
 case 'launch':launch();break;
 case 'oceans':ui.oceans();break;
 case 'travel':travel(value);break;
 case 'warp':warp(value);break;
 case 'exit':warp('exit');break;
 case 'place':usePlace();break;
 case 'visit':visit(value);break;
 case 'use':useRoom();break;
 case 'sit':if(s.home)home.seat();break;
 case 'goTank':visit('Aquarium');break;
 case 'goKitchen':visit('Kitchen');break;
 case 'goDining':if(s.room==='Dock'&&s.meal?.recipe===3)ui.friends('meal');else visit('Dining room');break;
 case 'keep':if(P.keep(s,i)){home.fill();ui.aquarium();tone([440,659]);toast('Added to your aquarium index!')}break;
 case 'fromTank':
  if(P.takeFromTank(s,value)){
   home.fill();ui.aquarium();tone([523,659]);toast(species[value].name+' moved to Bag → Sack');
  }
  break;
 case 'recipe':ui.recipe(i);break;
 case 'cook':{
  const [index,recipe]=value.split(',').map(Number);
  if(P.cook(s,index,recipe)){
   if(recipe===3){
    s.grilling={time:0};resetPad();close();scene().tick(0);updateHud();break;
   }
   tone([392,494,587]);show('Dinner is ready','<p>You cooked '+recipes[recipe].toLowerCase()+' with '+species[s.meal.fish].name+'.</p><div class="actions">'+btn('goDining','Serve to Nia & Kai','primary')+'</div>','narrow');
  }break;
 }
 case 'friends':visit('Lounge');break;
 case 'bbqInvite':{
  const reply=inviteToBBQ(s,i);
  if(current==='Dock BBQ')ui.bbq(reply);
  else ui.friends('chat',reply);
  break;
 }
 case 'invite':{
  const reply=invite(s,i);
  if(reply)ui.friends('chat',reply);
  break;
 }
 case 'crew':if(s.crew.length)ui.crew();break;
 case 'ride':case 'own':case 'swim':
  if(s.crew.includes(i)){
   crewAction(s,i,name);tone([440,659]);
   if(s.home)ui.crew();
   else{
    close();
    toast(companions[i].name+' · '+(s.swimming.includes(i)?'Swimming':s.ownSubs.includes(i)?'Piloting own sub':'Aboard your sub'));
   }
  }
  break;
 case 'talk':
  if(s.home&&s.hours<19&&(i===0||i===1)){
   chat=conversation(s,i);ui.dialogue(chat);
  }
  break;
 case 'reply':
  if(chat?.choices[i]){ui.dialogue(chat,i);chat=null;tone([523,659])}
  break;
 case 'eat':{
  const guest=s.meal?.recipe===3&&s.guests.length===1?companions[s.guests[0]]:null;
  if(P.eat(s)){
   const reply=guest?guest.name+' · “Thanks for inviting me to the BBQ!”':afterDinner(s);
   ui.friends('meal',reply);tone([392,494,587,784]);
  }
  break;
 }
 case 'sleep':
  if(s.home&&s.room==='Bedroom'){
   P.sleep(s);close();tone([523,659,784]);toast('Good morning! · Day '+s.days+' · Treasure restocked');
  }break;
 case 'hunt':
  if(s.hours>=19){visit('Bedroom');break}
  if(s.home)return launch({after:'hunt'});
  close();autoCatch=false;guide=sea.nearbyFish();toast('Tap Catch to bring this fish into your sack.',1.8);break;
 }
 save();
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button[data-go]');
 if(b)dispatch(b.dataset.go);else if(e.target===overlay)close();
});
function axis(e){
 const r=pad.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
 const radius=Math.hypot(x,y),gain=radius<=.075?0:Math.min(1,(radius-.075)/.225)/radius;
 // A small off-center thumb position must not turn a straight swim.
 joy.x=!s.home&&Math.abs(x)<.16*Math.abs(y)?0:x*gain;
 joy.y=!s.home&&Math.abs(y)<.16*Math.abs(x)?0:-y*gain;
 pad.lastElementChild.style.translate=joy.x*58+'% '+-joy.y*58+'%';
}
$('pedal').onpointerdown=e=>{
 if(s.trip?.mode!=='drive')return;
 e.currentTarget.setPointerCapture(e.pointerId);pedal=true;e.currentTarget.classList.add('held');
};
$('pedal').onpointerup=$('pedal').onpointercancel=$('pedal').onlostpointercapture=()=>{pedal=false;$('pedal').classList.remove('held')};
pad.onpointerdown=e=>{if(s.home)enableSound();joy.id=e.pointerId;pad.setPointerCapture(e.pointerId);axis(e)};
pad.onpointermove=e=>{if(e.pointerId===joy.id)axis(e)};
pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(e.pointerId===joy.id)resetStick()};
for(const [id,value] of [['rise',1],['sink',-1]]){
 const control=$(id);
 control.onpointerdown=e=>{
  control.setPointerCapture(e.pointerId);depthTouches.set(e.pointerId,value);
 };
 control.onpointerup=control.onpointercancel=control.onlostpointercapture=e=>depthTouches.delete(e.pointerId);
}
// Open on click so the same touch cannot also dismiss the newly opened card.
canvas.onclick=e=>{
 if(current||s.grilling||s.stairs||!s.home&&sea.busy)return;
 if(s.trip){
  if(s.trip.mode==='foot')onRoad(scene().pick(e.clientX,e.clientY));
  return;
 }
 if(s.home){
  const room=home.pick(e.clientX,e.clientY);
  if(room==='Nia'||room==='Kai')dispatch(room==='Nia'?'talk:0':'talk:1');
  else if(room==='bbq')grill();
  else if(room==='seat')dispatch('sit');
  else if(room)visit(room);
  return;
 }
 let f=sea.pick(e.clientX,e.clientY);
 if(f)scan(f);
 else if(aim&&Math.abs(aim.cx-e.clientX)<95&&Math.abs(aim.cy-e.clientY)<aim.h*.5+65)scan(aim);
};
canvas.onpointermove=e=>{
 if(e.pointerType!=='mouse'||s.home||current)return;
 let f=sea.pick(e.clientX,e.clientY);
 if(hover!==f){hoverStart=elapsed;hover=f}
 canvas.style.cursor=f?'pointer':'default';
};
canvas.onpointerleave=()=>hover=null;
addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch')document.documentElement.classList.remove('keyboard');
});
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
 document.documentElement.classList.add('keyboard');
 if(s.grilling&&e.key==='Escape')return;
 if(e.key==='Escape'){current?close():help();return}
 if(e.target.id==='pilotName'){
  if(e.key==='Enter'){e.preventDefault();dispatch('saveName')}
  return;
 }
 if(current&&e.key===' '&&$('pull')){e.preventDefault();if(!e.repeat)$('pull').click();return}
 let k=e.key.toLowerCase();
 if(e.repeat)return;
 if(current){
  if(/^[a-z]$/.test(k)){e.preventDefault();shortcuts.press(k)}
  return;
 }
 if(!s.home&&[' ','shift','u','x'].includes(k)){
  e.preventDefault();keys.add(k);return;
 }
 if(['arrowdown','arrowup','arrowleft','arrowright','a','d','w','s'].includes(k)){
  e.preventDefault();if(s.home&&!s.trip)enableSound();keys.add(k);return;
 }
 if(/^[a-z]$/.test(k)){
  e.preventDefault();
  if(!shortcuts.press(k)&&k==='f'&&!s.home&&!p.diving)dispatch('place');
 }
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function suspend(){
 resetPad();save();for(let a of Object.values(soundFiles))a.pause();prev=performance.now();
}
addEventListener('blur',suspend);addEventListener('pagehide',suspend);
document.addEventListener('visibilitychange',suspend);
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2300000/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);labelStamp='';
 if(current)scene().tick(0,0,0);
}
addEventListener('resize',resize);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();suspend()});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
function updateRoad(){
 const t=s.trip,driving=t.mode==='drive',pier=R.atPier(t),night=s.hours>=19;
 const [action,label,other,otherTitle]=roadActions(t,night);
 const market=R.atMarket(t);
 const id=[action,label,other,otherTitle,driving,t.dir,pier,t.walk?.goal,market,t.shopStop,night].join();
 const marker=$('waypoint');
 if(id!==labelStamp){
  labelStamp=id;
  const road=$('roadAction');
  road.dataset.go=action;put(road,label);road.disabled=action==='boarding';
  road.hidden=driving&&night;
  $('otherAction').hidden=!other;$('otherAction').dataset.go=other||'';
  if(other)put($('otherAction'),otherTitle);
  $('pedal').hidden=$('speed').hidden=$('map').hidden=!driving;
  $('pad').hidden=t.mode==='board';
  const iconId=market||t.shopStop?'shop':driving?(t.dir>0?'sub':'house'):(pier?'sub':'house');
  $('marketGPS').hidden=market||night||t.mode==='board';
  $('marketGPS').classList.toggle('active',!!t.shopStop);
  put($('marketGPS'),t.shopStop?'Cancel market stop':'Groceries');
  $('gpsTitle').firstElementChild.outerHTML=icon(iconId);
  marker.dataset.go=action;
  put(marker,action==='sub'?'Your sub':action==='shopDoor'?'Coral Market':action==='car'?'Your car':'Your house');
  put($('routeName'),driving?R.navigation(t).destination:market?'Coral Market':pier?'Marina':'Island House');
  for(const i of [0,1])$('berth'+i).hidden=driving||!pier||t.mode==='board';
 }
 marker.hidden=driving||!!t.walk||t.mode==='board';
 if(driving){
  const gps=R.navigation(t);
  put($('bearing'),'GPS · '+gps.turn);put($('remaining'),gps.distance+' m');
  put($('speed'),Math.round(Math.abs(t.speed)*3.6)+' km/h');
  drawGps($('map'),t);
 }else{
  if(pier&&t.mode==='foot')for(const i of [0,1]){
   const [x,y]=coast.project('berth'+i),label=$('berth'+i);
   label.hidden=x<9||x>92||y<12||y>94||y>74&&(x>74||x<22);
   label.style.left=x+'%';label.style.top=y+'%';
  }
  if(!marker.hidden){
   const [x,y]=coast.project(action==='enter'?'house':action);
   marker.style.left=R.clamp(x,11,89)+'%';marker.style.top=R.clamp(y,24,69)+'%';
  }
  put($('bearing'),t.mode==='board'?'Boarding…':night?'Time to sleep':t.shopStop?'GPS · Coral Market':market?'Fresh groceries':pier?'Pier 1 · Your sub':'Coast Road');
  put($('remaining'),'');
 }
}
function updateGrill(){
 const t=s.grilling.time;
 put($('fillet'),species[s.meal.fish].name+' · Dock BBQ');
 put($('cookStage'),t<2.3?'Sizzling on the grill':t<3.61?'Turning the fish':t<6?'Browning the other side':'Dinner is ready!');
 $('cookProgress').querySelector('i').style.width=Math.min(100,t/6*100)+'%';
 $('serve').hidden=t<6;
 put(go('serve'),'Serve to '+(s.guests.length===1?companions[s.guests[0]].name:'Nia & Kai'));
}
function updateHud(){
 hud.classList.toggle('stairway',!!s.stairs);
 $('roomLabels').hidden=!!s.stairs;
 put($('dayCount'),'Day '+s.days);
 const id=[s.world,s.home,!!s.trip,!!s.grilling,s.floor,s.room,s.zone,s.muted,s.home&&home.walking,s.hours>=19,p.cave,p.diving,s.toy].join();
 if(stamp!==id){
  stamp=id;hud.classList.toggle('inside',s.home);
  hud.classList.toggle('onRoad',!!s.trip);
  hud.classList.toggle('cooking',!!s.grilling);
  $('coastHUD').hidden=!s.trip;$('cookHUD').hidden=!s.grilling;
  $('pad').hidden=false;
  put($('returnLabel'),s.home?'Home':'Marina');
  if(s.trip)labelStamp='';
  hud.classList.toggle('sapphire',s.world===2);
  put($('worlds').querySelector('span'),'World '+s.world);
  $('brand').innerHTML=s.world===2?'Sapphire <span>Reefs</span>':'Reef <span>Rover</span> <em>3D</em>';
  $('region').dataset.go=s.home?'home':'oceans';
  labelHUD(hud);
  $('region').setAttribute('aria-label',s.home?'Room guide':'Oceans and seas');
  $('region').firstElementChild.outerHTML=icon(s.home?'house':'world');
  $('location').innerHTML=s.home?'<b>Island House</b><small>Floor '+(s.floor+1)+' · '+s.room+'</small>':'<b>'+region(s.zone).name+'</b><small>'+(p.cave?'Crystal cave':region(s.zone).reef)+'</small>';
  $('audio').innerHTML=icon(s.muted?'mute':'sound');$('audio').setAttribute('aria-pressed',String(!s.muted));
  go('dive').innerHTML=icon(p.diving?'sub':'mask')+(p.diving?'Board':'Dive')+'<kbd>Q</kbd>';
  go('dive').setAttribute('aria-label',p.diving?'Board':'Dive');
  go('play').hidden=!p.diving;go('play').innerHTML=icon(s.toy)+'Play<kbd>F</kbd>';
  $('use').textContent=activity[s.room];
  const night=s.hours>=19;
  $('launch').innerHTML=night?'Sleep upstairs':icon('car')+'Go to car';
 }
 put($('money'),'$'+s.money);put($('gems'),s.gems);
 let hour=Math.floor(s.hours),time=(hour%12||12)+':'+String(Math.floor(s.hours%1*60)).padStart(2,'0')+(hour>=12?' PM':' AM');
 if(time!==lastTime){$('time').innerHTML=(s.hours>=19?'☾':icon('sun'))+time;lastTime=time}
 const speech=$('speech'),line=s.home&&!s.trip&&!s.grilling&&home.phrase;
 speech.hidden=!line;
 if(line){
  put(speech,line.name+' · '+line.line);
  speech.style.left=R.clamp(line.x,21,79)+'%';
  speech.style.top=R.clamp(line.y,23,71)+'%';
 }
 if(s.grilling)return updateGrill();
 $('crew').hidden=s.home||!s.crew.length;
 if(!s.home&&s.crew.length)put($('crew'),'Crew · '+s.crew.length);
 if(s.trip){
  for(let id of ['tip','place','focus','air'])$(id).hidden=true;
  return updateRoad();
 }
 if(s.home){
  $('sit').hidden=!home.canSit;put($('sit'),s.seated?'Stand up':'Sit on couch');
  $('use').hidden=home.walking||s.hours>=19&&['Lounge','Dining room'].includes(s.room);
  let labels=s.floor+s.room+innerWidth+'-'+innerHeight;
  if(s.stairs){labelStamp='';return}
  if(labels!==labelStamp){
   labelStamp=labels;
   $('roomLabels').innerHTML=home.labels().map(([name,x,y])=>'<button class="label '+(s.room===name?'active':'')+'" data-go="visit:'+name+'" style="left:'+x+'%;top:'+y+'%">'+name+'</button>').join('');
   labelHUD($('roomLabels'));
  }
  for(let id of ['tip','place','focus','air'])$(id).hidden=true;
  return;
 }
 put($('meter'),Math.round(22-p.y*1.87)+' m');
 let air=$('air');air.hidden=!p.diving;
 if(p.diving){
  air.classList.toggle('low',s.air<=12);
  put(air,'O₂ · '+Math.ceil(s.air)+' s / '+P.maxAir(s)+' s · '+s.gear.bottle+' refills');
 }
 let l=sea.landmark,place=$('place');place.hidden=(!p.cave&&!l&&!sea.nearPeak&&!sea.orbiting)||sea.busy;
 place.dataset.go='place';
 put(place,sea.orbiting?'Stop circling':l?({cave:'Enter cave',chest:'Open treasure',wreck:'Search wreck'})[l.type]:sea.nearPeak?'Circle peak':'Exit cave');
 if(guide&&(!sea.active(guide)||guide.caught)){guide=sea.nearbyFish();autoCatch=false}
 let target=guide||s.gear.sonar&&sea.sonar(),tip=$('tip');
 tip.hidden=!target||sea.busy;
 if(target){
  const angle=turnTo(p,target);
  const dir=Math.abs(angle)<.17?'↑':angle>0?'↷':'↶';
  const within=guide&&distance(s,target)<=(p.diving?3:P.reach(s));
  tip.classList.toggle('inRange',!!within);
  put(tip,(autoCatch?'Cancel · ':guide?'Catch · ':'')+dir+' '+(target.s?.name||'Treasure')+' · '+Math.ceil(distance(s,target))+' m'+(target.y>p.y+1?' · Rise':target.y<p.y-1?' · Down':''));
 }
 if(hover&&!sea.sights.includes(hover))hover=null;
 aim=hover||(guide&&sea.sights.includes(guide)?guide:sea.target);
 if(hover&&elapsed-hoverStart>.72&&!hover.scanned&&!sea.busy)scan(hover,true);
 let frame=$('focus');frame.hidden=!aim||sea.busy;
 if(!frame.hidden){
  let f=aim;
  Object.assign(frame.style,{left:f.cx+'px',top:f.cy+'px',width:f.w+22+'px',height:f.h+21+'px'});
  put($('name'),(f.s.rare?'★ ':'')+f.s.name+(f.scanned?' ✓':''));
 }
}
function status(){
 if(!current&&!s.announced&&complete(s)&&!sea.busy&&!s.trip&&!s.grilling){
  s.announced=true;ui.worldMap(saves,true);tone([523,659,784,1047]);
 }
 if(current==='Daily quests'&&lastDay!==P.day())ui.quests();
 lastDay=P.day();
 let tasks=P.tasks(s),ready=tasks.some(q=>!q.claimed&&q.done>=q.total);
 if(ready&&!questReady&&elapsed>1)toast('Quest complete! Claim your reward.');
 questReady=ready;$('dot').hidden=!ready;
}
function loop(now){
 const dt=Math.max(0,Math.min(.18,(now-prev)/1000));prev=now;
 const paused=document.hidden||current||getComputedStyle($('rotate')).display!=='none';
 if(!paused){
  elapsed+=dt;
  const held=(a,b)=>keys.has(a)||keys.has(b)?1:0;
  let mx=joy.x+held('arrowright','d')-held('arrowleft','a'),my=joy.y+held('arrowup','w')-held('arrowdown','s');
  let mag=Math.max(1,Math.hypot(mx,my));mx/=mag;my/=mag;
  if(mx||my)hover=null;
  const before=s.hours;if(!s.grilling)s.hours=Math.min(19,s.hours+dt/60);
  if(before<18&&s.hours>=18)toast('Sunset in one minute. Your house is ready.');
  if(s.hours>=19&&before<19){
   if(!s.home)street(true);
   if(s.trip){
    if(s.trip.mode==='board')s.trip.mode='foot';
    s.trip.walk=null;s.trip.dir=-1;resetPad();
    toast('Nightfall · Head home to sleep.',3);
   }else{s.crew=[];toast('Nightfall · Sleep upstairs to dive again.',4)}
  }
  if(s.grilling){
   const before=s.grilling.time;
   scene().tick(dt);
   if(before<6&&s.grilling.time>=6){tone([392,494,587]);save()}
  }else if(s.trip)tripTick(dt,mx,my);
  else if(s.home){
   const landed=home.tick(dt,mx,my);
   if(landed?.car)launch(landed.plan);
   else if(landed&&landed!=='Dock')dispatch(landed);
   if(dockPlan?.bbq&&!home.walking){
    dockPlan=null;
    if(s.room==='Dock')ui.bbq();
   }
  }
  else{
   const x=p.x,y=p.y,z=p.z;
   let rise=held(' ','u')-held('shift','x');
   for(const value of depthTouches.values())rise+=value;
   rise=Math.sign(rise);
   $('rise').classList.toggle('held',rise>0);$('sink').classList.toggle('held',rise<0);
   if(mx||my||rise){hover=null;autoCatch=false}
   if(autoCatch&&elapsed>catchUntil){autoCatch=false;toast('Path blocked. Try approaching from above.')}
   if(autoCatch&&guide){
    const range=p.diving?3:P.reach(s);
    if(distance(s,guide)<=range){
     selected=guide;autoCatch=false;interact(true);
    }else{
     const angle=turnTo(p,guide);
     mx=T.MathUtils.clamp(angle*2,-1,1);
     my=Math.max(0,Math.cos(angle))*Math.min(1,Math.hypot(guide.x-x,guide.z-z)*.46);
     rise=T.MathUtils.clamp((guide.y-y)*.6,-1,1);
    }
   }
   if(!current)sea.tick(dt,mx,my,rise,autoCatch);
   let d=Math.hypot(x-p.x,y-p.y,z-p.z);
   if(d>.0001){P.count(s,'distance',d);if(p.diving)P.count(s,'swim',d)}
   P.depth(s);
   if(p.diving){
    const old=s.air,result=P.breathe(s,dt);
    if(result==='home'){arrive();toast('Out of air · Safely back in the lounge.',4)}
    else if(result==='bottle')toast('Air refilled · '+s.gear.bottle+' spares left');
    else if(old>12&&s.air<=12&&!s.gear.bottle)toast('Low oxygen! Board the submarine.');
   }
  }
  if(speaking&&!nearby(speaking)){soundFiles.fish.pause();speaking=null}
  updateHud();
  if(elapsed-lastSave>=1){status();save();lastSave=elapsed}
 }else if(current==='Daily quests'&&P.day()!==lastDay)status();
 requestAnimationFrame(loop);
}
resize();status();
scene().tick(0,0,0);updateHud();save();$('load').hidden=true;canvas.dataset.ready='true';prev=performance.now();requestAnimationFrame(loop);
