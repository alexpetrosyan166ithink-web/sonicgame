import {localSpecies,region,species} from './catalog.js';

// Keep a moving window of connected reef tiles in both horizontal axes. Absolute coordinates keep
// navigation, cave exits and chest IDs stable when a section is built again.
export const sectionWidth=50,sectionDepth=24;
export const sectionAt=(v,size=sectionWidth)=>Math.floor(v/size+.5);
export function nearbySections(x,z){
 const center=sectionAt(x),row=sectionAt(z,sectionDepth);
 const tiles=new Map();
 for(let i=center-1;i<=center+1;i++)for(let j=row-1;j<=row+1;j++)tiles.set(i+':'+j,[i,j]);
 return tiles;
}
export const distance3=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
export function turnTo(p,target){
 const angle=Math.atan2(target.z-p.z,target.x-p.x)-p.heading;
 return Math.atan2(Math.sin(angle),Math.cos(angle));
}
export {movePilot} from './reef.js';
const sizes={box:1.11,butterfly:1.29,angel:1.68,disk:1.33,small:.93,slim:1.3,catch:1.57,shark:3.62};
function randomFor(key){
 let seed=2166136261;
 for(const c of key)seed=Math.imul(seed^c.charCodeAt(0),16777619);
 return ()=>{
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
 };
}

export function reefSection(state,index,row=0){
 const world2=state.world===2;
 const zone=region(state.zone),pool=localSpecies(zone.id,state.world);
 const cave=state.pos.cave,center=index*sectionWidth,start=center-sectionWidth/2;
 const entrance=state.pos.entrance||'c0';
 const tile=row===0?String(index):index+':'+row,first=tile==='0',midZ=row*sectionDepth;
 const key=[state.reefSeed,zone.id,cave?entrance:'sea',tile].join('/')+(world2?'/sapphire':'');
 const landscape=randomFor(key),rand=randomFor(key+'/'+state.days);
 const choose=a=>a[Math.floor(rand()*a.length)];
 const pick=kind=>pool.filter(s=>s.kind===kind&&!s.rare);
 const common=pick('Fish'),sharks=pick('Shark'),garden=pick('Coral');
 const swimmers=[],places=[],rocks=[],schools=[];
 function add(s,x,y,z,size,dir,range=2,anchor=false){
  swimmers.push({s,x,y,z:midZ+z,size,dir,homeX:x,homeY:y,homeZ:midZ+z,phase:rand()*6,range,plant:s.kind==='Coral',anchor,scanned:false,
   pace:(rand()*.42+.36)*(world2?1.55:1),turn:dir>0?0:Math.PI,weight:Math.round(s.grams*(.78+rand()*.38))});
 }
 function wreck(x,id,treasure,loot,scale=1,flip=false){
  places.push({type:'wreck',x,y:-1.17,z:midZ-5,id,scale,flip});
  places.push({type:'chest',x:treasure,y:1.19,z:midZ+.65,id:zone.id+loot});
 }
 function gate(x,id){places.push({type:'cave',x,y:-.2,z:midZ-2,id})}
 if(cave){
  const prefix=zone.id+(entrance==='c0'?'':entrance+'/');
  if(first)places.push({type:'chest',x:-18,y:1.19,z:midZ+.65,id:prefix+'ca'},{type:'chest',x:21,y:1.19,z:midZ+.65,id:prefix+'cb'});
  else places.push({type:'chest',x:center+landscape()*26-13,y:1.19,z:midZ+.65,id:prefix+'cave/'+tile});
 }else if(first){
  const featured={A:['beauty','grunt','trunk'],C:['trunk','beauty','grunt'],P:['boxfish','sunset','cleaner'],I:['sweet','raccoon','anthias'],R:['anthias','cleaner','sunset']};
  const [lead,sh,tree,meal,second]=zone.first.map(k=>species[k]);
  const [hero,dinner,side]=world2?featured[zone.id].map(k=>species[k]):[lead,meal,second];
  // Leave the central sight line clear for the first scan.
  add(hero,5.18,5.37,.6,hero.shape==='small'?1.64:2.01,-1,.27,true);
  add(sh,9.88,8.16,-2.32,3.57,-1,1.27,true);
  add(dinner,-2.42,7.56,-1.18,1.62,1,1.49,true);
  add(side,1.82,3.017,-.45,1.29,1,.84,true);
  add(zone.id==='A'?species.sergeant:choose(common),8.13,3.64,0,1.23,-1,.85,true);
  add(zone.id==='A'?species.tang:choose(common),-.61,8.61,-1,1.13,-1,1.02,true);
  add(zone.id==='A'?species.wrasse:choose(common),5.63,2.32,-.32,1.16,-1,.82,true);
  for(let i=0;i<4;i++)add(zone.id==='A'?species.chromis:choose(common),2.52+i*.81,8.06+Math.sin(i*5)*.44,-3.1,.77,1,1,true);
  add(tree,-.83,.73,.53,1.56,1);
  add(garden.find(q=>q!==tree),8.86,.69,.76,1.33,1);
  wreck(11.68,'w0',15,'a',.88);gate(-17,'c0');
 }else if(tile==='-1'){
  wreck(-48,'w1',-51,'b',1.05,true);
 }else if(tile==='1'){
  wreck(61,'w2',59,'d',1.05);gate(39,'c1');
 }else{
  const side=landscape()<.5?-1:1;
  const x=center+side*(6+landscape()*11);
  wreck(x,'wreck/'+tile,x+side*(2+landscape()*3),'reef/'+tile,.75+landscape()*.45,landscape()<.5);
  if(landscape()<.77)gate(center-side*(6+landscape()*11),'arch/'+tile);
 }
 if(world2){
  const id=zone.id+'/sapphire/'+(cave?entrance:'sea')+'/'+tile;
  for(let sign of [-1,1]){
   places.push({type:'chest',x:center+sign*(6+landscape()*11),y:1.19,z:midZ+sign*8,id:id+'/'+sign});
  }
 }
 for(let x=start;x<start+sectionWidth;x+=5){
  const z=!cave&&first?-.14:Math.sin(x*.29+row*2)*3+landscape()*4-1;
  rocks.push({x,z:z+midZ,variant:landscape()<.5,scale:.64+landscape()*.47});
  if(world2&&x%15===0)rocks.push({x:x+1.6,z:z+midZ-.83,crystal:true,scale:.68+landscape()*.74});
  if(cave||!first||x<-3||x>12)add(choose(garden),x+rand()*1.6,.55,z+rand(),1+rand()*.79,1);
  if(landscape()<.5){
   const patchX=x+landscape()*3,patchZ=6+landscape()*5;
   rocks.push({x:patchX,z:midZ+patchZ,variant:landscape()<.5,scale:.8+landscape()*.62});
   add(choose(garden),patchX,.53,patchZ,1.35+rand()*.77,1);
  }
  if(landscape()<.67){
   const patchX=x+landscape()*4,patchZ=-11+landscape()*6;
   rocks.push({x:patchX,z:midZ+patchZ,variant:landscape()<.5,scale:.55+landscape()*.77});
   add(choose(garden),patchX,.51,patchZ+.42,1+rand()*1.12,1);
  }
 }
 const stock=[...common,...sharks,...garden];
 for(let i=stock.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1));[stock[i],stock[j]]=[stock[j],stock[i]];
 }
 const density=world2?59:41;
 for(let i=0;i<density;i++){
  const x=start+(i+.5)*sectionWidth/density;
  if(first&&!cave&&x>-6&&x<14.2)continue;
  const s=stock.pop()||(i%16===0?choose(sharks):choose(common));
  if(s.kind==='Coral'){add(s,x,.55,.86,1.28,1);continue}
  add(s,x,1.92+rand()*(cave?6.68:9.28),rand()*21-10.5,sizes[s.shape]*(.7+rand()*.51),rand()>.5?-1:1,1+rand()*3);
 }
 const rareSide=(state.reefSeed+state.days)%2?1:-1;
 const rare=cave?(first||rand()<.22):(!row&&index===rareSide||Math.hypot(center,midZ)>65&&rand()<.16);
 if(rare){
  const candidates=pool.filter(q=>q.rare===(cave?'cave':'outer reef'));
  // One rare visitor per lucky tile, even when many species share its habitat.
  for(const s of world2&&candidates.length?[choose(candidates)]:candidates){
   const x=cave?center+(rand()<.5?-1:1)*(13+rand()*10):center+Math.sign(index)*(rand()*21-1);
   add(s,x,3+rand()*(cave?4.8:7.4),-.6,s.id==='whale'?5.17:1.72,1,2);
  }
 }
 for(let x=start;x<start+sectionWidth;x+=17)schools.push({x,y:3+rand()*5,z:midZ-8-rand()*6});
 return {swimmers,places,rocks,schools};
}
