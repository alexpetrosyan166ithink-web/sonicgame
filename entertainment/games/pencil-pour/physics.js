(function(root){
const levels=[
 {name:"First drip",tap:150,cup:490,y:340,ink:510,guide:[[90,125],[455,310]],rocks:[]},
 {name:"Across the page",tap:665,cup:190,y:350,ink:620,guide:[[725,115],[225,320]],rocks:[]},
 {name:"Over the block",tap:120,cup:650,y:360,ink:690,guide:[[70,110],[615,320]],rocks:[[320,260,110,120]]},
 {name:"Two steps",tap:180,cup:600,y:355,ink:620,guide:[[120,115],[370,195],[565,320]],rocks:[[210,260,130,130],[425,340,90,85]]},
 {name:"Reverse route",tap:620,cup:220,y:300,ink:530,guide:[[680,110],[255,265]],rocks:[[400,235,90,170]]},
 {name:"The long way",tap:90,cup:710,y:370,ink:760,guide:[[35,110],[315,165],[675,335]],rocks:[[160,235,120,170],[430,295,145,110]]}
];
function getLevel(i){
 if(i<levels.length)return levels[i];
 const tricky=(i+1)%20===0, flip=i%2===0;
 const tap=85+(i*37%65), cup=640+(i*53%70), y=345+(i*13%25);
 const guide=tricky?[[tap-45,100],[tap+110,150],[cup-205,195],[cup-35,y-35]]:[[tap-45,115],[cup-35,y-35]];
 const rocks=tricky?[[tap+55,195,115,170],[cup-235,245,80,155],[cup-125,290,55,125]]:[[tap+120,275,90,120]];
 const length=guide.slice(1).reduce((s,b,j)=>s+Math.hypot(b[0]-guide[j][0],b[1]-guide[j][1]),0);
 return {name:tricky?"Tricky challenge!":"Water workshop "+(i+1),tricky,tap:flip?800-tap:tap,cup:flip?800-cup:cup,y,ink:Math.ceil(length*(tricky?1.055:1.23)),guide:guide.map(([x,y])=>[flip?800-x:x,y]),rocks:rocks.map(([x,y,w,h])=>[flip?800-x-w:x,y,w,h])};
}
const total=100,target=70, radius=4;
function segments(lines){return lines.flatMap(line=>line.slice(1).map((b,i)=>{const a=line[i];return {ax:a[0],ay:a[1],bx:b[0],by:b[1]};}));}
function walls(rocks){return rocks.flatMap(([x,y,w,h])=>segments([[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]]));}
function create(level,lines){return {level,edges:segments(lines).concat(walls(level.rocks)),drops:[],spawned:0,filled:0,lost:0,t:0};}
function step(s){
 s.t++;
 if(s.spawned<total && s.t%4===0){let i=s.spawned++;s.drops.push({x:s.level.tap+Math.sin(i*2.4)*8,y:58,vx:Math.cos(i*1.8)*.12,vy:0});}
 const l=s.level;
 for(const p of s.drops){
 if(p.done)continue;
 for(let k=0;k<3;k++){
 p.vx=Math.max(-1.8,Math.min(1.8,p.vx*.995));p.vy=Math.min(6,p.vy+.075);p.x+=p.vx;p.y+=p.vy;
 for(const e of s.edges){
 const dx=e.bx-e.ax,dy=e.by-e.ay,len=dx*dx+dy*dy;if(!len)continue;
 const t=Math.max(0,Math.min(1,((p.x-e.ax)*dx+(p.y-e.ay)*dy)/len));
 const x=e.ax+t*dx,y=e.ay+t*dy,ox=p.x-x,oy=p.y-y,d=Math.hypot(ox,oy);
 if(d<radius+3&&d>.0001){const nx=ox/d,ny=oy/d;p.x=x+nx*(radius+3);p.y=y+ny*(radius+3);const v=p.vx*nx+p.vy*ny;if(v<0){p.vx-=v*nx;p.vy-=v*ny;}p.vx*=.994;p.vy*=.994;}
 }
 if(p.y>=l.y && p.y<l.y+85 && Math.abs(p.x-l.cup)<48){p.done=true;s.filled++;break;}
 if(p.y>500||p.x<-30||p.x>830){p.done=true;s.lost++;break;}
 }
 }
}
root.PourPhysics={levels,getLevel,total,target,create,step};
})(typeof module!=="undefined"?module.exports:globalThis);
