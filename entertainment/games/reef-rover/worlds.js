import {list} from './catalog.js';
import {newGame,load,saveKey} from './progress.js';
import {pilotName} from './friends.js';

export const worlds=[
 {id:1,name:'Reef Rover',art:'reef'},
 {id:2,name:'Sapphire Reefs',art:'sapphire'}
];
export const completed=s=>list.filter(f=>s.seen[f.id]).length;
export const complete=s=>s.world===1&&completed(s)===list.length;

// Keep the original save key intact. A switch reuses the live state and
// position objects held by the scenes, but no save data crosses worlds.
export function profiles(storage){
 const slots={1:load(storage),2:newGame(2)};
 let current=1;
 try{
  const other=JSON.parse(storage.getItem(saveKey+'-sapphire'));
  if(other?.world===2&&other.gear&&other.pos)slots[2]={...newGame(2),...other};
  if(storage.getItem(saveKey+'-active')==='2'&&complete(slots[1]))current=2;
 }catch{}
 const s={...slots[current],pos:{...slots[current].pos}};
 try{s.playerName=pilotName(storage.getItem(saveKey+'-name')||s.playerName)}catch{s.playerName=pilotName(s.playerName)}
 const get=n=>n===s.world?s:slots[n];
 function save(){
  storage.setItem(s.world===1?saveKey:saveKey+'-sapphire',JSON.stringify(s));
  storage.setItem(saveKey+'-active',String(s.world));
  storage.setItem(saveKey+'-name',s.playerName);
 }
 function change(n){
  if(![1,2].includes(n)||n===s.world||(n===2&&!complete(get(1))))return false;
  slots[s.world]={...s,pos:{...s.pos}};
  const pos=s.pos,playerName=s.playerName;
  for(const key of Object.keys(pos))delete pos[key];
  Object.assign(pos,slots[n].pos);
  for(const key of Object.keys(s))delete s[key];
  Object.assign(s,slots[n],{pos,playerName});
  return true;
 }
 return {get,save,change,s,unlocked:()=>complete(get(1))};
}
