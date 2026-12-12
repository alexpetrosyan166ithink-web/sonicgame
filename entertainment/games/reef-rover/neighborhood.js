import * as T from './vendor/three.module.min.js';
import {box,mesh,put,hoop,group,orb,rod,canvasTexture,PI,TAU,cos,sin,batch,submarine} from './models.js';
import {length,roadX,slope,subX,market} from './road.js';
import {waterMaterial} from './water.js';

function skyWater(scene,day,time){
 const sky=mesh(scene,new T.SphereGeometry(220,42,22),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{day,time},
  vertexShader:`varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
  fragmentShader:`uniform float day,time;
  varying vec3 dir;
  float hash(vec2 p){return fract(sin(dot(p,vec2(31.39,17.89)))*43122.6);}
  float noise(vec2 p){
   vec2 a=floor(p),v=fract(p);v=v*v*(3.-2.*v);
   return mix(mix(hash(a),hash(a+vec2(1,0)),v.x),mix(hash(a+vec2(0,1)),hash(a+1.),v.x),v.y);
  }
  void main(){
   vec3 n=normalize(dir);
   float h=max(.0,n.y);
   vec3 sky=mix(vec3(.70,.91,1.),vec3(.015,.287,.74),smoothstep(.0,.58,h));
   vec2 uv=n.xz*2.45/(.15+h)+time*.013;
   float c=noise(uv)*.53+noise(uv*2.2)*.27+noise(uv*4.72)*.15+noise(uv*11.)*.05;
   sky=mix(sky,vec3(1.,.996,.951),smoothstep(.5,.69,c)*.91*smoothstep(.025,.16,h));
   float sun=max(.0,dot(n,normalize(vec3(.51,.61,-.92))));
   sky+=vec3(1.,.81,.51)*(pow(sun,35.)*.57+pow(sun,860.));
   vec3 night=mix(vec3(.022,.064,.163),vec3(.004,.011,.044),smoothstep(.02,.46,h));
   night+=step(.9986,hash(floor(n.xz*330.)))*smoothstep(.12,.4,h)*.74;
   gl_FragColor=vec4(mix(night,sky,day),1.);
   #include <colorspace_fragment>
  }`
 }));
 sky.frustumCulled=false;
 const water=mesh(scene,new T.PlaneGeometry(180,380,90,190),waterMaterial(day,time),102,-.79,-66);
 water.rotation.x=-PI/2;
 const bay=put(scene,water.clone(),-865,-.79,-102);bay.scale.x=7.65;
}

function asphalt(){
 const tex=canvasTexture(768,768,(c,w,h)=>{
  const pixels=c.createImageData(w,h),p=pixels.data;
  for(let i=0;i<w*h;i++){
   const x=i%w;
   const tire=12*Math.exp(-(((x%192)-96)**2)/1600);
   const v=102+Math.random()*26-tire+5*sin(x*.061);
   p[4*i]=v-8;p[4*i+1]=v;p[4*i+2]=v+5;p[4*i+3]=255;
  }
  c.putImageData(pixels,0,0);
  c.fillStyle='#e7e4d5';for(const x of [29,w-41])c.fillRect(x,0,12,h);
  c.fillStyle='#ffcd55';
  for(let i=0;i<2;i++)c.fillRect(w/2-6,46+i*384,12,221);
  for(let i=0;i<2400;i++){
   c.fillStyle=i%2?'#ffffff22':'#13161d38';
   c.fillRect(Math.random()*w,Math.random()*h,Math.random()*3,Math.random()*4);
  }
 });
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
}

function ribbon(scene,left,right,y,material){
 const p=[],uv=[],ix=[];
 for(let d=-21;d<=length+21;d++){
  const n=p.length/3,x=roadX(d);
  p.push(x+left,y,-d,x+right,y,-d);
  uv.push(0,d/11,1,d/11);
  if(n)ix.push(n-2,n-1,n,n,n-1,n+1);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(ix);geometry.computeVertexNormals();
 mesh(scene,geometry,material).receiveShadow=true;
}

function pierSign(scene,text,x,z,y,wide,face=0){
 const texture=canvasTexture(512,122,(c,w,h)=>{
  c.fillStyle='#09455c';c.fillRect(0,0,w,h);
  c.strokeStyle='#fff3ca';c.lineWidth=5;c.strokeRect(6,6,w-12,h-12);
  c.fillStyle='#fff6df';c.textAlign='center';c.font='bold 58px Arial';
  c.fillText(text,w*.5,82,w-44);
 });
 const sign=mesh(scene,new T.PlaneGeometry(wide,wide*.238),new T.MeshBasicMaterial({map:texture}),x,y,z);
 sign.rotation.y=face;
}

function cottage(i){
 const g=new T.Group(),w=4.46+(i%3)*.43,floors=i%4===1?1:2;
 const colors=[0x37a8bb,0xffb561,0xe58062,0x81c399,0xe3b077,0x81a8c1,0xe9989c,0xefcc72];
 const paint=colors[i%colors.length],roof=[0x1e5066,0xc75837,0x43587a,0x9d4031][i%4],white=0xfff3d9;
 const h=floors*3.19,glass=0x164257;
 box(g,0xdec5a4,0,.15,0,w*2+.4,.46,7.75);
 box(g,paint,0,h/2+.34,0,w*2,h,7.44);
 for(let x of [-w,w])for(let z of [-3.68,3.68])box(g,white,x,h/2+.34,z,.22,h,.18);
 for(let j=0;j<floors;j++){
  const y=1.88+j*3.19;
  box(g,white,0,y+1.39,0,w*2+.46,.186,7.77);
  for(const x of [-w*.67,0,w*.67]){
   const door=!j&&!x;
   box(g,white,x,y-(door?.263:0),3.755,door?1.63:1.97,door?2.57:1.89,.19);
   box(g,door?roof:glass,x,y-(door?.263:0),3.872,door?1.39:1.73,door?2.39:1.68,.072);
   if(door){
    box(g,glass,x,y+.154,3.928,1.11,1.08,.037);
    orb(g,0xf7ac25,.52,y-.42,3.957,.082);
   }else{
    box(g,0x488ba6,x,y+.361,3.917,1.671,.824,.022);
    box(g,white,x,y,3.953,1.77,.073,.06);box(g,white,x,y,3.955,.081,1.775,.063);
    box(g,white,x,y-.94,3.909,2.12,.145,.359);
    for(let sign of [-1,1])box(g,roof,x+sign*1.18,y,3.825,.27,1.75,.125);
   }
  }
  for(let side of [-1,1])for(const z of [-1.72,1.72]){
   box(g,white,w*side,y,z,.16,1.869,1.928);
   box(g,glass,(w+.09)*side,y,z,.07,1.67,1.671);
   box(g,white,(w+.138)*side,y,z,.048,1.675,.10);
  }
 }
 for(let j=0;j<3;j++)box(g,0xead1aa,0,.07+j*.11,4.37-j*.22,2.34,.14+j*.11,.47);
 if(floors>1){
  box(g,white,0,3.457,4.297,w*1.914,.274,1.55);
  for(let x of [-w*.91,w*.91])box(g,white,x,1.81,4.88,.187,3.58,.19);
  box(g,white,0,4.406,5.04,w*1.906,.117,.112);
  for(let n=-13;n<=13;n++)box(g,white,n*w*.071,3.986,5.04,.057,.87,.062);
 }
 for(const side of [-1,1]){
  const r=box(g,roof,0,h+1.16,side*2.061,w*2+1.06,.208,4.585);r.rotation.x=side*.397;
  box(g,white,0,h+.232,side*4.131,w*2+1.09,.256,.19);
  for(let j=0;j<=20;j++)box(g,roof,(j/10-1)*(w+.48),h+1.28,side*2.066,.045,.033,4.481).rotation.x=side*.397;
 }
 const gable=new T.Shape();
 gable.moveTo(-4.09,0);gable.lineTo(0,1.791);gable.lineTo(4.09,0);
 mesh(g,new T.ExtrudeGeometry(gable,{depth:w*2,bevelEnabled:false}),paint,-w,h+.29,0).rotation.y=PI/2;
 for(let sign of [-1,1]){
  box(g,white,sign*(w-.01),h+1.077,0,.17,1.437,1.168);
  box(g,glass,sign*(w+.105),h+1.114,0,.083,1.127,.968);
 }
 const o=batch(g);o.castShadow=o.receiveShadow=true;return o;
}

function palm(){
 const g=new T.Group(),trunk=0x8d5e39;
 for(let i=0;i<12;i++){
  rod(g,i%2?trunk:0xac7d4c,[.004*i*i,i*.493,0],[.004*(i+1)**2,(i+1)*.493,0],.236-i*.007,.21-i*.008,8);
 }
 for(let i=0;i<15;i++){
  const a=2.4*i,base=group(g,.576,5.91,0);
  base.rotation.y=a;
  const k=i%3*.54,leaf=[0x56a042,0x2f8547,0x7bad39,0x30763a][i%4];
  const top=u=>[u*(3.62-k*.75),u*(2.4+k*.68)-u*u*(3.55-k),.22*sin(PI*u)];
  for(let j=0;j<10;j++){
   const u=j*.1,[x,y,z]=top(u),[x1,y1,z1]=top(u+.1);
   const width=.49*sin(PI*(u+.05))**.51;
   for(const side of [-1,1]){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([x,y,z,x1,y1,z1,x+.22,y-.225,z+side*width,x1+.2,y1-.22,z1+side*width*.95],3));
    geo.setIndex(side>0?[0,2,1,2,3,1]:[0,1,2,2,1,3]);geo.computeVertexNormals();
    mesh(base,geo,leaf);
   }
  }
 }
 const o=batch(g);o.material.side=T.DoubleSide;o.castShadow=true;return o;
}

function harbor(scene){
 const dock=new T.Group(),wood=0x985a33;
 for(const k of [-2,-1,0,1,2]){
  const z=-length+k*7.9;
  for(let j=0;j<24;j++)box(dock,j%2?0xbf804c:0xc98c56,9.29+j*.405,-.125,z,.396,.25,5.591);
  for(const sign of [-1,1]){
   for(let j=0;j<4;j++){
    const x=10+j*2.81,zz=z+sign*2.691;
    rod(dock,wood,[x,-1.6,zz],[x,.777,zz],.144);
    rod(dock,0xffefc4,[x,.61,zz],[x,.744,zz],.161);
    if(j)rod(dock,0xffdb9f,[x-2.81,.498,zz],[x,.498,zz],.043);
   }
  }
  if(!k)hoop(dock,0xff5726,15.85,.706,z-2.644,.4,.092);
 }
 const jetty=put(scene,batch(dock));jetty.castShadow=jetty.receiveShadow=true;
 const fleet=[0,1,-1,2,-2].map((k,i)=>{
  const boat=put(scene,submarine(),subX+(i?1.5:0),.24,-length+k*7.9);
  boat.scale.setScalar(i?1.37:1.6);
  boat.rotation.y=i?-.19:.15;
  if(i)boat.userData.yellow.color.set([0,0x07c6e2,0xfc5a5f,0x965aff,0x9ee13c][i]);
  return boat;
 });
 const tower=new T.Group();
 for(let i=0;i<5;i++)rod(tower,i%2?0xdc4530:0xfff3e6,[0,i*2.1,0],[0,i*2.1+2.12,0],2.13-i*.21,1.92-i*.21,22);
 rod(tower,0x132f44,[0,10.47,0],[0,10.77,0],1.78);
 rod(tower,0xffcb4c,[0,10.77,0],[0,12.5,0],1);
 rod(tower,0x19354e,[0,12.5,0],[0,13.55,0],1.41,.045);
 for(let i=0;i<8;i++){
  const x=cos(i*PI/4),z=sin(i*PI/4);
  rod(tower,0x19354e,[x,10.8,z],[x,12.5,z],.066);
 }
 put(scene,batch(tower),19,-.7,-length-26);
 return fleet;
}

export function neighborhood(scene){
 const day={value:1},time={value:0};
 skyWater(scene,day,time);
 ribbon(scene,-5,5,0,new T.MeshStandardMaterial({map:asphalt(),roughness:.94}));
 ribbon(scene,-8.1,-5,.012,new T.MeshLambertMaterial({color:0xd2c3ac}));
 ribbon(scene,5,9.32,.012,new T.MeshLambertMaterial({color:0xe0d1b7}));
 box(scene,0x87ae65,-106,-.312,-66,208,.46,376).receiveShadow=true;
 // Dry residential land links the house streets to the east city loop.
 // The sea begins beyond Harbor Drive and remains around the marina.
 box(scene,0x8bab63,48,-.31,-40,96,.46,145).receiveShadow=true;
 ribbon(scene,8.1,11.23,-.083,new T.MeshLambertMaterial({color:0xffca80}));
 box(scene,0xf5cc86,4,-.457,-66,18,.762,376).receiveShadow=true;
 const stone=new T.IcosahedronGeometry(1,1);
 for(let i=0;i<31;i++){
  if(i%2===0||-191+i*11.5> -117)continue;
  const x=i%2?72:-54,z=-191+i*11.5;
  mesh(scene,stone,i%2?0x4f9d87:0x76a65e,x,-1,z).scale.set(17+cos(i)*11,5+6*(sin(i*7)+1),22);
 }
 const base=palm();
 const windows=new T.MeshBasicMaterial({color:0xffd085});
 for(let i=0;i<10;i++){
  if(i===2||i===7)continue;
  const d=i===4?market:i*14.74,x=roadX(d);
  const house=put(scene,cottage(i),x-13.53,0,-d);
  house.rotation.y=PI/2;
  const detail=new T.Group();
  if(i===4){
   // Striped canvas canopy and crates of fruit beside the market door.
   pierSign(scene,'CORAL MARKET',x-8.288, -d,4.82,6.56,PI/2);
   for(let j=-10;j<=10;j++){
    const color=j%2?0xfff1cc:0xe84729;
    box(detail,color,x-9.005,3.352,-d+j*.425,1.87,.097,.427).rotation.z=-.27;
    box(detail,color,x-8.119,2.971,-d+j*.425,.09,.37,.428);
   }
   for(const side of [-1,1])for(let k=0;k<3;k++){
    const z=-d+side*(1.94+k*1.061);
    box(detail,0xb77039,x-8.136,.475,z,1.16,.97,1.04);
    for(let j=-1;j<=1;j++)for(let n=-1;n<=1;n++)
     mesh(detail,stone,[0xff563b,0xfac41b,0x83bd35][k],x-8.12+j*.303,1.031,z+n*.299).scale.setScalar(.171);
   }
  }
  for(let s of [-1,1]){
   if(i===0)continue;
   const tree=put(scene,base.clone(),x-8.75,0,-d+s*5.66);
   tree.rotation.y=PI*i;tree.scale.setScalar(.747+.17*sin(i*3.3+s));
   const bush=new T.IcosahedronGeometry(1,0);
   if(i===4)continue;
   for(let n=0;n<8;n++){
    const z=s*(1.63+n*.55)-d;
    mesh(detail,bush,n%2?0x408142:0x5b9d30,x-8.6,.374,z).scale.set(.619,.51+sin(i*n)*.26,.47);
    mesh(detail,bush,i%2?0xff7759:0xffcc3d,x-8.29,.74,z).scale.setScalar(.18);
   }
   box(detail,0xffefd9,x-8.15,.475,s*3.72-d,.087,.128,4.081);
   for(let j=0;j<11;j++)box(detail,0xffefd9,x-8.06,.442,s*(1.7+j*.384)-d,.115,.855,.165);
  }
  for(const side of [-1,1]){
   if(i%4===1)continue;
   box(scene,windows,x-9.59,5.03,-d+side*(4.46+i%3*.43)*.67,.04,1.616,1.65);
  }
  const o=put(scene,batch(detail));o.castShadow=o.receiveShadow=true;
 }
 pierSign(scene,'Island House',-9.51,0,3.046,2.1,PI/2);
 const rails=new T.Group(),ivory=0xfff0c6;
 for(let i=-16;i<=length+14;i+=2){
  const x=roadX(i);
  for(let side of [-1,1]){
   const curb=box(rails,i%4?0xcfc8b1:0xf8ebd6,x+5.126*side,.074,-i,.274,.134,2.164);
   curb.rotation.y=-Math.atan(slope(i));
   if(Math.abs(i)<10||Math.abs(i-length)<5)curb.position.y=-.075;
   if([30,102,-12].some(d=>Math.abs(i-d)<7))curb.position.y=-.1;
  }
  if(i<length-18&&![30,102,-12].some(d=>Math.abs(i-d)<9)){
   rod(rails,0x9f6a3e,[x+8.81,-.1,-i],[x+8.81,.84,-i],.121);
   rod(rails,ivory,[x+8.81,.692,-i],[roadX(i+2)+8.81,.692,-i-2],.048);
   if(i%12===0){
    const tree=put(scene,base.clone(),x+9.54,0,-i);
    tree.rotation.y=i*.72;tree.scale.setScalar(1+.177*sin(i*7));
   }
  }
 }
 // A timber gateway above the marina parking area, clear of the road.
 box(rails,0x495565,-5.88,.012,0,3.15,.064,17.75);
 for(const z of [-8.79,-2.93,2.93,8.79])box(rails,0xf5f7eb,-5.88,.064,z,3.15,.03,.124);
 for(const side of [-1,1])box(rails,0xffffff,-5.88+side*1.5,.064,0,.09,.025,17.65);
 for(const [i,label] of ['KAI','ALEX','NIA'].entries()){
  const z=(i-1)*5.86+2.01;
  box(rails,0x314960,-7.59,.81,z,.087,1.62,.087);
  pierSign(scene,label,-7.584,z,1.83,1.48,PI/2);
 }
 pierSign(scene,'HOUSE PARKING',-8.743,-3.08,2.38,3.92,PI/2);
 for(const side of [-1,1])box(rails,0x814726,side*4.82+roadX(113),3.22,-113,.29,6.44,.29);
 box(rails,0xcd8550,roadX(113),6.034,-113,10.84,.25,.35);
 pierSign(scene,'MARINA',roadX(113),-112.767,5.68,5.155);
 // A harbor office, stone jetty and trees close the far end of the road.
 const office=put(scene,cottage(5),-1,0,-length-18);
 office.rotation.y=-.12;
 for(let i=0;i<12;i++){
  const tree=put(scene,base.clone(),-13+2.47*i,0,-length-13.2-i%3*4.2);
  tree.rotation.y=1.8*i;tree.scale.setScalar(.894+.28*sin(i*5));
 }
 for(let i=0;i<28;i++){
  const x=-18+1.43*i;
  mesh(scene,stone,i%3?0x58764e:0x397958,x,.3,-length-22.6+sin(i)).scale.set(3,3.2+2.35*cos(i*3),3.8);
  mesh(scene,stone,i%2?0x829692:0x6e8285,6+i*.726,-.221,-length-23.4-1.5*cos(i)).scale.set(1.74,1.2+.43*cos(i),1.84);
 }
 for(let i=-4;i<=4;i++){
  const x=i*1.22;
  box(rails,0xf4e4bf,x,.543,-length-11.72,.185,1.127,.181);
  if(i!==4)box(rails,ivory,x+.61,.886,-length-11.72,1.22,.146,.117);
 }
 for(let d of [0,length]){
  for(let side of [-1,1])for(let dx=1;dx<=4;dx++){
   box(rails,0xfffcda,side*dx,.021,-d-4,.55,.014,.97);
  }
 }
 const o=put(scene,batch(rails));o.castShadow=o.receiveShadow=true;
 const fleet=harbor(scene);
 const haze=new T.Color(0xaeddf6);
 scene.fog=new T.FogExp2(haze,.0153);
 return (t,sun,paint,bridge=false)=>{
  time.value=t;day.value=sun;
  windows.visible=sun<.43;
  scene.fog.color.set(0x0a1c44).lerp(haze,sun);
  scene.fog.density=bridge?.008:.013;
  fleet[0].userData.yellow.color.set(paint);
  for(const [i,boat] of fleet.entries()){
   boat.position.y=.285+.097*sin(t*1.33+i*2);
   boat.rotation.x=.042*cos(i+t*.777);
  }
 };
}
