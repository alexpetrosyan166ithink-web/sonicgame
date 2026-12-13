import { T } from './mesh.js'
import { clamp, ground } from './plan.js'
import { deformPoint } from './dents.js'
import { colors as paintColors } from './traffic.js'

// Only damaged cars need private vertex buffers. Always deform the original
// shape so repeated impacts, culling and a repair produce consistent results.
export function crumple(shell, length) {
  const originals = shell.children.filter(o => o.isMesh && !(o.material.isMeshBasicMaterial && o.material.transparent))
    .map(o => ({o, geometry: o.geometry, material: o.material}))
  let previous = null
  return (dents = null) => {
    if (dents === previous) return
    previous = dents
    for (const { o, geometry, material } of originals) {
      if (!dents) {
        if (o.geometry !== geometry) o.geometry.dispose()
        if (o.material !== material) o.material.dispose()
        o.geometry = geometry
        o.material = material
        continue
      }
      if (o.geometry === geometry) {
        o.geometry = geometry.clone()
        o.material = material.clone()
        o.material.vertexColors = true
        o.material.onBeforeCompile=shader=>{
          shader.vertexShader='attribute float wear; varying float panelWear; varying vec3 panelPosition;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\n panelWear=wear; panelPosition=position;')
          shader.fragmentShader='varying float panelWear; varying vec3 panelPosition;\n'+shader.fragmentShader.replace(
            '#include <color_fragment>',`
            #include <color_fragment>
            float cut=sin(panelPosition.y*117.+sin(panelPosition.z*7.)*2.+sin(panelPosition.x*9.)*1.8);
            float chips=fract(sin(dot(floor(panelPosition.xz*57.+panelPosition.y*vec2(17.,29.)),vec2(73.21,42.7)))*43758.5453);
            float scuff=smoothstep(.17,.54,panelWear)*smoothstep(.973,.998,cut)*step(.41,chips);
            float flake=smoothstep(.37,.72,panelWear)*smoothstep(.89,.98,chips);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.205,.22),max(scuff,flake)*.76);
            diffuseColor.rgb*=1.-panelWear*.23;
            `).replace('#include <roughnessmap_fragment>',`
            #include <roughnessmap_fragment>
            roughnessFactor=mix(roughnessFactor,.86,clamp(panelWear*1.5,0.,1.));
            `)
        }
      }
      const src = geometry.attributes.position, base = geometry.attributes.color
      const geo = o.geometry, pos = geo.attributes.position
      if (!geo.attributes.color) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(src.count * 3), 3))
      const colors = geo.attributes.color
      if(!geo.attributes.wear)geo.setAttribute('wear',new T.BufferAttribute(new Float32Array(src.count),1))
      for (let i = 0; i < src.count; i++) {
        const x = src.getX(i) + o.position.x, y = src.getY(i) + o.position.y, z = src.getZ(i) + o.position.z
        const bent=deformPoint(x,y,z,dents,length)
        const tint=material.isMeshBasicMaterial?1-clamp(bent.wear*2.5,0,.98):1
        pos.setXYZ(i, bent.x-o.position.x,bent.y-o.position.y,bent.z-o.position.z)
        geo.attributes.wear.setX(i,bent.wear)
        colors.setXYZ(i, tint*(base?.getX(i) ?? 1), tint*(base?.getY(i) ?? 1), tint*(base?.getZ(i) ?? 1))
      }
      pos.needsUpdate = colors.needsUpdate = true
      geo.attributes.wear.needsUpdate=true
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
    }
  }
}

export function crashEffects(scene) {
  const debris=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
    new T.MeshStandardMaterial({color:0xffffff,roughness:.7,metalness:.35}),120)
  debris.frustumCulled=false
  scene.add(debris)
  const stamp=new T.Object3D(),color=new T.Color()
  return s=>{
    debris.count=0
    for(const e of s.impacts) {
      const age=s.time-e.time
      if(age>1.7||Math.hypot(e.point.x-s.player.x,e.point.z-s.player.z)>65)continue
      for(let i=0;i<12;i++) {
        const a=i*2.399,scatter=.5+e.force*3.6
        const vx=e.n.x*scatter+Math.sin(a)*scatter*.7,vz=e.n.z*scatter+Math.cos(a)*scatter*.7
        const x=e.point.x+vx*age,z=e.point.z+vz*age
        const y=Math.max(ground(x,z)+.035,.64+age*(.8+Math.sin(i*7)**2*2.6)-4.9*age*age)
        const scale=(1-Math.max(0,age-1.2)*2)*(.025+.035*Math.abs(Math.sin(i*11)))
        stamp.position.set(x,y,z)
        stamp.rotation.set(age*8+i,age*4+i,age*6)
        stamp.scale.set(scale,scale*.35,scale*1.8)
        stamp.updateMatrix()
        debris.setMatrixAt(debris.count,stamp.matrix)
        color.set(i%3===0?paintColors[e.paint]:i%2?0x17202a:0x8b9297)
        debris.setColorAt(debris.count++,color)
        if(debris.count===120)break
      }
      if(debris.count===120)break
    }
    if(debris.count){debris.instanceMatrix.needsUpdate=true;debris.instanceColor.needsUpdate=true}
  }
}

export function tireTracks(scene) {
  const trail = new T.InstancedMesh(new T.PlaneGeometry(.22,1),
    new T.MeshBasicMaterial({color:0x221d23, transparent:true, opacity:.63, depthWrite:false}), 440)
  trail.frustumCulled = false
  scene.add(trail)
  const stamp = new T.Object3D()
  return s => {
    trail.count = 0
    for (const {a,b} of s.skids) {
      const dx = b.x-a.x, dz = b.z-a.z, x = (a.x+b.x)*.5, z = (a.z+b.z)*.5
      stamp.position.set(x, ground(x,z)+.032, z)
      stamp.rotation.set(-Math.PI/2, Math.atan2(dx,dz),0,'YXZ')
      stamp.scale.y = Math.hypot(dx,dz)+.035
      stamp.updateMatrix()
      trail.setMatrixAt(trail.count++, stamp.matrix)
    }
    if (trail.count) trail.instanceMatrix.needsUpdate = true
  }
}
