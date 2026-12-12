import { T } from './mesh.js'
import { clamp, ground } from './plan.js'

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
        if (!material.vertexColors) {
          o.material = material.clone()
          o.material.vertexColors = true
        }
      }
      const src = geometry.attributes.position, base = geometry.attributes.color
      const geo = o.geometry, pos = geo.attributes.position
      if (!geo.attributes.color) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(src.count * 3), 3))
      const colors = geo.attributes.color
      const panels = Object.entries(dents)
      for (let i = 0; i < src.count; i++) {
        const x = src.getX(i) + o.position.x, y = src.getY(i) + o.position.y, z = src.getZ(i) + o.position.z
        let dx = 0, dy = 0, dz = 0, tint = 1
        for (const [panel, {center, amount}] of panels) {
          const end = panel === 'front' || panel === 'rear'
          const sign = panel === 'front' || panel === 'left' ? -1 : 1
          const depth = end ? length/2 - z*sign : 1 - x*sign
          const edge = clamp(1 - depth / (end ? 1.28 : .58), 0, 1)
          if (!edge) continue
          const along = (end ? x : z) - center
          const crease = Math.sin(13*along + 8*y + 5*depth)
          const local = Math.exp(-along*along * (end ? 1.08 : .85))
          const force = amount * edge * (end ? .54 + .46*local : local) * clamp((1.74-y)*1.45, 0, 1)
          if (end) dz -= sign * (.62 + .066*crease) * force
          else dx -= sign * (.29 + .037*crease) * force
          dy += force * (y < .52 ? -.077 : .09 + .228*Math.sin(8*depth) + .05*crease)
          const scrape = .56 + .44*Math.cos(53*y + 8*along)
          tint *= 1 - force * (material.isMeshBasicMaterial ? .98 : .39 + .47*scrape)
        }
        pos.setXYZ(i, src.getX(i)+dx, src.getY(i)+dy, src.getZ(i)+dz)
        colors.setXYZ(i, tint*(base?.getX(i) ?? 1), tint*(base?.getY(i) ?? 1), tint*(base?.getZ(i) ?? 1))
      }
      pos.needsUpdate = colors.needsUpdate = true
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
    }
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
