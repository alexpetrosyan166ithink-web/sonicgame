import * as T from './vendor/three.module.min.js';

const waves=`
uniform float time;
vec3 wave(vec2 p,vec2 direction,float k,float a,float speed){
 float phase=dot(p,direction)*k-time*speed;
 return vec3(a*sin(phase),a*k*direction*cos(phase));
}
vec3 flow(vec2 p){
 return wave(p,vec2(.93,.37),.46,.16,1.11)
      +wave(p,vec2(-.45,.89),.82,.082,1.56)
      +wave(p,vec2(.68,-.73),1.43,.039,1.92)
      +wave(p,vec2(.98,.2),3.9,.013,2.77)
      +wave(p,vec2(-.26,.966),7.2,.006,3.61);
}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
`;

export function waterMaterial(day,time,underside=false){
 return new T.ShaderMaterial({
  uniforms:{day,time},side:T.DoubleSide,transparent:underside,depthWrite:!underside,
  vertexShader:waves+`
   varying vec3 waterPoint;
   void main(){
    waterPoint=(modelMatrix*vec4(position,1.)).xyz;
    waterPoint.y+=flow(waterPoint.xz).x;
    gl_Position=projectionMatrix*viewMatrix*vec4(waterPoint,1.);
   }`,
  fragmentShader:waves+`
   uniform float day;
   varying vec3 waterPoint;
   void main(){
    vec3 p=waterPoint,field=flow(p.xz);
    vec3 n=normalize(vec3(-field.y,1.,-field.z));
    vec3 eye=normalize(cameraPosition-p);
    vec3 sun=normalize(vec3(.51,.61,-.92));
    float distanceToEye=length(cameraPosition-p);
    `+(underside?`
    n=-n;
    float angle=max(0.,dot(n,eye));
    float window=smoothstep(.55,.83,angle);
    float ribbon=sin(p.x*1.31+p.z*.81-time*.49+field.x*6.)
                +sin(p.x*.73-p.z*1.42+time*.62-field.x*4.);
    float lace=pow(max(0.,1.-abs(ribbon)*2.4),3.);
    float glint=pow(max(0.,dot(reflect(-eye,n),sun)),100.);
    vec3 deep=vec3(.014,.23,.31),light=vec3(.23,.72,.77);
    vec3 color=mix(deep,light,.43+.25*sin(field.x*7.)+.12*noise(p.xz*.46));
    color+=lace*vec3(.07,.19,.20);
    color-=vec3(.025,.07,.065)*noise(p.xz*2.3+vec2(time*.21,-time*.13));
    color=mix(color,vec3(.49,.85,.92),window*.64);
    color+=vec3(1.,.94,.72)*glint*1.4;
    color=mix(color,vec3(.035,.30,.46),smoothstep(12.,57.,distanceToEye)*.69);
    `:`
    float facing=max(0.,dot(n,eye)),fresnel=.025+.975*pow(1.-facing,5.);
    vec3 reflection=reflect(-eye,n);
    float cloud=noise(reflection.xz*3.6/(.21+max(.0,reflection.y))+time*.012);
    vec3 sky=mix(vec3(.69,.84,.91),vec3(.12,.39,.64),smoothstep(.0,.79,reflection.y));
    sky=mix(sky,vec3(.94,.95,.91),smoothstep(.53,.76,cloud)*.51);
    float coast=p.x-12.3,shallow=p.x>0.?1.-smoothstep(0.,19.,coast):0.;
    vec3 water=mix(vec3(.008,.19,.27),vec3(.018,.48,.43),shallow);
    float caustic=pow(max(.0,sin(p.x*2.2+field.x*9.)*sin(p.z*2.7-time*.44)),7.);
    water+=vec3(.09,.17,.12)*caustic*shallow;
    vec3 color=mix(water,sky,.13+fresnel*.67);
    float spec=pow(max(.0,dot(n,normalize(sun+eye))),330.);
    color+=vec3(1.,.91,.69)*spec*.68;
    float shore=(1.-smoothstep(.15,1.45,abs(coast+field.x*2.6)))*shallow;
    float xpost=clamp(15.85+2.81*floor((p.x-15.85)/2.81+.5),15.85,21.47);
    float zpost=abs(mod(p.z+132.+3.95,7.9)-3.95)-2.64;
    float pile=length(vec2(p.x-xpost,zpost));
    float wake=(1.-smoothstep(.18,.74,pile))*(1.-smoothstep(18.,20.7,abs(p.z+132.)));
    float foam=clamp((shore+ .53*wake)*(.25+.7*noise(p.xz*5.+vec2(time*.33,0.))),0.,.8);
    color=mix(color,vec3(.84,.94,.91),foam);
    color=mix(color,vec3(.58,.79,.89),smoothstep(70.,260.,distanceToEye));
    `)+`
    gl_FragColor=vec4(color*mix(vec3(.055,.10,.22),vec3(1.),day),`+(underside?'1.-smoothstep(27.,49.,distanceToEye)':'1.')+`);
    #include <colorspace_fragment>
   }`
 });
}

export function underwaterSurface(scene){
 const time={value:0},day={value:1};
 const water=new T.Mesh(new T.PlaneGeometry(110,110,88,88),waterMaterial(day,time,true));
 water.rotation.x=-Math.PI/2;water.frustumCulled=false;scene.add(water);
 return (t,p,hours)=>{
  time.value=t;day.value=1-T.MathUtils.smoothstep(hours,17.2,19);
  water.visible=!p.cave;water.position.set(p.x,13.4,p.z);
 };
}
