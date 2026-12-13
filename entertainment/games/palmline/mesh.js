import * as T from '../reef-rover/vendor/three.module.min.js'
// The shared coupe's reflection texture belongs to Reef Rover, even when
// the model is rendered on this game's page.
T.DefaultLoadingManager.setURLModifier(url=>url==='art/surfaces/daylight.hdr'
  ?new URL('../reef-rover/art/surfaces/daylight.hdr',import.meta.url).href:url)
export { T }
export const { PI, sin, cos } = Math
export const put = (parent, child, x = 0, y = 0, z = 0) => {
  child.position.set(x, y, z)
  parent.add(child)
  return child
}
export const group = (p, ...pos) => put(p, new T.Group(), ...pos)
const plain = new T.MeshStandardMaterial({roughness:.82}), cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 16, 12)
const flat = new T.PlaneGeometry()
export function mesh(g, geo, mat, ...pos) {
  const o = put(g, new T.Mesh(geo, mat.isMaterial ? mat : plain), ...pos)
  if (!mat.isMaterial) o.tint = new T.Color(mat)
  o.castShadow = !o.material.transparent && !o.material.isMeshBasicMaterial
  o.receiveShadow = true
  return o
}
export function box(g, m, x, y, z, w, h, d) {
  const o = mesh(g, cube, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function orb(g, m, x, y, z, w, h = w, d = w) {
  const o = mesh(g, ball, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function plane(g, m, x, y, z, w, h, yaw = 0) {
  const o = mesh(g, flat, m, x, y, z)
  o.scale.set(w, h, 1)
  o.rotation.y = yaw
  return o
}
export function floor(g, m, x, y, z, w, h) {
  const o = plane(g, m, x, y, z, w, h)
  o.rotation.x = -PI / 2
  o.castShadow = false
  return o
}
const cylinders = new Map()
export function rod(g, m, a, b, r, r2 = r, segments = 8) {
  const k = [r2 / r, segments].join()
  if (!cylinders.has(k)) cylinders.set(k, new T.CylinderGeometry(r2 / r, 1, 1, segments))
  const u = new T.Vector3(...a), v = new T.Vector3(...b), diff = v.clone().sub(u)
  const o = mesh(g, cylinders.get(k), m, ...u.lerp(v, .5).toArray())
  o.scale.set(r, diff.length(), r)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), diff.normalize())
  return o
}
export const lamp = color => new T.MeshBasicMaterial({ color })
export function canvas(w, h, draw) {
  const el = document.createElement('canvas')
  el.width = w; el.height = h
  draw(el.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}
export function label(str, bg, fg, w = 512, h = 96, type = 'bold') {
  const map = canvas(w, h, (c, w, h) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h)
    c.fillStyle = fg
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = type + ' ' + h * .68 + 'px Arial'
    c.fillText(str, w / 2, h * .55, w * .9)
  })
  return new T.MeshLambertMaterial({ map, emissive: 0x494949, emissiveMap: map })
}

export async function textures() {
  const a = {}
  await Promise.all(['materials', 'decor', 'foliage', 'facades', 'shops', 'horizon', 'faces', 'cloth', 'coastal', 'shrubs'].map(async key => {
    const img = new Image()
    img.src = './art/' + key + '.webp'
    await img.decode()
    a[key] = img
  }))
  function cut(img, index, nx = 2, ny = 2) {
    const w = img.width / nx, h = img.height / ny
    return canvas(w, h, c => c.drawImage(img, index % nx * w + 2, Math.floor(index / nx) * h + 2, w - 4, h - 4, 0, 0, w, h))
  }
  const mats = {}
  const standard = (map, color = 0xffffff) => new T.MeshStandardMaterial({ map, color, roughness:.84 })
  mats.night = { value: 0 }
  for (const [i, key] of ['bark','grass','sand','terracotta'].entries()) {
    const map = cut(a.coastal,i)
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping
    mats[key] = standard(map)
    mats[key].bumpMap=map
    mats[key].bumpScale=[.065,.025,.018,.035][i]
    mats[key].roughness=[.95,.98,.96,.86][i]
  }
  const foliage = new T.Texture(a.shrubs)
  foliage.colorSpace = T.SRGBColorSpace
  foliage.needsUpdate = true
  mats.shrub = new T.MeshLambertMaterial({map:foliage, side:T.DoubleSide, alphaTest:.42, emissive:0x24222a, emissiveMap:foliage})
  for (const key of ['faces', 'cloth']) {
    const map = new T.Texture(a[key])
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    map.needsUpdate = true
    mats[key] = standard(map)
    mats[key].roughness=key==='faces'?.72:.94
    if(key==='cloth'){mats[key].bumpMap=map;mats[key].bumpScale=.003}
  }
  for (const [i, key] of ['wood', 'stucco', 'asphalt', 'cement'].entries()) {
    mats[key] = standard(cut(a.materials, i))
    mats[key].bumpMap=mats[key].map
    mats[key].bumpScale=[.018,.032,.021,.017][i]
    mats[key].roughness=[.72,.94,.9,.88][i]
  }
  for (const [i, key] of ['poster', 'print', 'rug', 'linen'].entries()) mats[key] = standard(cut(a.decor, i))
  for (let i = 0; i < 4; i++) {
    const map = cut(a.facades, i)
    mats['tower' + i] = new T.MeshStandardMaterial({ map, roughness:.5,metalness:.14, emissive: 0x14171b, emissiveMap: map })
    const glass = cut(a.shops, i, 1, 4)
    mats['shop' + i] = new T.MeshStandardMaterial({ map: glass, roughness:.39,metalness:.11, emissive: 0x777064, emissiveMap: glass })
  }
  mats.frond = new T.MeshLambertMaterial({ map: cut(a.foliage, 0, 1, 1), side: T.DoubleSide, alphaTest: .37 })
  mats.sky = new T.Texture(a.horizon)
  mats.sky.colorSpace = T.SRGBColorSpace
  mats.sky.needsUpdate = true
  mats.asphalt.color.set(0x9197a0)
  mats.asphalt.userData.road = true
  mats.asphalt.map.repeat.set(70, 77)
  mats.cement.map.wrapS = mats.cement.map.wrapT = T.MirroredRepeatWrapping
  mats.wood.map.repeat.set(2.35, 3.5)
  mats.linen.map.repeat.set(1.65, 1.65)
  mats.road = new T.MeshStandardMaterial({roughness:.88, map: canvas(512, 512, (c, w, h) => {
    c.drawImage(mats.cement.map.image, 0, 0, w, h)
    for (const i of [0, 256]) for (const j of [0, 256]) {
      c.fillStyle = 'rgba(53,46,42,' + (.014 + (i + j * 2) / 9000) + ')'
      c.fillRect(i, j, 256, 256)
      c.strokeStyle = '#493c3088'; c.lineWidth = 2.5; c.strokeRect(i, j, 256, 256)
      c.strokeStyle = '#fff7dd80'; c.lineWidth = 1.6; c.strokeRect(i + 2.4, j + 2.4, 251, 251)
    }
  }) })
  mats.road.color.set(0xdddcdb)
  mats.road.bumpMap=mats.road.map
  mats.road.bumpScale=.012
  return mats
}
export const shadowMap = canvas(128, 128, (ctx, w, h) => {
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64)
  g.addColorStop(0, '#161023c4'); g.addColorStop(.5, '#14122188'); g.addColorStop(1, '#170e2100')
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
})
const ao = new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false })
export const shade = (p, x, y, z, w, d) => floor(p, ao, x, y, z, w, d)

// Bake small meshes into contiguous vertex buffers, preserving UV density and normals.
// Input groups are disposable. Local coordinates allow repeated actor assemblies.
export function bake(source) {
  const out = new T.Group(), parts = new Map()
  source.updateMatrixWorld(true)
  const inv = source.matrixWorld.clone().invert(), transform = new T.Matrix4()
  const v = new T.Vector3(), n = new T.Matrix3()
  source.traverse(o => {
    if (!o.isMesh) return
    const key = o.material.id + '/' + o.castShadow
    if (!parts.has(key)) parts.set(key, [])
    parts.get(key).push(o)
  })
  for (const objects of parts.values()) {
    let vertices = 0, indices = 0
    for (const { geometry: geo } of objects) {
      vertices += geo.attributes.position.count
      indices += geo.index?.count || geo.attributes.position.count
    }
    const positions = new Float32Array(vertices * 3), normals = new Float32Array(vertices * 3)
    const colors = new Float32Array(vertices * 3), uvs = new Float32Array(vertices * 2)
    const ids = vertices < 65536 ? new Uint16Array(indices) : new Uint32Array(indices)
    let start = 0, head = 0
    for (const o of objects) {
      transform.multiplyMatrices(inv, o.matrixWorld)
      n.getNormalMatrix(transform)
      const { position, normal, uv } = o.geometry.attributes, ix = o.geometry.index
      for (let i = 0; i < position.count; i++) {
        const k = start + i
        v.fromBufferAttribute(position, i).applyMatrix4(transform).toArray(positions, 3 * k)
        v.fromBufferAttribute(normal, i).applyNormalMatrix(n).toArray(normals, 3 * k)
        ;(o.tint || white).toArray(colors, 3 * k)
        if (uv) { uvs[k * 2] = uv.getX(i) * (o.u || 1); uvs[k * 2 + 1] = uv.getY(i) * (o.v || 1) }
      }
      for (let i = 0; i < (ix?.count || position.count); i++) ids[head++] = start + (ix ? ix.getX(i) : i)
      start += position.count
    }
    const geo = new T.BufferGeometry()
    for (const [key, data] of Object.entries({ position: positions, normal: normals, uv: uvs, color: colors }))
      geo.setAttribute(key, new T.BufferAttribute(data, key === 'uv' ? 2 : 3))
    geo.setIndex(new T.BufferAttribute(ids, 1))
    const first = objects[0], mat = first.material
    mat.vertexColors = true
    const result = new T.Mesh(geo, mat)
    result.castShadow = first.castShadow
    result.receiveShadow = true
    out.add(result)
  }
  return out
}
const white = new T.Color()
export const tile = (o, u, v, color = 0xffffff) => {
  o.u = u; o.v = v; o.tint = new T.Color(color); return o
}
