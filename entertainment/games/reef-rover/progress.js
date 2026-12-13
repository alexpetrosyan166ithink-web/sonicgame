import {paints,region,species} from './catalog.js';
export const saveKey='reef-rover-v1';
export const rods=[
 ['rod','Wooden',5,0],['metal','Metal',9,85],['pro','Carbon',16,165],
 ['titanium','Titanium',18,275],['pearl','Pearl',20,425],['crystal','Crystal',22,650],
 ['sapphireRod','Sapphire',25,950],['masterRod','Ocean Master',29,1450]
];
export const gear={
 bottle:['Spare refill','Automatically refills your bottle. Carry up to 5.',25,'air'],
 air:['Standard air bottle','60 seconds of air • 30 seconds per refill.',0,'air'],
 steel:['Steel air bottle','75 seconds of air • 38 seconds per refill.',75,'air'],
 tank:['Carbon air bottle','90 seconds of air • 45 seconds per refill.',160,'air'],
 ...Object.fromEntries(rods.map(([id,name,distance,price])=>[id,[name+' rod','Cast from your sub up to '+distance+' m away.',price,'rod']])),
 fins:['Swift fins','Swim 50% faster outside the sub.',95,'mask'],
 sack:['Big sack','Carry up to 24 fish instead of 8.',110,'sack'],
 sonar:['Treasure sonar','Shows the direction to the closest unopened chest.',155,'gem']
};
export function day(date=new Date()){
 return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
}
const pools=[
 [['fish',20,'Scan 20 fish'],['coral',4,'Scan 4 corals'],['shark',3,'Meet 3 sharks'],['species',7,'Scan 7 different species']],
 [['cave',1,'Enter a sea cave'],['distance',80,'Travel 80 m underwater'],['wreck',1,'Search a shipwreck'],['swim',30,'Swim 30 m as a diver'],['depth',1,'Reach a depth of 18 m']],
 [['play',3,'Play with fish 3 times'],['meal',1,'Share a dinner with friends'],['catch',2,'Catch 2 fish'],['sharkPlay',1,'Play with a shark']]
];
export function tasks(s,d=day()){
 if(s.daily?.date!==d)s.daily={date:d,counts:{},claimed:[],kinds:[]};
 return pools.map((pool,i)=>{
  let [key,total,title]=pool[(d+i)%pool.length];
  if(s.world===2){
   total*=3;
   const special={cave:'Enter 3 sea caves',wreck:'Search 3 wrecks',depth:'Reach 18 m three times',meal:'Share 3 dinners with friends',sharkPlay:'Play with sharks 3 times'};
   title=special[key]||title.replace(/\d+/,total);
  }
  const done=Math.min(s.daily.counts[key]||0,total);
  return {key,total,title,done,claimed:s.daily.claimed.includes(key),cash:[70,50,65][i]*(s.world===2?3:1),gems:[3,2,3][i]*(s.world===2?3:1)};
 });
}
export function count(s,key,n=1){
 tasks(s);
 s.daily.counts[key]=(s.daily.counts[key]||0)+n;
}
export function claim(s,key){
 let q=tasks(s).find(t=>t.key===key);
 if(!q||q.done<q.total||q.claimed)return;
 s.daily.claimed.push(key);s.money+=q.cash;s.gems+=q.gems;
 return q;
}
export function newGame(world=1){
 return {world,zone:'A',zones:['A'],hours:8,home:true,floor:0,room:'Lounge',days:1,muted:false,money:0,gems:0,seen:{},sack:[],tankFish:{},meal:null,meals:0,bonds:[0,0],
  playerName:'Alex',crew:[],ownSubs:[],riding:[],swimming:[],guests:[],food:{},snacks:0,conversations:0,trip:null,grilling:null,
  gear:{bottle:0,rod:1,air:1},air:60,paint:0,paints:[0],toy:'ring',chests:{},wrecks:{},pos:{x:0,y:5.09,z:.75,heading:0,piloting:false,diving:false,cave:false}};
}
export function load(storage){
 try{
  const saved=JSON.parse((storage||localStorage).getItem(saveKey));
  if(saved&&region(saved.zone)&&saved.pos&&saved.gear){
   if(saved.hours>=19)saved.home=true;
   return {...newGame(),...saved,world:1,gear:{...saved.gear}};
  }
 }catch{}
 return newGame();
}
export const capacity=s=>s.gear.sack?24:8;
export const maxAir=s=>s.gear.tank?90:s.gear.steel?75:60;
export function startAtHouse(s){
 Object.assign(s,{home:true,floor:0,room:'Lounge',trip:null,stairs:null,seated:false,grilling:null,swimming:[],air:maxAir(s)});
 delete s.hx;delete s.hz;
 s.pos.diving=false;s.pos.piloting=false;
}
export const rodLevel=s=>rods.findLastIndex(([id])=>s.gear[id]);
export const reach=s=>rods[rodLevel(s)]?.[2]??0;
export const paths=[rods.map(([id])=>id),['air','steel','tank']];
export function purchase(s,id){
 if(id==='bottle'&&s.gear.bottle>=5)return false;
 let product=gear[id];
 if(!product||s.gear[id]&&id!=='bottle'||s.money<product[2])return false;
 const path=paths.find(path=>path.includes(id));
 if(path){
  const old=path[path.indexOf(id)-1];
  if(!s.gear[old])return false;
  delete s.gear[old];
 }
 s.money-=product[2];s.gear[id]=(s.gear[id]||0)+1;
 if(id==='tank'||id==='steel')s.air+=15;
 return true;
}
export function paint(s,i){
 if(!paints[i])return false;
 if(!s.paints.includes(i)){
  if(s.gems<paints[i][2])return false;
  s.gems-=paints[i][2];s.paints.push(i);
 }
 s.paint=i;return true;
}
export function siteCost(s,site){return site.cost*(s.world===2?3:1)}
export function treasure(s,id){
 if(s.chests[id])return;
 const multiplier=s.world===2?3:1;
 const loot={money:45*multiplier,gems:2*multiplier,refill:s.world===2&&s.gear.bottle<5};
 s.chests[id]=true;s.money+=loot.money;s.gems+=loot.gems;
 if(loot.refill)s.gear.bottle++;
 return loot;
}
export function depth(s){
 if(s.pos.y>4)s.deep=false;
 else if(s.pos.y<=2.14&&!s.deep){s.deep=true;count(s,'depth')}
}
export function unlock(s,id){
 const site=region(id);
 if(s.hours>=19||!site)return false;
 if(!s.zones.includes(id)){
  const cost=siteCost(s,site);
  if(s.money<cost)return false;
  s.money-=cost;s.zones.push(id);
 }
 return true;
}
export function breathe(s,dt){
 s.air-=dt;
 if(s.air>0)return;
 if(s.gear.bottle>0){s.gear.bottle--;s.air+=Math.round(maxAir(s)/2);return 'bottle'}
 s.air=maxAir(s);s.pos.diving=false;s.home=true;s.room='Lounge';s.floor=0;return 'home';
}
export function discover(s,f){
 if(f.scanned)return 0;
 f.scanned=true;
 const k=f.s.id;
 const cash=s.seen[k]?Math.ceil(f.s.value*.48):f.s.value;
 s.money+=cash;
 s.seen[k]={weight:f.weight,site:s.zone,visits:(s.seen[k]?.visits||0)+1};
 count(s,f.s.kind.toLowerCase());
 if(!s.daily.kinds.includes(k)){
  s.daily.kinds.push(k);count(s,'species');
 }
 return cash;
}
export function catchFish(s,f){
 if(!['Fish','Shark'].includes(f.s.kind)||s.sack.length>=capacity(s))return false;
 s.sack.push({id:f.s.id,weight:f.weight});count(s,'catch');return true;
}
export function keep(s,i){
 const item=s.sack[i];
 if(!s.home||!item||s.tankFish[item.id])return false;
 s.tankFish[item.id]=item.weight;s.sack.splice(i,1);return true;
}
export function takeFromTank(s,id){
 if(!s.home||s.trip||s.room!=='Aquarium'||!Object.hasOwn(s.tankFish,id)||s.sack.length>=capacity(s))return false;
 s.sack.push({id,weight:s.tankFish[id]});
 delete s.tankFish[id];return true;
}
export function cook(s,i,recipe){
 if(!Number.isInteger(recipe)||recipe<0||recipe>3||recipe===3&&s.room!=='Dock')return false;
 if(!s.home||s.meal||species[s.sack[i]?.id]?.kind!=='Fish')return false;
 s.meal={fish:s.sack.splice(i,1)[0].id,recipe};return true;
}
export function eat(s){
 if(!s.home||s.grilling||s.houseJob||s.trip||!s.meal)return false;
 const bbq=s.meal.recipe===3;
 const group=bbq&&s.guests.length?s.guests:[0,1];
 s.meals++;s.bonds=s.bonds.map((v,i)=>v+Number(group.includes(i)));
 if(bbq)s.guests=[];
 s.meal=null;count(s,'meal');return true;
}
export function sleep(s){
 if(!s.home)return;
 s.hours=7;s.days++;s.air=maxAir(s);s.chests={};s.wrecks={};s.pos.diving=false;s.crew=[];s.swimming=[];s.guests=[];
 s.kitchenVisitUntil=0;
}
