import * as T from './vendor/three.module.min.js';

export const PI=Math.PI, TAU=2*PI, {sin,cos}=Math;
const boxGeo=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,18,12);
const mats=new Map();
export function mat(color) {
 if(color.isMaterial)return color;
 if(!mats.has(color))mats.set(color,new T.MeshPhongMaterial({color,shininess:30,specular:0x202226}));
 return mats.get(color);
}
export function put(parent,obj,x=0,y=0,z=0){
 obj.position.set(x,y,z); parent.add(obj);return obj;
}
export const group=(p,...pos)=>put(p,new T.Group(),...pos);
export const mesh=(g,geo,c,...pos)=>put(g,new T.Mesh(geo,mat(c)),...pos);
export function box(g,c,x,y,z,w,h,d){
 let o=mesh(g,boxGeo,c,x,y,z);o.scale.set(w,h,d);return o;
}
export function orb(g,c,x,y,z,w,h=w,d=w){
 let o=mesh(g,sphere,c,x,y,z);o.scale.set(w,h,d);return o;
}
export function rod(g,c,a,b,r,r2=r,n=12){
 const v=new T.Vector3(...a),u=new T.Vector3(...b),delta=u.clone().sub(v);
 const o=mesh(g,new T.CylinderGeometry(r2,r,delta.length(),n),c,...v.lerp(u,.5).toArray());
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;
}
export function hoop(g,c,x,y,z,r,tube){
 return mesh(g,new T.TorusGeometry(r,tube,10,36),c,x,y,z);
}
export function canvasTexture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw(c.getContext('2d'),w,h);const tex=new T.CanvasTexture(c);
 tex.colorSpace=T.SRGBColorSpace;return tex;
}
// Batch static colored components, retaining true normals for directional light.
export function batch(g,material=new T.MeshPhongMaterial({vertexColors:true,shininess:9,specular:0x0c1518})){
 const pos=[],norm=[],col=[],idx=[],v=new T.Vector3(),m=new T.Matrix3();
 g.updateMatrixWorld(true);
 g.traverse(o=>{
  if(!o.isMesh)return;
  const geo=o.geometry, {position:p,normal:n}=geo.attributes,base=pos.length/3;
  m.getNormalMatrix(o.matrixWorld);
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(pos,pos.length);
   v.fromBufferAttribute(n,i).applyMatrix3(m).normalize().toArray(norm,norm.length);
   o.material.color.toArray(col,col.length);
  }
  if(geo.index)for(let i of geo.index.array)idx.push(i+base);
  else for(let i=0;i<p.count;i++)idx.push(i+base);
 });
 let geo=new T.BufferGeometry();
 for(const [k,a] of Object.entries({position:pos,normal:norm,color:col}))geo.setAttribute(k,new T.Float32BufferAttribute(a,3));
 geo.setIndex(idx);return new T.Mesh(geo,material);
}
export const clock={value:0};
export function sway(material,code=''){
 material.onBeforeCompile=s=>{
  s.uniforms.uTime=clock;
  s.vertexShader='uniform float uTime; varying vec3 surfacePoint;\n'+s.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\n'+code+'\nsurfacePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
  // Moving pools of refracted sunlight in world coordinates, shared by scales,
  // reef and hull so the highlights travel continuously across silhouettes.
  s.fragmentShader='uniform float uTime; varying vec3 surfacePoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=surfacePoint.xz+surfacePoint.y*vec2(.33,.44);
   float a=p.x*2.+sin(p.y*1.85+uTime*.47);
   float b=p.y*2.+sin(p.x*1.7+uTime*.4);
   float light=abs(sin(a+.5*b+uTime*.5)+sin(b-.55*a)+.55*sin(2.*b+a));
   float caustic=pow(max(1.-light*.93,0.),5.);
   diffuseColor.rgb*=vec3(.94,.98,1.)+vec3(.24,.33,.36)*caustic;
  `);
 };
 material.customProgramCacheKey=()=>'reef:'+code;return material;
}

const steel=0x233649,chrome=0xa3bcc7,rubber=0x102436;
const lacquer=c=>new T.MeshPhongMaterial({color:c,specular:0x999999,shininess:50});
const shine=new T.MeshBasicMaterial({color:0xeaffff});
const glass=new T.ShaderMaterial({
 vertexShader:'varying vec3 v; varying vec3 n; void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
 fragmentShader:`varying vec3 v; varying vec3 n;
 void main(){
 vec3 N=normalize(n);vec3 R=reflect(-normalize(v),N);
 float edge=pow(1.-max(0.,dot(normalize(v),N)),2.);
 vec3 col=mix(vec3(.002,.019,.076),vec3(.008,.36,.65),smoothstep(.0,.88,R.y))+
    vec3(.0,.125,.22)*smoothstep(.0,.82,-R.y);
 col+=vec3(.27,.64,.72)*edge+vec3(.65,.94,1.)*smoothstep(.958,.977,dot(R,normalize(vec3(.22,1.,.14))));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
});
export function submarine(){
 const g=new T.Group(),yellow=lacquer(0xffba00),dark=lacquer(steel);
 const hull=orb(g,yellow,0,0,0,1.19,.706,.665);
 orb(g,dark,-.08,-.45,0,.87,.31,.53);
 // Tail cone, rudder, propeller guard and spinning brass propeller.
 rod(g,yellow,[-1.53,0,0],[-.69,0,0],.205,.557,28);
 for(let s of [-1,1]){
  const fin=orb(g,yellow,-1.21,s*.32,0,.185,.36,.074);fin.rotation.z=.43*s;
  orb(g,dark,-1.315,s*.56,0,.14,.116,.077).rotation.z=.43*s;
  rod(g,steel,[-.78,-.45,.44*s],[.64,-.45,.44*s],.04);
  rod(g,steel,[-.75,-.841,.43*s],[.69,-.841,.43*s],.066);
  for(let x of [-.53,.43])rod(g,steel,[x,-.48,.38*s],[x,-.837,.43*s],.052);
 }
 rod(g,dark,[-1.44,0,0],[-1.77,0,0],.205,.125);
 const prop=group(g,-1.7,0,0);
 for(let i=0;i<3;i++){
  let q=group(prop);q.rotation.x=i*TAU/3;
  orb(q,0xff8b17,0,.28,0,.055,.24,.118).rotation.y=.5;
 }
 hoop(g,dark,-1.681,0,0,.553,.046).rotation.y=PI/2;
 // Bolted bubble canopy.
 orb(g,dark,.747,.042,0,.39,.593,.6);
 orb(g,glass,.886,.042,0,.578,.574,.618);
 let rim=hoop(g,chrome,.796,.045,0,.604,.032);rim.rotation.y=PI/2;rim.rotation.x=.12;
 for(let i=0;i<14;i++)orb(g,steel,.82,.045+.609*sin(i/14*TAU),.625*cos(i/14*TAU),.027);
 for(let s of [-1,1]){
  orb(g,shine,1.141,.39,.373*s,.13,.048,.036).rotation.z=-.49;
  orb(g,shine,1.27,.255,.36*s,.034);
  const q=group(g,-.246,.044,.632*s);q.rotation.y=-.12; q.rotation.x=-.1*s;
  orb(q,steel,0,0,0,.325,.325,.085);
  hoop(q,chrome,0,0,s*.065,.265,.042);
  orb(q,glass,0,0,.074*s,.237,.237,.068);
  orb(q,shine,.063,.112,.134*s,.081,.026,.01).rotation.z=-.45;
  for(let i=0;i<8;i++)orb(q,steel,sin(i*PI/4)*.267,cos(i*PI/4)*.267,.107*s,.016);
  for(let i=0;i<3;i++)orb(g,steel,-.88+.077*i,.018,(.437+i*.039)*s,.026,.138,.044).rotation.z=-.2;
  orb(g,dark,1.003,-.326,.34*s,.195,.15,.16);
  orb(g,shine,1.131,-.32,.385*s,.089,.094,.101);
 }
 // Periscope and signal lamp.
 rod(g,steel,[-.22,.55,0],[-.22,.713,0],.414,.367,24);
 rod(g,yellow,[-.22,.7,0],[-.22,.815,0],.36,.315,24);
 rod(g,steel,[-.19,.8,0],[-.19,1.094,0],.09);
 orb(g,yellow,-.19,1.098,0,.103);
 rod(g,yellow,[-.19,1.098,0],[.034,1.098,0],.103,.136);
 rod(g,steel,[.015,1.098,0],[.104,1.098,0],.14);
 orb(g,glass,.108,1.098,0,.044,.112,.112);
 rod(g,dark,[-.68,.51,0],[-.81,1.032,0],.02);
 orb(g,new T.MeshPhongMaterial({color:0xff2c18,emissive:0xb11500}),-.81,1.032,0,.084);
 orb(g,shine,-.794,1.069,.066,.018);
 // Fading cone of light from the lamps.
 const light=canvasTexture(256,128,(ctx,w,h)=>{
  for(let i=0;i<w;i++){
   let v=i/w,r=4+v*60;
   let gr=ctx.createLinearGradient(i,64-r,i,64+r);
   gr.addColorStop(0,'#fffad600');gr.addColorStop(.5,'#fffece');gr.addColorStop(1,'#fffad600');
   ctx.globalAlpha=(1-v)**2*.45;ctx.fillStyle=gr;ctx.fillRect(i,0,1,h);
  }
 });
 mesh(g,new T.PlaneGeometry(4,2),new T.MeshBasicMaterial({map:light,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),3.14,-.32,.39);
 g.userData={prop,yellow,hull};return g;
}
export function diver(){
 let g=new T.Group(),skin=0xc87b51,suit=0x113052,aqua=0x00cdde,lemon=0xffb610;
 orb(g,suit,.06,0,0,.51,.23,.21);orb(g,aqua,.32,0,0,.25,.25,.23);
 rod(g,lemon,[-.4,.25,0],[.27,.25,0],.16);
 for(let x of [-.23,.118])rod(g,steel,[x,.25,0],[x+.055,.25,0],.168);
 orb(g,suit,.69,.088,0,.34,.351,.336);
 orb(g,skin,.82,.068,0,.26,.298,.294);
 orb(g,lemon,.916,.135,0,.213,.203,.34);
 orb(g,glass,.95,.135,0,.211,.159,.322);
 for(let s of [-1,1])orb(g,shine,1.018,.196,.258*s,.047,.018,.033);
 orb(g,steel,1.013,-.077,0,.11,.1,.178);
 const hose=new T.CatmullRomCurve3([new T.Vector3(.98,-.08,.14),new T.Vector3(.68,-.3,.29),new T.Vector3(.49,.18,.29),new T.Vector3(.25,.26,.1)]);
 mesh(g,new T.TubeGeometry(hose,18,.027,6,false),rubber);
 g.userData.legs=[];
 for(let s of [-1,1]){
  let leg=group(g,-.24,0,s*.105);g.userData.legs.push(leg);
  rod(leg,suit,[0,0,0],[-.81,.1,0],.122,.077);
  orb(leg,lemon,-1.023,.133,0,.351,.065,.156).rotation.z=-.2;
  rod(g,suit,[.26,0,.21*s],[.46,-.32,.34*s],.1,.081);
  rod(g,aqua,[.46,-.32,.34*s],[.92,-.342,.32*s],.08,.055);
  orb(g,skin,.98,-.333,.32*s,.12,.06,.067);
 }
 return g;
}
export function treasure(){
 const g=new T.Group();
 box(g,0xa14916,0,.26,0,1.16,.53,.72);
 const lid=group(g,0,.546,-.36);
 box(lid,0x94411c,0,.103,.36,1.16,.235,.718);
 const gold=0xffbd21;
 for(let x of [-.46,.46]){
  box(lid,gold,x,.117,.36,.116,.24,.76);
  box(g,gold,x,.273,0,.116,.517,.759);
 }
 for(let y of [.035,.536])box(g,gold,0,y,0,1.22,.077,.789);
 box(g,gold,0,.47,.406,.211,.231,.045);
 orb(g,steel,0,.488,.437,.052);
 for(let i=-2;i<=2;i++)orb(g,0xffd600,i*.163,.55,0,.16,.12,.17);
 g.userData.lid=lid;return g;
}
