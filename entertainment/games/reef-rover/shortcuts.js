// Consistent letters for the HUD. Buttons with the same action (for
// example, the map and the coin counter) share a shortcut.
const fixed={
 region:'M',time:'P',audio:'N',store:'O',worlds:'V',crew:'C',
 roadAction:'E',otherAction:'F',pedal:'W',waypoint:'E',marketGPS:'G',cityGPS:'M',brake:'B',
 turnLeft:'A',turnRight:'D',reverse:'S',
 rise:'U',sink:'X',place:'R',tip:'T',use:'E',sit:'Z',launch:'F',scan:'E',
};
const actions={home:'H',sound:'N',oceans:'M',paint:'G',pause:'P',shop:'O',index:'I',quests:'J',
 bag:'B',dive:'Q',play:'F',pack:'B',serve:'E',crew:'C',launch:'F',bbq:'C',
 camera:'V',horn:'H',limit:'L',lights:'J',freeCar:'R'};
const roomKeys={Kitchen:'K',Hall:'L','Dining room':'T',Aquarium:'Q',Lounge:'R',Workshop:'U',
 'Stairs up':'X',Dock:'C',Parking:'F',Bedroom:'R','Upper hall':'L',Library:'Y','Music room':'T',
 'Upstairs kitchen':'U',Sunroom:'Q','Stairs down':'X','Nia’s room':'C','Kai’s room':'K'};
const preferred={...actions,close:'X',catch:'C',toy:'F',pull:'R',sleep:'S',eat:'E',fromTank:'T',goMarket:'G',
 'warp:cave':'C','warp:wreck':'W','warp:peak':'P','bbqInvite:2':'B','invite:0':'N','invite:1':'K',
 'bag:Gear':'G','bag:Toys':'T','bag:Sack':'S','bag:Food':'F'};
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function label(button,code){
 if(!code)return;
 button.dataset.key=code;
 if(code.length===1)button.setAttribute('aria-keyshortcuts',code);
}
export function labelHUD(root){
 for(const b of root.querySelectorAll('button')){
  const action=b.dataset.go;
  const key=action?.startsWith('visit:')?roomKeys[action.slice(6)]:
   b.id==='region'&&action==='home'?'H':fixed[b.id]||actions[action];
  label(b,key);
 }
}

// Keep the first actions easy to reach. A large collection uses pairs of
// letters with unique prefixes, so typing the first letter never buys,
// releases or moves anything on its own.
export function menuCodes(entries){
 const prefixCount=Math.max(0,Math.ceil((entries.length-26)/25));
 const singles=26-prefixCount,available=new Set(alphabet);
 const codes=[];
 for(const [i,{action}] of entries.slice(0,singles).entries()){
  const preferredKey=preferred[action];
  if(available.delete(preferredKey))codes[i]=preferredKey;
 }
 for(let i=0;i<singles&&i<entries.length;i++){
  if(codes[i])continue;
  const key=[...entries[i].name.toUpperCase()].find(ch=>available.has(ch))||available.values().next().value;
  codes[i]=key;available.delete(key);
 }
 const prefixes=[...available];
 for(let i=0;i<entries.length-singles;i++)codes.push(prefixes[Math.floor(i/26)]+alphabet[i%26]);
 return codes;
}

export function keyboard(hud,overlay){
 let prefix='',timer,menu=[];
 function clear(){
  if(!prefix)return;
  prefix='';clearTimeout(timer);
  for(const b of menu)b.classList.remove('matching');
 }
 function panel(){
  clear();
  menu=[...overlay.querySelectorAll('button:enabled,a.btn')];
  const codes=menuCodes(menu.map(b=>({action:b.dataset.go||b.id,name:b.textContent})));
  menu.forEach((b,i)=>label(b,codes[i]));
 }
 function press(letter){
  const key=letter.toUpperCase();
  if(overlay.hidden){
   const button=[...hud.querySelectorAll('button[data-key="'+key+'"]:enabled')].find(b=>b.getClientRects().length);
   if(!button)return false;
   button.click();return true;
  }
  const code=prefix+key;
  clear();
  const button=menu.find(b=>b.dataset.key===code);
  if(button){button.click();return true}
  const matches=menu.filter(b=>b.dataset.key.startsWith(code));
  if(matches.length){
   prefix=code;
   for(const b of matches)b.classList.add('matching');
   timer=setTimeout(clear,2000);
  }
  return true;
 }
 return {panel,press};
}
