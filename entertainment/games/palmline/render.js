import { T, PI, cos, sin, put, textures } from './mesh.js'
import { angle, blocked, clamp, ground, seaLevel } from './plan.js'
import { atmosphere, windows, reflections } from './atmosphere.js'
import { city } from './city.js'
import { actors } from './actors.js'
import { footCamera } from './action.js'
import {aircraft} from './aircraft.js'
import {nightAmount,fadeNight} from './clockwork.js'
import {engineSmoke} from './damage.js'
import {vehicleHeight} from './marina.js'

export async function createView(el, state) {
  const renderer = new T.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(66, 1, .055, 890)
  const m = await textures()
  const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  for(const material of Object.values(m))if(material.isMaterial)
    for(const key of ['map','bumpMap','emissiveMap'])if(material[key])material[key].anisotropy=anisotropy
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  scene.fog = new T.FogExp2(0xf9d8b7, .0052)
  const sky = atmosphere(scene,m)
  windows(m)
  const skyLight = new T.HemisphereLight(0xfff6ed, 0xe0c0af, 1.63)
  const sun = new T.DirectionalLight(0xffdfb0, 3.4)
  sun.castShadow = true
  const shadowSize = Math.min(3072,renderer.capabilities.maxTextureSize)
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(sun.shadow.camera, { near: 2, far: 220, left: -39, bottom: -39, right: 39, top: 39 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -.000055
  sun.shadow.normalBias = .024
  scene.add(skyLight, sun, sun.target)
  const animateCity = city(scene, m, state.plan)
  scene.add(camera)
  const animateActors = actors(scene, camera, m)
  const animateAircraft=aircraft(scene,m)
  const animateSmoke=engineSmoke(scene,camera)
  const reflect = reflections(scene,renderer,m)
  const marker = put(scene, new T.Mesh(new T.TorusGeometry(3.6, .11, 6, 48), new T.MeshBasicMaterial({ color: 0xffb52b })))
  marker.rotation.x = -PI / 2
  let yaw = 0, previous = null, night = nightAmount(state.clock), density = 1, lift = 0
  const colors={
    sky:[0xe4eeff,0xc5a0ce,0x91afff],ground:[0xc3b3a0,0xa47b84,0x746c84],
    sun:[0xffdebb,0xff956b,0x98bdff],fog:[0xffc2a0,0x966d87,0x27334f],shop:[0x777064,0xac8877,0xe0bea5]
  }
  for(const key of Object.keys(colors))colors[key]=colors[key].map(hex=>new T.Color(hex))
  const blend=(color,key)=>{
    const half=night<.5?0:1
    color.copy(colors[key][half]).lerp(colors[key][half+1],night*2-half)
  }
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
    const targetNight=nightAmount(s.clock)
    night=s.sleeping>0&&s.sleeping<=.6?targetNight:fadeNight(night,targetNight,dt)
    m.night.value=night
    blend(skyLight.color,'sky');blend(skyLight.groundColor,'ground')
    skyLight.intensity=1.17-.55*night
    sun.intensity=3.45-2.8*night
    blend(sun.color,'sun')
    scene.environmentIntensity=.94-.46*night
    for(let i=0;i<4;i++)blend(m['shop'+i].emissive,'shop')
    animateCity(s)
    const foot = !c && footCamera(s)
    animateActors(s, !!foot?.third)
    animateAircraft(s)
    marker.visible = !!s.target
    if (marker.visible) marker.position.set(s.target.x, .31 + .08 * sin(s.time * 4), s.target.z)
    const texel = 78/sun.shadow.mapSize.x
    const sx = Math.round(p.x/texel)*texel, sz = Math.round(p.z/texel)*texel
    const twilight=4*night*(1-night)
    sun.position.set(sx-19-16*twilight,44-29*twilight+10*night,sz-86+11*night)
    sun.target.position.set(sx, 0, sz)
    let pitch = s.pitch
    const y = c?vehicleHeight(c,s.time):ground(p.x,p.z)
    if (c) {
      if (previous !== c) yaw = p.yaw
      yaw += angle(p.yaw - yaw) * (1-Math.exp(-dt*6))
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
      if (foot.third && !s.pistol) pitch -= s.swimming ? .19 : .058
      if (s.ending === 'WASTED') pitch -= .211 * clamp(3.8 - s.countdown, 0, 1)
      camera.rotation.set(pitch, -p.yaw, 0, 'YXZ')
    }
    const underwater = camera.position.y < seaLevel
    scene.fog.density = underwater ? .115 : .0038+.001*night
    if(underwater)scene.fog.color.set(0x186979)
    else blend(scene.fog.color,'fog')
    sky.visible = !underwater
    scene.background = underwater ? scene.fog.color : null
    previous = c
    if (s.shake) camera.rotateZ(.074 * s.shake * sin(s.time * 68))
    camera.fov = (camera.aspect < .93 ? 83 : c ? 63 : 65) + (c ? Math.min(12, Math.abs(c.speed) * .31) : 0)
    camera.updateProjectionMatrix()
    animateSmoke(s)
    sky.position.copy(camera.position)
    const indoor = Math.abs(p.x)<5 && Math.abs(p.z)<4.5 || s.plan.houses.some(h=>Math.abs(p.x-h.x)<6 && Math.abs(p.z-h.z)<5) ||
      s.plan.businesses.some(h=>Math.abs(p.x-h.x)<h.w/2&&Math.abs(p.z-h.z)<h.d/2)
    reflect(camera,!indoor && !underwater && density>.8,dt,density<.9?20:30)
    renderer.render(scene, camera)
    const point = s.target || (!s.started && s.own)
    if (!point) return null
    focus.set(point.x, s.target ? 2.3 : 1.94, point.z).project(camera)
    if (focus.z > 1 || focus.z < 0 || Math.abs(focus.x) > .97) return null
    return { x: (focus.x + 1) * 50, y: (1 - focus.y) * 50 }
  }
  return { draw, renderer, get darkness(){return night},get quality(){return density},adjust(scale) {
    density = scale
    const shadowResolution=scale<.85?2048:scale>=.95?shadowSize:sun.shadow.mapSize.x
    if(sun.shadow.mapSize.x!==shadowResolution) {
      sun.shadow.map?.dispose()
      sun.shadow.map=null
      sun.shadow.mapSize.set(shadowResolution,shadowResolution)
      sun.shadow.needsUpdate=true
    }
    resize()
  } }
}
