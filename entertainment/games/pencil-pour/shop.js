(function(root){
 "use strict";
 const skins=[
  {id:"classic",name:"Classic",color:"#efae36",price:0},
  {id:"red",name:"Cherry Red",color:"#e54747",price:120},
  {id:"blue",name:"Ocean Blue",color:"#2185e5",price:150},
  {id:"yellow",name:"Sunshine",color:"#ffd740",price:180},
  {id:"white",name:"Snow White",color:"#ffffff",price:200},
  {id:"black",name:"Midnight Black",color:"#24272c",price:230},
  {id:"green",name:"Lime Green",color:"#7acb47",price:260},
  {id:"orange",name:"Tangerine",color:"#fa8739",price:280},
  {id:"pink",name:"Bubblegum",color:"#ef8cb7",price:300},
  {id:"purple",name:"Grape Purple",color:"#9368d9",price:340},
  {id:"cyan",name:"Ice Cyan",color:"#27c8ce",price:360},
  {id:"silver",name:"Silver",color:"#bdc6d4",price:400},
  {id:"gold",name:"Golden Pencil",color:"#dca219",price:450},
  {id:"rainbow",name:"Rainbow",color:"#f16c9d",price:480},
  {id:"67",name:"The 67 Pencil",color:"#a2e64d",price:2067}
 ];
 const MAX_INK=67,INK_PRICE=100,BUNDLE_PRICE=10000,REWARD=20;
 function fresh(cleared=[]){return {money:cleared.length*REWARD,ink:0,owned:["classic"],equipped:"classic",cleared:[...cleared]};}
 function restore(raw,cleared=[]){
  if(!raw||typeof raw!=="object")return fresh(cleared);
  const owned=Array.from(new Set(["classic",...(Array.isArray(raw.owned)?raw.owned.filter(id=>skins.some(s=>s.id===id)):[])]));
  return {money:Number.isSafeInteger(raw.money)&&raw.money>=0?raw.money:0,ink:Math.max(0,Math.min(MAX_INK,Number.isInteger(raw.ink)?raw.ink:0)),owned,equipped:owned.includes(raw.equipped)?raw.equipped:"classic",cleared:Array.isArray(raw.cleared)?Array.from(new Set(raw.cleared.filter(n=>Number.isSafeInteger(n)&&n>=0))):[]};
 }
 function reward(state,level){if(state.cleared.includes(level))return 0;state.cleared.push(level);state.money+=REWARD;return REWARD;}
 function buySkin(state,id){const skin=skins.find(s=>s.id===id);if(!skin)return false;if(!state.owned.includes(id)){if(state.money<skin.price)return false;state.money-=skin.price;state.owned.push(id);}state.equipped=id;return true;}
 function buyInk(state){if(state.ink>=MAX_INK||state.money<INK_PRICE)return false;state.money-=INK_PRICE;state.ink++;return true;}
 function buyBundle(state){if(state.money<BUNDLE_PRICE||(state.ink===MAX_INK&&state.owned.length===skins.length))return false;state.money-=BUNDLE_PRICE;state.ink=MAX_INK;state.owned=skins.map(s=>s.id);return true;}
 function capacity(base,state){return Math.round(base*(1+state.ink*.02));}
 root.PourShop={skins,MAX_INK,INK_PRICE,BUNDLE_PRICE,REWARD,fresh,restore,reward,buySkin,buyInk,buyBundle,capacity};
})(typeof module!=="undefined"?module.exports:globalThis);
