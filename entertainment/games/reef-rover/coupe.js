import * as T from './vendor/three.module.min.js';
import {orb,box,mesh,rod,hoop,group,put,PI,TAU,cos,sin,batch,canvasTexture} from './models.js';
import {human} from './house.js';
import {companions} from './friends.js';
import {realReflections} from './visuals.js';

// A panoramic light probe. A bright sky, dark treeline and white buildings
// produce distinct reflections on the curved glass and clear coat.
function coastLight(){
 const texture=canvasTexture(768,384,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h);
  for(const [at,col] of [[0,'#2d97ec'],[.31,'#95d9ff'],[.435,'#fffcef'],[.52,'#8ce3ed'],[.55,'#686470'],[1,'#283346']])sky.addColorStop(at,col);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  for(let i=0;i<56;i++){
   const x=i*14,y=162+sin(i*47)*17;
   c.fillStyle=['#133237','#162f2c','#cdd5cb','#20484c','#fff9ee'][i%5];
   c.fillRect(x,y,12+8*cos(i),210-y);
   if(i%3===1){c.fillStyle='#fbfcff';c.fillRect(x-5,y-5,29,4)}
  }
  c.fillStyle='white';c.fillRect(44,89,212,17);c.fillRect(297,102,89,21);c.fillRect(565,72,163,13);
 });
 texture.mapping=T.EquirectangularReflectionMapping;
 return texture;
}

function wheel(){
 const g=new T.Group(),rim=0xdce4ea,spokes=0x465564;
 // The positive X side faces out. The entire unit is mirrored on the left.
 rod(g,0x111319,[-.128,0,0],[.128,0,0],.372,.372,48);
 for(const x of [-.113,.113])hoop(g,0x191b20,x,0,0,.344,.036).rotation.y=PI/2;
 for(let i=-2;i<=2;i++)hoop(g,0x07090d,i*.037,0,0,.371,.0045).rotation.y=PI/2;
 const disc=(x,r,color)=>rod(g,color,[x-.008,0,0],[x,0,0],r,r,40);
 disc(.133,.294,0x202633);disc(.136,.238,0x777f86);
 for(const [r,c] of [[.302,0x252c34],[.289,rim],[.279,spokes],[.244,0x282d32],[.088,spokes]])
  hoop(g,c,.15,0,0,r,.009).rotation.y=PI/2;
 for(let i=0;i<5;i++){
  const unit=group(g);unit.rotation.x=i*TAU/5;
  box(unit,spokes,.159,.135,0,.034,.16,.055);
  for(const side of [-1,1]){
   const spoke=box(unit,rim,.176,.193,side*.049,.017,.212,.022);
   spoke.rotation.x=side*.368;
   orb(unit,0x24292b,.14,.202,side*.035,.005,.009,.009);
  }
  orb(unit,rim,.189,.056,0,.009,.012,.012);
 }
 disc(.18,.049,0x1c2230);disc(.185,.026,0xf33924);
 const unit=batch(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.36}));
 unit.castShadow=true;
 return unit;
}

// Each strip is sampled across and along its own panel so creases at seams
// remain sharp while the normals vary smoothly across a fender.
function surface(parent,material,n,m,point){
 const p=[],indices=[];
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
  p.push(...point(i/n,j/m));
  if(i===n||j===m)continue;
  const a=i*(m+1)+j,b=a+m+1;
  indices.push(a,b,a+1,b,b+1,a+1);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(indices);geo.computeVertexNormals();
 return mesh(parent,geo,material);
}
const mix=T.MathUtils.lerp;
function section(points,z){
 let i=1;while(i<points.length-1&&points[i][0]<z)i++;
 const [a,b,c,d]=[points[Math.max(0,i-2)],points[i-1],points[i],points[Math.min(points.length-1,i+1)]];
 const w=c[0]-b[0],u=T.MathUtils.clamp((z-b[0])/w,0,1);
 return b.map((v,j)=>mix(v,c[j],u*u*(3-2*u))+u*(1-u)*w*((1-u)*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-v)/(d[0]-b[0])));
}
export function coupe(){
 const car=new T.Group(),body=group(car),wheels=[],environment=coastLight();
 const paint=new T.MeshPhysicalMaterial({color:0xcf0007,roughness:.195,metalness:.49,clearcoat:.84,clearcoatRoughness:.078,
  envMap:environment,envMapIntensity:.79,side:T.DoubleSide});
 const glass=new T.MeshPhysicalMaterial({color:0x153648,roughness:.108,metalness:.22,clearcoat:1,envMap:environment,envMapIntensity:1.32,
  transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false});
 const trim=new T.MeshStandardMaterial({color:0x0e161d,envMap:environment,metalness:.54,roughness:.27,side:T.DoubleSide});
 const silver=new T.MeshStandardMaterial({color:0xbac5d6,envMap:environment,metalness:.82,roughness:.19});
 for(const material of [paint,glass,trim,silver])realReflections(material);
 const lamp=new T.MeshBasicMaterial({color:0xf0ffff}),led=new T.MeshBasicMaterial({color:0xff3420});
 const graphite=0x171c27,inside=0x292c31;
 const exterior=[
  [-2.34,.588,.559,.548],[-2.29,.781,.602,.601],[-2.14,.914,.662,.711],[-1.79,.98,.741,.865],
  [-1.36,.995,.792,.901],[-1.03,.96,.829,.874],[-.67,.942,.851,.85],[.18,.931,.881,.871],
  [.79,.968,.901,.936],[1.34,1.012,.935,.988],[1.72,1.006,.925,.972],[2.085,.964,.926,.921],[2.24,.873,.881,.873],[2.28,.751,.806,.812]
 ];
 const arch=z=>{
  const r=Math.abs(Math.abs(z)-1.398);
  return .189+Math.max(0,1-(Math.max(r-.408,0)/.037)**2)*(.193+Math.sqrt(Math.max(0,.414**2-r**2)));
 };
 const curve=(mat,points,r=.012)=>{
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  return mesh(body,new T.TubeGeometry(path,points.length*4,r,6,false),mat);
 };
 const axle=wheel();
 for(const side of [-1,1]){
  // Hood, shoulder ridge and recessed rocker.
  surface(body,paint,94,12,(u,v)=>{
   const z=mix(-2.34,2.28,u),[,w,y,edge]=section(exterior,z);
   const tilt=v**2,crease=.023*Math.exp(-((v-.717)**2)*196);
   return [side*v*w,mix(y,edge,tilt)+crease+.019*sin(PI*v),z];
  });
  surface(body,paint,172,10,(u,v)=>{
   const z=mix(-2.34,2.28,u),[,w,,edge]=section(exterior,z);
   return [side*(w+.024*sin(PI*v)-.067*v**3),mix(edge,arch(z),v),z];
  });
  for(const z of [-1.398,1.398]){
   const pos=group(car,side*.854,.38,z);
   pos.name=z<0?'frontAxle':'rearAxle';
   const o=put(pos,axle.clone());o.scale.x=side;
   o.name='wheel';wheels.push({pos,o,front:z<0});
   box(body,0xdd2616,side*.996,.398,z+.165,.035,.224,.097);
   const arc=[];
   for(let i=0;i<=20;i++){
    const a=PI*i/20,v=z+.413*cos(a);
    arc.push([side*(section(exterior,v)[1]+.008),.383+.414*sin(a),v]);
   }
   curve(trim,arc,.016);
  }
  box(body,trim,.929*side,.188,0,.092,.093,1.93);
  box(body,paint,.946*side,.24,0,.053,.048,1.94);
  curve(trim,[[side*.949,.87,-.83],[side*.965,.726,-.856],[side*.929,.292,-.801],[side*.927,.27,.573],[side*.971,.596,.763],[side*.978,.902,.823]],.006);
  box(body,trim,.983*side,.784,.531,.033,.041,.234);
  box(body,silver,.99*side,.792,.537,.034,.021,.20);
  rod(body,trim,[side*.835,.9,-.691],[side*1.073,1.002,-.638],.037);
  orb(body,paint,side*1.064,1.008,-.662,.14,.063,.092);
  orb(body,trim,side*1.064,.99,-.606,.133,.054,.058);
  orb(body,silver,side*1.064,1.006,-.565,.111,.039,.023);
 }
 // Windshield, curved roof, rear hatch and side windows.
 const top=[[-1.055,.79,.858],[-.934,.805,.94],[-.325,.694,1.317],[-.121,.673,1.386],[.356,.671,1.404],[.66,.69,1.365],[1.367,.785,1.104],[1.697,.83,.946]];
 const roof=(z,q)=>{
  const [,w,y]=section(top,z);
  return [w*q,y-.057*q*q,z+.054*q*q*(z<0?1:-1)];
 };
 const belt=(z,side)=>[side*(section(exterior,z)[1]-.062),.862+.046*(z+1),z];
 for(const [a,b,mat] of [[-1.055,-.969,trim],[-.969,-.266,glass],[-.266,.635,paint],[.635,1.605,glass],[1.605,1.697,paint]])
  surface(body,mat,14,18,(u,v)=>roof(mix(a,b,u),v*2-1));
 for(const side of [-1,1]){
  const outline=[];
  for(let i=0;i<=22;i++)outline.push(roof(mix(-1.055,1.697,i/22),side));
  curve(paint,outline,.038);
  for(const [a,b,mat] of [[-1.055,-.866,paint],[-.866,.485,glass],[.485,.562,trim],[.562,1.144,glass],[1.144,1.697,paint]])
   surface(body,mat,24,6,(u,v)=>{
    const z=mix(a,b,u),r=roof(z,side),base=belt(z,side);
    return r.map((x,i)=>mix(x,base[i],v));
   });
  curve(trim,[-1,-.5,.1,.7,1.42].map(z=>belt(z,side)),.017);
  box(body,inside,.397*side,.979,.392,.553,.336,.15);
  orb(body,graphite,.395*side,1.158,.429,.166,.092,.104);
 }
 const driver=put(body,human(0xffaa19,0x513125,0xe39a67,'sit'),-.392,.42,.05);
 driver.name='pilot';
 driver.scale.setScalar(.517);driver.rotation.y=PI;
 const passengers=companions.map(({shirt,hair,skin})=>{
  const guest=put(body,human(shirt,hair,skin,'sit'));
  guest.scale.setScalar(.485);guest.rotation.y=PI;guest.name='rider';return guest;
 });
 hoop(body,trim,-.39,.951,-.347,.154,.021).rotation.x=-.32;
 box(body,graphite,0,.864,-.679,1.49,.156,.337);
 box(body,graphite,0,.932,1.083,1.51,.077,1.012);
 box(body,trim,0,.253,0,1.395,.192,4.37);
 // Recessed grille, daylight running lights and rear diffuser.
 for(const sign of [-1,1]){
  const z=sign>0?2.28:-2.34,w=sign>0?.751:.588;
  surface(body,paint,6,12,(u,v)=>[(v*2-1)*w*(.93+.07*u),mix(.188,sign>0?.822:.581,u),z+sign*.019*sin(PI*u)]);
 }
 box(body,trim,0,.334,-2.345,1.166,.244,.054);
 box(body,trim,0,.188,-2.293,1.597,.068,.15);
 for(let i=-2;i<=2;i++)box(body,0x33414c,0,.335+i*.04,-2.376,1.118,.011,.01);
 box(body,trim,0,.701,2.296,1.582,.151,.047);
 box(body,trim,0,.298,2.259,1.722,.191,.117);
 box(body,trim,0,.914,2.158,1.723,.045,.134);
 box(body,paint,0,.942,2.158,1.757,.023,.142);
 box(body,led,0,.753,2.324,1.49,.018,.009);
 for(let i=-3;i<=3;i++)box(body,graphite,i*.141,.247,2.293,.032,.188,.151);
 for(const side of [-1,1]){
  const q=side;
  box(body,trim,q*.726,.361,-2.293,.244,.237,.078).rotation.y=-q*.54;
  const eye=orb(body,trim,q*.717,.571,-2.282,.243,.07,.066);eye.rotation.y=-q*.474;
  curve(lamp,[[q*.521,.577,-2.394],[q*.734,.602,-2.338],[q*.88,.663,-2.199]],.016);
  for(let i=0;i<3;i++)orb(body,lamp,q*(.631+i*.069),.563+i*.008,-2.361+i*.038,.034,.026,.022);
  curve(led,[[q*.334,.681,2.321],[q*.748,.681,2.321],[q*.854,.753,2.235],[q*.96,.779,2.087]],.021);
  for(const x of [.602,.767]){
   rod(body,silver,[q*x,.284,2.289],[q*x,.284,2.381],.079,.083,20);
   rod(body,graphite,[q*x,.284,2.357],[q*x,.284,2.386],.068,.068,20);
  }
 }
 const tag=canvasTexture(256,80,(c,w,h)=>{
  c.fillStyle='#fffcf0';c.fillRect(0,0,w,h);c.fillStyle='#13375a';c.font='bold 53px Arial';c.textAlign='center';c.fillText('REEF 01',128,61);
 });
 mesh(body,new T.PlaneGeometry(.535,.163),new T.MeshBasicMaterial({map:tag}),0,.515,2.311).name='plate';
 body.traverse(o=>{if(o.isMesh)o.castShadow=true});
 // Merge panels by material once. Traffic shares this detailed geometry
 // without multiplying hundreds of separate draw calls per car.
 const panels=new Map();
 for(const o of [...body.children])if(o.isMesh&&!o.name){
  if(!panels.has(o.material))panels.set(o.material,new T.Group());
  panels.get(o.material).add(o);
 }
 for(const [material,g] of panels){const m=batch(g,material);m.castShadow=true;body.add(m)}
 body.name='bodywork';
 const shadow=canvasTexture(128,256,(c,w,h)=>{
  c.translate(w/2,h/2);c.scale(w/2,h/2);
  const g=c.createRadialGradient(0,0,.32,0,0,1);
  g.addColorStop(0,'#090b12ed');g.addColorStop(.6,'#090b12a8');g.addColorStop(1,'#090b1200');c.fillStyle=g;c.fillRect(-1,-1,2,2);
 });
 mesh(car,new T.PlaneGeometry(3.25,6.6),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),0,.034,0).rotation.x=-PI/2;
 car.drive=(dt,speed,steer,occupied,night,crew)=>{
  driver.visible=occupied;
  passengers.forEach((guest,i)=>{
   guest.visible=occupied&&crew.includes(i);
   const back=crew.indexOf(i)===1;
   guest.position.set(back?-.372:.392,back?.362:.413,back?.791:.05);
  });
  for(const {pos,o,front} of wheels){
   if(front)pos.rotation.y=-steer*.58/(1+(Math.abs(speed)/16)**1.4);
   o.rotation.x-=speed*dt/.38;
  }
  body.rotation.z=steer*speed*.00165;
  led.color.set(Math.abs(speed)<.3||night?0xff301c:0xce130d);
 };
 // The friends' cars share the body geometry and light probe.
 const copy=f=>{
  const model=car.clone(),finish=paint.clone(),tires=[],axles=[];
  model.userData.movingVehicle=true;
  finish.color.set(f.car);
  realReflections(finish);
  const pilot=model.getObjectByName('pilot');
  const occupant=put(pilot.parent,human(f.shirt,f.hair,f.skin,'sit'),-.392,.42,.05);
  occupant.scale.setScalar(.518);occupant.rotation.y=PI;
  model.traverse(o=>{
   if(o.material===paint)o.material=finish;
   if(o.name==='pilot'||o.name==='rider')o.visible=false;
   if(o.name==='wheel')tires.push(o);
   if(o.name==='frontAxle')axles.push(o);
  });
  const plate=canvasTexture(256,80,c=>{
   c.fillStyle='#fffdeb';c.fillRect(0,0,256,80);c.font='bold 60px Arial';c.fillStyle='#18375a';c.textAlign='center';
   c.fillText(f.name.toUpperCase(),128,62);
  });
  model.getObjectByName('plate').material=new T.MeshBasicMaterial({map:plate});
  model.roll=(dt,speed,inCar=true,steer=0)=>{
   occupant.visible=inCar;
   for(const tire of tires)tire.rotation.x-=dt*speed/.38;
   for(const axle of axles)axle.rotation.y=steer;
  };
  return model;
 };
 car.neighbor=i=>copy(companions[i]);
 car.traffic=(color,name='AZURE',police=false)=>{
  const model=copy({car:color,name,shirt:police?0x153859:0x6289a5,hair:0x483225,skin:0xb87d53});
  if(police){
   box(model,0x162c42,0,1.45,0,1.19,.071,.37);
   model.beacons=[-1,1].map(k=>box(model,new T.MeshBasicMaterial({color:k<0?0x2752ff:0xff1737}),k*.32,1.55,0,.58,.16,.29));
   const badge=canvasTexture(256,80,(c,w,h)=>{
    c.fillStyle='#132f4c';c.fillRect(0,0,w,h);c.fillStyle='white';c.font='bold 46px Arial';c.textAlign='center';c.fillText('POLICE',w/2,56);
   });
   for(const k of [-1,1])mesh(model,new T.PlaneGeometry(.88,.25),new T.MeshBasicMaterial({map:badge}),k*.98,.65,0).rotation.y=k*PI/2;
  }
  return model;
 };
 return car;
}
