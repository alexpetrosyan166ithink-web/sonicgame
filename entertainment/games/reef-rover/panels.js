import {icon} from './icons.js';
import {seas,region,worldSpecies,species,paints,toys,localSpecies} from './catalog.js';
import {distance3,peakNames} from './ocean.js';
import {credits} from './credits.js';
import {worlds} from './worlds.js';
import {companions} from './friends.js';
import {produce,priceAt,sections,cookbook,ready} from './groceries.js';
import {placeAt} from './city.js';
import {siteCost,gear,capacity,tasks,paths,reach,maxAir} from './progress.js';
import {rooms,activity} from './house.js';

export const btn=(key,text,cls='btn',disabled=false)=>`<button data-go="${key}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
export const money=n=>icon('coin')+' $'+n;
export const gems=n=>icon('gem')+' '+n;
export const funds=s=>`<div class="rewards"><span>${money(s.money)}</span><span>${gems(s.gems)}</span></div>`;
export const weight=g=>g>=1000?+(g/1000).toFixed(2)+' kg':g+' g';
export const areas=s=>seas.filter(z=>s.zones.includes(z.id)).map(z=>z.name).join(' · ');
const amount=(seen,total)=>`<div class="track"><i style="width:${100*seen/total}%"></i></div>`;
const row=(pic,title,sub,act='',active=false)=>`<div class="row ${active?'active':''}">${pic}<div><h3>${title}</h3><small>${sub}</small></div>${act}</div>`;
const photo=k=>`<img loading="lazy" src="photos/${k}.jpg" alt="${species[k].name}">`;
export const distance=(s,f)=>distance3(s.pos,f);
export const recipes=['Lemon fish','Fish tacos','Coconut stew','Dockside BBQ fish'];
export function panels(state,show){
 const s=state,p=s.pos;
 function worldMap(saves,finished=false){
  const cards=worlds.map(({id,name,art})=>{
   const list=worldSpecies(id),slot=saves.get(id),n=list.filter(f=>slot.seen[f.id]).length;
   const locked=id===2&&!saves.unlocked(),here=id===s.world;
   const fish=list.filter(f=>f.kind!=='Coral').length,rares=list.filter(f=>f.rare).length;
   const label=locked?'Locked · Finish World 1':here?'Playing now':'Enter World '+id;
   return '<article class="world-card '+(here?'here':'')+'"><div class="vista" style="background-image:url(art/'+art+'.webp)">'+
    '<span>World '+id+'</span><h3>'+name+'</h3></div><div class="details"><b>'+fish+' fish & sharks · '+rares+' rare</b>'+
    '<small>Index · '+n+' / '+list.length+'</small>'+amount(n,list.length)+
    btn('world:'+id,label,here||locked?'btn':'primary',here||locked)+'</div></article>';
  }).join('');
  show(finished?'you can go to world 2':'Choose a world',
   '<div class="world-grid">'+cards+'</div><p>'+(saves.unlocked()?'Sapphire Reefs has three pulls per catch, triple quest goals and triple chest rewards.':'Scan every fish, shark and coral in World 1 to unlock Sapphire Reefs.')+
   '</p><div class="line"><small>Each world saves separately.</small>'+btn('index','Open index','mini')+'</div>','wide');
 }
 function index(tab='All'){
  const list=worldSpecies(s.world);
  let filters=['All','Fish','Shark','Coral','Rare','Kept'];
  let selection=list.filter(o=>tab==='All'||tab===o.kind||tab==='Rare'&&o.rare||tab==='Kept'&&s.tankFish[o.id]);
  selection.sort((a,b)=>Number(!!s.seen[b.id])-Number(!!s.seen[a.id]));
  const entries=selection.map(o=>{
   let found=s.seen[o.id];
   return btn(found?'record:'+o.id:'hint:'+o.id,
    (found?photo(o.id):'<div class="unknown">'+icon(o.rare?'gem':'scan')+'</div>')+
    '<span>'+(found?o.name:o.rare?'Rare sighting':'Undiscovered')+'</span><small>'+
    (s.tankFish[o.id]?'At home':found?found.visits+' scans':region(o.zones[0]).name)+'</small>','entry'+(o.rare?' active':''));
  }).join('');
  show('Ocean index · '+Object.keys(s.seen).length+' / '+list.length,
   '<div class="tabs">'+filters.map(k=>btn('index:'+k,k,'mini'+(tab===k?' active':''))).join('')+'</div>'+
   (entries?'<div class="grid entries">'+entries+'</div>':'<p>Bring a fish home in your sack and add it to the aquarium.</p>')+
   '<p class="muted">Photos from iNaturalist. Open a record for its photo credit. '+btn('sources','Sources','mini')+'</p>','wide');
 }
 function hint(o){
  show(o.rare?'Rare discovery':'Discovery clue','<h3>'+areas(o)+'</h3><p>'+
   (o.rare==='cave'?'Explore deep inside a crystal cave.':o.rare?'Travel at least 45 m from your landing spot and look above the reef.':
    o.kind==='Coral'?'Scan the 3D colonies growing near the sand.':o.kind==='Shark'?'Look for a large, friendly swimmer.':'Track a swimmer between the reef and the surface.')+
   '</p><div class="actions">'+btn('index','Back to index')+btn('oceans','Dive sites','primary')+'</div>','narrow');
 }
 function record(o,f,cash=0){
  let saved=s.seen[o.id], [scientific,credit,lic,obs,pid]=credits[o.id],coral=o.kind==='Coral';
  let canTalk=f&&p.diving&&distance(s,f)<=3;
  const action=!f||coral?'':'<div class="actions fish-actions">'+
   btn('toy',icon(s.toy)+(p.diving?'Play':'Dive & play'))+
   btn('catch',icon(p.diving?'bag':'rod')+'Catch · '+Math.ceil(distance(s,f))+' m','primary')+'</div>'+
   (distance(s,f)>(p.diving?3:reach(s))?'<small>Catch moves you closer. Your '+(p.diving?'net reaches 3':'rod reaches '+reach(s))+' m.</small>':'');
  show(o.name,action+`<div class="split"><div><img class="photo" src="photos/${o.id}.jpg" alt="${o.name}"><em>${scientific}</em>
   <span class="credit"><a target="_blank" rel="noopener" href="https://www.inaturalist.org/photos/${pid}">${credit}</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/${lic==='cc0'?'publicdomain/zero/1.0/':'licenses/by/4.0/'}">${lic==='cc0'?'CC0':'CC BY 4.0'}</a> · <a target="_blank" rel="noopener" href="https://www.inaturalist.org/observations/${obs}">iNaturalist</a></span></div>
   <div><div class="line"><b class="accent">${o.rare?'★ Rare ':''}${o.kind}</b>${cash?'<b>+ '+money(cash)+'</b>':'<small>'+saved.visits+' scans</small>'}</div>
   <div class="row"><div><small>${coral?'Colony weight':'Weight'}</small>${weight(f?.weight||saved.weight)}</div><div><small>Lifespan</small>${o.life} yr</div></div>
   <small>Where to find it</small><p>${areas(o)}</p><p>${canTalk?'“Hi, diver! '+o.fact+'”':o.fact}</p>
   <small>${coral?'Colony mass and longevity vary. ':''}Weights are simulated. Lifespans are estimates.</small>
   ${o.fishbase?'<small><a href="https://www.fishbase.se/summary/'+o.fishbase+'" target="_blank" rel="noopener">FishBase record & references</a></small>':''}
   </div></div><div class="actions">${f?btn('close','Keep exploring'):btn('index','Back to index')}</div>`);
 }
 function oceans(){
  show('Oceans & seas',`<div class="grid">${seas.map(z=>{
   const open=s.zones.includes(z.id),pool=localSpecies(z.id,s.world),n=pool.filter(q=>s.seen[q.id]).length;
   return btn('travel:'+z.id,`<img src="art/${z.art}.webp" alt=""><b>${z.name}</b><small>${z.reef} · ${n}/${pool.length}</small>${amount(n,pool.length)}<span>${open?(s.home?'Go to car':z.id===s.zone?'Restart here':'Dive here'):'Unlock '+money(siteCost(s,z))}</span>`,'destination'+(s.zone===z.id?' active':''))
  }).join('')}</div><p class="muted">A dive starts at the reef. Each site has caves, wrecks and treasure. The sun sets at 7 PM.</p>
  ${s.home?'':'<h3>'+region(s.zone).name+'</h3><div class="actions">'+(p.cave?btn('exit','Leave cave'):btn('warp:peak','Go to '+peakNames[s.zone],'primary')+btn('warp:cave','Go to cave')+btn('warp:wreck','Go to wreck'))+'</div>'}`,'wide',true);
 }
 function quests(){
  const remaining=new Date();remaining.setHours(24,0,0,0);let min=Math.ceil((remaining-Date.now())/60000);
  show('Daily quests',`<p class="muted">Three new goals at local midnight · ${Math.floor(min/60)}h ${min%60}m left</p>`+
   tasks(s).map(q=>row(icon(q.claimed?'star':'scroll'),q.title,
    funds({money:q.cash,gems:q.gems}).replace('class="rewards"','class="rewards" style="margin-top:.35em"')+amount(q.done,q.total),
    btn('claim:'+q.key,q.claimed?'Done':q.done===q.total?'Claim':Math.floor(q.done)+' / '+q.total,'primary',q.claimed||q.done<q.total),q.claimed)).join(''),'normal',true);
 }
 function shop(paint=false){
  let content='<div class="tabs">'+btn('shop','Gear','mini'+(!paint?' active':''))+btn('paint','Sub colors','mini'+(paint?' active':''))+'</div>';
  if(!paint){
   content+='<p class="muted">Upgrades recycle your current rod or bottle. Spare refills stay in your bag.</p>';
   for(let path of paths){
    const i=path.findIndex(key=>s.gear[key]),next=path[i+1],id=path[i],item=gear[id];
    content+=row(icon(item[3]),item[0]+' · Lv '+(i+1)+' / '+path.length,item[1]+
     (next?'<br>Next · '+gear[next][0]+' · '+gear[next][1]:'')+amount(i+1,path.length),
     next?btn('buy:'+next,money(gear[next][2]),'primary'):'<b class="accent">MAX</b>');
   }
   for(let id of ['bottle','fins','sack','sonar']){
    let [name,desc,cost,ic]=gear[id],refill=id==='bottle',max=refill?s.gear.bottle>=5:s.gear[id];
    content+=row(icon(ic),name+(refill?' · '+s.gear.bottle+' / 5':''),desc,max?'<b class="accent">'+(refill?'MAX':'Owned')+'</b>':btn('buy:'+id,money(cost),'primary'));
   }
  }else content+=paints.map(([name,color,cost],i)=>row('<span class="swatch" style="background:'+color+'"></span>',name,'Submarine paint',
    btn('color:'+i,s.paint===i?'In use':s.paints.includes(i)?'Equip':gems(cost),'primary',s.paint===i))).join('');
  if(s.hours<19)content+='<div class="actions">'+btn('goMarket','Drive to Coral Market')+'</div>';
  show('Dive shop',content,'normal',true);
 }
 let aisle=-1;
 function market(section=aisle){
  aisle=section;
  const site=placeAt(s.trip);
  const goods=Object.entries(produce).filter(([,item])=>section===-1||item[4]===section).map(([id,[art,name]])=>{
   const price=priceAt(s.trip,id);
   return (
   '<article class="tile"><span class="foodArt">'+art+'</span><b>'+name+'</b><small>In bag · '+(s.food[id]||0)+'</small>'+
    btn('grocery:'+id,'Buy '+money(price),'primary',s.money<price)+'</article>')}).join('');
  const sale=site.id==='sun'?'Save $1 on drinks and treats. ':site.id==='fresh'?'Save $1 on bakery and dairy. ':'';
  show(site.name,'<div class="tabs storeTabs">'+['All',...sections].map((name,i)=>btn('aisle:'+(i-1),name,'mini'+(section===i-1?' active':''))).join('')+'</div>'+
   '<p class="muted">'+sale+'Purchases go to Bag → Food. Cook in the kitchen or share a snack at home.</p>'+
   (s.money<1?'<p class="accent">Scan wildlife to earn your first dollars.</p>':'')+
   '<div class="grid produce">'+goods+'</div><div class="actions">'+btn('close','Back to the aisles')+btn('exitShop','Leave store')+'</div>','wide',true);
 }
 function snack(id){
  const [art,name]=produce[id];
  show(name,'<p>'+art+' · '+s.food[id]+' in your bag</p><div class="actions">'+btn('eatFood:'+id,'Eat one','primary')+
   (s.home?btn('goKitchen','Cook at home'):'')+(s.home&&s.hours<19?btn('shareFood:'+id,'Share with Nia & Kai'):'')+btn('bag:Food','Back to bag')+'</div>','narrow');
 }
 function bag(tab='Gear'){
  let content='<div class="tabs">'+['Gear','Toys','Sack','Food'].map(k=>btn('bag:'+k,k+(k==='Sack'?' · '+s.sack.length:''),'mini'+(tab===k?' active':''))).join('')+btn('shop','Shop','mini')+'</div>';
  const take=id=>btn('take:'+id,'Take','mini');
  if(tab==='Gear'){
   content+='<p class="muted">Take gear to use it. Your tank and fins also work automatically.</p>'+
    row(icon('sack'),'Fish sack · '+s.sack.length+' / '+capacity(s),s.gear.sack?'Large sack':'Starter sack',take('sack'))+
    row(icon('bag'),'Hand net','Catch fish within 3 m while swimming.',take('net'))+
    row(icon('mask'),'Mask & flippers','Swim outside the submarine.',take('mask'));
   for(let [k,[name,desc,,ic]] of Object.entries(gear)){
    if(k==='sack'||!s.gear[k])continue;
    content+=row(icon(ic),name+(k==='bottle'?' · '+s.gear.bottle+' / 5':''),desc,take(k));
   }
   for(const i of s.paints)content+=row('<span class="swatch" style="background:'+paints[i][1]+'"></span>',paints[i][0],s.paint===i?'On your submarine':'Submarine paint',btn('takePaint:'+i,'Take','mini'),s.paint===i);
   if(s.meal)content+=mealRow(s.meal,btn('goDining','Take','mini'));
  }else if(tab==='Toys')content+='<p>Take a toy, then tap a fish or shark and choose Play.</p>'+toys.map(([id,name,desc])=>row(icon(id),name+(s.toy===id?' · In use':''),desc,btn('equip:'+id,'Take','mini'),s.toy===id)).join('');
  else if(tab==='Food'){
   content+=Object.entries(s.food).map(([id,n])=>row('<span class="foodArt">'+produce[id][0]+'</span>',produce[id][1]+' × '+n,'Snack',btn('snack:'+id,'Take','mini'))).join('')||'<p>No groceries yet. Visit Coral Market on Coast Road.</p>';
   if(s.hours<19)content+='<div class="actions">'+btn('goMarket','Drive to Coral Market','primary')+'</div>';
  }else content+='<div class="line"><p>'+s.sack.length+' / '+capacity(s)+' fish</p>'+btn('hunt','Find fish','primary')+'</div>'+sackList('bag');
  show('My bag',content,'normal',true);
 }
 function sackList(mode){
  return s.sack.map(({id,weight:g},i)=>{
   const fish=species[id],shark=fish.kind==='Shark';
   if((mode==='kitchen'||mode==='bbq')&&shark)return '';
   const keep=btn('keep:'+i,s.tankFish[id]?'Kept':'Add to index','mini',!!s.tankFish[id]);
   const cook=(mode==='bbq'?btn('cook:'+i+',3','Grill','primary'):btn('recipe:'+i,'Cook','mini'))+
    (s.hours<19?btn('helperCook:'+(mode==='bbq'?1:0)+','+i,mode==='bbq'?'Ask Kai to BBQ':'Ask Nia to cook','mini',!!s.meal):'');
   return row(photo(id),fish.name,weight(g),mode==='aquarium'?keep:mode==='kitchen'||mode==='bbq'?cook:btn('takeFish:'+i,'Take','mini'));
  }).join('')||'<div class="tile">Tap any fish on a dive, then choose Catch. '+(mode==='bag'?'':btn('hunt','Find fish','mini'))+'</div>';
 }
 function takeFish(i){
  const item=s.sack[i],fish=species[item.id];
  const cook=fish.kind==='Shark'?'':btn('prep:'+i,s.meal?'Serve dinner first':s.home?'Cook':'Drive home to cook');
  const keep=btn('tank:'+i,s.tankFish[item.id]?'Already kept':s.home?'Keep in aquarium':'Drive home to keep','primary',!!s.tankFish[item.id]);
  show(fish.name,'<img class="feature" src="photos/'+item.id+'.jpg" alt="'+fish.name+'"><p>'+weight(item.weight)+' · In your sack</p><div class="actions">'+keep+cook+btn('release:'+i,'Release')+btn('bag:Sack','Back to sack')+'</div>','narrow');
 }
 function aquarium(){
  const full=s.sack.length>=capacity(s);
  const kept=Object.keys(s.tankFish);
  show('Aquarium index','<div class="actions">'+btn('tankView','Watch aquarium','primary')+'</div><div class="line"><b>In the tank · '+kept.length+'</b>'+btn('bag:Sack','Sack · '+s.sack.length+' / '+capacity(s),'mini')+'</div>'+
   (kept.length?'<p>'+(full?'Your sack is full. Make room before taking a fish.':'Take a fish back into your sack. Your scan stays in the ocean index.')+'</p>':'<p>Add a fish or shark from your sack. The six newest arrivals swim in the tank.</p>')+
   '<div class="grid entries">'+kept.map(id=>'<div class="tankSlot">'+btn('record:'+id,photo(id)+species[id].name+' · '+weight(s.tankFish[id]),'entry')+
     btn('fromTank:'+id,full?'Sack full':'Take','primary',full)+'</div>').join('')+
   '</div><h3>From your sack</h3>'+sackList('aquarium'));
 }
 function guestButtons(){
  if(s.hours>=19)return '<small>Nia and Kai are asleep.</small>';
  return '<div class="line"><h3>Invite to BBQ</h3>'+
   (s.guests.length<2?btn('bbqInvite:2','Invite both','mini'):'<small>Both invited</small>')+'</div><div class="actions">'+
   companions.map(({name},i)=>btn('bbqInvite:'+i,s.guests.includes(i)?name+' ✓':'Ask '+name+' to BBQ','btn',s.guests.includes(i))).join('')+'</div>';
 }
 function bbq(reply=''){
  if(s.houseJob)return helperProgress();
  show('Dock BBQ',(reply?'<p>'+reply+'</p>':'')+guestButtons()+(s.meal?'<p>'+(s.meal.name||recipes[s.meal.recipe])+' is ready!</p>'+btn('goDining','Serve dinner','primary'):
   '<p>Choose a fish from your sack to grill.</p>'+sackList('bbq')));
 }
 function mealRow(meal,action){
  return meal.name?row('<span class="foodArt">'+meal.art+'</span>',meal.name,meal.ingredients.map(id=>produce[id][1]).join(' · '),action):
   row(photo(meal.fish),recipes[meal.recipe],species[meal.fish].name,action);
 }
 function kitchen(all=false){
  if(s.houseJob)return helperProgress();
  if(s.meal)return show('Kitchen',mealRow(s.meal,btn('goDining','Serve dinner','primary')));
  const dishes=cookbook.map((d,i)=>({...d,i,ok:ready(s,d)})).filter(d=>d.ok||all||d.items.length>1&&d.items.some(id=>s.food[id]));
  dishes.sort((a,b)=>Number(b.ok)-Number(a.ok));
  const rows=dishes.map(d=>{
   const ingredients=d.items.map(id=>'<span class="'+(s.food[id]?'':'need')+'">'+(s.food[id]?'✓ ':'Need ')+produce[id][1]+'</span>').join(' · ');
   return '<div class="row recipeRow"><span class="foodArt">'+d.art+'</span><div><b>'+d.name+'</b><small>'+ingredients+'</small></div>'+btn('makeDish:'+d.i,'Cook','primary',!d.ok)+'</div>';
  }).join('');
  show(s.room==='Upstairs kitchen'?'Upstairs kitchen':'Kitchen',
   (s.hours<19?'<div class="actions">'+btn('kitchenFriends','Invite Nia and Kai upstairs')+'</div>':'')+
   '<div class="line"><h3>Grocery recipes</h3>'+btn('cookbook:'+(all?0:1),all?'My ingredients':'All '+cookbook.length+' dishes','mini')+'</div>'+
   (rows||'<p>Buy ingredients in town to unlock these recipes.</p>')+
   (s.hours<19?'<div class="actions">'+btn('goMarket','Go grocery shopping')+'</div>':'')+
   '<h3>Cook your catch</h3>'+sackList('kitchen'));
 }
 function recipe(i){
  show('Cook '+species[s.sack[i].id].name,'<p>Choose a recipe to cook together.</p><div class="actions">'+recipes.slice(0,3).map((v,k)=>btn('cook:'+i+','+k,v,'primary')).join('')+
   (s.hours<19?btn('helperCook:0,'+i,'Ask Nia to cook upstairs'):'')+'</div>');
 }
 function helperProgress(){
  const job=s.houseJob,name=job.chef?'Kai':'Nia';
  show(name+' is cooking','<p>'+name+(job.phase==='walking'?' is walking to the '+(job.chef?'dock BBQ.':'upstairs kitchen.'):' is cooking your fish. Dinner will be ready soon.')+'</p>'+
   '<div class="actions">'+btn('watchChef','Watch '+name,'primary')+btn('close','Keep exploring')+'</div>','narrow');
 }
 function crew(){
  const list=s.crew.map(i=>{
   const f=companions[i],swim=s.swimming.includes(i),own=s.ownSubs.includes(i);
   return '<div class="tile"><div class="line"><h3>'+f.name+'</h3><small>'+f.paint+' sub · '+(swim?'Swimming':own?'Piloting':'Riding with you')+'</small></div>'+
    '<div class="actions">'+btn('own:'+i,own?'Ride with me':'Pilot own sub')+
    (s.home?btn('ride:'+i,s.riding.includes(i)?i===0?'Meet at the marina':'Take own car':'Ride in my car')+btn('invite:'+i,'Stay home'):btn('swim:'+i,swim?'Get back aboard':'Go swimming','primary'))+'</div></div>';
  }).join('');
  show('Dive crew',list+'<p class="muted">'+(s.home?'Nia leaves her car at home. Invite her to ride with you, or meet her at the marina. ':'')+'Friends follow you when you dive or board. Use these controls to let each friend swim separately.</p>'+btn('close',s.home?'All set':'Back to the reef','primary'),'narrow');
 }
 function dialogue(chat,answer){
  const {who,opening,choices}=chat,npc=companions[who],selected=choices[answer];
  const bubble=(person,text,me=false)=>{
   const hair=me?'#643427':who?'#311a2c':'#542525',skin=me?'#efaf78':who?'#d3915e':'#a65d38';
   const face='<svg aria-hidden="true" viewBox="0 0 56 56"><circle cx="28" cy="28" r="27" fill="'+(me?'#ffe597':who?'#ff967b':'#67efe3')+'"/>'+
    (!who&&!me?'<circle cx="38" cy="10" r="10" fill="'+hair+'"/>':'')+
    '<path d="M10 49 Q28 32 46 49 Q28 62 10 49" fill="'+(me?'#ff9f12':who?'#dc442d':'#0a9197')+'"/>'+
    '<circle cx="28" cy="27" r="17" fill="'+skin+'"/><path fill="'+hair+'" d="M10 30 Q5 6 27 6 Q48 4 46 29 L40 19 Q23 24 20 16 Z"/>'+
    (me?'<path fill="#fb493b" d="M8 20 Q12 -2 36 6 Q45 8 47 20 H50 Q55 22 48 23 H7Z"/>':'')+
    '<g fill="#341725"><circle cx="21" cy="28" r="2"/><circle cx="35" cy="28" r="2"/></g><path d="M23 34 Q28 39 33 34" fill="none" stroke="#693027" stroke-width="2" stroke-linecap="round"/></svg>';
   return '<div class="message'+(me?' me':'')+'">'+face+'<p><b>'+person+'</b>'+text+'</p></div>';
  };
  show('Talking to '+npc.name,'<div class="line"><strong>'+s.playerName+' &amp; '+npc.name+'</strong><small>Friendship ♥ '+s.bonds[who]+'</small></div>'+
   bubble(npc.name,opening)+(selected?bubble(s.playerName,selected[0],true)+bubble(npc.name,selected[1]):
   '<h3>'+s.playerName+' · Your reply</h3><div class="replies">'+choices.map(([line],i)=>btn('reply:'+i,line)).join('')+'</div>')+
   '<div class="actions">'+(selected?btn('talk:'+who,'Keep talking','primary'):'')+btn('talk:'+(1-who),'Talk to '+companions[1-who].name)+btn('friends','Invitations')+'</div>','narrow');
 }
 function friends(mode='chat',line=''){
  if(mode==='meal'&&s.houseJob)return helperProgress();
  if(s.hours>=19)return show('Nia & Kai are asleep','<p>They’re upstairs in their beds. In the morning, look for them on the lounge couch.</p>'+btn('visit:Bedroom','Go to bed','primary'),'narrow');
  let meal=s.meal;
  show(mode==='chat'?'Nia & Kai':'Dinner with friends','<img class="feature" src="art/home.webp" alt="Nia and Kai at the dinner table">'+
    '<div class="line"><b>Nia ♥ '+s.bonds[0]+'</b><b>Kai ♥ '+s.bonds[1]+'</b><small>Shared meals · '+s.meals+'</small></div>'+
    (line?'<p>'+line+'</p>':'')+
    (mode==='chat'?'<div class="actions">'+btn('talk:0','Talk to Nia','primary')+btn('talk:1','Talk to Kai','primary')+btn('goDining','Dinner')+'</div>'+
      '<h3>Invite on a dive</h3><div class="actions">'+companions.map(({name},i)=>btn('invite:'+i,s.crew.includes(i)?name+' · Cancel':'Invite '+name,s.crew.includes(i)?'btn':'primary')).join('')+
      (s.crew.length?btn('crew','Crew · '+s.crew.length,'primary'):'')+'</div>'+guestButtons()+'<div class="line"><b>Playing as '+s.playerName+'</b>'+btn('rename','Change name','mini')+'</div>':
    meal?mealRow(meal,btn('eat','Eat together','primary')):
    '<div class="actions">'+btn('goKitchen','Visit kitchen','primary')+btn('friends','Chat')+'</div>'));
 }
 function roomGuide(){
  show('Island house','<p>Take the red car to the marina. The BBQ is on your house dock. Reach the stairs through the aquarium and sleep upstairs.</p>'+
   rooms.map((floor,i)=>'<h3>Floor '+(i+1)+'</h3><div class="grid">'+floor.filter(n=>!['Hall','Upper hall','Landing','Stairs up','Stairs down','Dock'].includes(n)).map(n=>btn('visit:'+n,'<strong>'+n+'</strong><small>'+activity[n]+'</small>','info'+(s.room===n?' accent':''))).join('')+'</div>').join('')+
   '<div class="actions">'+btn('launch',s.hours>=19?'Sleep until morning':'Go to car','primary')+btn('bbq','Dock BBQ')+btn('oceans','Oceans & seas')+'</div>');
 }
 return {market,snack,crew,worldMap,bbq,index,hint,record,oceans,quests,shop,bag,takeFish,aquarium,kitchen,recipe,dialogue,friends,roomGuide};
}
