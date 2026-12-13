import { T,canvas } from './mesh.js'
import { clamp, ground } from './plan.js'
import { deformPoint } from './dents.js'
import { colors as paintColors,models,offset } from './traffic.js'
import {panelAt,fragmentPose} from './wreckage.js'

// Only damaged cars need private vertex buffers. Always deform the original
// shape so repeated impacts, culling and a repair produce consistent results.
export function crumple(shell, length, height=1.5) {
  const originals = shell.children.filter(o => o.isMesh && !(o.material.isMeshBasicMaterial && o.material.transparent))
    .map(o => ({o, geometry: o.geometry, material: o.material}))
  let previous = null,previousParts=null
  const partitions=new Map()
  function partition(geometry,o) {
    if(partitions.has(geometry))return partitions.get(geometry)
    const pos=geometry.attributes.position,index=geometry.index,parts={base:[]}
    for(let i=0;i<(index?.count||pos.count);i+=3) {
      const triangle=[0,1,2].map(k=>index?index.getX(i+k):i+k)
      const mean=axis=>triangle.reduce((sum,j)=>sum+pos['get'+axis](j),0)/3
      const part=panelAt(mean('X')+o.position.x,mean('Y')+o.position.y,mean('Z')+o.position.z,length,height)||'base'
      ;(parts[part]||=[]).push(...triangle)
    }
    partitions.set(geometry,parts);return parts
  }
  const update=(dents = null,detached=null) => {
    if (dents === previous&&detached===previousParts) return
    previous = dents;previousParts=detached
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
      if(detached) {
        const parts=partition(geometry,o)
        geo.setIndex(Object.entries(parts).filter(([part])=>!detached[part]).flatMap(([,indices])=>indices))
      } else if(partitions.has(geometry))geo.setIndex(geometry.index?.clone()||null)
    }
  }
  update.fragment=part=>{
    const group=new T.Group()
    for(const {o,geometry}of originals) {
      const indices=partition(geometry,o)[part]
      if(!indices?.length)continue
      const selected=o.geometry.clone();selected.setIndex(indices)
      // Drop unreferenced body vertices so the fragment's pivot and ground
      // clearance use only this panel, not the bounds of the entire car.
      const geo=selected.toNonIndexed();selected.dispose()
      o.updateMatrix();geo.applyMatrix4(o.matrix)
      const mesh=new T.Mesh(geo,o.material.clone());mesh.castShadow=true
      mesh.material.side=T.DoubleSide;group.add(mesh)
    }
    return group
  }
  return update
}

export function brokenPanels(scene) {
  const pieces=new Map(),bounds=new T.Box3()
  return {
    add(event,model) {
      if(pieces.has(event))return
      const center=new T.Box3().setFromObject(model).getCenter(new T.Vector3())
      model.position.copy(center).multiplyScalar(-1)
      const root=new T.Group();root.add(model);scene.add(root)
      pieces.set(event,{root,center})
    },
    has:event=>pieces.has(event),
    update(s) {
      const active=new Set(s.wreckage)
      for(const [e,{root,center}]of pieces) {
        if(!active.has(e)) {
          root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
          scene.remove(root);pieces.delete(e);continue
        }
        const pose=fragmentPose(e,center,s.time-e.time,ground(e.x,e.z))
        root.position.set(pose.x,pose.y,pose.z)
        root.rotation.set(pose.rx,pose.ry,pose.rz)
        root.updateMatrixWorld(true);bounds.setFromObject(root)
        const clearance=ground(pose.x,pose.z)+.025-bounds.min.y
        root.position.y+=pose.settled?clearance:Math.max(0,clearance)
        root.visible=Math.hypot(pose.x-s.player.x,pose.z-s.player.z)<95
      }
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

// Reuse a small pool of soft billboards, including after a stalled car is left.
export function engineSmoke(scene,camera) {
  const texture=canvas(64,64,(ctx,w,h)=>{
    const g=ctx.createRadialGradient(32,32,2,32,32,32)
    g.addColorStop(0,'#ffffffb0');g.addColorStop(.45,'#ffffff70');g.addColorStop(1,'#ffffff00')
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
  })
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,vertexColors:true})
  const smoke=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,96)
  const fade=new T.InstancedBufferAttribute(new Float32Array(96),1)
  smoke.geometry.setAttribute('smokeFade',fade)
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float smokeFade;varying float puffOpacity;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n puffOpacity=smokeFade;')
    shader.fragmentShader='varying float puffOpacity;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=puffOpacity;\n#include <opaque_fragment>')
  }
  smoke.frustumCulled=false;scene.add(smoke)
  const stamp=new T.Object3D(),color=new T.Color(),facing=new T.Quaternion(),spin=new T.Quaternion(),axis=new T.Vector3(0,0,1)
  return s=>{
    smoke.count=0;camera.getWorldQuaternion(facing)
    for(const car of [...s.cars,...s.patrols]) {
      const damage=clamp((72-(car.engine??100))/72,0,1)
      if(!damage||car.flooded||Math.hypot(car.x-s.player.x,car.z-s.player.z)>65)continue
      const origin=offset(car,0,models[car.type].length/2-.8)
      for(let i=0;i<12;i++) {
        const age=(s.time*.48+i/12)%1,a=i*2.399,size=(.28+age*1.8)*(.5+damage*.7)
        const drift=Math.min(Math.abs(car.speed),25)*age*.035
        stamp.position.set(origin.x+Math.sin(a+age)*age*.35-Math.sin(car.yaw)*drift,
          ground(car.x,car.z)+.72+age*(1.1+damage*2.4),origin.z+Math.cos(a)*age*.3+Math.cos(car.yaw)*drift)
        stamp.quaternion.copy(facing).multiply(spin.setFromAxisAngle(axis,a+age*.4))
        stamp.scale.setScalar(size);stamp.updateMatrix()
        smoke.setMatrixAt(smoke.count,stamp.matrix)
        color.setScalar(.52-damage*.34+age*.1);smoke.setColorAt(smoke.count,color)
        fade.setX(smoke.count++,Math.sin(age*Math.PI)*(.35+damage*.55))
        if(smoke.count===96)break
      }
      if(smoke.count===96)break
    }
    smoke.visible=smoke.count>0
    if(smoke.count){smoke.instanceMatrix.needsUpdate=true;smoke.instanceColor.needsUpdate=true;fade.needsUpdate=true}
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
