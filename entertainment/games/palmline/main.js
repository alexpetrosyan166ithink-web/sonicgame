import { newGame, advanceFrame, reset, use, startJob } from './game.js'
import { clamp, roadPoint, distance, atlas, stations } from './plan.js'
import { $, map, hud } from './hud.js'
import { createView } from './render.js'
import { switchMode, attack } from './action.js'
import {buy,items,businessAt} from './business.js'
import {setTime} from './clockwork.js'

const saveKey = 'palmline-v1'
let progress = {}
try { progress = JSON.parse(localStorage.getItem(saveKey)) || {} } catch {}
const state = newGame(progress)
const el = $('#view'), keys = new Set()
let view, paused = false, pointer, orbit = 0, stickX = 0, stickY = 0, muted = false, mouseLocked = false
let audio, voices, footstep, impact, shotSound, metalImpact, lastStep = 0, lastHit = 0, lastMoney = state.cash
const heard = new WeakSet()

function contactSound(duration, bass, noise) {
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate)
  const samples = buffer.getChannelData(0)
  let filtered = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / audio.sampleRate, f = t / duration
    filtered += .18 * (Math.random() * 2 - 1 - filtered)
    const thud = Math.sin(Math.PI * 2 * t * bass * (1 - .4 * f))
    samples[i] = Math.min(1, t*640) * Math.exp(-7*f) * (.46*thud + noise*filtered)
  }
  return buffer
}
function playContact(buffer, volume, rate) {
  const source = audio.createBufferSource(), gain = audio.createGain()
  source.buffer = buffer
  source.playbackRate.value = rate
  gain.gain.value = volume
  source.connect(gain).connect(audio.destination)
  source.start()
}

function audioStart() {
  if (muted || audio || !window.AudioContext) return
  audio = new AudioContext()
  footstep = contactSound(.17, 112, 1.43)
  impact = contactSound(.245, 133, 1.91)
  shotSound = contactSound(.325, 164, 3.4)
  metalImpact=contactSound(.65,73,4.6)
  voices = ['sawtooth', 'sine', 'triangle', 'triangle', 'sine', 'sine','triangle'].map(type => {
    const tone = audio.createOscillator(), level = audio.createGain()
    level.gain.value = 0
    tone.type = type
    tone.connect(level).connect(audio.destination)
    tone.start()
    return { tone, level }
  })
}
function sound(s) {
  if (!audio) return
  const step = Math.floor(s.stride / Math.PI)
  for(const event of s.impacts) {
    if(heard.has(event))continue
    heard.add(event)
    const near=clamp(1-distance(event.point,s.player)/55,0,1)
    if(!muted&&!paused&&near)playContact(metalImpact,near*(.13+event.force*.54),1.16-event.force*.32)
  }
  for (const shot of s.shots) {
    if (heard.has(shot)) continue
    heard.add(shot)
    if (!muted && !paused) playContact(shotSound, shot.police ? .23 : .47, shot.police ? .89 : 1.16)
  }
  if (!muted && !paused && !s.ending) {
    if (step !== lastStep && s.walking && !s.swimming && !s.car && !s.takeover) {
      playContact(footstep, s.sprinting ? .19 : .11, step % 2 ? .93 : 1.05)
    }
    if (s.hitMarker > lastHit && !s.pistol) playContact(impact, .47, 1 + .055*s.side)
  }
  lastStep = step
  lastHit = s.hitMarker
  const v = Math.abs(s.car?.speed || 0)
  const siren = s.police.reduce((a, c) => Math.min(a, distance(c, s.player)), 90)
  const engine = 36 + (v % 13) * 4.5 + v
  const freq = [engine, 610 + 248 * Math.sin(s.time * 4.3), 351, 438, engine * 2, 80 + 129 * s.swing,29+7*s.aircraft.power]
  const volume = [s.car ? .026 : 0, .092 * (1 - siren / 90), s.horn ? .13 : 0, s.horn ? .09 : 0,
    s.car ? .039 : 0, !s.pistol && s.swing > .31 ? .047 : 0,
    s.aircraft.active?.047*Math.max(0,1-distance(s.aircraft,s.player)/350)*(.68+.32*Math.sin(s.aircraft.rotor*.26)):0]
  voices.forEach(({ tone, level }, i) => {
    level.gain.setTargetAtTime(muted || paused || s.ending ? 0 : volume[i], audio.currentTime, .045)
    tone.frequency.setTargetAtTime(freq[i], audio.currentTime, .047)
  })
}
function clear() {
  keys.clear(); stickX = stickY = 0; pointer = null
  $('#stick i').style.transform = ''
}
function releaseMouse() {
  if (document.pointerLockElement === el) document.exitPointerLock()
}
function look(dx, dy) {
  if (paused || state.store || state.takeover || state.ending || state.sleeping) return
  if (state.car) orbit += dx * .0053
  else state.player.yaw += dx * .0053
  state.pitch = clamp(state.pitch - dy * .004, -1.14, 1.15)
}
document.addEventListener('mousemove', e => {
  if (document.pointerLockElement === el) look(e.movementX, e.movementY)
})
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === el, released = mouseLocked && !locked
  mouseLocked = locked
  pointer = null
  if (released && !paused && !state.store && !state.ending && !state.sleeping) menu('pause')
})
function menu(which) {
  paused = !!which
  if (paused) releaseMouse()
  clear()
  sound(state)
  $('#menu').hidden = !paused
  $('#atlas').hidden = which !== 'map'
  $('#instructions').hidden = which === 'map'
  $('#title').textContent = which === 'map' ? 'Palmline Bay' : 'Paused'
  $('#return').hidden = !!state.stars
  if (which === 'map') map(state, true)
}
function command(key) {
  if (state.ending || state.sleeping) return
  if(state.store) {
    if(['Escape','KeyE','KeyP'].includes(key))$('#shop-close').click()
    return
  }
  if (key === 'Escape' || key === 'KeyP') return menu(paused ? null : 'pause')
  if (key === 'KeyM') return menu(paused ? null : 'map')
  if (paused) return
  if (key === 'KeyE') {
    use(state)
    if(state.sleeping){clear();releaseMouse()}
    if(state.store)openShop()
  }
  if (key === 'KeyR' && !state.car && !state.takeover && !state.swimming) state.runMode = !state.runMode
  if (key === 'KeyH') state.horn = .52
  if (key === 'KeyJ') startJob(state)
  if (key === 'KeyT') {setTime(state,state.night?17.7:21.3);$('#light').classList.toggle('active',state.night)}
  if (key === 'KeyV') {
    if (state.car) state.hood = !state.hood
    else state.thirdPerson = !state.thirdPerson
  }
  if (key === 'KeyG') switchMode(state)
  if (key === 'Space') attack(state)
  if (key === 'KeyF') {
    $('#sound').classList.toggle('muted', muted = !muted)
    audioStart()
  }
}

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  if (e.repeat) return
  audioStart()
  keys.add(e.code)
  command(e.code)
})
addEventListener('keyup', e => keys.delete(e.code))
addEventListener('blur', clear)
document.addEventListener('visibilitychange', () => { if (document.hidden && !paused && !state.ending && !state.sleeping) menu('pause') })
document.addEventListener('pointerdown', audioStart)
for (const [id, key] of Object.entries({ radar: 'KeyM', pause: 'KeyP', light: 'KeyT', sound: 'KeyF', interact: 'KeyE', run: 'KeyR', mode: 'KeyG', strike: 'Space', camera: 'KeyV' })) {
  $('#' + id).onclick = () => command(key)
}
$('#resume').onclick = () => menu(null)
$('#return').onclick = () => { if (!state.stars) reset(state); menu(null) }
$('#job').onclick = () => { startJob(state); menu(null) }
function openShop() {
  const b=businessAt(state)
  if(!b||!items[b.id])return
  releaseMouse()
  clear()
  $('#shop').hidden=false
  $('#shop-title').textContent=b.name+(b.id==='bank'?' ATM':'')
  $('#shop-balance').textContent='Cash $'+state.cash.toLocaleString('en-US')+(b.id==='bank'?'  ·  Savings $'+state.bank.toLocaleString('en-US'):'')
  $('#shop-items').replaceChildren(...items[b.id].map(item=>{
    const button=document.createElement('button')
    const title=document.createElement('strong'),price=document.createElement('span')
    title.textContent=item.name
    price.textContent=item.transfer?'Transfer':item.price?'$'+item.price.toLocaleString('en-US'):'Free'
    button.append(title,price)
    button.disabled=state.cash<item.price
    button.onclick=()=>{
      if(buy(state,item.id))saveProgress()
      openShop()
      hud(state,view.draw(state,0,orbit))
    }
    return button
  }))
}
$('#shop-close').onclick=()=>{state.store=null;$('#shop').hidden=true;clear()}
for(const [id,multiplier]of [['zoom-in',1.6],['zoom-out',1/1.6]])$('#'+id).onclick=()=>{
  state.mapScale=clamp((state.mapScale||atlas.scale)*multiplier,atlas.scale,2.4)
  map(state,true)
}
$('#atlas canvas').onclick = e => {
  const r = e.target.getBoundingClientRect()
  const scale=state.mapScale||atlas.scale,center=scale>atlas.scale?state.player:atlas
  const x = ((e.clientX - r.left) / r.width - .5) * e.currentTarget.width / scale + center.x
  const z = ((e.clientY - r.top) / r.height - .5) * e.currentTarget.height / scale + center.z
  const gas = stations.find(f => distance({x,z},f)<12)
  state.target = gas ? { ...gas, name: 'Tide Gas' } : { ...roadPoint({ x, z }), name: 'Waypoint' }
  menu(null)
}
el.onpointerdown = e => {
  if (paused || state.store || state.ending || state.sleeping || pointer) return
  if (e.pointerType === 'mouse' && e.button === 0 && document.pointerLockElement === el) {
    attack(state)
    return
  }
  el.setPointerCapture(e.pointerId)
  pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }
  if (e.pointerType === 'mouse' && e.button === 0 && el.requestPointerLock) {
    pointer.locking = true
    try { el.requestPointerLock()?.catch(() => {}) } catch {}
  }
}
el.onpointermove = e => {
  if (document.pointerLockElement === el || e.pointerId !== pointer?.id || paused || state.takeover) return
  pointer.moved += Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y)
  look(e.clientX - pointer.x, e.clientY - pointer.y)
  pointer.x = e.clientX; pointer.y = e.clientY
}
el.onlostpointercapture = () => { pointer = null }
el.onpointerup = e => {
  if (pointer?.id === e.pointerId && !pointer.locking && pointer.moved < 6 && e.button === 0 && !paused && state.pistol) attack(state)
}
for (const b of document.querySelectorAll('[data-key]')) {
  b.onpointerdown = e => {
    b.setPointerCapture(e.pointerId)
    b.pressed = b.dataset.key
    keys.add(b.pressed)
  }
  b.onlostpointercapture = () => keys.delete(b.pressed)
}
const stick = $('#stick')
stick.onpointerdown = e => { stick.setPointerCapture(e.pointerId); stick.onpointermove(e) }
stick.onpointermove = e => {
  if (!stick.hasPointerCapture(e.pointerId)) return
  const r = stick.getBoundingClientRect()
  stickX = clamp((e.clientX - r.left - r.width / 2) / 37, -1, 1)
  stickY = clamp((r.top + r.height / 2 - e.clientY) / 37, -1, 1)
  stick.firstElementChild.style.transform = 'translate(' + stickX * 33 + 'px,' + -stickY * 33 + 'px)'
}
stick.onlostpointercapture = () => { stickX = stickY = 0; stick.firstElementChild.style.transform = '' }

const down = (...codes) => Number(codes.some(k => keys.has(k)))
function advance(dt) {
  if(state.store) {state.store=businessAt(state)?.id===state.store?state.store:null;$('#shop').hidden=!state.store}
  const turn = down('ArrowRight') - down('ArrowLeft')
  const input = {
    forward: clamp(down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + (state.car ? 0 : stickY), -1, 1),
    side: clamp(down('KeyD') - down('KeyA') + stickX + (state.car ? turn : 0), -1, 1),
    brake: down('Space'), sprint: down('ShiftLeft', 'ShiftRight'), turn
  }
  if(state.store){input.forward=0;input.side=0;input.turn=0}
  advanceFrame(state, input, dt)
  if(state.cash!==lastMoney)saveProgress()
}
function saveProgress() {
  lastMoney=state.cash
  try{localStorage.setItem(saveKey,JSON.stringify({cash:state.cash,jobs:state.jobs,hair:state.hair,ammo:state.ammo,armor:state.armor,bank:state.bank,garage:state.garage,clock:state.clock}))}catch{}
}
addEventListener('pagehide',saveProgress)
let lastTime = 0, samples = []
function frame(now) {
  const elapsed = (now - lastTime) / 1000
  lastTime = now
  if (!paused) {
    const dt = clamp(elapsed, 0, .1)
    if (!pointer && !mouseLocked) orbit *= Math.exp(-5 * dt)
    advance(dt)
    hud(state, view.draw(state, dt, orbit))
    $('#shop').hidden=!state.store||!!state.ending
    if (state.ending) releaseMouse()
    sound(state)
    if (samples.length < 36 && elapsed > 0) {
      samples.push(elapsed)
      if (samples.length === 36 && samples.slice(6).reduce((a, b) => a + b) > 1.04) view.adjust(.79)
    }
  }
  requestAnimationFrame(frame)
}
try {
  view = await createView(el, state)
  hud(state, view.draw(state, 0, 0))
  $('#loading').hidden = true
  lastTime = performance.now()
  requestAnimationFrame(frame)
} catch (error) {
  $('#loading small').textContent = 'Could not start. Check WebGL 2 and reload.'
  console.error(error)
}
