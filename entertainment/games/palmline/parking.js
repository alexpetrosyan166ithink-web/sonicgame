export const homeGarage={x:0,z:-8.1,yaw:0,id:'garage',name:'Home garage'}
export const homeBays=[
  ...[0,-2.8,2.8].map((x,id)=>({id,x,z:-8.1,yaw:0,width:2.8,depth:6.2})),
  ...[-6.4,-3.2,0,3.2,6.4].map((x,i)=>({id:i+3,x,z:22.1,yaw:Math.PI,width:3.2,depth:6.4}))
]
export const garageSign={x:0,z:-12.4}
export const garageSigns=[garageSign,{x:0,z:5.35}]
export const parkingSurfaces=[
  {x:0,z:-8.1,w:8.4,d:6.2},
  {x:0,z:17,w:20,d:18.6},
  ...[-8.35,8.35].map(x=>({x,z:2.5,w:3,d:30}))
]
