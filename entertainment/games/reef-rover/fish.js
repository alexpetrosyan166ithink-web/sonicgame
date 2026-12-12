import * as T from './vendor/three.module.min.js';
import {TAU,PI,cos,sin,orb,mesh,canvasTexture,group,put,batch,rod,sway} from './models.js';

// Regional color patterns. Place the eye stripe at the same UV as the
// modeled eye and ease the flank markings into the roots of the fins.
function markings(s,c,line,oval){
 const [main,fin,ink]=s.colors;
 const band=(x,color,size=34,slant=0)=>line(color,size,x+slant,-8,x,143,x-slant,329);
 const spot=(x,y,r)=>{oval('#fffbde',x,y,r+7,r+8);oval(ink,x,y,r,r+1)};
 const n=s.fishbase%4;
 const stripes=(k,col,thickness=10)=>{
  for(let i=0;i<k;i++){
   const y=22+i*279/(k-1);
   line(col,thickness,0,y+17,128,y,283,y-18,410,y-12,520,y+9);
  }
 };
 const dots=(col,size,space)=>{
  let j=0;
  for(let y=18;y<306;y+=space){
   for(let x=(j%2)*space*.5+9;x<512;x+=space){
    const shift=sin(x*y+17)*size*.69;
    oval(col,x+shift,y+size*cos(x),size+.35*shift,size*1.21);
   }
   j++;
  }
 };
 if(s.id==='beauty'){
  oval('#182035',357,146,191,197);oval('#080d21',356,143,171,181);
  line('#f28810',11,21,165,61,130,141,80);
  line('#16dcff',6,49,109,83,92,106,94);
  line('#09baff',5,38,149,68,145,104,131);
  line('#ff7602',9,182,44,268,14,390,10);
 }else if(s.id==='azure'){
  stripes(10,'#87f5fa55',7);
  band(94,'#19428a',81,26);
  for(let i=0;i<3;i++)line('#19dcff',6,12,117+i*26,120,68+i*37,181,85+i*45);
  line('#f2c226',18,148,273,202,222,225,152);
 }else if(s.id==='grunt')stripes(7,'#ffae12',13);
 else if(s.id==='trunk'||s.id==='boxfish')dots(ink,s.id==='boxfish'?13:6,s.id==='boxfish'?68:27);
 else if(s.id==='copper'){
  for(const x of [80,188,328,460]){band(x,'#613e2a',50,21);band(x,'#ff8c14',41,21)}
  oval('#fff',417,63,40,39);oval('#071329',417,63,32,31);
 }else if(s.id==='circus'){
  dots('#faffff',30,89);oval('#17182a',238,50,274,130);oval('#edb934',319,27,129,74);
  line('#ff8d17',23,0,187,33,201,81,188);
 }else if(s.id==='napoleon'||s.id==='royal'){
  for(let i=0;i<26;i++){
   const x=84+i*17;
   line(ink+'77',6,x,0,x+23,66,x-12,135,x+17,253,x-16,325);
  }
  line('#094480',8,79,121,143,86,258,70);
  line('#19ffbb',6,0,192,100,168,170,112);
 }else if(s.id==='sixline')stripes(6,'#ff952e',17);
 else if(s.id==='sweet'){stripes(6,'#172232',19);dots('#211f2a',5,49)}
 else if(s.id==='jewel')dots('#459cff',6,32);
 else if(s.id==='masked')oval('#1c4771',111,94,65,93);
 else if(s.id==='sohal'){stripes(10,'#162149',12);oval('#ff8415',414,158,29,12)}
 else if(s.id==='anthias')line('#e63875',10,56,103,200,229);
 else if(s.id==='cleaner')line('#071736',59,0,161,81,109,280,134,530,168);
 else if(s.id==='raccoon'){band(96,ink,85,39);band(168,'#fffaf4',40,32);oval(ink,402,48,132,79)}
 else if(s.id==='sunset'){stripes(8,'#f14b9c',5);oval('#1974de',85,106,26,21)}
 else if(s.id==='golden'){band(50,'#ff781c',152,18);band(442,ink,72,34)}
 else switch(s.pattern){
  case 'v':for(let i=0;i<4+n;i++)band(72+i*367/(3+n),ink,46-5*n,12*n);break;
  case 'a':band(85,ink,44,32);band(360,ink,70,86);band(409,'#ffffffa1',22,86);break;
  case 'd':dots(ink,5+n,26+n*7);break;
  case 'h':stripes(5+n,ink,8+n);break;
  case 's':line(ink,41,5,138,71,112,323,141,531,139);break;
  case 'b':oval(ink,48,59,123,148);line('#ffffffce',16,3,213,115,221,190,108);break;
  case 't':case 'c':{
   const g=c.createLinearGradient(120,0,397,39);
   g.addColorStop(.19,main);g.addColorStop(.57,ink);g.addColorStop(1,fin);
   c.fillStyle=g;c.fillRect(0,0,512,320);break;
  }
  case 'm':case 'r':stripes(4+n,ink,6);dots(fin,4,28);break;
  case 'e':case 'l':band(78,ink,29,18);spot(358+n*25,84,41);break;
  case 'k':case 'f':band(186,ink,61,52);band(432,fin,101,24);break;
  default:line(ink+'77',11,0,143,97,132,160,188);
 }
}
// A painted scale map wraps the curved body from nose (u=0) to tail (u=1).
function scales(s){
 const compact=s.pattern&&s.id.startsWith('f');
 return canvasTexture(compact?256:512,compact?160:320,(c,w,h)=>{
  if(compact){c.scale(.5,.5);w=512;h=320}
  const [main,fin,mark]=s.colors,shark=s.kind==='Shark',id=s.id;
  const grad=c.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,main);grad.addColorStop(.52,main);grad.addColorStop(.93,shark?'#faffff':fin);
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  function line(color,width,...xy){
   c.beginPath();c.moveTo(...xy.slice(0,2));for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
   c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function oval(color,x,y,rx,ry){
   c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=color;c.fill();
  }
  if(s.shape==='catch'||id==='sergeant'){
   c.fillStyle='#fffbddaa';c.fillRect(0,163,w,168);
  }
  if(s.pattern)markings(s,c,line,oval);
  else if(['clown','maldives','red'].includes(id)){
   for(let x of (id==='red'?[137,351]:id==='clown'?[128,298,451]:[145])){
    for(let [a,b] of [['#271632',81],['white',56]])line(a,b,x+28,-10,x,93,x-(x===298?47:0),136,x+14,195,x+25,340);
   }
  }else if(id==='queen'){
   const g=c.createLinearGradient(140,0,450,0);
   g.addColorStop(0,'#087dd600');g.addColorStop(.68,'#49dcc696');g.addColorStop(1,'#ffde06');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   line('#f9bd07',48,145,295,205,203,220,160,209,82);
   line('#00ebff',9,146,266,188,195,197,151,183,85);
   oval('#00f6ff',122,49,68,23);oval('#001c69',122,49,57,18);
   line('#ff9e00',15,2,160,48,131,132,85);
   for(let p=0;p<48;p++)oval('#49f6ff',110+cos(p*25)*p*2,108+sin(p*15)*p*1.79,3,3);
  }else if(['regal','sail','sergeant','doctor','french','school'].includes(id)){
   let dense=id==='doctor';
   for(let x=65;x<515;x+=dense?36:87){
    let lean=id==='sergeant'?0:48;
    if(id==='regal')line('#004993',46,x,-5,x-lean,320);
    line(id==='regal'?'#f6fbfe':id==='school'?'#ed572c66':id==='french'?'#fff18c33':mark,dense?8:32,x,-5,x-lean*.2,130,x-lean,320);
   }
  }else if(['banner','idol','pork','wrasse'].includes(id)){
   for(let x of (id==='pork'?[71,186]:[110,270,425]))line(mark,65,x,-10,x-54,316);
   line('#fffff1',46,194,-10,135,320);
   if(id==='wrasse'){c.fillStyle=fin;c.fillRect(0,0,138,320)}
  }else if(id==='palette'){
   line(mark,65,21,128,160,93,327,65,478,122,360,192);
   oval(mark,315,138,117,76);oval(main,280,135,74,46);
  }else if(['powder','longnose'].includes(id)){
   oval(mark,32,50,146,178);line('white',22,3,220,125,248,182,199);
  }else if(['spot','thread','four'].includes(id)){
   for(let i=0;i<14;i++)line('#44455788',4,120+i*21,45,173+i*21,144,120+i*21,285);
   line(mark,34,117,-2,60,208);
   oval(fin,444,75,86,88);oval('#fff',397,98,44,48);oval(mark,397,98,36,39);
  }else if(['stripe','emperor','squirrel','yellow','goat'].includes(id)){
   if(['goat','yellow'].includes(id))line(fin,40,39,136,259,115,517,151);
   else for(let i=0;i<(id==='emperor'?10:5);i++){
    let y=40+i*(id==='emperor'?25:46);
    line(id==='emperor'?fin:mark,12,105,y,311,y-15,518,y-(id==='emperor'?60:0));
   }
   if(id==='emperor')line('#06113d',53,18,103,163,134);
  }else if(id==='fairy'){
   let g=c.createLinearGradient(185,0,373,45);g.addColorStop(0,main);g.addColorStop(.5,mark);g.addColorStop(1,fin);
   c.fillStyle=g;c.fillRect(0,0,w,h);
  }else if(id==='parrot'||id==='trigger'){
   for(let i=0;i<8;i++)line(fin,9,0,86+i*24,125,43+i*20,174,139+i*16);
   oval(mark,184,121,19,16);
  }
  if(shark){
   if(id==='zebra'||id==='whale')for(let y=32;y<212;y+=19)for(let x=15;x<511;x+=21)oval(mark,x+sin(y*x)*7,y+cos(x)*5,3,6);
   for(let j=0;j<5;j++)line('#102234aa',3,124+j*7,103,121+j*7,150,126+j*7,203);
  }else{
   let gold=['queen','french'].includes(id);
   for(let j=0;j<27;j++)for(let i=0;i<28;i++){
    let x=154+i*14+(j%2)*7,y=j*13;
    c.strokeStyle=gold?'#ffe564bb':'#ffffff52';c.lineWidth=gold?2.4:1.45;
    c.beginPath();c.arc(x,y,8,-1.11,1.11);c.stroke();
    c.strokeStyle='#08174338';c.beginPath();c.arc(x+1,y,8,-1.1,1.1);c.stroke();
   }
   c.beginPath();c.ellipse(106,154,66,101,0,-.75,1.28);c.strokeStyle='#19142860';c.lineWidth=4;c.stroke();
  }
  // Soft countershading and a smiling mouth.
  let shadow=c.createLinearGradient(0,0,0,h);
  shadow.addColorStop(0,'#00174a76');shadow.addColorStop(.35,'#ffffff10');shadow.addColorStop(.6,'#fff0');shadow.addColorStop(1,'#ffffff4a');
  c.fillStyle=shadow;c.fillRect(0,0,w,h);
  c.beginPath();c.moveTo(0,181);c.quadraticCurveTo(28,206,shark?78:46,168);c.lineWidth=shark?6:4;c.strokeStyle='#0c152b';c.stroke();
 });
}

const templates=new Map();
function build(s){
 const model=new T.Group(),[base,fin,accent]=s.colors;
 const shark=s.kind==='Shark', disk=['disk','angel','butterfly'].includes(s.shape),angel=s.shape==='angel',box=s.shape==='box';
 const h=(shark?.094:box?.189:disk?.255:s.shape==='small'?.178:s.pattern&&s.shape==='slim'?.124:.145)*(s.pattern?.93+s.fishbase%7*.024:1);
 const w=shark?.088:box?.165:disk?.103:.099;
 const height=t=>h*(.117+.91*Math.pow(sin(PI*t**.71),box?.41:.72))*(1-.33*t*t);
 const zWidth=t=>w*(.12+.91*Math.pow(sin(PI*t**.73),box?.36:.58))*(1-.35*t*t);
 const beak=s.shape==='butterfly'||s.id==='copper';
 const X=t=>.453-.741*t+(beak?.1*Math.exp(-t*23):0);
 let pos=[],uv=[],idx=[];
 for(let i=0;i<=32;i++){
  let t=i/32;
  for(let j=0;j<24;j++){
   let a=j/24*TAU;
   pos.push(X(t),height(t)*sin(a),zWidth(t)*cos(a));uv.push(t,.5+.49*sin(a));
   if(i===32)continue;
   let a0=i*24+j,b=i*24+(j+1)%24;idx.push(a0,b,a0+24,b,b+24,a0+24);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(idx);geo.computeVertexNormals();
 const body=sway(new T.MeshPhongMaterial({map:scales(s),shininess:32,specular:0x37444b,side:T.DoubleSide}));
 mesh(model,geo,body);
 // Thin, gently cambered fins with radial color bands.
 function fan(parent,start,points,color,edge){
  const p=[],ix=[],cols=[];
  let a=new T.Color(color),b=new T.Color(edge);
  for(let j=0;j<points.length-1;j++)for(let k=0;k<=5;k++){
   const i=(j*6+k)*4;
   const to=new T.Vector3(...points[j]).lerp(new T.Vector3(...points[j+1]),k/5);
   for(let q=0;q<4;q++){
    let v=new T.Vector3(...start).lerp(to,[0,.68,.92,1][q]);
    v.z+=.01*sin(PI*q/3);p.push(...v.toArray());
    cols.push(...a.clone().lerp(b,q===3?.95:q===2?.28:.04).multiplyScalar(k%2?.82:1.1).toArray());
    if(i>0&&q<3)ix.push(i+q-4,i+q-3,i+q,i+q,i+q-3,i+q+1);
   }
  }
  let f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute(p,3));f.setAttribute('color',new T.Float32BufferAttribute(cols,3));f.setIndex(ix);f.computeVertexNormals();
  mesh(parent,f,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:10}));
 }
 const edge=s.id==='black'?'#17243a':shark?'#cfe9f4':s.id==='clown'?'#161028':accent;
 const tail=group(model,-.259,0,0);tail.name='tail';
 const fork=shark?.17:s.shape==='catch'||s.pattern&&s.shape==='slim'?.158:box?.23:.22;
 fan(tail,[.055,0,0],shark?[[0,.019,0],[-.093,.054,0],[-.245,.202,0],[-.187,.066,0],[-.12,.002,0],[-.181,-.122,0],[-.08,-.078,0],[0,-.017,0]]:
 [[0,.023,0],[-.215,.154,0],[-fork,.05,0],[-fork*.96,0,0],[-fork,-.05,0],[-.215,-.154,0],[0,-.023,0]],fin,edge);
 let sail=s.id==='banner'||s.id==='idol'||s.name.includes('Bannerfish');
 fan(model,[.03,h*.52,0],shark?[[.16,h*.78,0],[.041,.237,0],[-.059,.312,0],[-.027,.178,0],[-.11,h*.66,0]]:
 [[.34,h*.59,0],[.16,h*1.13,0],[.045,h*1.23,0],[-.14,h*1.06,0],[angel?-.42:-.235,sail?.63:h*(angel?1.19:.78),0],[-.21,h*.36,0],[-.266,0,0]],shark?base:s.id==='queen'?'#0367cd':fin,edge);
 fan(model,[-.02,-h*.51,0],[[-.226,0,0],[angel?-.38:-.235,-h*(angel?1.01:.63),0],[-.111,-h*.97,0],[.104,-h*1.01,0],[.175,-h*.71,0]],fin,edge);
 let t=shark?.119:.154;
 for(let side of [-1,1]){
  let o=group(model,.155,-.012,side*w*.83);o.name=side===1?'finL':'finR';
  fan(o,[.017,0,0],[[0,.013,0],[-.135,.009,side*.046],[-.213,-.058,side*(shark?.23:.096)],[-.107,-.071,side*.055],[0,-.033,0]],fin,edge);
  let eye=group(model,X(t),h*.263,side*(zWidth(t)*.957));eye.name=side===1?'left':'right';
  const r=shark?.019:s.id==='squirrel'?.057:s.pattern&&s.shape==='slim'?.033:.041;
  eye.rotation.y=side*.35;
  orb(eye,0x101728,0,0,0,r*1.08,r*1.08,r*.42);
  orb(eye,shark?0x94ddfc:0xffdf70,0,0,side*r*.18,r*.977,r*.977,r*.39);
  orb(eye,0x020917,.002,0,side*r*.39,r*.745,r*.745,r*.48);
  orb(eye,new T.MeshBasicMaterial({color:0xffffff}),r*.31,r*.374,side*r*.83,r*.235);
 }
 return model;
}
export function fish(s){
 if(!templates.has(s.id))templates.set(s.id,build(s));
 let m=templates.get(s.id).clone();
 let [tail,l,r,fl,fr]=['tail','left','right','finL','finR'].map(n=>m.getObjectByName(n));
 m.userData.swim=(t,phase,speed)=>{
  const beat=t*(s.kind==='Shark'?2.8:5.4)+phase;
  tail.rotation.y=.52*sin(beat)*speed;
  fl.rotation.x=-fr.rotation.x;fr.rotation.x=.36*sin(beat*.8);
  const blink=(t+phase)%(4.6+phase%2);
  l.scale.y=r.scale.y=Math.min(1,.044+Math.abs(blink-.094)*10);
 };
 return m;
}

const corals=new Map();
export function coral(s){
 if(corals.has(s.id))return corals.get(s.id).clone();
 const g=new T.Group(), [c,a,b]=s.colors, id=s.id;
 const pebble=new T.IcosahedronGeometry(1,1);
 function bulb(color,x,y,z,r){return mesh(g,pebble,color,x,y,z).scale.setScalar(r)}
 let seed=318;
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const color=(v1,v2,t)=>new T.Color(v1).lerp(new T.Color(v2),t).getHex();
 if(['brain','star','mush','bubble'].includes(id)){
  const flat=id==='mush'?.28:.69;
  orb(g,c,0,.04,0,.76,flat,.65);
  for(let i=0;i<32;i++)for(let j=0;j<11;j++){
   let v=i*TAU/32+.084*sin(j*1.2+i*.3),u=j*1.47/11;
   let r=id==='bubble'?.094+rnd()*.067:.048;
   bulb(color(a,c,rnd()*.6),.768*cos(v)*cos(u),flat*sin(u)+.04,.65*sin(v)*cos(u),r);
  }
 }else{
  function sprout(p,len,angle,z,r,n){
   const end=[p[0]+len*sin(angle),p[1]+len*cos(angle),p[2]+z*len];
   const col=color(c,a,n===0?.81:rnd()*.3);
   rod(g,col,p,end,r,r*.74,7);bulb(col,...end,r*.738);
   if(n>0){
    sprout(end,len*.81,angle*.64+rnd()*.56-.28,z*.81,r*.78,n-1);
    sprout(end,len*.71,angle*.81+(rnd()>.5?.66:-.66),z*.69+rnd()*.62-.31,r*.69,n-1);
   }
  }
  if(id==='table'){
   rod(g,b,[0,0,0],[0,.38,0],.11);
   for(let i=0;i<100;i++){
    let x=cos(i*4)*Math.sqrt(i)*.079,z=sin(i*4)*Math.sqrt(i)*.079;
    sprout([x,.385,z],.12,rnd()-.5,0,.047,1);
   }
   orb(g,c,0,.39,0,.78,.092,.78);
  }else if(id==='pillar'){
   for(let i=0;i<12;i++){
    let x=cos(i*4)*.16*Math.sqrt(i),z=sin(i*4)*.14*Math.sqrt(i);
    sprout([x,0,z],.36+rnd()*.52,x*.4,0,.129,1);
   }
  }else{
   let fan=id==='fan',thin=id==='nest'||fan;
   for(let i=-4;i<=4;i++){
    const angle=i*.298;
    sprout([i*.048,0,0],.27+rnd()*.11,angle,fan?0:rnd()-.5,thin?.033:.072,fan?5:4);
   }
  }
 }
 // Root each colony in a limestone outcrop, even on a dip in the sand.
 const base=mesh(g,pebble,0x537476,0,-.4,0);
 base.scale.set(.52,.53,.43);
 for(let i=0;i<6;i++){
  const a=i*TAU/6;
  const stone=mesh(g,pebble,i%2?0x416e72:0x618988,.36*cos(a),-.39,.27*sin(a));
  stone.scale.set(.29,.32+.07*sin(i*3),.23);
 }
 const m=batch(g,sway(new T.MeshPhongMaterial({vertexColors:true,specular:0x1d1512}),
  'transformed.x+=sin(uTime*1.36+position.y*1.4+modelMatrix[3].x)*position.y*position.y*0.067;'));
 corals.set(id,m);return m.clone();
}
