/* Canvas liquid surface: samples are merged into a continuous density field,
   with refraction, edge highlights and ripples. No particle circles are drawn. */
const W=900,H=700,FW=360,FH=280,S=W/FW;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class WorkshopView {
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext("2d",{alpha:false});
  if(!this.ctx)throw Error("Canvas unavailable");
  this.base=document.createElement("canvas");this.base.width=W;this.base.height=H;this.b=this.base.getContext("2d",{willReadFrequently:true});
  this.liquid=document.createElement("canvas");this.liquid.width=FW;this.liquid.height=FH;this.f=this.liquid.getContext("2d");
  this.image=this.f.createImageData(FW,FH);this.field=new Float32Array(FW*FH);
  this.lines=[];this.skin={id:"classic",color:"#efae36"};this.tip=null;this.dirty=true;
  this.kernel=[];for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++){const q=1-(x*x+y*y)/25;if(q>0)this.kernel.push([x,y,q*q*.6]);}
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);this.resize();
 }
 resize(){
  const r=this.canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  this.canvas.width=Math.max(1,Math.round(r.width*dpr));this.canvas.height=Math.max(1,Math.round(r.height*dpr));
  this.scale=Math.min(r.width/W,r.height/H);this.ox=(r.width-W*this.scale)/2;this.oy=(r.height-H*this.scale)/2;this.dpr=dpr;
  this.ctx.setTransform(dpr*this.scale,0,0,dpr*this.scale,dpr*this.ox,dpr*this.oy);
  this.render(this.lastSim,this.lastTime||0);
 }
 point(clientX,clientY){
  const rect=this.canvas.getBoundingClientRect();
  return [(clientX-rect.left-this.ox)/this.scale,(clientY-rect.top-this.oy)/this.scale];
 }
 screenPoint(x,y){const rect=this.canvas.getBoundingClientRect();return [rect.left+this.ox+x*this.scale,rect.top+this.oy+y*this.scale];}
 setLevel(level){this.level=level;this.lines=[];this.tip=null;this.dirty=true;this.lastSim=null;}
 setLines(lines){this.lines=lines;this.dirty=true;}
 setSkin(skin){this.skin=skin;this.dirty=true;}
 setTip(tip){this.tip=tip;}
 path(ctx,points,color,width=2){if(!points.length)return;ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke();}
 rect(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
 text(ctx,text,x,y,size=11,color="#537184"){ctx.font=size+"px 'Segoe UI',Arial,sans-serif";ctx.fillStyle=color;ctx.fillText(text,x,y);}
 gradient(ctx,x,y,h,stops){const g=ctx.createLinearGradient(x,y,x,y+h);for(const [s,c] of stops)g.addColorStop(s,c);return g;}
 drawBase(){
  const ctx=this.b,l=this.level;ctx.clearRect(0,0,W,H);
  ctx.fillStyle="#e4edf2";ctx.fillRect(0,0,W,H);
  ctx.save();ctx.shadowColor="#3b596f26";ctx.shadowBlur=16;ctx.shadowOffsetY=6;
  this.rect(ctx,23,17,854,680,10,"#d1dfe7","#9fb8c8");ctx.restore();
  const panel=this.gradient(ctx,0,25,665,[[0,"#f3f7f9"],[.5,"#e9f0f4"],[1,"#dce8ee"]]);
  this.rect(ctx,37,26,826,665,4,panel,"#b7cbd7");
  ctx.strokeStyle="#b9cedb60";ctx.lineWidth=.6;ctx.beginPath();
  for(let x=62;x<850;x+=25){ctx.moveTo(x,35);ctx.lineTo(x,685);}
  for(let y=50;y<685;y+=25){ctx.moveTo(42,y);ctx.lineTo(858,y);}ctx.stroke();
  for(let y=60;y<670;y+=50){this.path(ctx,[[38,y],[44,y]],"#8ca8ba",1);this.text(ctx,String(y),45,y-3,7,"#8aa1af");}
  const edge=this.gradient(ctx,0,0,700,[[0,"#c4d5de"],[.5,"#90a9ba"],[1,"#617e91"]]);
  for(const x of [23,868]){
   this.rect(ctx,x,17,9,680,3,edge);
   for(const y of [35,200,370,540,680]){
    this.rect(ctx,x+1,y-2,6,5,2,"#637f91","#f2f6f8");
    this.path(ctx,[[x+2,y],[x+6,y]],"#2e4e63",1);
   }
  }
  for(const [rx,ry,w,h] of l.rocks){
   if(w<=0||h<=0)continue;
   ctx.save();ctx.shadowColor="#3d5e7a35";ctx.shadowBlur=5;ctx.shadowOffsetY=5;
   const g=this.gradient(ctx,0,ry,h,[[0,"#edf3f6"],[.16,"#d5e3eb"],[.58,"#8da9bc"],[.9,"#69899e"],[1,"#c2d3dd"]]);
   this.rect(ctx,rx,ry,w,h,3,g,"#7e9eb1");ctx.restore();
   if(h<=16)for(let x=rx+10;x<rx+w-5;x+=17){this.rect(ctx,x,ry+4,3.5,h-7,1.5,"#47677a","#c9dce6");}
   else for(let y=ry+6;y<ry+h-3;y+=8)this.path(ctx,[[rx+6,y],[rx+w-6,y]],"#a1b8c5",1);
  }
  l.gates.forEach((g,i)=>g.openings.forEach(x=>{
   for(const side of [-1,1])this.rect(ctx,x+side*(g.width/2+2)-1.5,g.y,3,15,1,l.tricky?"#ae762b":"#35739a");
   this.text(ctx,"0"+(i+1),x-6,g.y+30,10,"#476e87");
  }));
  l.sources.forEach((x,i)=>{
   ctx.save();ctx.shadowColor="#48677730";ctx.shadowBlur=8;ctx.shadowOffsetY=5;
   this.rect(ctx,x-30,26,60,25,5,this.gradient(ctx,0,26,25,[[0,"#fbfdff"],[.3,"#adc4d3"],[.7,"#66859b"],[1,"#c8dae5"]]),"#7899ac");
   this.rect(ctx,x-11,40,22,21,3,this.gradient(ctx,0,40,21,[[0,"#e7eff5"],[.5,"#9eb9ca"],[1,"#466b83"]]),"#5d7e94");ctx.restore();
   this.rect(ctx,x-8,58,16,3,1,"#2d4c60","#d3e2ec");
   this.text(ctx,l.sources.length>1?"INLET "+(i+1):"INLET",x+39,44,9,"#69879b");
  });
  for(const line of this.lines){
   ctx.save();ctx.shadowColor="#41607130";ctx.shadowBlur=3;ctx.shadowOffsetY=3;
   this.path(ctx,line,"#70838d",7);ctx.restore();
   let color=this.skin.id==="classic"?"#374954":this.skin.color;
   if(this.skin.id==="rainbow"){color=ctx.createLinearGradient(80,0,820,0);["#c64e4e","#d8ac33","#55a96a","#357bba","#9963b3"].forEach((c,i)=>color.addColorStop(i/4,c));}
   this.path(ctx,line,color,4.5);
  }
  this.backdrop=ctx.getImageData(0,0,W,H).data;this.dirty=false;
 }
 addDensity(x,y,weight=1){
  const ix=Math.round(x/S),iy=Math.round(y/S);
  for(const [kx,ky,k] of this.kernel){const px=ix+kx,py=iy+ky;if(px>0&&px<FW-1&&py>0&&py<FH-1)this.field[py*FW+px]+=k*weight;}
 }
 waterSurface(sim,time){
  const field=this.field,pixels=this.image.data;field.fill(0);pixels.fill(0);
  for(const p of sim.particles){
   if(p.done)continue;
   // Swept samples form connected jets and sheets, including fast falling water.
   const d=Math.hypot(p.x-p.px,p.y-p.py),steps=Math.max(1,Math.ceil(d/3.2));
   for(let k=0;k<=steps;k++)this.addDensity(p.px+(p.x-p.px)*k/steps,p.py+(p.y-p.py)*k/steps,.8);
  }
  const bg=this.backdrop;
  for(let y=1;y<FH-1;y++)for(let x=1;x<FW-1;x++){
   const i=y*FW+x,d=field[i];if(d<.12)continue;
   const edge=clamp((d-.12)/.35,0,1);
   const gx=(field[i+1]-field[i-1])*.8,gy=(field[i+FW]-field[i-FW])*.8;
   const ripple=Math.sin(y*.35-time*10+x*.13)*.08;
   const inv=1/Math.hypot(gx,gy,.72),nx=-gx*inv,ny=-gy*inv,nz=.72*inv;
   const shine=Math.pow(Math.max(0,nx*-.32+ny*-.45+nz*.83+ripple),22)*.32;
   const rim=Math.pow(1-nz,2)*.22;
   const wx=clamp(Math.round(x*S+nx*7),0,W-1),wy=clamp(Math.round(y*S+ny*7),0,H-1);
   const bi=(wy*W+wx)*4,oi=i*4;
   pixels[oi]=clamp(bg[bi]*.77+(shine+rim)*235,0,255);
   pixels[oi+1]=clamp(bg[bi+1]*.87+8+(shine+rim)*225,0,255);
   pixels[oi+2]=clamp(bg[bi+2]*.93+9+(shine+rim)*220,0,255);
   pixels[oi+3]=Math.round(edge*245);
  }
  this.f.putImageData(this.image,0,0);
  this.ctx.drawImage(this.liquid,0,0,W,H);
 }
 drawCup(sim,time){
  const ctx=this.ctx,c=this.level.cup,r=c.width/2,bottom=c.y+c.height,ratio=(sim?.filled||0)/this.level.total;
  ctx.save();ctx.beginPath();ctx.moveTo(c.x-r,c.y);ctx.lineTo(c.x-r+4,bottom-7);ctx.quadraticCurveTo(c.x-r+5,bottom,c.x-r+12,bottom);ctx.lineTo(c.x+r-12,bottom);ctx.quadraticCurveTo(c.x+r-5,bottom,c.x+r-4,bottom-7);ctx.lineTo(c.x+r,c.y);ctx.closePath();
  ctx.fillStyle="#eefbff80";ctx.fill();ctx.clip();
  if(ratio>0){
   const surface=bottom-4-ratio*(c.height-10);
   const fill=this.gradient(ctx,0,surface,bottom-surface,[[0,"#d9f2faed"],[.3,"#afd9e8dd"],[1,"#73abc5e6"]]);
   ctx.beginPath();ctx.moveTo(c.x-r,bottom);
   for(let x=c.x-r;x<=c.x+r;x+=2){const y=surface+Math.sin((x-c.x)*.13+time*3)*1.4;ctx.lineTo(x,y);}ctx.lineTo(c.x+r,bottom);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
   ctx.beginPath();for(let x=c.x-r;x<=c.x+r;x+=2){const y=surface+Math.sin((x-c.x)*.13+time*3)*1.4;if(x===c.x-r)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.stroke();
   this.path(ctx,[[c.x-r+9,surface+7],[c.x-r+12,bottom-7]],"#e5faff88",3);
  }ctx.restore();
  this.path(ctx,[[c.x-r,c.y],[c.x-r+4,bottom-4],[c.x-r+10,bottom],[c.x+r-10,bottom],[c.x+r-4,bottom-4],[c.x+r,c.y]],"#7d9dae",2.5);
  this.path(ctx,[[c.x-r+3,c.y+4],[c.x-r+7,bottom-8]],"#ffffffdc",2);
  this.path(ctx,[[c.x+r-3,c.y+4],[c.x+r-7,bottom-8]],"#ffffffb0",1.5);
  ctx.setLineDash([3,4]);this.path(ctx,[[c.x-r-7,c.y+7],[c.x+r+7,c.y+7]],"#397b9e",1);ctx.setLineDash([]);
  this.text(ctx,"GOAL "+this.level.target+"%",c.x+r+13,c.y+10,9,"#365e79");
 }
 drawPencil(){
  const ctx=this.ctx,p=this.tip||[108,663];ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(-Math.PI/4);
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
  this.lastSim=sim;this.lastTime=time;
  const ctx=this.ctx;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#dce7ee";ctx.fillRect(0,0,this.canvas.width,this.canvas.height);ctx.restore();
  if(!this.level)return;if(this.dirty)this.drawBase();ctx.drawImage(this.base,0,0);
  if(sim)this.waterSurface(sim,time);
  this.drawCup(sim,time);
  if(!sim)this.drawPencil();
 }
 dispose(){this.observer.disconnect();}
}
