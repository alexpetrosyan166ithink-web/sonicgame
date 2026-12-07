// Original puzzle music: warm plucked keys, a steady pulse and a hopeful melody.
// An 80-second arrangement varies its voicing without rushing the player.
const BEAT=60/96,LOOP=128*BEAT,PREFERENCE="pencil-pour-music";
const chords=[[50,57,61,66],[43,55,59,66],[47,54,57,62],[45,57,59,64]];
const melody=[[78,76],[74,78],[76,73],[71,69],[74,76],[78,81],[78,76],[73,74],
 [81,78],[78,76],[74,73],[76,73],[78,76],[74,71],[73,76],[73,74]];
const score=[];
for(let bar=0;bar<32;bar++){
 const chord=chords[bar%4],motif=melody[bar%16];
 score.push({at:bar*4*BEAT,note:chord[0],duration:BEAT*3.7,volume:.24,bass:true});
 [1,2,3,2,1,3,2,3].forEach((voice,step)=>score.push({at:(bar*4+step*.5)*BEAT,note:chord[voice]+(bar>=16?12:0),duration:BEAT*.65,volume:step%2?.075:.105}));
 motif.forEach((note,step)=>score.push({at:(bar*4+step*2+.25)*BEAT,note,duration:BEAT*1.6,volume:bar%4===3?.16:.2}));
}
score.sort((a,b)=>a.at-b.at);

export class JungleAudio {
 constructor(button,waterButton){
  this.button=button;this.waterButton=waterButton;this.context=null;this.enabled=true;this.waterEnabled=true;this.flow=0;this.unlocked=false;this.timer=null;this.cursor=0;this.loopStart=0;
  try{this.enabled=localStorage.getItem(PREFERENCE)!=="off";}catch{}
  try{this.waterEnabled=localStorage.getItem("pencil-pour-water-sound")!=="off";}catch{}
  this.supported=!!(globalThis.AudioContext||globalThis.webkitAudioContext);
  button.onclick=()=>{this.enabled=!this.enabled;this.unlocked=true;try{localStorage.setItem(PREFERENCE,this.enabled?"on":"off");}catch{}this.sync();};
  waterButton.onclick=()=>{this.waterEnabled=!this.waterEnabled;this.unlocked=true;try{localStorage.setItem("pencil-pour-water-sound",this.waterEnabled?"on":"off");}catch{}this.sync();};
  const activate=e=>{
   if(!e.isTrusted||e.target.closest?.("#musicToggle,#waterSound"))return;
   this.unlocked=true;this.sync();
  };
  // Touch browsers can require release/click rather than touch pointerdown.
  document.addEventListener("pointerup",activate);document.addEventListener("keydown",activate);document.addEventListener("click",activate);
  document.addEventListener("visibilitychange",()=>this.sync());
  window.addEventListener("pagehide",()=>this.pause());
  window.addEventListener("pageshow",()=>this.sync());
  this.update();
 }
 wantsAudio(){return this.supported&&(this.enabled||this.waterEnabled)&&this.unlocked&&!document.hidden;}
 wantsMusic(){return this.enabled&&this.wantsAudio();}
 update(){
  const playing=this.context?.state==="running"&&this.wantsMusic();
  this.button.disabled=!this.supported;
  this.button.textContent=!this.supported?"Music unavailable":this.enabled?"♫ Music on":"♫ Music off";
  this.button.setAttribute("aria-pressed",String(this.supported&&this.enabled));
  this.button.dataset.state=playing?"playing":this.enabled?"waiting":"muted";
  this.button.title=!this.supported?"This browser does not support audio":!this.enabled?"Turn on focus music":playing?"Turn off focus music":"Music starts after your first tap";
  this.waterButton.disabled=!this.supported||!!this.waterLoadFailed;
  this.waterButton.setAttribute("aria-pressed",String(this.supported&&this.waterEnabled&&!this.waterLoadFailed));
  this.waterButton.dataset.state=this.waterLoadFailed?"unavailable":!this.waterEnabled?"muted":this.waterSource&&this.context?.state==="running"&&this.flow>0&&!document.hidden?"pouring":"quiet";
  this.waterButton.title=this.waterLoadFailed?"The pouring sound could not load. Reload to try again.":this.waterEnabled?"Mute pouring sounds":"Turn on pouring sounds";
  this.waterButton.querySelector(".sound-off").style.display=this.waterEnabled?"none":"block";
 }
 async sync(){
  if(!this.wantsAudio()){this.pause();return;}
  try{
   if(!this.context){
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    this.context=new Audio();this.output=this.context.createGain();this.output.gain.value=.26;this.output.connect(this.context.destination);
    this.wave=this.context.createPeriodicWave(new Float32Array(7),new Float32Array([0,1,.3,.14,.06,.025,.01]));
    this.createWater();
    this.loopStart=this.context.currentTime+.08;
    this.context.onstatechange=()=>{if(this.context.state!=="running"){clearInterval(this.timer);this.timer=null;}this.update();};
   }
   await this.context.resume();
   if(!this.wantsAudio()){this.pause();return;}
   this.output.gain.setTargetAtTime(this.enabled ? .26 : 0,this.context.currentTime,.035);
   this.setFlow(this.flow);
   if(!this.timer){this.schedule();this.timer=setInterval(()=>this.schedule(),100);}
  }catch{this.pause();}
  this.update();
 }
 async createWater(){
  const ctx=this.context;
  this.waterGain=ctx.createGain();this.waterGain.gain.value=0;this.waterGain.connect(ctx.destination);
  this.waterButton.dataset.sample="loading";
  try{
   // A trimmed CC0 recording of a tap filling a cup. The loop contains only
   // steady water, with the handling knocks cut out and no synthetic tones.
   const response=await fetch(new URL("./assets/tap-fill.wav",import.meta.url));
   if(!response.ok)throw Error("Pouring sound unavailable");
   const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
   if(ctx.state==="closed")return;
   this.waterSource=ctx.createBufferSource();this.waterSource.buffer=buffer;this.waterSource.loop=true;
   this.waterSource.connect(this.waterGain);this.waterSource.start();
   this.waterButton.dataset.sample="recording";
  }catch{
   this.waterLoadFailed=true;this.waterButton.dataset.sample="unavailable";
  }
  this.update();
 }
 setFlow(amount){
  this.flow=amount;
  if(this.waterGain){const volume=this.waterEnabled&&!document.hidden?amount*.35:0;this.waterGain.gain.setTargetAtTime(volume,this.context.currentTime,volume?.08:.02);}
  this.update();
 }
 pause(){
  clearInterval(this.timer);this.timer=null;
  if(this.context&&this.context.state!=="closed")this.context.suspend().catch(()=>{});
  this.update();
 }
 schedule(){
  const ctx=this.context;if(!this.wantsAudio()||ctx.state!=="running")return;
  while(this.loopStart+score[this.cursor].at<ctx.currentTime+.35){
   const event=score[this.cursor],at=this.loopStart+event.at;
   if(this.enabled&&at>=ctx.currentTime-.05)this.note(event,Math.max(at,ctx.currentTime+.005));
   if(++this.cursor===score.length){this.cursor=0;this.loopStart+=LOOP;}
  }
 }
 note(event,at){
  const ctx=this.context,osc=ctx.createOscillator(),gain=ctx.createGain();
  if(event.bass)osc.type="sine";else osc.setPeriodicWave(this.wave);
  osc.frequency.value=440*2**((event.note-69)/12);
  const end=at+event.duration+.35;
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(event.volume,at+.012);
  gain.gain.exponentialRampToValueAtTime(event.volume*.32,at+event.duration*.6);
  gain.gain.exponentialRampToValueAtTime(.0001,end);
  osc.connect(gain);gain.connect(this.output);osc.start(at);osc.stop(end+.02);
  osc.onended=()=>{osc.disconnect();gain.disconnect();};
 }
}
