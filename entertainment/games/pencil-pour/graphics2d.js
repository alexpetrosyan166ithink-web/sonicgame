/* Canvas liquid surface: samples are merged into a continuous density field,
   with refraction, edge highlights and ripples. No particle circles are drawn. */
// Decorative headroom and ground do not change the 900 x 700 physics world.
const W=900,H=700,VH=930,TOP=60,FW=360,FH=280,S=W/FW;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class WorkshopView {
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext("2d",{alpha:false});
  if(!this.ctx)throw Error("Canvas unavailable");
  this.base=document.createElement("canvas");this.base.width=W;this.base.height=VH;this.b=this.base.getContext("2d",{willReadFrequently:true});
  this.liquid=document.createElement("canvas");this.liquid.width=FW;this.liquid.height=FH;this.f=this.liquid.getContext("2d");
  this.image=this.f.createImageData(FW,FH);this.field=new Float32Array(FW*FH);
  this.smooth=new Float32Array(FW*FH);
  this.mask=document.createElement("canvas");this.mask.width=FW;this.mask.height=FH;
  this.m=this.mask.getContext("2d",{willReadFrequently:true});
  this.lines=[];this.skin={id:"classic",color:"#efae36"};this.tip=null;this.dirty=true;
  this.assets={};this.sips=new Map();this.seenSips=new Set();
  this.drinkUntil=0;this.drinkStart=0;this.lastFilled=0;
  this.reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
  this.ready=Promise.all(["jungle","monkey","cheetah"].map(name=>new Promise((resolve,reject)=>{
   const img=new Image();img.onload=()=>{this.assets[name]=img;resolve();};img.onerror=()=>reject(Error("Jungle artwork could not load: "+name));
   img.src=new URL("./assets/"+(name==="cheetah"?"cheetah-head":name)+".png",import.meta.url).href;
  }))).then(()=>{canvas.dataset.artReady="true";this.dirty=true;});
  Object.assign(canvas.dataset,{worldWidth:W,sceneHeight:VH,worldTop:TOP});
  this.kernel=[];for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const q=1-(x*x+y*y)/16;if(q>0)this.kernel.push([x,y,q*q*.65]);}
  this.poolKernel=[];for(let y=-2;y<=2;y++)for(let x=-7;x<=7;x++){const q=1-x*x/49-y*y/4;if(q>0)this.poolKernel.push([x,y,q*q*.65]);}
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);this.resize();
 }
 resize(){
  const r=this.canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  this.canvas.width=Math.max(1,Math.round(r.width*dpr));this.canvas.height=Math.max(1,Math.round(r.height*dpr));
  this.scale=Math.min(r.width/W,r.height/VH);this.ox=(r.width-W*this.scale)/2;this.oy=(r.height-VH*this.scale)/2+TOP*this.scale;this.dpr=dpr;
  this.ctx.setTransform(dpr*this.scale,0,0,dpr*this.scale,dpr*this.ox,dpr*this.oy);
  this.render(this.lastSim,this.lastTime||0);
 }
 point(clientX,clientY){
  const rect=this.canvas.getBoundingClientRect();
  return [(clientX-rect.left-this.ox)/this.scale,(clientY-rect.top-this.oy)/this.scale];
 }
 screenPoint(x,y){const rect=this.canvas.getBoundingClientRect();return [rect.left+this.ox+x*this.scale,rect.top+this.oy+y*this.scale];}
 setLevel(level){this.level=level;this.lines=[];this.tip=null;this.dirty=true;this.lastSim=null;this.sips.clear();this.seenSips.clear();}
 setLines(lines){this.lines=lines;this.dirty=true;}
 setSkin(skin){this.skin=skin;this.dirty=true;}
 setTip(tip){this.tip=tip;}
 path(ctx,points,color,width=2){if(!points.length)return;ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke();}
 rect(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
 text(ctx,text,x,y,size=11,color="#537184"){ctx.font=size+"px 'Segoe UI',Arial,sans-serif";ctx.fillStyle=color;ctx.fillText(text,x,y);}
 gradient(ctx,x,y,h,stops){const g=ctx.createLinearGradient(x,y,x,y+h);for(const [s,c] of stops)g.addColorStop(s,c);return g;}
 drawMonkeys(ctx){
  for(const x of this.level.sources){
   // The coconut lip is the sprite's anchor and the simulation's spawn point.
   const size=230/1536,mirror=x>450?-1:1;
   ctx.save();ctx.translate(x,60);ctx.scale(mirror,1);
   ctx.drawImage(this.assets.monkey,-1365*size,-690*size,1536*size,1024*size);
   ctx.restore();
  }
 }
 drawCheetah(ctx){
  const c=this.level.cup,scale=c.width/475;
  ctx.save();ctx.translate(c.x,c.y);ctx.scale(c.x<450?-1:1,1);
  // The two upward-facing lip tips are 475 source pixels apart.
  // Align their midpoint and width with the exact physics capture plane.
  ctx.scale(scale,scale);
  ctx.drawImage(this.assets.cheetah,-612,-148);
  ctx.restore();
 }
 drawBase(){
  const ctx=this.b,l=this.level;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,VH);
  ctx.save();ctx.translate(0,TOP);
  ctx.drawImage(this.assets.jungle,0,-TOP,W,VH);
  // A quiet patch of light keeps every pencil colour and water edge legible.
  const light=ctx.createLinearGradient(0,70,0,640);
  light.addColorStop(0,"#f7f6d40a");light.addColorStop(.48,"#f5f3d72e");light.addColorStop(1,"#f7f6d400");
  ctx.fillStyle=light;ctx.fillRect(38,70,824,570);
  for(const [rx,ry,w,h] of l.rocks){
   if(w<=0||h<=0)continue;
   ctx.save();ctx.shadowColor="#14392140";ctx.shadowBlur=6;ctx.shadowOffsetY=4;
   const bark=this.gradient(ctx,0,ry,h,[[0,"#aa8d50"],[.22,"#8b683a"],[.65,"#664b2d"],[1,"#49391f"]]);
   this.rect(ctx,rx,ry,w,h,3,bark,"#483d24");ctx.restore();
   ctx.save();ctx.beginPath();ctx.rect(rx+1,ry+1,w-2,h-2);ctx.clip();
   for(let j=0;j<3;j++){
    const pts=[];for(let x=rx;x<rx+w+9;x+=8)pts.push([x,ry+3+j*(h-4)/3+Math.sin(x*.073+j*3)*1.1]);
    this.path(ctx,pts,j===0?"#e0bd6a80":"#392d244a",.9);
   }
   for(let x=rx+22;x<rx+w-12;x+=63){ctx.beginPath();ctx.ellipse(x,ry+h*.58,5,Math.max(1,h*.13),0,0,Math.PI*2);ctx.strokeStyle="#3e301d80";ctx.lineWidth=1;ctx.stroke();}
   ctx.restore();
   // Moss stays inside the solid collision edge; openings remain unobstructed.
   const moss=[];for(let x=rx+3;x<=rx+w-3;x+=5)moss.push([x,ry+1.4+Math.sin(x*.19)*.7]);
   this.path(ctx,moss,"#678d3b",2.4);
  }
  l.gates.forEach((g,i)=>g.openings.forEach(x=>{
   for(const side of [-1,1])this.rect(ctx,x+side*(g.width/2+2)-1.5,g.y,3,15,1,l.tricky?"#e4ab46":"#adbe70");
   this.text(ctx,String(i+1).padStart(2,"0"),x-6,g.y+29,10,"#345335");
  }));
  this.drawMonkeys(ctx);this.drawCheetah(ctx);
  const c=l.cup;
  ctx.save();ctx.font="600 11px 'Segoe UI',Arial,sans-serif";
  const label="CHEETAH \u00b7 "+l.target+"%",labelWidth=ctx.measureText(label).width+22;
  const gap=c.width/2+40,labelX=clamp(c.x+(c.x<450?gap:-labelWidth-gap),45,W-labelWidth-45);
  this.rect(ctx,labelX,c.y+14,labelWidth,26,13,"#f8f5def0","#a6b378");
  this.text(ctx,label,labelX+11,c.y+31,11,"#315838");ctx.restore();
  for(const line of this.lines){
   ctx.save();ctx.shadowColor="#233e3445";ctx.shadowBlur=3;ctx.shadowOffsetY=3;
   this.path(ctx,line,"#f7f1d3",7.5);ctx.restore();
   let color=this.skin.id==="classic"?"#3a4630":this.skin.color;
   if(this.skin.id==="rainbow"){color=ctx.createLinearGradient(80,0,820,0);["#c64e4e","#d8ac33","#55a96a","#357bba","#9963b3"].forEach((c,i)=>color.addColorStop(i/4,c));}
   this.path(ctx,line,color,4.5);
  }
  ctx.restore();this.backdrop=ctx.getImageData(0,TOP,W,H).data;
  // Keep the reconstructed surface outside branches and pencil strokes.
  const mask=this.m;mask.setTransform(1,0,0,1,0,0);mask.clearRect(0,0,FW,FH);mask.scale(1/S,1/S);mask.fillStyle="#000";
  for(const r of l.rocks)mask.fillRect(...r);
  for(const line of this.lines)this.path(mask,line,"#000",5);
  this.blocked=mask.getImageData(0,0,FW,FH).data;this.dirty=false;
 }
 addDensity(x,y,weight=1,pool=null){
  const ix=Math.round(x/S),iy=Math.round(y/S);
  const nx=pool?.surfaceNX||0,ny=pool?.surfaceNY??-1;
  for(const [kx,ky,k] of pool?this.poolKernel:this.kernel){
   const px=ix+(pool?Math.round(-ny*kx+nx*ky):kx),py=iy+(pool?Math.round(nx*kx+ny*ky):ky);
   if(px>0&&px<FW-1&&py>0&&py<FH-1)this.field[py*FW+px]+=k*weight;
  }
 }
 waterSurface(sim,time){
  const field=this.field,pixels=this.image.data;field.fill(0);pixels.fill(0);
  for(const p of sim.particles){
   if(p.done){
    const c=this.level.cup;
    if(!this.seenSips.has(p.id)&&p.gate===this.level.gates.length&&p.y>=c.y&&Math.abs(p.x-c.x)<c.width/2-2.6){this.seenSips.add(p.id);this.sips.set(p.id,{x:p.x,t:time});}
    continue;
   }
   // Swept samples form connected jets and sheets, including fast falling water.
   const d=Math.hypot(p.x-p.px,p.y-p.py),steps=Math.max(1,Math.ceil(d/3.2));
   const pool=p.pooling&&Math.hypot(p.vx,p.vy)<.75?p:null;
   for(let k=0;k<=steps;k++)this.addDensity(p.px+(p.x-p.px)*k/steps,p.py+(p.y-p.py)*k/steps,.8,pool);
  }
  // Continue newly collected water just inside the painted mouth before it fades.
  for(const [id,sip] of this.sips){
   const age=(time-sip.t)*60;if(age>8){this.sips.delete(id);continue;}
   const c=this.level.cup,depth=6+age*6;
   for(let y=0;y<depth;y+=3)this.addDensity(sip.x+(c.x-sip.x)*(y/75),c.y+y,.32*(1-age/10));
  }
  // Smooth the density, not individual droplets, so pooled water has one surface.
  const surface=this.smooth;surface.fill(0);
  for(let y=1;y<FH-1;y++)for(let x=1;x<FW-1;x++){
   const i=y*FW+x;
   surface[i]=(field[i]*4+(field[i-1]+field[i+1]+field[i-FW]+field[i+FW])*2+field[i-FW-1]+field[i-FW+1]+field[i+FW-1]+field[i+FW+1])/16;
  }
  const bg=this.backdrop;
  for(let y=1;y<FH-1;y++)for(let x=1;x<FW-1;x++){
   const i=y*FW+x,d=surface[i];if(d<.12||this.blocked[i*4+3]===255)continue;
   const edge=clamp((d-.12)/.35,0,1);
   const flatten=.8/Math.max(1,d);
   const gx=(surface[i+1]-surface[i-1])*flatten,gy=(surface[i+FW]-surface[i-FW])*flatten;
   const ripple=Math.sin(y*.35-time*7+x*.13)*.035;
   const inv=1/Math.hypot(gx,gy,.72),nx=-gx*inv,ny=-gy*inv,nz=.72*inv;
   const shine=Math.pow(Math.max(0,nx*-.32+ny*-.45+nz*.83+ripple),30)*.18;
   const rim=(1-edge)*Math.max(0,-ny)*.2+Math.max(0,-gx)*.1;
   const wx=clamp(Math.round(x*S+nx*7),0,W-1),wy=clamp(Math.round(y*S+ny*7),0,H-1);
   const refracted=(Math.min(FH-1,Math.round(wy/S))*FW+Math.min(FW-1,Math.round(wx/S)))*4;
   const bi=this.blocked[refracted+3]>80?(Math.round(y*S)*W+Math.round(x*S))*4:(wy*W+wx)*4,oi=i*4;
   // Coconut water is translucent with a faint warm ivory tint, not blue gel.
   const clear=.72-Math.min(1,d/3)*.08,light=(shine+rim)*230;
   pixels[oi]=clamp(bg[bi]*clear+246*(1-clear)+light,0,255);
   pixels[oi+1]=clamp(bg[bi+1]*clear+244*(1-clear)+light,0,255);
   pixels[oi+2]=clamp(bg[bi+2]*clear+226*(1-clear)+light,0,255);
   pixels[oi+3]=Math.round(Math.sqrt(edge)*235*(1-this.blocked[i*4+3]/255));
  }
  this.f.putImageData(this.image,0,0);
  this.ctx.drawImage(this.liquid,0,0,W,H);
 }
 drawTongue(sim,time){
  const filled=sim?.filled||0;
  if(filled>this.lastFilled){
   if(time>this.drinkUntil)this.drinkStart=time;
   this.drinkUntil=time+.45;
  }
  this.lastFilled=filled;
  const strength=filled?clamp((this.drinkUntil-time)/.25,0,1):0;
  this.canvas.dataset.drinking=String(strength>0);
  if(!strength)return;
  const c=this.level.cup,ctx=this.ctx,scale=c.width/475;
  const lap=this.reducedMotion.matches ? .45 : (1-Math.cos((time-this.drinkStart)*Math.PI*5))*.5;
  const lift=lap*strength,tipX=-28+Math.sin(lift*Math.PI)*12,tipY=188-lift*180;
  ctx.save();ctx.translate(c.x,c.y);ctx.scale((c.x<450?-1:1)*scale,scale);ctx.globalAlpha=strength;
  // Root anchors lie inside the painted lower lip; the tip curls toward the stream.
  ctx.beginPath();ctx.moveTo(-139,264);
  ctx.bezierCurveTo(-145,226,tipX-85,tipY-6,tipX-35,tipY-12);
  ctx.bezierCurveTo(tipX+10,tipY-26,tipX+57,tipY+3,tipX+60,tipY+33);
  ctx.bezierCurveTo(tipX+69,tipY+83,50,224,90,270);
  ctx.quadraticCurveTo(-17,311,-139,264);ctx.closePath();
  ctx.fillStyle=this.gradient(ctx,0,tipY-24,320-tipY,[[0,"#ffb1b3"],[.24,"#f17b8c"],[.7,"#db536e"],[1,"#ad354f"]]);
  ctx.fill();ctx.strokeStyle="#a93a50";ctx.lineWidth=3;ctx.stroke();
  ctx.beginPath();ctx.moveTo(-23,273);ctx.quadraticCurveTo(tipX+13,tipY+97,tipX+6,tipY+28);
  ctx.strokeStyle="#b7445e90";ctx.lineWidth=3;ctx.lineCap="round";ctx.stroke();
  ctx.beginPath();ctx.ellipse(tipX-17,tipY+8,22,7,-.2,0,Math.PI*2);
  ctx.fillStyle="#ffe4dca6";ctx.fill();ctx.restore();
 }
 drawDrinking(sim,time){
  const c=this.level.cup,ctx=this.ctx;
  // Small lip markers show the exact target opening, with no collection vessel.
  for(const side of [-1,1]){
   const x=c.x+side*c.width/2;
   this.path(ctx,[[x,c.y-6],[x,c.y+1],[x-side*7,c.y+1]],"#f7f4d5",2);
  }
  if(!sim||!sim.filled)return;
  const ratio=Math.min(1,sim.filled/this.level.total),x=c.x-34,y=c.y+195;
  this.rect(ctx,x,y,68,5,2.5,"#183e31b3");
  this.rect(ctx,x,y,Math.max(3,68*ratio),5,2.5,"#c4e694");
  if(this.sips.size){
   // Brief silver splashes at the lips, drawn as arcs instead of water balls.
   for(let i=0;i<3;i++){
    const a=time*6+i*2,dx=Math.sin(a)*c.width*.19;
    this.path(ctx,[[c.x+dx,c.y+7],[c.x+dx+Math.cos(a)*4,c.y+2]],"#e9ffffb0",1.1);
   }
  }
 }
 drawPencil(){
  const ctx=this.ctx,p=this.tip||[110,779];ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(-Math.PI/4);
  ctx.shadowColor="#2c465e33";ctx.shadowBlur=4;ctx.shadowOffsetY=4;
  ctx.fillStyle="#d5b990";ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(19,-5);ctx.lineTo(19,5);ctx.closePath();ctx.fill();
  this.rect(ctx,19,-5,76,10,1,this.skin.color,"#567181");ctx.shadowColor="transparent";
  this.path(ctx,[[20,-2],[94,-2]],"#ffffff70",1.4);
  if(this.skin.id==="rainbow")["#ef7d70","#e8bd60","#79ad75","#6e9dbd","#a77fbe"].forEach((c,i)=>this.rect(ctx,20+i*15,-4,15,8,0,c));
  this.rect(ctx,95,-5,7,10,1,"#b7c6cf");this.rect(ctx,102,-5,10,10,2,"#c89aa4","#a17b85");
  this.path(ctx,[[0,0],[5,0]],"#324956",2);
  if(this.skin.id==="67"){ctx.font="bold 9px Arial";ctx.fillStyle="#283b34";ctx.fillText("67",48,3);}
  ctx.restore();
 }
 render(sim,time=0){
  if(sim!==this.lastSim){this.sips.clear();this.seenSips.clear();this.lastFilled=0;this.drinkUntil=0;this.drinkStart=time;}
  this.lastSim=sim;this.lastTime=time;
  const ctx=this.ctx;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#183f2d";ctx.fillRect(0,0,this.canvas.width,this.canvas.height);
  if(this.assets.jungle){
   const bg=this.assets.jungle,w=this.canvas.width,h=this.canvas.height,k=Math.max(w/bg.width,h/bg.height);
   ctx.drawImage(bg,(w-bg.width*k)/2,(h-bg.height*k)/2,bg.width*k,bg.height*k);
   ctx.fillStyle="#143b2bc9";ctx.fillRect(0,0,w,h);
  }
  ctx.restore();
  if(!this.level||!this.assets.jungle||!this.assets.monkey||!this.assets.cheetah)return;if(this.dirty)this.drawBase();ctx.drawImage(this.base,0,-TOP);
  this.drawTongue(sim,time);
  if(sim)this.waterSurface(sim,time);
  this.drawDrinking(sim,time);
  if(!sim)this.drawPencil();
 }
 dispose(){this.observer.disconnect();}
}
