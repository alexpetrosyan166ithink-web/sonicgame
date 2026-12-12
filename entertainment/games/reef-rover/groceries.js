import {nearMarket} from './road.js';

export const produce={
 apple:['🍎','Red apple',3],
 baguette:['🥖','Fresh bread',5],
 lemon:['🍋','Lemon',2],
 tomato:['🍅','Tomato',2],
 grapes:['🍇','Grapes',4],
 corn:['🌽','Sweet corn',3],
 pepper:['🫑','Bell pepper',3],
 pineapple:['🍍','Pineapple',6]
};
export function buyFood(s,id){
 const item=produce[id];
 if(!item||!s.trip||!nearMarket(s.trip)||s.hours>=19||s.money<item[2])return false;
 s.money-=item[2];s.food[id]=(s.food[id]||0)+1;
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
