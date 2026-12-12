import * as T from './vendor/three.module.min.js';
import {put,mesh,orb,rod,group,batch,sin,cos,PI,TAU,clock} from './models.js';

// A shallow, animated water surface over the photographic sand and reef bed.
// The depth of the surf follows the curve of the beach, in camera coordinates.
function shoreline(scene){
 const beach=new T.TextureLoader().load('art/beach-open.webp');
 beach.colorSpace=T.SRGBColorSpace;
 const surface=new T.ShaderMaterial({
  uniforms:{beach:{value:beach},time:clock,day:{value:1}},
  vertexShader:`
   uniform float time;
   varying vec2 shore,world;
   varying float depth;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    vec4 projected=projectionMatrix*viewMatrix*p;
    shore=projected.xy*.5+.5;
    world=p.xz;
    float coast=.686+.114*shore.y+.067*exp(-pow(abs(shore.y-.618)*6.,2.));
    coast+=.005*sin(shore.y*31.)+.002*sin(shore.y*97.);
    depth=shore.x-coast;
    float swell=.12*sin(world.x*1.92+world.y*.72+time*1.61)
               +.061*sin(world.x*3.6-world.y*1.4+time*2.33);
    p.y+=smoothstep(-.045,.05,depth)*(.29+swell);
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   uniform sampler2D beach;
   uniform float time,day;
   varying vec2 shore,world;
   varying float depth;
   void main(){
    vec3 color=texture2D(beach,shore).rgb;
    if(depth>-.054){
     float surge=.011*sin(time*1.41+shore.y*9.)+.005*sin(time*2.1-shore.y*23.);
     float drift=smoothstep(-.052,-.008,depth)*(1.-smoothstep(.01,.066,depth));
     float a=sin(world.x*4.3+world.y*2.4+time*2.05);
     float b=sin(world.y*7.6+world.x*1.83-time*2.7+a);
     float water=smoothstep(-.023,.045,depth);
     vec2 refraction=vec2(a+b,b-a)*vec2(.0019,.0028)*water;
     color=texture2D(beach,shore+refraction+vec2(drift*surge,0.)).rgb;
     float d=depth+surge+.0025*b;
     float foam=(1.-smoothstep(.001,.012,abs(d)))*(.37+.16*a+.13*b);
     float crest=sin(96.*depth+time*3.2+a*.7+.5*b);
     float sparkle=smoothstep(.87,1.,.5*(a+b))*smoothstep(.23,.93,crest);
     float ring=length((world-vec2(14.42,1.2))*vec2(1.,.57));
     float wake=smoothstep(.75,1.,sin(14.*ring-3.6*time+.55*b))*(1.-smoothstep(1.,2.1,ring));
     color*=1.+water*(.17*crest+.07*b);
     color+=vec3(.73,.97,1.)*(foam+water*(sparkle*.84+.21*wake));
    }
    gl_FragColor=vec4(color*mix(vec3(.042,.088,.2),vec3(.91,.94,.97),day),1.);
    #include <colorspace_fragment>
   }`
 });
 const plane=mesh(scene,new T.PlaneGeometry(120,110,180,140),surface,0,-.83,0);
 plane.rotation.x=-PI/2;
 return (light,ground)=>{
  surface.uniforms.day.value=light;
  plane.position.y=ground-.83;
 };
}

function gull(scene){
 const bird=group(scene),body=new T.Group();
 const white=0xfffcf0,grey=0xa3b2c4,black=0x213447;
 orb(body,white,0,0,0,.44,.133,.14);
 orb(body,white,.31,.087,0,.162,.147,.129);
 rod(body,0xffa327,[.43,.082,0],[.636,.053,0],.054,.013,8);
 for(const sign of [-1,1]){
  orb(body,black,.362,.127,.107*sign,.025);
  orb(body,white,-.425,.033,sign*.073,.249,.031,.088).rotation.y=.19*sign;
 }
 bird.add(batch(body));
 const wings=[-1,1].map(sign=>{
  const shoulder=group(bird,0,.046,sign*.09),wrist=group(shoulder,.08,.015,sign*.48);
  const inner=new T.Group(),outer=new T.Group();
  orb(inner,grey,.045,0,sign*.241,.197,.057,.334).rotation.y=sign*.16;
  for(let i=0;i<6;i++){
   orb(inner,white,-.09+i*.014,-.012,sign*(.07+i*.08),.152,.029,.081).rotation.y=sign*.32;
   const feather=orb(outer,i>3?black:i===3?0x475465:grey,
    -.13+i*.035,-.024,sign*(.095+i*.061),.079,.028,.218+i*.019);
   feather.rotation.y=sign*(-.84+i*.099);
  }
  shoulder.add(batch(inner));wrist.add(batch(outer));
  return {sign,shoulder,wrist};
 });
 bird.traverse(o=>{if(o.isMesh)o.castShadow=true});
 return {bird,wings};
}
export function coast(scene){
 const setDay=shoreline(scene);
 const birds=Array.from({length:4},()=>gull(scene));
 // Wide, banked circuits over the water, with long glides between wing beats.
 return (t,day,ground=0)=>{
  setDay(day,ground);
  birds.forEach(({bird,wings},i)=>{
   bird.visible=day>.22;
   if(!bird.visible)return;
   const angle=t*(.247+.014*i)+[.22,.52,2.73,4.1][i];
   const radius=i<2?9.4:13.5;
   const x=5.7+radius*cos(angle),z=3+9.6*sin(angle);
   bird.position.set(x,4.35+.57*i+.36*sin(angle*3),z);
   bird.rotation.set(-.25+.13*cos(angle),-Math.atan2(9.6*cos(angle),-radius*sin(angle)),.06*sin(t*2+i),'YXZ');
   const phase=t*6.92+1.8*i,flap=Math.pow(Math.max(0,sin(t*1.25+i)),.56);
   for(const {sign,shoulder,wrist} of wings){
    shoulder.rotation.x=-sign*(.2+.57*sin(phase)*flap);
    wrist.rotation.x=sign*(.22-.36*sin(phase-1.04)*flap);
   }
  });
 };
}

// Fine directional grain on wooden surfaces and a subtle weave in the rugs.
export function houseFinish(){
 const material=new T.MeshPhongMaterial({vertexColors:true,shininess:12,specular:0x15110d});
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPoint=position;');
  shader.fragmentShader='varying vec3 localPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 loc=localPoint;
   vec3 base=diffuseColor.rgb;
   float fibers=sin(loc.z*95.+loc.y*124.+4.*sin(loc.x*1.2)+.8*sin(loc.x*7.+loc.z*25.));
   float speck=fract(sin(dot(floor(loc*86.),vec3(27.13,9.164,72.33)))*4465.);
   if(base.r>base.g*1.48&&base.g>base.b*1.46){
    diffuseColor.rgb*=.97+.06*fibers+.085*(speck-.5)+.043*sin(36.*loc.z+loc.x*.88);
   }else diffuseColor.rgb*=.99+.061*(speck-.5);
  `);
 };
 return material;
}
