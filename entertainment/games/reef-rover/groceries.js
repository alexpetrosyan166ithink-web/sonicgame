import {nearMarket} from './road.js';
import {placeAt} from './city.js';

export const sections=['Fruit','Vegetables','Bakery','Dairy','Pantry','Protein','Drinks','Treats'];
// Every item has a single-ingredient dish, so even a small shopping trip
// gives the player something to make in the kitchen.
const stock=[
 [
  ['apple','🍎','Red apple',3,'Baked apple'],['grapes','🍇','Grapes',4,'Grape jelly'],['lemon','🍋','Lemon',2,'Lemon sorbet'],
  ['pineapple','🍍','Pineapple',6,'Grilled pineapple'],['banana','🍌','Bananas',3,'Banana chips'],['berries','🍓','Strawberries',5,'Berry jam'],
  ['peach','🍑','Peaches',4,'Roasted peaches'],['orange','🍊','Oranges',3,'Orange marmalade'],['melon','🍉','Watermelon',5,'Melon ice'],
  ['mango','🥭','Mango',4,'Mango purée'],['cherries','🍒','Cherries',5,'Cherry compote'],['kiwi','🥝','Kiwi',4,'Kiwi sorbet']
 ],
 [
  ['tomato','🍅','Tomato',2,'Tomato soup'],['corn','🌽','Sweet corn',3,'Corn on the cob'],['pepper','🫑','Bell pepper',3,'Grilled peppers'],
  ['potato','🥔','Potato',2,'Crispy wedges'],['carrot','🥕','Carrots',2,'Carrot soup'],['onion','🧅','Onion',2,'Caramelized onion'],
  ['broccoli','🥦','Broccoli',3,'Roast broccoli'],['cucumber','🥒','Cucumber',2,'Cucumber salad'],['avocado','🥑','Avocado',5,'Guacamole'],
  ['mushroom','🍄','Mushrooms',3,'Sautéed mushrooms'],['peas','🫛','Green peas',2,'Pea soup'],['garlic','🧄','Garlic',2,'Roasted garlic']
 ],
 [
  ['baguette','🥖','Fresh bread',5,'Toasted baguette'],['bagel','🥯','Bagels',4,'Bagel crisps'],['croissant','🥐','Croissants',5,'Warm croissants'],
  ['flatbread','🫓','Flatbread',4,'Toasted flatbread'],['roll','🍞','Sandwich loaf',4,'Golden toast'],['pretzel','🥨','Pretzel',3,'Pretzel bites'],
  ['pita','🥙','Pita bread',5,'Pita chips'],['waffle','🧇','Waffles',5,'Toasted waffles']
 ],
 [
  ['milk','🥛','Milk',4,'Warm milk'],['cheese','🧀','Cheddar',6,'Cheese crisps'],['eggs','🥚','Eggs',4,'Scrambled eggs'],
  ['butter','🧈','Butter',4,'Brown butter'],['yogurt','🥣','Yogurt',4,'Frozen yogurt'],['cream','🍶','Fresh cream',6,'Whipped cream']
 ],
 [
  ['rice','🍚','Rice',4,'Steamed rice'],['pasta','🍝','Pasta',5,'Fresh pasta'],['noodles','🍜','Noodles',4,'Noodle soup'],
  ['oats','🥣','Rolled oats',3,'Porridge'],['beans','🫘','Beans',3,'Baked beans'],['flour','🌾','Flour',3,'Pan bread'],
  ['honey','🍯','Honey',6,'Honey candy'],['peanuts','🥜','Peanuts',4,'Roasted peanuts'],['salt','🧂','Sea salt',1,'Salt crackers'],
  ['chestnut','🌰','Chestnuts',4,'Roasted chestnuts']
 ],
 [
  ['chicken','🍗','Chicken',9,'Roast chicken'],['steak','🥩','Steak',12,'Seared steak'],['shrimp','🍤','Shrimp',8,'Grilled shrimp'],
  ['tofu','⬜','Tofu',5,'Crispy tofu'],['bacon','🥓','Bacon',6,'Crispy bacon'],['salmon','🐟','Salmon fillet',10,'Baked salmon'],
  ['sausage','🌭','Sausages',6,'Grilled sausages'],['crab','🦀','Crab',9,'Steamed crab']
 ],
 [
  ['tea','🍵','Green tea',3,'Iced green tea'],['cocoa','☕','Cocoa',4,'Hot cocoa'],['juice','🧃','Apple juice',3,'Apple ice pops'],
  ['coconut','🥥','Coconut milk',5,'Coconut pudding'],['water','💧','Spring water',1,'Crushed ice'],['coffee','☕','Coffee',4,'Iced coffee']
 ],
 [
  ['chocolate','🍫','Chocolate',5,'Chocolate fondue'],['vanilla','🍦','Ice cream',5,'Ice cream sundae'],['cookie','🍪','Cookies',3,'Cookie crumble'],
  ['cake','🍰','Sponge cake',6,'Cake pops'],['sweets','🍬','Fruit candy',2,'Candy glass'],['donut','🍩','Donut',4,'Toasted donut'],
  ['pie','🥧','Fruit pie',5,'Warm fruit pie'],['popcorn','🍿','Popping corn',3,'Popcorn']
 ]
];
export const produce=Object.fromEntries(stock.flatMap((items,i)=>items.map(([id,...data])=>[id,[...data,i]])));
const combos=[
 ['🍕','Margherita pizza','flour tomato cheese'],['🥞','Breakfast pancakes','eggs milk flour'],['🥗','Garden salad','tomato cucumber pepper'],
 ['🥪','Grilled cheese','roll cheese'],['🍔','Harbor burger','bagel steak cheese'],['🌮','Sunset tacos','flatbread chicken avocado'],
 ['🍝','Tomato spaghetti','pasta tomato garlic'],['🍜','Chicken ramen','noodles chicken eggs'],['🍚','Fried rice','rice eggs peas'],
 ['🍧','Berry sundae','vanilla berries'],['🥤','Island smoothie','mango banana coconut'],['🥔','Loaded potato','potato cheese bacon'],
 ['🍲','Vegetable stew','onion carrot potato'],['🍤','Lemon shrimp','shrimp lemon butter'],['🥑','Avocado toast','baguette avocado'],
 ['🧁','Chocolate cupcakes','chocolate eggs flour'],['🍳','Mushroom omelet','eggs mushroom cheese'],['🍞','Garlic bread','baguette garlic butter'],
 ['🍌','Banana split','banana vanilla chocolate'],['🥧','Apple pie','apple flour butter'],['🍗','Honey chicken','honey chicken'],
 ['🥣','Berry breakfast bowl','berries yogurt oats'],['🍋','Lemonade','water lemon honey'],['🍛','Island curry','rice tofu coconut']
];
export const cookbook=[
 ...combos.map(([art,name,ids])=>({art,name,items:ids.split(' ')})),
 ...Object.entries(produce).map(([id,[art,,,name]])=>({art,name,items:[id]}))
];
export const ready=(s,dish)=>dish.items.every(id=>s.food[id]>0);
export function cookGroceries(s,index){
 const dish=cookbook[index];
 if(!s.home||s.trip||!['Kitchen','Upstairs kitchen'].includes(s.room)||s.meal||!dish||!ready(s,dish))return false;
 for(const id of dish.items)if(!--s.food[id])delete s.food[id];
 s.meal={name:dish.name,art:dish.art,ingredients:[...dish.items]};
 s.dishes=(s.dishes||0)+1;
 return true;
}
export const priceAt=(t,id)=>{
 const category=produce[id][4],market=placeAt(t)?.id;
 const deal=market==='fresh'?category===2||category===3:market==='sun'?category===6||category===7:false;
 return Math.max(1,produce[id][2]-(deal?1:0));
};
export function enterStore(t){
 if(!nearMarket(t))return false;
 t.mode='store';t.shopX=0;t.shopZ=4.96;t.walk=null;return true;
}
export function leaveStore(t){
 t.mode='foot';t.walk=null;t.x=t.outsideX??t.x;t.z=0;
}
export const shelves=sections.map((name,i)=>({name,x:(i%4-1.5)*3.46,z:i<4?1.57:-2.76}));
export function storeWalk(t,dt,x,z){
 const clear=(u,v)=>Math.abs(u)<7.24&&Math.abs(v)<5.97&&!shelves.some(r=>Math.abs(r.x-u)<1.62&&Math.abs(r.z-v)<1.01);
 const n=Math.max(1,Math.ceil(dt*40));
 for(let i=0;i<n;i++){
  const u=t.shopX+x*dt*5/n,v=t.shopZ+z*dt*5/n;
  if(clear(u,t.shopZ))t.shopX=u;
  if(clear(t.shopX,v))t.shopZ=v;
 }
}
export function nearShelf(t){
 return shelves.findIndex(r=>Math.abs(t.shopX-r.x)<1.78&&Math.abs(t.shopZ-r.z)<2.4);
}
export function buyFood(s,id){
 const item=produce[id],t=s.trip;
 if(!Object.hasOwn(produce,id)||t?.mode!=='store'||!['market','cafe'].includes(placeAt(t)?.kind)||s.hours>=19)return false;
 const price=priceAt(t,id);
 if(s.money<price)return false;
 s.money-=price;s.food[id]=(s.food[id]||0)+1;
 return true;
}
export function useFood(s,id,share){
 if(!produce[id]||!s.food[id])return false;
 if(share&&(!s.home||s.trip||s.hours>=19))return false;
 if(!--s.food[id])delete s.food[id];
 if(share)s.bonds=s.bonds.map(n=>n+1);
 s.snacks++;
 return true;
}
