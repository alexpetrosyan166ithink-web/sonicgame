"use strict";
const P=PourPhysics, $=id=>document.getElementById(id), canvas=$("game"), ctx=canvas.getContext("2d");
let index=0,level,lines=[],used=0,active=null,phase="draw",sim=null,showHint=false,epoch=0;
let scores={};try{scores=JSON.parse(localStorage.getItem("pencil-pour-stars")||"{}")||{}}catch{}
function path(points,color,width,dash=[]){if(!points.length)return;ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}
function text(t,x,y,color="#536b6b",size=14){ctx.fillStyle=color;ctx.font="bold "+size+"px system-ui";ctx.fillText(t,x,y);}
function rounded(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.stroke();}}
function draw(){
 ctx.clearRect(0,0,800,480);ctx.fillStyle="#fcfbf5";ctx.fillRect(0,0,800,480);
 ctx.strokeStyle="#dfe6dc";ctx.lineWidth=1;ctx.beginPath();for(let x=20;x<800;x+=24){ctx.moveTo(x,0);ctx.lineTo(x,480)}for(let y=20;y<480;y+=24){ctx.moveTo(0,y);ctx.lineTo(800,y)}ctx.stroke();
 path([[0,468],[800,468]],"#aabbb2",2);
 const x=level.tap, y=level.y,c=level.cup;
 rounded(x-34,9,68,38,9,"#dce7dc","#243438");rounded(x-14,32,28,25,5,"#a8c4bd","#243438");path([[x-20,10],[x+20,10]],"#243438",5);
 text("TAP",x+25,69,"#087fbe",12);if(phase==="draw"){ctx.beginPath();ctx.moveTo(x,53);ctx.bezierCurveTo(x-14,72,x-10,80,x,80);ctx.bezierCurveTo(x+10,80,x+14,72,x,53);ctx.fillStyle="#39b6e9";ctx.fill();}
 for(const [rx,ry,w,h] of level.rocks){rounded(rx,ry,w,h,5,"#f0bd73","#775c3c");ctx.save();ctx.beginPath();ctx.rect(rx,ry,w,h);ctx.clip();for(let i=-h;i<w;i+=18)path([[rx+i,ry+h],[rx+i+h,ry]],"#c29156",2);ctx.restore();}
 if(showHint&&phase==="draw")path(level.guide,"#e6a33e",4,[8,9]);
 for(const line of lines){path(line,"#837d6f",8);path(line,"#303638",5);}
 const fill=Math.min(1,(sim?.filled||0)/P.target), bottom=y+88;
 ctx.save();ctx.beginPath();ctx.roundRect(c-49,y+2,98,88,[2,2,15,15]);ctx.clip();
 ctx.fillStyle="#e3f4f5";ctx.fillRect(c-49,y,98,90);
 const surface=bottom-fill*72;ctx.fillStyle="#37b6ec";ctx.beginPath();ctx.moveTo(c-50,bottom);ctx.lineTo(c-50,surface);ctx.quadraticCurveTo(c-20,surface-7,c,surface);ctx.quadraticCurveTo(c+25,surface+7,c+50,surface);ctx.lineTo(c+50,bottom);ctx.fill();ctx.restore();
 path([[c-51,y],[c-51,bottom-13],[c-42,bottom],[c+42,bottom],[c+51,bottom-13],[c+51,y]],"#243438",5);
 path([[c-46,y+16],[c+46,y+16]],"#087fbe",2,[5,5]);text("FILL LINE",c>650?c-115:c+58,y+19,"#087fbe",11);
 ctx.fillStyle="#243438";for(const a of [-15,15]){ctx.beginPath();ctx.arc(c+a,bottom-22,3.3,0,Math.PI*2);ctx.fill()}ctx.beginPath();ctx.arc(c,bottom-19,8,0,Math.PI);ctx.strokeStyle="#243438";ctx.lineWidth=2;ctx.stroke();
 if(sim)for(const d of sim.drops){if(d.done)continue;ctx.beginPath();ctx.arc(d.x,d.y,4.5,0,Math.PI*2);ctx.fillStyle="#159fde";ctx.fill();ctx.beginPath();ctx.arc(d.x-1.3,d.y-1.5,1.4,0,Math.PI*2);ctx.fillStyle="#b6efff";ctx.fill();}
}
function update(){const pct=Math.max(0,Math.round(100*(1-used/level.ink)));$("ink").style.width=pct+"%";$("inkLabel").textContent="Pencil ink: "+pct+"%";$("water").style.width=Math.min(100,100*(sim?.filled||0)/P.target)+"%";$("fill").textContent=(sim?.filled||0)+" / "+P.target+" drops";$("undo").disabled=phase!=="draw"||!lines.length;$("pour").disabled=phase!=="draw"||!lines.some(l=>l.length>1);$("hint").disabled=phase!=="draw";}
function nav(){const container=$("levels");container.replaceChildren();const start=Math.max(0,index-3);for(let i=start;i<start+7;i++){const l=P.getLevel(i);const b=document.createElement("button");b.textContent=(l.tricky?"⚡ ":"")+String(i+1).padStart(2,"0")+(scores[i]?" "+"★".repeat(scores[i]):"");b.className=i===index?"active":"";b.setAttribute("aria-label","Puzzle "+(i+1)+": "+l.name);b.onclick=()=>load(i);container.append(b);} }
function load(i){epoch++;index=i;level=P.getLevel(i);$("jumpLevel").value=i+1;try{localStorage.setItem("pencil-pour-level",String(i))}catch{}lines=[];used=0;active=null;sim=null;phase="draw";showHint=false;$("result").hidden=true;$("level").textContent=String(i+1).padStart(2,"0")+" / ∞";$("name").textContent=level.name;$("status").textContent="Draw a slope below the tap, ending near the cup.";nav();update();draw();}
function point(e){const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(800,(e.clientX-r.left)*800/r.width)),Math.max(76,Math.min(465,(e.clientY-r.top)*480/r.height))];}
canvas.addEventListener("pointerdown",e=>{if(phase!=="draw"||active||used>=level.ink||e.button!==0)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);active={id:e.pointerId,line:[point(e)]};lines.push(active.line);update();});
canvas.addEventListener("pointermove",e=>{if(!active||active.id!==e.pointerId)return;const a=active.line.at(-1),b=point(e),d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<3)return;const length=Math.min(d,level.ink-used);if(length<=0)return;active.line.push([a[0]+(b[0]-a[0])*length/d,a[1]+(b[1]-a[1])*length/d]);used+=length;update();draw();});
function end(e){if(!active||e.pointerId!==active.id)return;if(active.line.length<2)lines.pop();active=null;update();draw();}
for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,end);
$("undo").onclick=()=>{if(active)return;const l=lines.pop();if(l)for(let j=1;j<l.length;j++)used-=Math.hypot(l[j][0]-l[j-1][0],l[j][1]-l[j-1][1]);used=Math.max(0,used);update();draw();};
$("reset").onclick=()=>load(index);
$("hint").onclick=()=>{showHint=!showHint;$("status").textContent=showHint?"Trace the dashed pencil guide, then release the water.":"Draw your own path to the cup.";draw();};
function finish(win){phase="done";const stars=used/level.ink<.65?3:used/level.ink<.9?2:1; if(win){scores[index]=Math.max(scores[index]||0,stars);try{localStorage.setItem("pencil-pour-stars",JSON.stringify(scores))}catch{}nav();}
 $("resultTitle").textContent=win?"Cup filled!":"Try another line!";$("resultText").textContent=win?"★".repeat(stars)+"  ·  "+sim.filled+" drops collected":sim.filled+" drops collected. Aim for 70.";$("resultButton").textContent=win?"Next puzzle →":"Try again";$("resultButton").onclick=()=>load(win?index+1:index);$("result").hidden=false;$("status").textContent=win?"Great work!":"Adjust your slope or use a hint.";update();draw();
}
$("pour").onclick=()=>{if(phase!=="draw"||!lines.some(l=>l.length>1))return;active=null;phase="pour";sim=P.create(level,lines);$("status").textContent="Watch the water follow your pencil path…";update();let token=++epoch,last=performance.now(),acc=0;function frame(now){if(token!==epoch)return;acc+=Math.min(100,now-last);last=now;while(acc>=1000/60){P.step(sim);acc-=1000/60;}draw();update();if(sim.spawned===P.total&&(sim.filled+sim.lost===P.total||sim.t>=900)){finish(sim.filled>=P.target);return;}requestAnimationFrame(frame);}requestAnimationFrame(frame);};
$("jump").onsubmit=e=>{e.preventDefault();const n=Number($("jumpLevel").value);if(Number.isSafeInteger(n)&&n>=1&&n<=999999999)load(n-1);}; let saved=0;try{saved=Number(localStorage.getItem("pencil-pour-level"))||0}catch{}load(Math.max(0,Math.min(999999998,Math.floor(saved))));
