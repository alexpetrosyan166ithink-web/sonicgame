import {rodLevel} from './progress.js';

// Count the position painted on the last frame, so a slow render never
// advances the indicator between a tap and the timing check.
export function challenge(s,fish){
 const level=s.pos.diving?0:Math.max(0,rodLevel(s));
 const width=(fish.rare?.24:.34)+Math.min(level,2)*.05+Math.max(0,level-2)*.018;
 const period=fish.rare?1950:2500;
 let hits=0,misses=0;
 return {
  get hits(){return hits},get misses(){return misses},
  get center(){return [.5,.73,.32][hits]},
  width,period,
  pull(at){
   if(Math.abs(at-this.center)<=width/2)hits++;
   else misses++;
   return hits===3?'won':misses===3?'lost':null;
  }
 };
}
export function startReel(s,fish,show,tone,caught){
 const run=challenge(s,fish);
 show(fish.name,'<p>Tap Reel when the white line is in the green band. Land three pulls before three misses.</p>'+
  '<div id="tension"><span id="sweet"></span><i id="needle"></i></div>'+
  '<div class="line" aria-live="polite"><b id="hits"></b><small id="misses"></small></div>'+
  '<button class="primary" id="pull">Reel <kbd>Space</kbd></button>','narrow');
 const button=document.getElementById('pull'),band=document.getElementById('sweet'),needle=document.getElementById('needle');
 let start=performance.now(),position=0;
 const update=()=>{
  document.getElementById('hits').textContent=run.hits+' / 3 pulls';
  document.getElementById('misses').textContent=run.misses+' / 3 misses';
  band.style.width=run.width*100+'%';band.style.left=(run.center-run.width/2)*100+'%';
  position=0;start=performance.now();needle.style.left='0%';
 };
 const frame=now=>{
  if(!button.isConnected)return;
  position=1-Math.abs(1-Math.max(0,now-start)*2/run.period%2);
  needle.style.left=position*100+'%';
  requestAnimationFrame(frame);
 };
 button.onclick=()=>{
  const hits=run.hits,result=run.pull(position);
  if(result==='won'){caught();return}
  if(result==='lost'){
   show('Fish slipped away','<p>Your gear is safe. Try again, or upgrade your rod for a wider green band.</p><div class="actions"><button data-go="close" class="primary">Keep exploring</button></div>','narrow');
   return;
  }
  tone(run.hits>hits?[523,784]:[294,220]);update();
 };
 update();requestAnimationFrame(frame);
}
