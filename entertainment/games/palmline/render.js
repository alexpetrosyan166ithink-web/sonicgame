import { T, PI, cos, sin, put, textures, canvas } from './mesh.js'
import { angle, blocked, clamp, ground, seaLevel } from './plan.js'
import { city } from './city.js'
import { actors } from './actors.js'
import { footCamera } from './action.js'

export async function createView(el, state) {
  const renderer = new T.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(66, 1, .055, 890)
  const m = await textures()
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  scene.fog = new T.FogExp2(0xf9d8b7, .0052)
  const sky = new T.Mesh(new T.SphereGeometry(710, 64, 32), new T.MeshBasicMaterial({ map: m.sky, side: T.BackSide, fog: false }))
  sky.rotation.y = -1.31
  scene.add(sky)
  // A low resolution light probe gives vehicles a skyline and a road to reflect.
  const probe = canvas(1024, 512, (c, w, h) => {
    c.drawImage(m.sky.image, 0, 0, w, h)
    c.fillStyle = '#403938'; c.fillRect(0, 261, w, 260)
    for (let j = 0; j < 65; j++) {
      c.fillStyle = ['#443932', '#e5d9cd', '#685d5a', '#25373b'][j % 4]
      c.fillRect(j * 16, 211 + 37 * sin(j * 19), 16, 71)
    }
  })
  probe.mapping = T.EquirectangularReflectionMapping
  scene.environment = probe
  scene.environmentIntensity = 1.18
  const skyLight = new T.HemisphereLight(0xfff6ed, 0xe0c0af, 1.63)
  const sun = new T.DirectionalLight(0xffdfb0, 3.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { near: 2, far: 220, left: -39, bottom: -39, right: 39, top: 39 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -.00011
  sun.shadow.normalBias = .036
  scene.add(skyLight, sun, sun.target)
  const animateCity = city(scene, m, state.plan)
  scene.add(camera)
  const animateActors = actors(scene, camera, m)
  const marker = put(scene, new T.Mesh(new T.TorusGeometry(3.6, .11, 6, 48), new T.MeshBasicMaterial({ color: 0xffb52b })))
  marker.rotation.x = -PI / 2
  let yaw = 0, previous = null, night = null, density = 1, lift = 0
  const focus = new T.Vector3()
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(2200000 / (innerWidth * innerHeight))) * density)
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  addEventListener('resize', resize)
  function draw(s, dt, orbit) {
    const p = s.player, c = s.car
    if (night !== s.night) {
      night = s.night
      scene.fog.color.set(night ? 0x223655 : 0xffe3c9)
      sky.material.color.set(night ? 0x344574 : 0xffffff)
      skyLight.color.set(night ? 0xa4bcff : 0xfff8f1)
      skyLight.intensity = night ? .76 : 1.66
      sun.intensity = night ? .31 : 3.5
      sun.color.set(night ? 0x98bdff : 0xffdfb7)
      scene.environmentIntensity = night ? .32 : 1.24
    }
    animateCity(s)
    const foot = !c && footCamera(s)
    animateActors(s, !!foot?.third)
    marker.visible = !!s.target
    if (marker.visible) marker.position.set(s.target.x, .31 + .08 * sin(s.time * 4), s.target.z)
    const sx = Math.round(p.x), sz = Math.round(p.z)
    sun.position.set(sx - 33, 33, sz - 86)
    sun.target.position.set(sx, 0, sz)
    let pitch = s.pitch
    const y = ground(p.x, p.z)
    if (c) {
      if (previous !== c) yaw = p.yaw
      yaw += angle(p.yaw - yaw) * Math.min(1, dt * 6)
      const a = yaw + orbit
      const speed = Math.abs(c.speed)
      if (s.hood) {
        camera.position.set(p.x + sin(p.yaw) * 1.35, y + 1.44, p.z - cos(p.yaw) * 1.35)
        camera.rotation.set(pitch + .036, -p.yaw - orbit, 0, 'YXZ')
      } else {
        let length = 6.35 + speed * .037
        for (let n = 2.5; n < length; n += .25) {
          if (blocked(s.plan, p.x - sin(a) * n, p.z + cos(a) * n, .15, true)) { length = Math.max(3.84, n - .23); break }
        }
        // Look down over close following cars. Otherwise their roofs hide the
        // bumper gap and make two separate cars appear to be inside each other.
        let clearance = 0
        for (const v of [...s.cars, ...s.patrols]) {
          if (v === c) continue
          const dx = v.x - p.x, dz = v.z - p.z
          const behind = dz * cos(a) - dx * sin(a)
          if (behind <= 0 || behind > 9) continue
          const side = Math.abs(dx * cos(a) + dz * sin(a))
          clearance = Math.max(clearance, clamp((9 - behind) / 3, 0, 1) * clamp(2.25 - side, 0, 1))
        }
        lift += (clearance - lift) * (previous === c ? 1 - Math.exp(-6 * dt) : 1)
        camera.position.set(p.x - sin(a) * length, y + 1.47 + length * clamp(.18 - pitch, .04, .8) + lift * 2.42, p.z + cos(a) * length)
        camera.lookAt(p.x + sin(a) * (2.25 - lift), y + (length < 5 ? .52 : 1.04) - .52 * lift, p.z - cos(a) * (2.25 - lift))
        camera.rotateZ(c.steer * Math.min(speed * .0016, .034))
      }
    } else {
      const bob = foot.third || s.takeover || s.swimming ? 0 : -cos(s.stride*2) * .016 * clamp(s.pace / 1.86, 0, 1)
      camera.position.set(foot.x, foot.y + bob + (foot.third ? 0 : -.76 * sin(PI * s.stumble / 1.18)), foot.z)
      if (foot.third && !s.blaster) pitch -= s.swimming ? .19 : .058
      if (s.ending === 'WASTED') pitch -= .211 * clamp(3.8 - s.countdown, 0, 1)
      camera.rotation.set(pitch, -p.yaw, 0, 'YXZ')
    }
    const underwater = camera.position.y < seaLevel
    scene.fog.density = underwater ? .115 : .0052
    scene.fog.color.set(underwater ? 0x186979 : night ? 0x223655 : 0xffe3c9)
    sky.visible = !underwater
    scene.background = underwater ? scene.fog.color : null
    previous = c
    if (s.shake) camera.rotateZ(.074 * s.shake * sin(s.time * 68))
    camera.fov = (camera.aspect < .93 ? 83 : c ? 63 : 65) + (c ? Math.min(12, Math.abs(c.speed) * .31) : 0)
    camera.updateProjectionMatrix()
    sky.position.copy(camera.position)
    renderer.render(scene, camera)
    const point = s.target || (!s.started && s.own)
    if (!point) return null
    focus.set(point.x, s.target ? 2.3 : 1.94, point.z).project(camera)
    if (focus.z > 1 || focus.z < 0 || Math.abs(focus.x) > .97) return null
    return { x: (focus.x + 1) * 50, y: (1 - focus.y) * 50 }
  }
  return { draw, renderer, adjust(scale) { density = scale; resize() } }
}
