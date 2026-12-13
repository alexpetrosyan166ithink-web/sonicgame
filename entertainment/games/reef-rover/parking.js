import * as T from './vendor/three.module.min.js';
import {box,mesh,put,group,batch,canvasTexture,PI} from './models.js';
import {coupe} from './coupe.js';
import {realisticBatch} from './visuals.js';

export const bays=[{name:'Alex',x:-22.4},{name:'Nia',x:-18.9},{name:'Kai',x:-15.4}];
export const parkingDoor=[-24,-.8];
export const parkingBlocks=bays.map(({x})=>({left:x-1.56,right:x+1.56,back:-3.69,front:2.31}));

export function houseParking(scene,state){
 const root=group(scene),pavement=new T.Group();
 box(pavement,0x495766,-19.85,-.15,.05,12.4,.3,10.1);
 box(pavement,0xc8bfa9,-13.69,-.14,2.76,3.16,.28,1.58);
 // A level paved passage meets the lower balcony through its open railing.
 for(let i=0;i<7;i++)box(pavement,0xa89c86,-15.16+i*.48,.008,2.76,.025,.012,1.56);
 for(const x of [-24.15,-20.65,-17.15,-13.65]){
  box(pavement,0xf6f4dc,x,.014,-.7,.08,.023,5.34);
 }
 box(pavement,0xf6f4dc,-18.9,.014,-3.37,10.6,.023,.08);
 for(const {x} of bays){
  box(pavement,0xd0c7ac,x,.105,-3.04,1.63,.21,.18);
  for(const side of [-1,1])box(pavement,0xf5c755,x+side*.5,.215,-3.04,.16,.025,.19);
 }
 for(const z of [-4.9,4.98])box(pavement,0xdbcfb5,-19.85,-.02,z,12.4,.23,.18);
 box(pavement,0x414d5a,-34,-.19,2.95,17,.26,4.05);
 for(let x=-40;x<-26;x+=2.6)box(pavement,0xeedbad,x,-.052,2.95,1.48,.022,.09);
 put(root,realisticBatch(pavement));
 const player=put(root,coupe(),bays[0].x,.031,-.7);
 player.drive(0,0,0,false,false,[]);
 const cars=[player,...bays.slice(1).map((slot,i)=>{
  const car=put(root,player.neighbor(i),slot.x,.031,-.7);car.roll(0,0,false);return car;
 })];
 for(const [i,{x,name}] of bays.entries()){
  const label=canvasTexture(256,80,(c,w,h)=>{
   c.fillStyle='#f8efd5';c.font='bold 44px Arial';c.textAlign='center';
   c.fillText(i?name.toUpperCase():(state.playerName||name).toUpperCase(),w/2,55,w-10);
  });
  const text=mesh(root,new T.PlaneGeometry(2.41,.75),new T.MeshBasicMaterial({map:label,transparent:true}),x,.034,2.56);
  text.rotation.x=-PI/2;
 }
 return {root,cars};
}
