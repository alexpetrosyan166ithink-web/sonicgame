// North and west are positive road distances. All roads meet at named
// intersections shared by the GPS, traffic signals, cars and city models.
export const streets={
 coast:{name:'Coast Road',axis:'north',at:0,min:-12,max:132},
 garden:{name:'Garden Road',axis:'north',at:-72,min:-12,max:102},
 homeway:{name:'House Lane',axis:'west',at:-12,min:-72,max:0},
 palm:{name:'Palm Avenue',axis:'north',at:72,min:-14,max:204},
 civic:{name:'Civic Boulevard',axis:'north',at:144,min:-14,max:204},
 bay:{name:'Bay Street',axis:'west',at:30,min:-72,max:144},
 harbor:{name:'Harbor Drive',axis:'west',at:102,min:-72,max:1360},
 lake:{name:'Lake Street',axis:'west',at:174,min:72,max:144}
};
export const destinations=[
 ['house','Island House','coast',0,'home','🏠','Your house, aquarium and dock BBQ'],
 ['marina','Marina · Your sub','coast',132,'pier','⚓','Board your submarine'],
 ['coral','Coral Market','coast',59,'market','🍍','Fruit, vegetables and island favorites'],
 ['fresh','Bay Supermarket','bay',32,'market','🥐','Fresh bread and breakfast foods'],
 ['sun','Sunrise Foods','palm',128,'market','🍓','Groceries, treats and cold drinks'],
 ['hospital','Azure Hospital','palm',55,'hospital','🏥','Visit the dive clinic for a free air refill'],
 ['station','Central Station','civic',136,'train','🚆','Watch the coastal express at Platform 1'],
 ['police','Police Station','civic',78,'police','🚓','See your driving record and road rules'],
 ['fire','Fire Station','palm',81,'fire','🚒','Meet the harbor rescue team'],
 ['school','Island School','palm',151,'school','🎒','Take a marine science quiz'],
 ['cityhall','City Hall','civic',52,'hall','🏛️','Check your city explorer awards'],
 ['library','Ocean Library','lake',112,'library','📚','Browse your ocean index'],
 ['park','Fountain Park','bay',109,'park','🌳','Fountains, gardens and fresh air'],
 ['cafe','Pier Café','harbor',31,'cafe','☕','Sandwiches, drinks and ice cream'],
 ['garage','Auto Garage','harbor',111,'garage','🔧','Set up your car'],
 ['beach','Sunset Point','harbor',1330,'view','🌅','Take the long bridge for a 200 mph drive'],
 ['courtyard','House Road Loop','homeway',-36,'park','🏡','Drive the streets beside your house and parking'],
 ['garden','Garden Square','garden',60,'park','🌳','Reach the city by the new residential roads']
].map(([id,name,road,d,kind,icon,info])=>({id,name,road,d,kind,icon,info}));
export const byId=Object.fromEntries(destinations.map(place=>[place.id,place]));
export const junctions=[
 ['coast','bay','light'],['coast','harbor','light'],
 ['palm','bay','stop'],['palm','harbor','light'],['palm','lake','stop'],
 ['civic','bay','stop'],['civic','harbor','light'],['civic','lake','stop'],
 ['coast','homeway','stop'],['garden','homeway','stop'],['garden','bay','light'],['garden','harbor','stop']
].map(([n,w,rule],id)=>({id,n,w,rule,x:-streets[n].at,z:-streets[w].at,at:{[n]:streets[w].at,[w]:streets[n].at}}));
export const busStops=[['palm',8],['palm',66],['palm',144],['civic',114],['civic',61],['civic',7]];
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export const currentRoad=t=>t.street||'coast';
export const placeAt=t=>destinations.find(p=>p.road===currentRoad(t)&&p.d===t.d);
export const coastBend=d=>d<=30||d>=102?0:3.25*Math.sin(Math.PI*(d-30)/72)**2;
export const curve=(road,d)=>road==='coast'?coastBend(d):0;
export const hazards=[
 [284,1,'Cones'],[393,-1,'Rocks'],[531,1,'Rocks'],[702,-1,'Roadworks'],
 [843,1,'Cones'],[990,-1,'Rocks'],[1140,1,'Roadworks'],[1241,-1,'Cones']
].map(([d,side,name])=>({d,side,name}));
export function nextHazard(t){
 if(currentRoad(t)!=='harbor')return;
 return hazards.find(h=>(h.d-t.d)*t.dir>0&&(h.d-t.d)*t.dir<Math.min(88,32+Math.abs(t.speed)*.69));
}
export function ridge(d){
 const x=clamp(d-215,0,1080),wave=Math.sin(Math.PI*x/1080);
 return {y:wave*wave*(19+11*Math.sin(x*.021)+3*Math.cos(x*.036)),bend:wave*wave*18*Math.sin(x*.016)};
}
export function point(road,d,side=0){
 const r=streets[road];
 if(road==='harbor'&&d>200){
  const a=ridge(d),b=ridge(d+.1);
  return {x:-d,z:-r.at-side+a.bend,y:a.y,yaw:Math.PI*.5+Math.atan((b.bend-a.bend)*10),pitch:Math.atan((b.y-a.y)*10)};
 }
 if(r.axis==='west')return {x:-d,z:-r.at-side,yaw:Math.PI/2};
 const derivative=(curve(road,d+.05)-curve(road,d-.05))*10;
 return {x:-r.at+curve(road,d)+side,z:-d,yaw:-Math.atan(derivative)};
}
// Dijkstra on the junctions plus two temporary positions along the streets.
// Collinear edges are merged to avoid interrupting straight-line travel.
export function routeTo(road,d,dest){
 const nodes=[{at:{[road]:d}},...junctions,{at:{[dest.road]:dest.d}}];
 const distance=nodes.map(()=>Infinity),seen=new Set(),prev=[];
 distance[0]=0;
 while(seen.size<nodes.length){
  let i=-1;
  for(let j=0;j<nodes.length;j++)if(!seen.has(j)&&(i<0||distance[j]<distance[i]))i=j;
  if(i===nodes.length-1)break;
  seen.add(i);
  for(const key of Object.keys(nodes[i].at)){
   for(let j=0;j<nodes.length;j++){
    const a=nodes[i].at[key],b=nodes[j].at[key];
    if(b===undefined||seen.has(j))continue;
    const next=distance[i]+Math.abs(a-b);
    if(next<distance[j]){
     distance[j]=next;prev[j]={i,road:key,from:a,to:b};
    }
   }
  }
 }
 const route=[];
 for(let j=nodes.length-1;j;){
  const {i,road,from,to}=prev[j];j=i;
  if(from===to)continue;
  if(route[0]?.road===road)route[0].from=from;
  else route.unshift({road,from,to});
 }
 return route;
}
export const legSign=leg=>Math.sign(leg.to-leg.from);
export function nextTurn(t){
 const next=t.route?.[t.leg+1];
 if(!next)return;
 const a=point(t.route[t.leg].road,t.route[t.leg].to).yaw+(legSign(t.route[t.leg])<0?Math.PI:0);
 const b=point(next.road,next.from).yaw+(legSign(next)<0?Math.PI:0);
 return Math.sin(b-a)>0?'Left':'Right';
}
export function routePoint(t,offset=0,side=t.lane){
 if(t.car){
  if(!offset)return {...t.car};
  const trail=t.trail||[];
  let left=Math.abs(offset),last=t.car;
  for(let i=trail.length-1;i>=0;i--){
   const p=trail[i],distance=Math.hypot(last.x-p.x,last.z-p.z);
   if(distance>=left&&distance>0){
    const u=left/distance,a=Math.atan2(Math.sin(p.yaw-last.yaw),Math.cos(p.yaw-last.yaw));
    return {x:last.x+(p.x-last.x)*u,z:last.z+(p.z-last.z)*u,y:(last.y||0)+((p.y||0)-(last.y||0))*u,yaw:last.yaw+a*u,pitch:p.pitch||0};
   }
   left-=distance;last=p;
  }
  // Before a trail exists, line up behind the parked player.
  const p=last;
  return {...p,x:p.x+left*Math.sin(p.yaw),z:p.z+left*Math.cos(p.yaw)};
 }
 let n=t.leg||0,leg=t.route?.[n],dir=t.dir||1,d=t.d+offset*dir;
 if(!leg||t.mode!=='drive'){
  const p=point(currentRoad(t),d,side);
  p.pitch=(p.pitch||0)*dir;
  p.yaw=t.parkYaw??(p.yaw+(dir<0?Math.PI:0));return p;
 }
 while((d-leg.to)*dir>0&&t.route[n+1]){
  const extra=(d-leg.to)*dir;
  leg=t.route[++n];dir=legSign(leg);d=leg.from+dir*extra;
 }
 while((d-leg.from)*dir<0&&n>0){
  const extra=(leg.from-d)*dir;
  leg=t.route[--n];dir=legSign(leg);d=leg.to-dir*extra;
 }
 const radius=6;
 const before=(leg.to-d)*dir,after=(d-leg.from)*dir;
 let p=point(leg.road,d);p.yaw+=dir<0?Math.PI:0;
 p.pitch=(p.pitch||0)*dir;
 const k=before<radius&&t.route[n+1]?n:after<radius&&n>0?n-1:-1;
 if(k>=0){
  const a=t.route[k],b=t.route[k+1],u=clamp(.5+(k===n?-before:after)/(2*radius),0,1);
  const v=1-u,center=point(a.road,a.to);
  const start=point(a.road,a.to-legSign(a)*radius),end=point(b.road,b.from+legSign(b)*radius);
  for(const key of ['x','z'])p[key]=v*v*start[key]+2*u*v*center[key]+u*u*end[key];
  p.yaw=Math.atan2(v*(start.x-center.x)+u*(center.x-end.x),v*(start.z-center.z)+u*(center.z-end.z));
 }
 p.x+=side*t.dir*Math.cos(p.yaw);p.z-=side*t.dir*Math.sin(p.yaw);
 return p;
}
export const mph=speed=>Math.round(Math.abs(speed)/.44704);
export const limit=(road,d)=>road==='harbor'&&d>181?200:35;
export const signal=(j,road,time)=>{
 if(j.rule==='stop')return 'stop';
 const u=(time+j.id*3.25+(j.w===road?8:0))%16;
 return u<6.5?'green':u<8?'amber':'red';
};
// The signed distance is from the front bumper to the painted line.
export function upcoming(t,sign=t.dir){
 const road=currentRoad(t);
 let best;
 for(const junction of junctions){
  const gap=sign*(junction.at[road]-t.d)-9;
  if(!Number.isFinite(gap)||gap<-.001||gap>50||best&&gap>=best.gap)continue;
  best={junction,gap,color:signal(junction,road,t.clock||0)};
 }
 return best;
}
export function traffic(t,dt,before,velocity){
 const road=currentRoad(t),previous=t.clock||0;
 t.clock=previous+dt;
 const direction=Math.sign(t.d-before)||t.dir;
 const ahead=upcoming({...t,d:before},direction);
 const key=ahead?road+'/'+ahead.junction.id+'/'+direction:null;
 if(t.line!==key){t.waited=0;t.line=key}
 if(ahead?.color==='stop'&&ahead.gap<13&&Math.abs(velocity)<.1)t.waited+=dt;
 const chase=reason=>{
  if(t.police||t.grace>0)return;
  t.police={reason,age:0,stopped:0};
 };
 t.grace=Math.max(0,(t.grace||0)-dt);
 if(ahead&&Math.abs(t.d-before)>ahead.gap+.001){
  const at=previous+dt*clamp(ahead.gap/Math.abs(t.d-before),0,1);
  const color=signal(ahead.junction,road,at);
  if(color==='red')chase('Red light');
  if(color==='stop'&&t.waited<.65)chase('Missed stop sign');
 }
 t.speeding=mph(velocity)>limit(road,t.d)+2?(t.speeding||0)+dt:0;
 if(t.speeding>.85)chase('Speeding');
}
export function patrol(state,dt){
 const t=state.trip,p=t?.police;
 if(t?.custody){
  t.custody.remaining=Math.max(0,t.custody.remaining-dt);
  if(!t.custody.remaining){
   t.custody=null;t.mode='foot';t.grace=12;t.speeding=0;
   return {type:'released'};
  }
  return;
 }
 if(!p)return;
 p.age+=dt;
 p.stopped=Math.abs(t.speed)<.1?p.stopped+dt:0;
 if(p.stopped>=1.35||p.age>=24){
  state.arrests=(state.arrests||0)+1;
  state.lastArrest=p.reason;
  t.police=null;t.speeding=0;t.speed=0;
  t.custody={reason:p.reason,remaining:7};
  return {type:'arrest',reason:p.reason};
 }
}
