import * as T from './vendor/three.module.min.js';
import {HDRLoader} from './vendor/HDRLoader.js';
import {batch} from './models.js';

// The original CC0 photographs and HDR panorama ship with the game.
let hdr,pending;
const listeners=new Set(),textures=new Map(),materials=new Map(),reflective=new Set();
function daylight(fn){
 if(hdr){fn(hdr);return}
 listeners.add(fn);
 if(!pending){
  pending=true;
  new HDRLoader().load('art/surfaces/daylight.hdr',texture=>{
   texture.mapping=T.EquirectangularReflectionMapping;
   hdr=texture;
   for(const ready of listeners)ready(texture);
   listeners.clear();
  },undefined,()=>{pending=false;listeners.clear()});
 }
}
export function realReflections(material){
 reflective.add(material);material.userData.skyStrength??=material.envMapIntensity;
 daylight(texture=>{material.envMap=texture;material.needsUpdate=true});
}
function texture(name,color=false){
 if(textures.has(name))return textures.get(name);
 const t=new T.TextureLoader().load('art/surfaces/'+name);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
 if(color)t.colorSpace=T.SRGBColorSpace;
 textures.set(name,t);return t;
}
export function surfaceMaterial(kind){
 if(materials.has(kind))return materials.get(kind);
 let material;
 if(kind==='asphalt'){
  material=new T.MeshStandardMaterial({map:texture('asphalt-color.jpg',true),
   normalMap:texture('asphalt-normal.jpg'),normalScale:new T.Vector2(.38,.38),
   roughnessMap:texture('asphalt-rough.jpg'),roughness:.9,metalness:.025,color:0xbcc2c7,envMapIntensity:.25});
 }else if(kind==='concrete'){
  material=new T.MeshStandardMaterial({map:texture('concrete-color.jpg',true),
   normalMap:texture('concrete-normal.jpg'),normalScale:new T.Vector2(.24,.24),roughness:.86,color:0xe1d8c5,envMapIntensity:.28});
 }else if(kind==='glass'){
  material=new T.MeshPhysicalMaterial({color:0x869dac,roughness:.12,metalness:.65,clearcoat:1,envMapIntensity:1.05});
  realReflections(material);
 }else{
  material=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,side:T.DoubleSide,envMapIntensity:.45});
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 grainPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngrainPoint=position;');
   shader.fragmentShader='varying vec3 grainPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\nfloat grain=fract(sin(dot(floor(grainPoint*95.),vec3(17.17,63.79,31.42)))*43127.);diffuseColor.rgb*=.96+.08*grain;');
  };
  material.customProgramCacheKey=()=> 'city-painted-grain-v1';
 }
 materials.set(kind,material);return material;
}
const asphaltColors=new Set([0x5e676e,0x57626a,0x4c5965,0x495766,0x414d5a,0x495565]);
const concreteColors=new Set([0xd3c5ad,0xc7bcaa,0xd2c3ac,0xe0d1b7,0xc8bfa9,0xdbcfb5,0xcfc8b1,0xcfc9b9,0xdac8aa,0xd0c7ac]);
const glassColors=new Set([0x266788,0x164257,0x488ba6]);
export function realisticBatch(source){
 const root=new T.Group(),groups=new Map();
 source.updateMatrixWorld(true);
 source.traverse(o=>{
  if(!o.isMesh)return;
  const clone=new T.Mesh(o.geometry,o.material);
  clone.matrixAutoUpdate=false;clone.matrix.copy(o.matrixWorld);
  if(o.material.map||!o.material.color){root.add(clone);return}
  const color=o.material.color.getHex();
  const kind=asphaltColors.has(color)?'asphalt':concreteColors.has(color)?'concrete':glassColors.has(color)?'glass':'paint';
  if(!groups.has(kind))groups.set(kind,new T.Group());
  groups.get(kind).add(clone);
 });
 for(const [kind,g] of groups){
  const model=batch(g,surfaceMaterial(kind)),p=model.geometry.attributes.position,n=model.geometry.attributes.normal,uv=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
   uv.push((ny>nx&&ny>nz?x:nx>nz?z:x)/4,(ny>nx&&ny>nz?z:y)/4);
  }
  model.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  model.castShadow=model.receiveShadow=true;root.add(model);
 }
 return root;
}
export function skyLighting(scene,background=true){
 let ready=false;
 daylight(texture=>{
  scene.environment=texture;if(background)scene.background=texture;
  scene.backgroundBlurriness=.025;scene.environmentRotation.y=.7;scene.backgroundRotation.y=.7;ready=true;
 });
 return day=>{
  scene.environmentIntensity=.13+day*.55;
  scene.backgroundIntensity=.08+day*.82;
  for(const material of reflective)material.envMapIntensity=material.userData.skyStrength*(.12+.88*day);
  const sky=scene.getObjectByName('streetSky');
  if(sky)sky.visible=!ready||day<.08;
 };
}
export function renderDaylight(renderer,scene,camera){
 const before=renderer.toneMapping,exposure=renderer.toneMappingExposure;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
 renderer.render(scene,camera);
 renderer.toneMapping=before;renderer.toneMappingExposure=exposure;
}
