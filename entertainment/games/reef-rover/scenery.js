import * as T from './vendor/three.module.min.js';
import {TAU,PI,cos,sin,orb,mesh,canvasTexture,group,put,batch,box,rod,sway,hoop} from './models.js';

const rand=Math.random;
export function wreck(){
 const g=new T.Group(), wood=0x684535,trim=0x975a31,rope=0x47332a;
 for(let i=0;i<10;i++){
  let w=4.8+Math.sqrt(i)*1.32;
  box(g,i%2?wood:0x603c29,0,i*.213,0,w,.201,2.1+i*.107);
  if(i===9||i===5)box(g,trim,0,i*.213,0,w+.04,.127,3.27);
 }
 for(let i=-3;i<=3;i++){
  box(g,0x171d21,i*.97,1.495,1.48,.46,.45,.17);
  box(g,rope,i*.97-.43,1.011,1.432,.12,1.72,.13);
 }
 box(g,wood,-3.06,2.455,0,2.02,.991,2.73);
 for(let i=0;i<4;i++)box(g,0x283131,-3.79+i*.46,2.5,1.391,.267,.47,.15);
 for(let side of [-1,1]){
  for(let i=-8;i<10;i++)box(g,trim,i*.432,2.195,1.526*side,.079,.41,.079);
  box(g,trim,.2,2.4,side*1.526,7.91,.079,.086);
 }
 for(let x of [-2.64,.354,2.735]){
  let h=x===.354?7.81:x>2?5.35:6.45;
  rod(g,wood,[x,2,0],[x-.16,h,0],.125,.064);
  for(let y of [h-.49,h-2.08]){
   rod(g,wood,[x-1.56,y,.09],[x+1.17,y-.03,.09],.054);
   for(let i=0;i<9;i++)if(rand()>.36){
    let l=.21+rand()*.629;
    box(g,0x8f8c6c,x-1.41+i*.288,y-l*.5,.076,.291,l,.042).rotation.z=.07;
   }
  }
  for(let d of [1,-1])rod(g,rope,[x-.16,h-.1,0],[x+d*1.34,2.12,1.42],.022,.019,5);
 }
 rod(g,wood,[3.1,1,0],[6.12,3.021,0],.109,.069);
 rod(g,rope,[2.64,5.35,0],[6.11,3.02,0],.024);
 let o=batch(g);o.material.transparent=true;o.material.opacity=.82;o.rotation.set(.09,-.32,-.204);return o;
}

const rockGeo=new T.IcosahedronGeometry(1,1);
export function arch(){
 const g=new T.Group();
 orb(g,0x023554,0,1.01,-.53,2.36,2.726,.64);
 orb(g,0x016586,0,.956,.1,1.59,2.12,.17);
 orb(g,0x108da1,0,.8,.24,1.29,1.69,.08);
 for(let j=0;j<28;j++){
  let a=j*PI/27;
  let o=mesh(g,rockGeo,[0x126483,0x224d69,0x177591,0x19587c][j%4],2.59*cos(a),3.76*sin(a),rand()*.67);
  o.scale.set(.64+rand()*.64,.66+rand()*.58,1);o.rotation.set(a,rand(),rand());
  if(j%3===0)rod(g,0x80f8f5,[2.3*cos(a),3.343*sin(a),.95],[2*cos(a),2.89*sin(a),.95],.165,.018,5);
 }
 return batch(g);
}

export function crystals(){
 const g=new T.Group();
 for(let i=0;i<7;i++){
  const a=i*TAU/6,r=i?.4:0;
  const stone=group(g,r*sin(a),.07,r*cos(a)),height=i?1+sin(i*3.8)*.41:1.74;
  stone.rotation.set(i?cos(a)*.46:0,a,i?-sin(a)*.46:-.07);
  const width=i?.18:.275;
  rod(stone,i%2?0x0b7cec:0x1048de,[0,0,0],[0,height,0],width*1.14,width,6);
  rod(stone,i%2?0x57e5ff:0x24a7ff,[0,height,0],[0,height+width*1.91,0],width,.005,6);
 }
 return batch(g,sway(new T.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:72,specular:0x9cfcff,emissive:0x001144})));
}
export function rocks(){
 const g=new T.Group();
 for(let i=0;i<19;i++){
  let x=rand()*5-2.5, y=rand()*.31;
  let m=mesh(g,rockGeo,[0x386876,0x366570,0x478388,0x30767e][i%4],x,y,rand()-.5);
  m.scale.set(.4+rand()*.72,.35+rand()*.4,.38+rand()*.53);m.rotation.set(x,0,rand());
 }
 for(let i=0;i<58;i++){
  let x=rand()*5-2.5,z=rand()-.5,h=.28+rand();
  let c=[0x84d451,0x13a585,0x55d596][i%3];
  rod(g,c,[x,.51,z],[x+.28*sin(i),.51+h,z+.03],.063,.004,4);
 }
 return batch(g,sway(new T.MeshPhongMaterial({vertexColors:true}),
 'transformed.x+=0.09*sin(uTime*1.4+position.x+modelMatrix[3].x)*max(position.y-0.74,0.0);'));
}
export function backdrop(scene,site){
 let tex=new T.TextureLoader().load('art/'+site+'.webp');
 tex.wrapS=T.MirroredRepeatWrapping;tex.colorSpace=T.SRGBColorSpace;scene.background=tex;
 return tex;
}

export function shoal(){
 let g=new T.Group();
 for(let i=0;i<21;i++){
  let x=rand()*4.2,y=sin(x*1.2)*.6+rand()*(.43+x*.35),z=rand()*2;
  let l=.125+.141*rand();
  orb(g,0x06447b,x,y,z,l,l*.29,.048);
  rod(g,0x06447b,[x-l*.88,y,z],[x-l*1.5,y,z],.01,l*.36,4);
 }
 return batch(g,new T.MeshBasicMaterial({color:0x096592,transparent:true,opacity:.56}));
}

const puff=canvasTexture(96,96,c=>{
 let gr=c.createRadialGradient(48,48,0,48,48,47);
 for(let [a,k] of [[0,'#ffffff00'],[.68,'#6dedff30'],[.89,'#b1ffffb0'],[.96,'#fff9'],[1,'#fff0']])gr.addColorStop(a,k);
 c.fillStyle=gr;c.fillRect(0,0,96,96);
 c.fillStyle='white';c.beginPath();c.ellipse(29,21,11,5,-.6,0,TAU);c.fill();
});
const motes=canvasTexture(32,32,c=>{
 let gr=c.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'white');gr.addColorStop(.35,'#fff9');gr.addColorStop(1,'#fff0');c.fillStyle=gr;c.fillRect(0,0,32,32);
});
export function particles(g){
 function points(n,size,map,opacity){
  const geo=new T.BufferGeometry(),data=new Float32Array(n*3);
  geo.setAttribute('position',new T.BufferAttribute(data,3));
  const o=new T.Points(geo,new T.PointsMaterial({size,map,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending}));
  g.add(o);o.frustumCulled=false;return o;
 }
 let bubbles=points(31,.179,puff,.92),foam=points(22,.064,puff,1),dust=points(680,.057,motes,.65);
 const vents=points(512,.14,puff,.93);
 let seeds=Array.from({length:680},()=>[rand()*40,rand()*19,rand()*40]);
 return (t,cam,p,forward,rise,gardens)=>{
  const spray=vents.geometry.attributes.position;
  let count=0;
  for(const g of gardens){
   if(g.variant!==3||!g.obj.visible||count+16>spray.count)continue;
   for(let i=0;i<16;i++){
    const f=(t*.28+i*.061+Math.abs(g.x*.12))%1,a=g.z+t*2+i*2.4;
    spray.setXYZ(count++,g.x+sin(a)*(.066+f*.3)+f*.44,(.96+f*4.13)*g.size,g.z+cos(a)*(.07+f*.23));
   }
  }
  vents.visible=count>0;vents.geometry.setDrawRange(0,count);spray.needsUpdate=true;
  bubbles.visible=foam.visible=!!(forward||rise);
  for(let o of [dust,bubbles,foam]){
   if(!o.visible)continue;
   let a=o.geometry.attributes.position;
   for(let i=0;i<a.count;i++){
    const [x,y,z]=seeds[i];
    if(o===dust){
     a.setXYZ(i,cam.position.x+T.MathUtils.euclideanModulo(x-cam.position.x+sin(t*.27+i)*.39,40)-20,(y+t*.109)%19,cam.position.z+T.MathUtils.euclideanModulo(z-cam.position.z,40)-20);
    }else{
     let u=(t*.54+i*.193+x)%1;
     const wake=(p.diving?.74:-1.93)-u*(forward*1.28+2.31);
     const side=.18*sin(i+t*3)+(z-20)*.012;
     a.setXYZ(i,p.x+cos(p.heading)*wake-sin(p.heading)*side,
      p.y+.16-u*rise*1.07+u*u*(y*.146+1.12)+side,p.z+sin(p.heading)*wake+cos(p.heading)*side);
    }
   }a.needsUpdate=true;
  }
 };
}
// The sand moves with the viewing window. The ripples stay fixed in the
// world so the bottom gives a sense of speed, even on very long dives.
export function seabed(scene){
 const surface=new T.ShaderMaterial({
  uniforms:{time:{value:0},cave:{value:0},blend:{value:0},pilot:{value:new T.Vector2()}},
  transparent:true,depthWrite:false,
  vertexShader:`
   varying vec3 point;
   void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    w.y+=.085*sin(w.x*1.32+sin(w.z))+.12*cos(w.z*.91+.24*w.x);
    point=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
   }`,
  fragmentShader:`
   varying vec3 point;
   uniform float time,cave,blend;
   uniform vec2 pilot;
   void main(){
    vec2 p=point.xz;
    float d=length(point-cameraPosition);
    float fade=1.-smoothstep(8.,24.,d);
    float a=p.x*2.+sin(p.y*1.85+time*.47);
    float b=p.y*2.+sin(p.x*1.7+time*.4);
    float light=abs(sin(a+.5*b+time*.5)+sin(b-.55*a)+.55*sin(2.*b+a));
    float rays=pow(max(1.-light*.93,0.),5.);
    float grain=fract(sin(dot(floor(p*84.),vec2(12.99,78.23)))*4375.54);
    float ridges=sin(p.x*9.+3.*sin(p.y*1.7)+p.y);
    vec3 sand=mix(vec3(.59,.71,.55),vec3(.04,.34,.36),cave);
    vec3 color=sand*(.88+.064*ridges+grain*.08+cos(p.x*.6+p.y*.43)*.1)+vec3(.27,.55,.52)*rays;
    vec2 shadow=p-pilot;
    color*=1.-.38*exp(-dot(shadow,shadow)*.41);
    vec3 fog=mix(vec3(.00212,.2384,.5333),vec3(0.,.198,.296),cave);
    gl_FragColor=vec4(mix(fog,color,fade),blend*(1.-smoothstep(27.,37.,d)));
    #include <colorspace_fragment>
   }`
 });
 // Draw the soft shadows at the base of nearby rocks in a single batch.
 const shadows=put(scene,new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{amount:surface.uniforms.blend},
  vertexShader:`
   varying vec2 local;
   varying float fade;
   void main(){
    vec4 w=instanceMatrix*vec4(position,1.);
    w.y=.1;
    local=position.xy;
    fade=1.-smoothstep(13.,24.,distance(cameraPosition,w.xyz));
    gl_Position=projectionMatrix*viewMatrix*w;
   }`,
  fragmentShader:`
   varying vec2 local;
   varying float fade;
   uniform float amount;
   void main(){
    float strength=max(0.,1.-dot(local,local));
    gl_FragColor=vec4(.006,.07,.086,.52*strength*strength*fade*amount);
    #include <colorspace_fragment>
   }`
 }),512));
 shadows.frustumCulled=false;shadows.renderOrder=-2;
 const stamp=new T.Object3D();
 const floor=mesh(scene,new T.PlaneGeometry(94,94,156,156),surface);
 floor.rotation.x=-PI/2;floor.renderOrder=-3;
 return (t,p,blend,solids)=>{
  shadows.visible=floor.visible=blend>0;
  if(!floor.visible)return;
  let n=0;
  for(const r of solids){
   if(Math.abs(r.x-p.x)>30||Math.abs(r.z-p.z)>30||n>=shadows.instanceMatrix.count)continue;
   stamp.position.set(r.x,0,r.z);
   stamp.rotation.set(-PI/2,-Math.atan2(r.s,r.c),0,'YXZ');
   stamp.scale.set(r.halfX*1.36+.54,r.halfZ*1.42+.65,1);
   stamp.updateMatrix();shadows.setMatrixAt(n++,stamp.matrix);
  }
  shadows.count=n;shadows.instanceMatrix.needsUpdate=true;
  floor.position.set(p.x,-.12,p.z);
  const u=surface.uniforms;u.time.value=t;u.cave.value=p.cave?1:0;
  u.blend.value=blend;u.pilot.value.set(p.x,p.z);
 };
}

export function toyModels(){
 let toys={};
 for(let k of ['ring','ball','bubbles','star','net'])toys[k]=new T.Group();
 hoop(toys.ring,0xff5620,0,0,0,.81,.079);
 for(let i=0;i<8;i++)orb(toys.ring,0xffda26,.811*cos(i*PI/4),.811*sin(i*PI/4),0,.086);
 for(let i=0;i<6;i++)mesh(toys.ball,new T.SphereGeometry(.41,14,16,i*PI/3,PI/3),[0xff681e,0xfffdcd,0x00c3f9][i%3]);
 for(let i=0;i<10;i++)put(toys.bubbles,new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,depthWrite:false})),sin(i*1.74)*.49,i*.17-.79,cos(i)*.32).scale.setScalar(.27+i*.04);
 for(let i=0;i<5;i++)rod(toys.star,0xffb519,[0,0,0],[.58*sin(i*TAU/5),.58*cos(i*TAU/5),0],.225,.02);
 hoop(toys.net,0xffcc42,0,0,0,.81,.055);
 mesh(toys.net,new T.SphereGeometry(.8,14,12),new T.MeshBasicMaterial({color:0xfffed6,wireframe:true,transparent:true,opacity:.68}));
 return toys;
}
