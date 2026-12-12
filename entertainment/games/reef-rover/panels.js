import {icon} from './icons.js';
import {seas,region,list,species,paints,toys,localSpecies} from './catalog.js';
import {credits} from './credits.js';
import {gear,capacity,tasks,paths,reach,maxAir} from './progress.js';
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
export const distance=(s,f)=>Math.hypot(s.pos.x-f.x,s.pos.y-f.y);
export const recipes=['Lemon fish','Fish tacos','Coconut stew'];
export function panels(state,show){
 const s=state,p=s.pos;
 function index(tab='All'){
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
   (o.rare==='cave'?'Search the far ends of a crystal cave.':o.rare?'Go at least 45 m left or right of the landing spot and look above the reef.':
    o.kind==='Coral'?'Scan the 3D colonies growing near the sand.':o.kind==='Shark'?'Look for a large, friendly swimmer.':'Track a swimmer between the reef and the surface.')+
   '</p><div class="actions">'+btn('index','Back to index')+btn('oceans','Dive sites','primary')+'</div>','narrow');
 }
 function record(o,f,cash=0){
  let saved=s.seen[o.id], [scientific,credit,lic,obs,pid]=credits[o.id],coral=o.kind==='Coral';
  let canTalk=f&&p.diving&&distance(s,f)<=3;
  let action=f&&!coral?btn('toy',icon(s.toy)+(p.diving?'Play':'Dive & play')):'';
  if(f&&o.shape==='catch')action+=btn('catch',icon(p.diving?'bag':'rod')+'Catch · '+Math.ceil(distance(s,f))+' m','primary');
  if(f&&o.shape==='catch'&&distance(s,f)>(p.diving?3:reach(s)))action+='<small>Move closer. Your '+(p.diving?'net reaches 3':'rod reaches '+reach(s))+' m.</small>';
  show(o.name,`<div class="split"><div><img class="photo" src="photos/${o.id}.jpg" alt="${o.name}"><em>${scientific}</em>
   <span class="credit"><a target="_blank" rel="noopener" href="https://www.inaturalist.org/photos/${pid}">${credit}</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/${lic==='cc0'?'publicdomain/zero/1.0/':'licenses/by/4.0/'}">${lic==='cc0'?'CC0':'CC BY 4.0'}</a> · <a target="_blank" rel="noopener" href="https://www.inaturalist.org/observations/${obs}">iNaturalist</a></span></div>
   <div><div class="line"><b class="accent">${o.rare?'★ Rare ':''}${o.kind}</b>${cash?'<b>+ '+money(cash)+'</b>':'<small>'+saved.visits+' scans</small>'}</div>
   <div class="row"><div><small>${coral?'Colony weight':'Weight'}</small>${weight(f?.weight||saved.weight)}</div><div><small>Lifespan</small>${o.life} yr</div></div>
   <small>Where to find it</small><p>${areas(o)}</p><p>${canTalk?'“Hi, diver! '+o.fact+'”':o.fact}</p>
   <small>${coral?'Colony mass and longevity vary. ':''}Weights are simulated. Lifespans are estimates.</small>
   </div></div><div class="actions">${f?action+btn('close','Keep exploring'):btn('index','Back to index')}</div>`);
 }
 function oceans(){
  show('Oceans & seas',`<div class="grid">${seas.map(z=>{
   const open=s.zones.includes(z.id),pool=localSpecies(z.id),n=pool.filter(q=>s.seen[q.id]).length;
   return btn('travel:'+z.id,`<img src="art/${z.art}.webp" alt=""><b>${z.name}</b><small>${z.reef} · ${n}/${pool.length}</small>${amount(n,pool.length)}<span>${open?(z.id===s.zone&&!s.home?'Restart here':'Dive here'):'Unlock '+money(z.cost)}</span>`,'destination'+(s.zone===z.id?' active':''))
  }).join('')}</div><p class="muted">A dive starts at the reef. Each site has caves, wrecks and treasure. The sun sets at 7 PM.</p>
  ${s.home?'':'<h3>'+region(s.zone).name+'</h3><div class="actions">'+(p.cave?btn('exit','Leave cave'):btn('warp:cave','Go to cave')+btn('warp:wreck','Go to wreck'))+'</div>'}`,'wide',true);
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
    content+=row(icon(item[3]),item[0]+' · Lv '+(i+1),item[1]+(next?'<br>Next · '+gear[next][0]+' · '+gear[next][1]:''),next?btn('buy:'+next,money(gear[next][2]),'primary'):'<b class="accent">MAX</b>');
   }
   for(let id of ['bottle','fins','sack','sonar']){
    let [name,desc,cost,ic]=gear[id],refill=id==='bottle',max=refill?s.gear.bottle>=5:s.gear[id];
    content+=row(icon(ic),name+(refill?' · '+s.gear.bottle+' / 5':''),desc,max?'<b class="accent">'+(refill?'MAX':'Owned')+'</b>':btn('buy:'+id,money(cost),'primary'));
   }
  }else content+=paints.map(([name,color,cost],i)=>row('<span class="swatch" style="background:'+color+'"></span>',name,'Submarine paint',
    btn('color:'+i,s.paint===i?'In use':s.paints.includes(i)?'Equip':gems(cost),'primary',s.paint===i))).join('');
  show('Dive shop',content,'normal',true);
 }
 function bag(tab='Gear'){
  let content='<div class="tabs">'+['Gear','Toys','Sack'].map(k=>btn('bag:'+k,k+(k==='Sack'?' · '+s.sack.length:''),'mini'+(tab===k?' active':''))).join('')+btn('shop','Shop','mini')+'</div>';
  if(tab==='Gear'){
   content+=row(icon('sack'),'Fish sack · '+s.sack.length+' / '+capacity(s),s.gear.sack?'Large sack':'Starter sack',btn('bag:Sack','Open','mini'))+
    row(icon('bag'),'Hand net','Catch marked fish while swimming.')+
    row(icon('mask'),'Mask & flippers','Swim outside the submarine.');
   for(let [k,[name,desc,,ic]] of Object.entries(gear)){
    if(k==='sack'||(k!=='bottle'&&!s.gear[k]))continue;
    content+=row(icon(ic),name+(k==='bottle'?' · '+s.gear.bottle+' / 5':''),desc);
   }
   content+=row(icon('sub'),'Submarine colors',s.paints.map(i=>paints[i][0]).join(' · '),btn('paint','Paint','mini'));
   if(s.meal)content+=row(photo(s.meal.fish),recipes[s.meal.recipe],'Ready to share',btn('goDining','Dining room','mini'));
  }else if(tab==='Toys')content+=toys.map(([id,name,desc])=>row(icon(id),name,desc,btn('equip:'+id,s.toy===id?'In use':'Equip','mini',s.toy===id),s.toy===id)).join('');
  else content+='<p>'+s.sack.length+' / '+capacity(s)+' fish · Dinner or aquarium</p>'+sackList('bag');
  show('My bag',content,'normal',true);
 }
 function sackList(mode){
  return s.sack.map(({id,weight:g},i)=>row(photo(id),species[id].name,weight(g),mode==='aquarium'?
    btn('keep:'+i,s.tankFish[id]?'Kept':'Add to index','mini',!!s.tankFish[id]):mode==='kitchen'?btn('recipe:'+i,'Cook','mini'):
    '<span class="tabs">'+btn('goKitchen','Cook','mini')+btn('goTank','Keep','mini')+'</span>')).join('')||
   '<div class="tile">Your sack is empty. Scan a snapper or goatfish, then choose Catch. '+btn('hunt','Find fish','mini')+'</div>';
 }
 function aquarium(){
  show('Aquarium index','<p>Keep one of each catchable species. Your fish swim in the tank downstairs.</p>'+
   '<div class="grid entries">'+Object.keys(s.tankFish).map(id=>btn('record:'+id,photo(id)+species[id].name+' · '+weight(s.tankFish[id]),'entry')).join('')+
   '</div><h3>From your sack</h3>'+sackList('aquarium'));
 }
 function kitchen(){
  show('Kitchen',s.meal?'<p>'+recipes[s.meal.recipe]+' is ready!</p>'+btn('goDining','Serve dinner','primary'):'<p>Choose a fish for dinner with Nia and Kai.</p>'+sackList('kitchen'));
 }
 function recipe(i){
  show('Cook '+species[s.sack[i].id].name,'<p>Choose a recipe to cook together.</p><div class="actions">'+recipes.map((v,k)=>btn('cook:'+i+','+k,v,'primary')).join('')+'</div>');
 }
 function friends(mode='chat',line=''){
  let meal=s.meal;
  show(mode==='chat'?'Nia & Kai':'Dinner with friends','<img class="feature" src="art/home.webp" alt="Nia and Kai at the dinner table">'+
    '<div class="line"><b>Nia ♥ '+s.bonds[0]+'</b><b>Kai ♥ '+s.bonds[1]+'</b><small>Shared meals · '+s.meals+'</small></div>'+
    (line?'<p>'+line+'</p>':'')+
    (mode==='chat'?'<div class="actions">'+btn('talk:0','Talk to Nia')+btn('talk:1','Talk to Kai')+btn('goDining','Dinner','primary')+'</div>':
    meal?row(photo(meal.fish),recipes[meal.recipe],species[meal.fish].name,btn('eat','Eat together','primary')):
    '<div class="actions">'+btn('goKitchen','Visit kitchen','primary')+btn('friends','Chat')+'</div>'));
 }
 function roomGuide(){
  show('Island house','<p>Tap a room to visit it, or walk with the joystick. Sleep upstairs to start a new day.</p>'+
   rooms.map((floor,i)=>'<h3>Floor '+(i+1)+'</h3><div class="grid">'+floor.filter(n=>!n.startsWith('Stairs')&&n!=='Landing').map(n=>btn('visit:'+n,'<strong>'+n+'</strong><small>'+activity[n]+'</small>','info'+(s.room===n?' accent':''))).join('')+'</div>').join('')+
   '<div class="actions">'+btn('launch',s.hours>=19?'Sleep until morning':'Dive · '+region(s.zone).name,'primary')+btn('oceans','Oceans & seas')+'</div>');
 }
 return {index,hint,record,oceans,quests,shop,bag,aquarium,kitchen,recipe,friends,roomGuide};
}
