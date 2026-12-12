import {destinations,byId,junctions,streets,busStops,point,currentRoad,routePoint,routeTo,placeAt,limit,mph,clamp,nextHazard,upcoming} from './city.js';
import {target} from './road.js';

const mapX=x=>x< -172?38+(x+172)*.018:210+x;
const coords=p=>[mapX(p.x),p.x< -200?116+(p.z+102)*.12:218+p.z];
function trace(road,from,to){
 const n=Math.max(1,Math.ceil(Math.abs(to-from)/5));
 return Array.from({length:n+1},(_,i)=>coords(point(road,from+(to-from)*i/n)));
}
const path=vertices=>vertices.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
export function pinAt(u,v){
 let best=Infinity,pin;
 for(const [road,r] of Object.entries(streets)){
  const d=clamp(r.axis==='west'?(u<38?172+(38-u)/.018:210-u):218-v,r.min,r.max);
  const [x,y]=coords(point(road,d)),dist=Math.hypot(x-u,y-v);
  if(dist>=best)continue;
  best=dist;
  // Leave the intersection itself clear when parking at an arbitrary pin.
  let safe=d;
  for(const j of junctions){
   const center=j.at[road];
   if(Math.abs(safe-center)<11)safe=center+(center===r.max||safe<center&&center!==r.min?-11:11);
  }
  const known=destinations.find(p=>p.road===road&&Math.abs(p.d-safe)<5);
  pin=known||{road,d:Math.round(safe),name:r.name+' pin',kind:'pin',id:'pin'};
 }
 return pin;
}
export function mapMarkup(t,goal){
 const start=point(currentRoad(t),t.d),here=coords(start);
 const line=(points,c,w)=>'<polyline points="'+path(points)+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
 const legs=routeTo(currentRoad(t),t.d,goal);
 const roads=Object.entries(streets).map(([road,r])=>trace(road,r.min,r.max));
 const preview=legs.flatMap(l=>trace(l.road,l.from,l.to));
 const dest=coords(point(goal.road,goal.d));
 const km=legs.reduce((n,l)=>n+Math.abs(l.from-l.to),0);
 const dot=(xy,r,c)=>'<circle cx="'+xy[0]+'" cy="'+xy[1]+'" r="'+r+'" fill="'+c+'" stroke="#fcffff" stroke-width="1.1"/>';
 const pins=destinations.map((p,i)=>{
  const [x,y]=coords(point(p.road,p.d));
  return '<g data-pin="'+p.id+'"><circle cx="'+x+'" cy="'+y+'" r="9" fill="transparent"/>'+
   dot([x,y],5.9,p.id===goal.id?'#f09a19':'#0c5578')+'<text x="'+x+'" y="'+(y+2.35)+'" text-anchor="middle" font-size="6.8" fill="white">'+(i+1)+'</text></g>';
 }).join('');
 const blocks=Array.from({length:3},(_,i)=>Array.from({length:2},(_,j)=>'<rect x="'+(76+j*72)+'" y="'+(52+i*72)+'" width="52" height="54" rx="5" fill="'+(i===2?'#8ac4a0':'#499e96')+'"/>').join('')).join('');
 return '<div class="atlas"><div><svg id="cityMap" role="img" aria-label="Port Azure streets. Tap a place or a road." viewBox="0 0 326 246">'+
  '<rect width="326" height="246" rx="8" fill="#106692"/><rect x="48" y="-2" width="261" height="259" rx="14" fill="#75bb99"/>'+blocks+
  roads.map(p=>line(p,'#376070',7)).join('')+roads.map(p=>line(p,'#d7e7dc',4.3)).join('')+
  busStops.map(([r,d])=>dot(coords(point(r,d,5)),1.84,'#ffae2c')).join('')+
  (preview.length?line(preview,'#04405f',5)+line(preview,'#15f6d7',3.1):'')+
  '<g fill="#155461" font-size="5.45" text-anchor="middle"><text x="102" y="63">CIVIC PARK</text><text x="174" y="63">NORTH END</text><text x="102" y="152">OLD TOWN</text><text x="174" y="152">PORT AZURE</text></g>'+
  '<g fill="#efffff" font-size="6"><text x="6" y="99">RIDGE</text><text x="6" y="107">BRIDGE</text><text x="6" y="215">N ↑</text></g>'+
  dot(dest,8.32,'#ffb32c')+pins+dot(here,3.3,'#fb3957')+'</svg><small>Tap a road to drop a pin. The red dot is you.</small></div>'+
  '<div class="stops">'+destinations.map((p,i)=>'<button class="btn stopChoice '+(goal.id===p.id?'active':'')+'" data-go="preview:'+p.id+'"><b>'+(i+1)+'</b> '+p.icon+' '+p.name+'</button>').join('')+'</div></div>'+
  '<div class="line pinPreview"><div><strong>'+goal.name+' · '+Math.round(km)+' m</strong><small>'+(goal.info||'Park by the nearest curb')+'</small></div>'+
  '<button data-go="navigate" class="primary" '+(!legs.length?'disabled':'')+'>'+(legs.length?'Set GPS':'You’re here')+'</button></div>';
}
export function mapClick(svg,e){
 const id=e.target.closest('[data-pin]')?.dataset.pin;
 if(id)return byId[id];
 const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
 const local=p.matrixTransform(svg.getScreenCTM().inverse());return pinAt(local.x,local.y);
}
export function drawGps(canvas,t){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const here=routePoint(t),scale=here.x< -220?.68:1.54;
 c.clearRect(0,0,w,h);
 const draw=(list,col,width)=>{
  c.beginPath();c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';
  for(const p of list)c.lineTo(w/2+(p.x-here.x)*scale,h/2+(p.z-here.z)*scale);
  c.stroke();
 };
 for(const [road,r] of Object.entries(streets))draw([point(road,r.min),point(road,r.max)],'#53869c',6);
 const line=[here];
 if(t.route)for(const leg of t.route.slice(t.leg))line.push(point(leg.road,leg.to));
 draw(line,'#4cf4c9',8);
 c.save();c.translate(w/2,h/2);c.rotate(-here.yaw);
 c.fillStyle='#fc4755';c.strokeStyle='white';c.lineWidth=2;
 c.beginPath();c.moveTo(0,-13);c.lineTo(-10,9);c.lineTo(0,5);c.lineTo(10,9);c.closePath();c.fill();c.stroke();c.restore();
}
export function dash(canvas,t){
 const speed=mph(t.speed),max=limit(currentRoad(t),t.d);
 const id=[speed,max,t.limited].join();
 if(canvas.dataset.stamp===id)return;
 canvas.dataset.stamp=id;
 canvas.setAttribute('aria-label',speed+' miles per hour · Speed limit '+max);
 const c=canvas.getContext('2d');
 c.clearRect(0,0,320,218);c.save();c.translate(160,150);
 c.fillStyle='#041f37ed';c.beginPath();c.roundRect(-156,-144,312,207,54);c.fill();
 const arc=(end,color,width)=>{
  c.beginPath();c.lineWidth=width;c.lineCap='round';c.strokeStyle=color;c.arc(0,0,121,Math.PI,Math.PI*(1+end));c.stroke();
 };
 arc(1,'#5485a2',11);if(speed)arc(speed/200,speed>max?'#ff6d55':'#49efc6',12);
 c.textAlign='center';c.fillStyle='white';c.font='800 18px Nunito,Arial';
 for(let n=0;n<=200;n+=10){
  const a=Math.PI*(1+n/200),x=Math.cos(a),y=Math.sin(a);
  c.lineWidth=n%50?2:4;c.strokeStyle='white';c.beginPath();c.moveTo(x*113,y*113);c.lineTo(x*105,y*105);c.stroke();
  if(n%50===0)c.fillText(n,x*87,y*87+5);
 }
 const a=Math.PI*(1+speed/200);
 c.strokeStyle='#ff6858';c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.lineTo(104*Math.cos(a),104*Math.sin(a));c.stroke();
 c.font='1000 53px Nunito,Arial';c.strokeStyle='#041f37';c.lineWidth=9;c.strokeText(speed,0,7);c.fillText(speed,0,7);
 c.font='900 21px Nunito,Arial';c.fillStyle='#ffe48c';c.fillText('MPH   ·   LIMIT '+max,0,43);c.restore();
}
export function alertText(t){
 if(t.police)return ['police','🚓 '+t.police.reason+' · '+(t.police.stopped?'Stay stopped · Officer approaching':'Pull over · Police pursuit')];
 if(t.bump>0)return ['stop','Obstacle · Slow down'];
 const hazard=nextHazard(t);
 if(hazard)return ['amber',hazard.name+' · Keep '+(hazard.side*t.dir>0?'left':'right')];
 if(t.speeding>0)return ['amber','Above the speed limit'];
 const info=upcoming(t,t.speed<0?-t.dir:t.dir);
 if(!info)return ['',''];
 const {color,gap}=info;
 const label=color==='stop'?t.waited>=.65?'Stopped · Go':'STOP · Wait 1 second':color==='red'?'Red · Stop':color==='amber'?'Amber · Slow':'Green · Go';
 return [color==='stop'&&t.waited>=.65?'green':color,label+' · '+Math.ceil(gap)+' m'];
}
